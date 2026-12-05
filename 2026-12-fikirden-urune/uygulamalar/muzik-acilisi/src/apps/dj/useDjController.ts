import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { generate } from '../../core/codegen';
import { createEngine, type Engine, type When } from '../../core/engine';
import { LEAD_PRESETS, type LeadPreset } from '../../core/lead/presets';
import { createPerformer, type Performer } from '../../core/performer';
import { tranceSong } from '../../core/presets/trance';
import type { SongState } from '../../core/song';
import { createStrudelBackend } from '../../core/strudelBackend';
import type { AppAction, KeyMode } from '../../midi/mapping';
import { yzEngeli } from './yz/engel';
import { createYzOynatici, type YzDurum, type YzOynatici } from './yz/oynatici';
import { CALINACAK_PARCA } from './yz/secim';

/** M tuşu / Pad 7 sırası */
const NEXT_MODE: Record<KeyMode, KeyMode> = { transpose: 'lead', lead: 'fx', fx: 'scene', scene: 'transpose' };

export interface DjController {
  state: SongState;
  code: string;
  playing: boolean;
  pending: boolean;
  /** Değişiklik ölçü başını beklerken duyulan durum; bekleyen yoksa null */
  live: SongState | null;
  error: string | null;
  keyMode: KeyMode;
  quantize: When;
  /** Ses çıkışı gecikmesi (ms), çalarken ölçülür */
  latencyMs: number | null;
  /** Transpozede en son basılan tuş (ekranda tek tuş vurgulanır); null = türün kök tuşu */
  tonicKey: number | null;
  /** Şu an çalan tempo (tür değişiminde kayarken hedeften farklı) */
  tempo: number;
  glideTempo(target: number, bars: number): void;
  holdTempo(): void;
  leadPreset: LeadPreset;
  setLeadPreset(id: string): void;
  leadVolume: number;
  setKeyMode(m: KeyMode): void;
  /** Anlık parça durumu (aynı olay içinde yapılan dispatch'ler dahil) */
  getSong(): SongState;
  dispatch(a: AppAction): void;
  /** "YZ sahnede": yapay zekânın hazırladığı performans */
  yz: {
    durum: YzDurum;
    baslat(): void;
    durdur(): void;
    kapat(): void;
    /** Ses çıkışındaki analizci (osiloskop için); ses henüz başlamadıysa null */
    analyser(): AnalyserNode | null;
  };
  setQuantize(q: When): void;
}

// Uygulama başına tek motor, tek performer ve tek YZ oynatıcı (StrictMode çift render'ında da aynı örnekler).
// YZ oynatıcı kalıcı bir engine.onError dinleyicisi kaydeder, bu yüzden yalnızca bir kez kurulmalı.
interface Shared { engine: Engine; performer: Performer; yz: YzOynatici }
let shared: Shared | null = null;
function getShared(): Shared {
  if (!shared) {
    const engine = createEngine(createStrudelBackend());
    const performer = createPerformer(engine, tranceSong);
    const yz = createYzOynatici({
      engine,
      djCaliyor: () => performer.getSnapshot().playing,
      djDurdur: () => performer.stop(),
      parca: CALINACAK_PARCA,
    });
    shared = { engine, performer, yz };
  }
  return shared;
}

export function useDjController(): DjController {
  const { engine, performer, yz } = getShared();
  const yzSnap = useSyncExternalStore(yz.subscribe, yz.getSnapshot);
  // Kararlı kimlik: Task 5 osiloskobu bu nesneye bağımlı effect kurabilir
  const yzApi = useMemo(
    () => ({
      baslat: () => void yz.baslat(),
      durdur: yz.durdur,
      kapat: yz.kapat,
      analyser: () => engine.analyser(),
    }),
    [yz, engine],
  );
  const snap = useSyncExternalStore(performer.subscribe, performer.getSnapshot);
  const [keyMode, setKeyMode] = useState<KeyMode>('transpose');
  const [tonicKey, setTonicKey] = useState<number | null>(null);
  const [leadPreset, setLeadPresetState] = useState<LeadPreset>(LEAD_PRESETS[0]);
  const presetRef = useRef(leadPreset);
  presetRef.current = leadPreset;
  const heldLead = useRef(new Set<number>());
  const keyModeRef = useRef(keyMode);
  keyModeRef.current = keyMode;
  const changeKeyMode = useCallback(
    (next: KeyMode) => {
      // Mod değişirken basılı kalan lead notalarını bırak, efektleri kapat
      heldLead.current.forEach((n) => performer.noteOff(n));
      heldLead.current.clear();
      if (keyModeRef.current === 'fx') performer.song({ type: 'fxClear' }, 'now');
      keyModeRef.current = next;
      setKeyMode(next);
    },
    [performer],
  );
  // Kod paneli çalan tempoyu gösterir (tempo kayarken hedef değil, o anki değer)
  const code = useMemo(() => generate({ ...snap.song, bpm: snap.tempo }), [snap.song, snap.tempo]);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  useEffect(() => {
    if (!snap.playing) return;
    const read = () => setLatencyMs(performer.latencyMs());
    read();
    const id = setInterval(read, 2000);
    return () => clearInterval(id);
  }, [snap.playing, performer]);

  const dispatch = useCallback(
    (a: AppAction) => {
      // YZ performansı sürerken transport onu durdurur, vuruş ve lead tuşları yok sayılır
      const engel = yzEngeli(yz.getSnapshot().durum, a);
      if (engel === 'durdur') return yz.durdur();
      if (engel === 'yoksay') return;
      switch (a.kind) {
        case 'song':
          performer.song(a.action, a.when);
          if (a.sourceNote !== undefined) setTonicKey(a.sourceNote);
          if (a.action.type === 'setGenre') setTonicKey(null);
          return;
        case 'transport': {
          const playing = performer.getSnapshot().playing;
          const wantPlay = a.op === 'toggle' ? !playing : a.op === 'play';
          if (wantPlay && !playing) void performer.play();
          else if (!wantPlay && playing) performer.stop();
          return;
        }
        case 'keyMode':
          changeKeyMode(NEXT_MODE[keyModeRef.current]);
          return;
        case 'lead':
          heldLead.current.add(a.midi);
          performer.noteOn(a.midi, a.velocity, presetRef.current);
          return;
        case 'leadOff':
          heldLead.current.delete(a.midi);
          performer.noteOff(a.midi);
          return;
        case 'leadVolume':
          performer.setLeadVolume(a.value);
          return;
        case 'drumHit':
          performer.hit(a.pad, a.velocity);
          return;
        case 'tempoGlide': {
          // Göreli kaydırmalar art arda basılınca birikir: hedef, süren kaydırmanın hedefinden hesaplanır
          const base = performer.getSnapshot().song.bpm;
          performer.glideTempo(a.target ?? base + (a.delta ?? 0), a.bars);
          return;
        }
        case 'leadBend':
          performer.setLeadBend(a.value);
          return;
      }
    },
    [performer, yz, changeKeyMode],
  );

  return {
    state: snap.song,
    code,
    playing: snap.playing,
    pending: snap.pending,
    live: snap.live,
    error: snap.error,
    keyMode,
    quantize: snap.quantize,
    latencyMs,
    tonicKey,
    tempo: snap.tempo,
    glideTempo: performer.glideTempo,
    holdTempo: performer.holdTempo,
    leadPreset,
    leadVolume: snap.leadVolume,
    setKeyMode: changeKeyMode,
    getSong: () => performer.getSnapshot().song,
    setLeadPreset: (id: string) => setLeadPresetState(LEAD_PRESETS.find((p) => p.id === id) ?? LEAD_PRESETS[0]),
    dispatch,
    yz: { durum: yzSnap, ...yzApi },
    setQuantize: performer.setQuantize,
  };
}
