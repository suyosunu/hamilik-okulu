import { generate } from './codegen';
import { DRUM_PADS, drumSample } from './drums';
import { fxDef, SCHEDULER_LOOKAHEAD_S, stutterOffset } from './fx';
import type { LeadPreset } from './lead/presets';
import { throttle, type Engine, type When } from './engine';
import { songReducer, type SongAction } from './reducer';
import type { SongState } from './song';

export interface PerformerSnapshot {
  /** Hedef durum (arayüzün gösterdiği; quantized değişiklikler dahil) */
  song: SongState;
  playing: boolean;
  /** Bir quantized değişiklik ölçü başını bekliyor */
  pending: boolean;
  /** Değişiklik beklerken şu an duyulan durum; bekleyen yoksa null */
  live: SongState | null;
  error: string | null;
  quantize: When;
  /** Lead ses seviyesi 0..1 */
  leadVolume: number;
  /** Şu an çalan (etkin) tempo; tempo kayarken song.bpm'den farklıdır */
  tempo: number;
}

export interface Performer {
  getSnapshot(): PerformerSnapshot;
  subscribe(cb: () => void): () => void;
  song(action: SongAction, when: 'quantized' | 'now'): void;
  setQuantize(q: When): void;
  play(): Promise<void>;
  stop(): void;
  noteOn(midi: number, velocity: number, preset: LeadPreset): void;
  noteOff(midi: number): void;
  /** Canlı davul pad'i: ilgili kanalın davul setinden anında çalar */
  hit(padId: string, velocity: number): void;
  setLeadVolume(v: number): void;
  setLeadBend(b: number): void;
  /** Tempoyu `bars` ölçü boyunca vuruş vuruş hedefe kaydırır (çalmıyorsa doğrudan ayarlar) */
  glideTempo(target: number, bars: number): void;
  /** Süren tempo kaydırmayı durdurur, o an çalan tempoda sabitler */
  holdTempo(): void;
  latencyMs(): number | null;
}

/** Tür değişiminde tempo kaydırma süresi (ölçü) */
export const GENRE_GLIDE_BARS = 4;

/**
 * Parça durumunu motorla senkron tutar (React'ten bağımsız).
 *
 * İki durum tutulur: `song` (hedef) ve bir quantized değişiklik beklerken `live` (şu an çalan).
 * "now" değişiklikler (knob/fader) hem hedefe hem çalan duruma uygulanır ve çalan durum hemen duyulur;
 * bekleyen kod her zaman hedefi yansıtır, ölçü başında devreye girer.
 * Kod her zaman "etkin tempo" ile üretilir; tempo kayarken etkin tempo adım adım hedefe yürür.
 */
export function createPerformer(engine: Engine, initial: SongState, opts: { nowThrottleMs?: number } = {}): Performer {
  let song = initial;
  let live: SongState | null = null;
  let playing = false;
  let ready = false;
  let runId = 0;
  let error: string | null = null;
  let quantize: When = 'nextCycle';
  let leadVolume = 0.5;
  let leadBend = 0;
  /** Ton değişimi ölçü başını beklerken delay kısılır: eski tondaki yankılar yeni tonla çakışmasın. */
  let delayMuted = false;
  /** Etkin tempo ve varsa süren kaydırma */
  let tempo = initial.bpm;
  let glide: { from: number; to: number; beats: number; step: number } | null = null;
  let glideTimer: ReturnType<typeof setTimeout> | null = null;
  /**
   * Henüz başarıyla çalınmamış kanal kodları: kanal → son çalışan kod (undefined = varsayılan şablon).
   * Motor hata verirse (çalarken ya da PLAY'de) bu kanallar son çalışan koda döner.
   */
  const unverified = new Map<string, string | undefined>();
  /** Doğrulanmamış kanalları son çalışan koda döndürür */
  const restoreUnverified = () => {
    for (const [channelId, template] of unverified) {
      const restore = { type: 'restoreTemplate' as const, channelId, template };
      song = songReducer(song, restore);
      if (live) live = songReducer(live, restore);
    }
    unverified.clear();
  };
  /** Geri alma mesajı, geri yüklenen kodun başarılı uygulanmasıyla silinmesin */
  let keepErrorOnce = false;

  /** Davul pad seslerini önceden yükle (ilgili kanalların seçili setlerinden) */
  const preloadDrums = () => {
    if (!ready) return;
    const names = DRUM_PADS.map((p) => drumSample(p.id, song)).filter((n): n is string => !!n);
    engine.preload([...new Set(names)]);
  };
  const codeFor = (s: SongState) => generate({ ...s, bpm: tempo });
  const playingCode = (s: SongState) =>
    codeFor(
      delayMuted
        ? {
            ...s,
            channels: s.channels.map((c) => ('delay' in c.params ? { ...c, params: { ...c.params, delay: 0 } } : c)),
            // Echo fırlatma da eski tondaki yankıları geri getirmesin
            fx: s.fx.filter((f) => f.id !== 'echo'),
          }
        : s,
    );
  const listeners = new Set<() => void>();
  let snapshot: PerformerSnapshot;

  const notify = () => {
    snapshot = { song, playing, pending: engine.pending, live: engine.pending ? live : null, error, quantize, leadVolume, tempo };
    listeners.forEach((cb) => cb());
  };
  snapshot = { song, playing, pending: false, live: null, error, quantize, leadVolume, tempo };

  /** Çalan durumu şimdi uygular; bekleyen quantized kod varsa onu da günceller */
  const applyCurrent = () => {
    if (!ready || !playing) return;
    if (engine.pending) {
      void engine.apply(playingCode(live ?? song), 'now');
      void engine.apply(codeFor(song), quantize); // yalnızca bekleyen kodu günceller
    } else {
      void engine.apply(playingCode(song), 'now');
    }
  };
  const applyNow = throttle(applyCurrent, opts.nowThrottleMs ?? 100);

  const cancelGlide = () => {
    if (glideTimer !== null) clearTimeout(glideTimer);
    glideTimer = null;
    glide = null;
  };

  /** Bir sonraki vuruşta tempoyu bir adım ilerletir */
  const scheduleGlideStep = () => {
    if (!glide) return;
    glideTimer = setTimeout(() => {
      glideTimer = null;
      if (!glide || !ready || !playing) return;
      glide.step++;
      const done = glide.step >= glide.beats;
      tempo = done ? glide.to : Math.round((glide.from + ((glide.to - glide.from) * glide.step) / glide.beats) * 100) / 100;
      if (done) glide = null;
      applyCurrent();
      notify();
      scheduleGlideStep();
    }, 60_000 / tempo);
  };

  const startGlide = (to: number, beats: number) => {
    cancelGlide();
    if (to === tempo) return;
    glide = { from: tempo, to, beats, step: 0 };
  };

  // Motor paylaşılır (ör. YZ oynatıcı DJ dururken kendi kodunu çalar). DJ'in kendi kodu yalnızca
  // çalarken değerlendirilir; durmuşken gelen hata/başarı başkasınındır: DJ ekranına ham hata düşmesin,
  // DJ'in doğrulanmamış kanal kodları da yabancı bir sonuçla geri alınmasın ya da doğrulanmasın.
  engine.onError((err) => {
    if (!playing) return;
    error = err.message;
    if (unverified.size) {
      // Düzenlenen kanal kodu çalışmadı: son çalışan koda dön, müzik eski kodla devam etsin
      restoreUnverified();
      error = `Kod hatası (${err.message}). Kanalın önceki kodu geri yüklendi.`;
      if (ready && playing) {
        keepErrorOnce = true;
        try {
          applyCurrent(); // çalan durumu şimdi, bekleyen değişiklikleri kendi zamanında uygula
        } catch (e) {
          error = `Kod geri yüklenemedi: ${e instanceof Error ? e.message : String(e)}`;
        }
      }
    }
    // Ölçü başındaki değişim hata verdiyse kaydırma askıda kalmasın
    if (glide && glideTimer === null && !engine.pending && ready && playing) scheduleGlideStep();
    notify();
  });
  engine.onApplied(({ flushed }) => {
    if (!playing) return;
    // Hedef kod (bekleyen değişiklik yokken ya da ölçü başında) başarıyla çalındı: düzenlemeler doğrulandı
    if (flushed || !engine.pending) unverified.clear();
    if (flushed) {
      live = null;
      delayMuted = false;
      // Tür değişimi ölçü başında devreye girdi: tempo kaydırma şimdi başlar
      if (glide && glideTimer === null) scheduleGlideStep();
    }
    if (keepErrorOnce) {
      keepErrorOnce = false;
      notify();
      return;
    }
    if (flushed || error !== null) { error = null; notify(); }
  });

  return {
    getSnapshot: () => snapshot,
    subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    song(action, when) {
      if (action.type === 'fxOn' && action.offset === undefined) {
        // Duyulan an: planlayıcı konumundan ileri planlama payı kadar geride
        const heard = ready ? Math.max(0, engine.nowCycle() - SCHEDULER_LOOKAHEAD_S * engine.cps()) : 0;
        const len = fxDef(action.id).length;
        if (len !== undefined) action = { ...action, offset: stutterOffset(heard, len) };
        else if (action.id === 'tapeStop') action = { ...action, offset: Math.round(heard * 1000) / 1000 };
      }
      // Tür değişmeden önce henüz çalışmamış kodları son çalışan hale döndür: bozuk kod türün hafızasına girmesin
      if (action.type === 'setGenre' && unverified.size && action.genreId !== song.genre) restoreUnverified();
      const prev = song;
      song = songReducer(song, action);
      if (song === prev) return;
      const active = ready && playing;
      if (action.type === 'setTemplate' && !unverified.has(action.channelId)) {
        unverified.set(action.channelId, prev.channels.find((c) => c.id === action.channelId)?.customTemplate);
      } else if (action.type === 'resetChannelCode') {
        unverified.delete(action.channelId);
      } else if (action.type === 'setGenre') {
        // Hafızadan gelen özel kodlar yeni türde henüz çalınmadı: hata verirse varsayılana dönsün
        unverified.clear();
        for (const c of song.channels) if (c.customTemplate !== undefined) unverified.set(c.id, undefined);
      }

      if ((action.type === 'setSound' && ['kick', 'clap', 'hats'].includes(action.channelId)) || action.type === 'setGenre') preloadDrums();
      if (action.type === 'setBpm') {
        // Elle girilen tempo kaydırmayı durdurur ve hemen geçerli olur
        cancelGlide();
        tempo = song.bpm;
      } else if (action.type === 'setGenre') {
        if (active) startGlide(song.bpm, GENRE_GLIDE_BARS * 4);
        else { cancelGlide(); tempo = song.bpm; }
      }

      if (active) {
        if (when === 'quantized') {
          if (!engine.pending) live = prev;
          if (action.type === 'setTranspose' && !delayMuted) {
            delayMuted = true;
            void engine.apply(playingCode(live ?? prev), 'now');
          }
          void engine.apply(codeFor(song), quantize);
          // "hemen" geçişinde ölçü başı beklenmez: kaydırma şimdi başlar
          if (action.type === 'setGenre' && quantize === 'now' && glide && glideTimer === null) scheduleGlideStep();
        } else {
          if (engine.pending && live) live = songReducer(live, action);
          applyNow();
          if (action.type === 'setGenre' && glide && glideTimer === null) scheduleGlideStep();
        }
      }
      notify();
    },
    setQuantize(q) {
      quantize = q;
      notify();
    },
    glideTempo(target, bars) {
      const next = songReducer(song, { type: 'setBpm', bpm: target });
      song = next;
      if (live) live = songReducer(live, { type: 'setBpm', bpm: target });
      if (!ready || !playing) {
        cancelGlide();
        tempo = song.bpm;
      } else {
        startGlide(song.bpm, Math.max(1, Math.round(bars * 4)));
        if (glide) scheduleGlideStep();
      }
      notify();
    },
    holdTempo() {
      if (!glide) return;
      cancelGlide();
      const t = Math.round(tempo);
      song = songReducer(song, { type: 'setBpm', bpm: t });
      if (live) live = songReducer(live, { type: 'setBpm', bpm: t });
      tempo = t;
      applyCurrent();
      notify();
    },
    async play() {
      if (playing) return;
      playing = true;
      const id = ++runId;
      notify();
      try {
        await engine.init();
      } catch (e) {
        if (id !== runId) return;
        playing = false;
        error = `Ses motoru başlatılamadı: ${e instanceof Error ? e.message : String(e)}`;
        notify();
        return;
      }
      if (id !== runId || !playing) return;
      ready = true;
      live = null;
      engine.setLeadVolume(leadVolume);
      engine.setLeadBend(leadBend);
      preloadDrums();
      await engine.apply(codeFor(song), 'now');
      notify();
    },
    stop() {
      playing = false;
      runId++;
      delayMuted = false;
      cancelGlide();
      tempo = song.bpm;
      song = songReducer(song, { type: 'fxClear' });
      applyNow.cancel();
      engine.stop();
      live = null;
      notify();
    },
    noteOn(midi, velocity, preset) {
      if (ready && playing) engine.noteOn(midi, velocity, preset);
    },
    noteOff(midi) {
      if (ready) engine.noteOff(midi);
    },
    hit(padId, velocity) {
      const sample = drumSample(padId, song);
      if (ready && sample) engine.hit(sample, velocity);
    },
    setLeadVolume(v) {
      leadVolume = Math.min(1, Math.max(0, v));
      if (ready) engine.setLeadVolume(leadVolume);
      notify();
    },
    setLeadBend(b) {
      leadBend = b;
      if (ready) engine.setLeadBend(b);
    },
    latencyMs: () => (ready ? engine.latencyMs() : null),
  };
}
