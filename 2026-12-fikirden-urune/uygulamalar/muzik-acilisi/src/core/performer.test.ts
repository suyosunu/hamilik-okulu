import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createEngine, type Backend } from './engine';
import { createPerformer } from './performer';
import { tranceSong } from './presets/trance';
import { LEAD_PRESETS } from './lead/presets';

function setup(opts: { initDeferred?: boolean; initFails?: boolean; cycle?: number } = {}) {
  let resolveInit!: () => void;
  const evaluated: string[] = [];
  const backend: Backend = {
    init: vi.fn(() => {
      if (opts.initFails) return Promise.reject(new Error('samples offline'));
      if (opts.initDeferred) return new Promise<void>((r) => { resolveInit = r; });
      return Promise.resolve();
    }),
    evaluate: vi.fn(async (code: string) => { evaluated.push(code); }),
    stop: vi.fn(),
    nowCycle: () => opts.cycle ?? 3.25, // varsayılan: bir sonraki ölçüye 1500 ms
    cps: () => 0.5,
    noteOn: vi.fn(),
    noteOff: vi.fn(),
    hit: vi.fn(),
    preload: vi.fn(),
    setLeadVolume: vi.fn(),
    setLeadBend: vi.fn(),
    outputLatencyMs: () => null,
    fadeTo: vi.fn(),
    analyser: () => null,
  };
  const engine = createEngine(backend);
  const performer = createPerformer(engine, tranceSong, { nowThrottleMs: 100 });
  return { performer, backend, engine, evaluated, resolveInit: () => resolveInit() };
}

const kickMuted = (code: string) => code.includes('_$: s("bd!4")');
const arpFilter = (code: string) => /\.acidenv\(([\d.]+)\)/.exec(code)![1];

describe('performer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test('a scene hit while a knob trailing call is queued is not lost', async () => {
    const { performer, evaluated } = setup();
    await performer.play();
    performer.song({ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 0.5 }, 'now');
    performer.song({ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 0.6 }, 'now');
    performer.song({ type: 'applyScene', sceneId: 'breakdown' }, 'quantized');
    await vi.advanceTimersByTimeAsync(100);
    const trailing = evaluated.at(-1)!;
    expect(arpFilter(trailing)).toBe('0.6');
    expect(kickMuted(trailing)).toBe(false); // sahne henüz ölçü başını bekliyor
    await vi.advanceTimersByTimeAsync(1500);
    const final = evaluated.at(-1)!;
    expect(kickMuted(final)).toBe(true);
    expect(arpFilter(final)).toBe('0.6');
    expect(performer.getSnapshot().pending).toBe(false);
  });

  test('snapshot.live is the heard state while a quantized change waits', async () => {
    const { performer } = setup();
    await performer.play();
    expect(performer.getSnapshot().live).toBeNull();
    performer.song({ type: 'applyScene', sceneId: 'breakdown' }, 'quantized');
    expect(performer.getSnapshot().song.scene).toBe('breakdown');
    expect(performer.getSnapshot().live?.scene).not.toBe('breakdown');
    await vi.advanceTimersByTimeAsync(1500);
    expect(performer.getSnapshot().live).toBeNull();
  });

  test('a quantized change stays quantized when a knob moves right after it', async () => {
    const { performer, evaluated } = setup();
    await performer.play();
    const before = evaluated.length;
    performer.song({ type: 'applyScene', sceneId: 'breakdown' }, 'quantized');
    performer.song({ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 0.4 }, 'now');
    expect(evaluated.slice(before).some(kickMuted)).toBe(false);
    expect(performer.getSnapshot().pending).toBe(true);
    expect(arpFilter(evaluated.at(-1)!)).toBe('0.4'); // knob anında duyulur
    await vi.advanceTimersByTimeAsync(1500);
    expect(kickMuted(evaluated.at(-1)!)).toBe(true);
  });

  test('stop cancels a queued knob call so audio does not restart', async () => {
    const { performer, evaluated, backend } = setup();
    await performer.play();
    performer.song({ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 0.5 }, 'now');
    performer.song({ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 0.6 }, 'now');
    performer.stop();
    const count = evaluated.length;
    await vi.advanceTimersByTimeAsync(500);
    expect(evaluated.length).toBe(count);
    expect(backend.stop).toHaveBeenCalled();
    expect(performer.getSnapshot().playing).toBe(false);
  });

  test('stop before init resolves does not start audio', async () => {
    const { performer, evaluated, resolveInit } = setup({ initDeferred: true });
    const playing = performer.play();
    performer.stop();
    resolveInit();
    await playing;
    expect(evaluated).toEqual([]);
    expect(performer.getSnapshot().playing).toBe(false);
  });

  test('init failure resets playing and reports an error', async () => {
    const { performer } = setup({ initFails: true });
    await performer.play();
    const s = performer.getSnapshot();
    expect(s.playing).toBe(false);
    expect(s.error).toContain('samples offline');
  });

  test('changes while stopped are kept and played on the next play', async () => {
    const { performer, evaluated } = setup();
    performer.song({ type: 'toggleChannel', channelId: 'kick' }, 'quantized');
    expect(evaluated).toEqual([]);
    await performer.play();
    expect(kickMuted(evaluated.at(-1)!)).toBe(true);
  });

  test('an eval error is shown and cleared by the next successful apply', async () => {
    const { performer, backend } = setup();
    await performer.play();
    vi.mocked(backend.evaluate).mockRejectedValueOnce(new Error('bad'));
    performer.song({ type: 'setMaster', key: 'gain', value: 0.5 }, 'now');
    await vi.advanceTimersByTimeAsync(0);
    expect(performer.getSnapshot().error).toBe('bad');
    await vi.advanceTimersByTimeAsync(200);
    performer.song({ type: 'setMaster', key: 'gain', value: 0.6 }, 'now');
    await vi.advanceTimersByTimeAsync(0);
    expect(performer.getSnapshot().error).toBeNull();
  });

  test('engine results while the DJ is stopped (another player on the shared engine) leave the DJ alone', async () => {
    const { performer, backend, engine } = setup();
    vi.mocked(backend.evaluate).mockImplementation(async (code: string) => {
      if (code.includes('.boom(') || code === 'yabancı bozuk') throw new Error('ham strudel hatası');
    });
    // durmuşken kaydedilen bozuk kanal kodu henüz doğrulanmadı
    performer.song({ type: 'setTemplate', channelId: 'arp', template: 'n("{p_notes}").s("{sound}").boom()' }, 'quantized');
    await engine.apply('yabancı bozuk', 'now');
    expect(performer.getSnapshot().error).toBeNull(); // ham hata DJ ekranına düşmez
    await engine.apply('yabancı sağlam', 'now');
    // yabancı başarılı uygulama DJ'in bozuk kodunu doğrulanmış saymaz: PLAY'de yine geri alınır
    await performer.play();
    await vi.advanceTimersByTimeAsync(0);
    const snap = performer.getSnapshot();
    expect(snap.song.channels.find((c) => c.id === 'arp')?.customTemplate).toBeUndefined();
    expect(snap.error).toContain('geri');
  });

  test('a key change mutes delay until the bar so old echoes do not clash with the new key', async () => {
    const { performer, evaluated } = setup();
    await performer.play();
    performer.song({ type: 'setTranspose', semitones: 3 }, 'quantized');
    await vi.advanceTimersByTimeAsync(0);
    const during = evaluated.at(-1)!;
    expect(during).toContain('.delay(0)');
    expect(during).toContain('.transpose(-12 + 0)');
    // bekleme sırasında knob çevrilse de delay kısık kalır
    performer.song({ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 0.5 }, 'now');
    await vi.advanceTimersByTimeAsync(0);
    expect(evaluated.at(-1)!).toContain('.delay(0)');
    await vi.advanceTimersByTimeAsync(1500);
    const after = evaluated.at(-1)!;
    expect(after).toContain('.delay(0.6)');
    expect(after).toContain('.transpose(-12 + 3)');
  });

  test('lead notes go to the backend only while playing, with the chosen preset', async () => {
    const { performer, backend } = setup();
    performer.noteOn(60, 100, LEAD_PRESETS[1]);
    expect(backend.noteOn).not.toHaveBeenCalled();
    await performer.play();
    performer.noteOn(60, 100, LEAD_PRESETS[1]);
    performer.noteOff(60);
    expect(backend.noteOn).toHaveBeenCalledWith(60, 100, LEAD_PRESETS[1]);
    expect(backend.noteOff).toHaveBeenCalledWith(60);
  });

  test('lead volume and bend set before play are applied once the engine is ready', async () => {
    const { performer, backend } = setup();
    performer.setLeadVolume(0.3);
    performer.setLeadBend(0.5);
    expect(backend.setLeadVolume).not.toHaveBeenCalled();
    await performer.play();
    expect(backend.setLeadVolume).toHaveBeenLastCalledWith(0.3);
    expect(backend.setLeadBend).toHaveBeenLastCalledWith(0.5);
    performer.setLeadVolume(0.9);
    expect(backend.setLeadVolume).toHaveBeenLastCalledWith(0.9);
    expect(performer.getSnapshot().leadVolume).toBe(0.9);
  });

  test('stutter captures the heard position (scheduler lookahead removed) rounded down to its grid', async () => {
    // Planlayıcı 3.38'de, cps 0.5, 0.1 s ileri planlama → duyulan an 3.33 → 1/8 ızgarasında 3.25 (düzeltmesiz 3.375 olurdu)
    const { performer, evaluated } = setup({ cycle: 3.38 });
    await performer.play();
    performer.song({ type: 'fxOn', id: 'stutter8' }, 'now');
    expect(performer.getSnapshot().song.fx).toEqual([{ id: 'stutter8', offset: 3.25 }]);
    await vi.advanceTimersByTimeAsync(0);
    expect(evaluated.at(-1)).toContain('.ribbon(3.25, 0.125)');
  });

  test('tape stop records where it was pressed', async () => {
    const { performer } = setup({ cycle: 5.6 });
    await performer.play();
    performer.song({ type: 'fxOn', id: 'tapeStop' }, 'now');
    expect(performer.getSnapshot().song.fx[0].offset).toBeCloseTo(5.55, 5);
  });

  test('an echo throw during a pending key change stays muted until the bar', async () => {
    const { performer, evaluated } = setup();
    await performer.play();
    performer.song({ type: 'setTranspose', semitones: 3 }, 'quantized');
    await vi.advanceTimersByTimeAsync(200);
    performer.song({ type: 'fxOn', id: 'echo' }, 'now');
    await vi.advanceTimersByTimeAsync(0);
    expect(evaluated.at(-1)).not.toContain('delayfeedback(0.55)');
    await vi.advanceTimersByTimeAsync(1500);
    expect(evaluated.at(-1)).toContain('delayfeedback(0.55)');
  });

  test('switching genre while playing enters at the old tempo, then glides over 16 beats', async () => {
    const { performer, evaluated } = setup();
    await performer.play();
    performer.song({ type: 'setGenre', genreId: 'house' }, 'quantized');
    expect(performer.getSnapshot().song.bpm).toBe(124);
    await vi.advanceTimersByTimeAsync(1500); // ölçü başı
    const entry = evaluated.at(-1)!;
    expect(entry).toContain('setcpm(34.5)'); // 138/4: eski tempo
    expect(entry).toContain('a:minor');
    const cpms = () => evaluated.map((c) => Number(/setcpm\(([\d.]+)\)/.exec(c)![1]));
    await vi.advanceTimersByTimeAsync(20_000);
    const seq = cpms();
    expect(seq.at(-1)).toBe(31); // 124/4
    const glide = seq.slice(seq.indexOf(34.5));
    for (let i = 1; i < glide.length; i++) expect(glide[i]).toBeLessThanOrEqual(glide[i - 1]);
    expect(new Set(glide).size).toBeGreaterThanOrEqual(10); // yumuşak: çok adım
    expect(performer.getSnapshot().tempo).toBe(124);
  });

  test('typing a tempo during a glide stops the glide', async () => {
    const { performer, evaluated } = setup();
    await performer.play();
    performer.song({ type: 'setGenre', genreId: 'house' }, 'now');
    await vi.advanceTimersByTimeAsync(1000);
    performer.song({ type: 'setBpm', bpm: 150 }, 'now');
    await vi.advanceTimersByTimeAsync(20_000);
    expect(evaluated.at(-1)).toContain('setcpm(37.5)');
    expect(performer.getSnapshot().tempo).toBe(150);
  });

  test('glideTempo ramps to a target over the given bars; stop cancels it', async () => {
    const { performer, evaluated } = setup();
    await performer.play();
    performer.glideTempo(146, 2);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(evaluated.at(-1)).toContain('setcpm(36.5)');
    expect(performer.getSnapshot().song.bpm).toBe(146);
    performer.glideTempo(120, 4);
    await vi.advanceTimersByTimeAsync(500);
    performer.stop();
    const n = evaluated.length;
    await vi.advanceTimersByTimeAsync(20_000);
    expect(evaluated.length).toBe(n);
  });

  test('with the "now" transition the genre switch glides immediately', async () => {
    const { performer, evaluated } = setup();
    await performer.play();
    performer.setQuantize('now');
    performer.song({ type: 'setGenre', genreId: 'house' }, 'quantized');
    await vi.advanceTimersByTimeAsync(20_000);
    expect(performer.getSnapshot().tempo).toBe(124);
    expect(evaluated.at(-1)).toContain('setcpm(31)');
  });

  test('a held effect is kept across a genre switch and stops when its key is released', async () => {
    const { performer, evaluated } = setup();
    await performer.play();
    performer.setQuantize({ cycles: 4 });
    performer.song({ type: 'fxOn', id: 'stutter8' }, 'now');
    await vi.advanceTimersByTimeAsync(200);
    performer.song({ type: 'setGenre', genreId: 'house' }, 'quantized');
    expect(performer.getSnapshot().song.fx.map((f) => f.id)).toEqual(['stutter8']);
    performer.song({ type: 'fxOff', id: 'stutter8' }, 'now');
    await vi.advanceTimersByTimeAsync(200);
    expect(evaluated.at(-1)).not.toContain('.ribbon(');
  });

  test('a failed switch at the boundary does not leave the glide hanging', async () => {
    const { performer, backend } = setup();
    await performer.play();
    vi.mocked(backend.evaluate).mockRejectedValueOnce(new Error('bad'));
    performer.song({ type: 'setGenre', genreId: 'house' }, 'quantized');
    await vi.advanceTimersByTimeAsync(20_000);
    expect(performer.getSnapshot().tempo).toBe(performer.getSnapshot().song.bpm);
  });

  test('holdTempo stops a glide at the tempo that is playing now', async () => {
    const { performer, evaluated } = setup();
    await performer.play();
    performer.glideTempo(170, 8);
    await vi.advanceTimersByTimeAsync(3000);
    performer.holdTempo();
    const held = performer.getSnapshot().tempo;
    expect(held).toBeGreaterThan(138);
    expect(held).toBeLessThan(170);
    expect(performer.getSnapshot().song.bpm).toBe(Math.round(held));
    expect(evaluated.at(-1)).toContain(`setcpm(${Math.round(held) / 4})`); // sabitleme hemen uygulandı
    const n = evaluated.length;
    await vi.advanceTimersByTimeAsync(10_000);
    expect(evaluated.length).toBe(n); // kaydırma durdu: yeni adım yok
    expect(performer.getSnapshot().tempo).toBe(Math.round(held));
  });

  test('drum hits play the sample of the related channel kit, only once audio is ready', async () => {
    const { performer, backend } = setup();
    performer.hit('kick', 100);
    expect(backend.hit).not.toHaveBeenCalled();
    await performer.play();
    performer.song({ type: 'setSound', channelId: 'kick', sound: 'RolandTR808' }, 'now');
    performer.hit('kick', 100);
    performer.hit('oh', 50);
    expect(backend.hit).toHaveBeenCalledWith('RolandTR808_bd', 100);
    expect(backend.hit).toHaveBeenCalledWith('RolandTR909_oh', 50);
  });

  test('drum pad sounds are preloaded on play and when a drum kit changes (first hit is not lost)', async () => {
    const { performer, backend } = setup();
    await performer.play();
    expect(backend.preload).toHaveBeenLastCalledWith(expect.arrayContaining(['RolandTR909_cp', 'RolandTR909_sd', 'RolandTR909_rim']));
    performer.song({ type: 'setSound', channelId: 'clap', sound: 'RolandTR808' }, 'now');
    expect(backend.preload).toHaveBeenLastCalledWith(expect.arrayContaining(['RolandTR808_cp', 'RolandTR808_sd', 'RolandTR808_rim']));
  });

  test('switching genre while stopped just loads it at its own tempo', async () => {
    const { performer } = setup();
    performer.song({ type: 'setGenre', genreId: 'techno' }, 'quantized');
    expect(performer.getSnapshot().tempo).toBe(132);
  });

  test('channel code that fails at run time is rolled back and the music keeps the old code', async () => {
    const { performer, backend, evaluated } = setup();
    vi.mocked(backend.evaluate).mockImplementation(async (code: string) => {
      if (code.includes('.boom(')) throw new Error('boom is not a function');
      evaluated.push(code);
    });
    await performer.play();
    const bad = 'n("{p_notes}").s("{sound}").boom()';
    performer.song({ type: 'setTemplate', channelId: 'arp', template: bad }, 'quantized');
    await vi.advanceTimersByTimeAsync(1500);
    const snap = performer.getSnapshot();
    expect(snap.song.channels.find((c) => c.id === 'arp')?.customTemplate).toBeUndefined();
    expect(snap.error).toContain('geri');
    expect(evaluated.at(-1)).not.toContain('.boom(');
    // sonraki değişiklikler normal çalışır
    performer.song({ type: 'setMaster', key: 'gain', value: 0.5 }, 'now');
    await vi.advanceTimersByTimeAsync(200);
    expect(evaluated.at(-1)).toContain('.gain(');
  });

  test('broken channel code saved while stopped is rolled back when play starts', async () => {
    const { performer, backend, evaluated } = setup();
    vi.mocked(backend.evaluate).mockImplementation(async (code: string) => {
      if (code.includes('.boom(')) throw new Error('boom is not a function');
      evaluated.push(code);
    });
    performer.song({ type: 'setTemplate', channelId: 'arp', template: 'n("{p_notes}").s("{sound}").boom()' }, 'quantized');
    await performer.play();
    await vi.advanceTimersByTimeAsync(0);
    const snap = performer.getSnapshot();
    expect(snap.song.channels.find((c) => c.id === 'arp')?.customTemplate).toBeUndefined();
    expect(snap.error).toContain('geri');
    expect(evaluated.at(-1)).toBeDefined();
    expect(evaluated.at(-1)).not.toContain('.boom(');
  });

  test('re-applying the same broken code still rolls back to the last code that worked', async () => {
    const { performer, backend, evaluated } = setup();
    vi.mocked(backend.evaluate).mockImplementation(async (code: string) => {
      if (code.includes('.boom(')) throw new Error('boom');
      evaluated.push(code);
    });
    await performer.play();
    const good = 'n("{p_notes}").s("{sound}").room(.3)';
    performer.song({ type: 'setTemplate', channelId: 'arp', template: good }, 'now');
    await vi.advanceTimersByTimeAsync(200);
    const bad = 'n("{p_notes}").s("{sound}").boom()';
    performer.song({ type: 'setTemplate', channelId: 'arp', template: bad }, 'now');
    await vi.advanceTimersByTimeAsync(200);
    performer.song({ type: 'setTemplate', channelId: 'arp', template: bad + ' ' }, 'now');
    await vi.advanceTimersByTimeAsync(200);
    expect(performer.getSnapshot().song.channels.find((c) => c.id === 'arp')?.customTemplate).toBe(good);
    expect(evaluated.at(-1)).toContain('.room(.3)');
  });

  test('broken code never gets saved into the genre memory', async () => {
    const { performer, backend } = setup();
    vi.mocked(backend.evaluate).mockImplementation(async (code: string) => {
      if (code.includes('.boom(')) throw new Error('boom');
    });
    performer.song({ type: 'setTemplate', channelId: 'arp', template: 'n("{p_notes}").s("{sound}").boom()' }, 'quantized');
    performer.song({ type: 'setGenre', genreId: 'house' }, 'quantized');
    await performer.play();
    performer.song({ type: 'setGenre', genreId: 'trance' }, 'quantized');
    await vi.advanceTimersByTimeAsync(2000);
    const arp = performer.getSnapshot().song.channels.find((c) => c.id === 'arp')!;
    expect(arp.customTemplate).toBeUndefined();
    expect(performer.getSnapshot().song.genre).toBe('trance');
  });

  test('stop clears active effects', async () => {
    const { performer } = setup();
    await performer.play();
    performer.song({ type: 'fxOn', id: 'reverb' }, 'now');
    performer.stop();
    expect(performer.getSnapshot().song.fx).toEqual([]);
  });

  test('subscribers are notified and snapshots are stable between changes', async () => {
    const { performer } = setup();
    const cb = vi.fn();
    performer.subscribe(cb);
    const a = performer.getSnapshot();
    expect(performer.getSnapshot()).toBe(a);
    performer.song({ type: 'setTranspose', semitones: 2 }, 'quantized');
    expect(cb).toHaveBeenCalled();
    expect(performer.getSnapshot()).not.toBe(a);
    expect(performer.getSnapshot().song.transpose).toBe(2);
  });
});
