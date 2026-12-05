import { describe, expect, test } from 'vitest';
import { followKeyboardChannel, learn, loadMapping, resolveAction, saveMapping, tonicTranspose, type Mapping } from './mapping';
import type { MidiMsg } from './midi';

const KEYS = 0;
const mapping: Mapping = [
  { control: { type: 'note', channel: 9, number: 36 }, target: { t: 'toggleChannel', channelId: 'arp' } },
  { control: { type: 'cc', channel: 0, number: 74 }, target: { t: 'param', channelIds: ['arp'], param: 'filter' } },
  { control: { type: 'note', channel: 9, number: 44 }, target: { t: 'scene', sceneId: 'drop' } },
];
const msg = (type: MidiMsg['type'], channel: number, number: number, value: number): MidiMsg => ({ type, channel, number, value });

describe('resolveAction', () => {
  test('pad note on toggles a channel, quantized', () => {
    expect(resolveAction(msg('noteon', 9, 36, 100), mapping, 'transpose', KEYS)).toEqual({
      kind: 'song', action: { type: 'toggleChannel', channelId: 'arp' }, when: 'quantized',
    });
  });
  test('pad note off does nothing', () => {
    expect(resolveAction(msg('noteoff', 9, 36, 0), mapping, 'transpose', KEYS)).toBeNull();
  });
  test('cc sets a normalized param immediately', () => {
    expect(resolveAction(msg('cc', 0, 74, 64), mapping, 'transpose', KEYS)).toEqual({
      kind: 'song', action: { type: 'setParam', channelIds: ['arp'], param: 'filter', value: 64 / 127 }, when: 'now',
    });
  });
  test('scene pad applies the scene, quantized', () => {
    expect(resolveAction(msg('noteon', 9, 44, 90), mapping, 'lead', KEYS)).toEqual({
      kind: 'song', action: { type: 'applyScene', sceneId: 'drop' }, when: 'quantized',
    });
  });
  test('keyboard in transpose mode: the key name becomes the new tonic (G = original)', () => {
    expect(resolveAction(msg('noteon', KEYS, 67, 80), mapping, 'transpose', KEYS)).toEqual({
      kind: 'song', action: { type: 'setTranspose', semitones: 0 }, when: 'quantized', sourceNote: 67,
    });
    expect(resolveAction(msg('noteon', KEYS, 55, 80), mapping, 'transpose', KEYS)).toMatchObject({ action: { semitones: 0 } });
    expect(resolveAction(msg('noteon', KEYS, 70, 80), mapping, 'transpose', KEYS)).toMatchObject({ action: { semitones: 3 } });
  });
  test('keyboard transpose picks the nearest octave (-5..+6), same result in every octave', () => {
    const t = (n: number) => (resolveAction(msg('noteon', KEYS, n, 80), mapping, 'transpose', KEYS) as { action: { semitones: number } }).action.semitones;
    expect(t(62)).toBe(-5); // Re
    expect(t(50)).toBe(-5); // Re, bir oktav aşağı
    expect(t(60)).toBe(5); // Do
    expect(t(61)).toBe(6); // Do#
    expect(t(96)).toBe(5);
    expect(t(36)).toBe(5);
  });
  test('keyboard in lead mode plays a note and releases it on key up', () => {
    expect(resolveAction(msg('noteon', KEYS, 72, 90), mapping, 'lead', KEYS)).toEqual({ kind: 'lead', midi: 72, velocity: 90 });
    expect(resolveAction(msg('noteoff', KEYS, 72, 0), mapping, 'lead', KEYS)).toEqual({ kind: 'leadOff', midi: 72 });
  });
  test('key up in transpose mode does nothing', () => {
    expect(resolveAction(msg('noteoff', KEYS, 72, 0), mapping, 'transpose', KEYS)).toBeNull();
  });
  test('mapped controls win over the keyboard channel', () => {
    const m: Mapping = [{ control: { type: 'note', channel: KEYS, number: 72 }, target: { t: 'transport' } }];
    expect(resolveAction(msg('noteon', KEYS, 72, 90), m, 'lead', KEYS)).toEqual({ kind: 'transport', op: 'toggle' });
  });
  test('unmapped message returns null', () => {
    expect(resolveAction(msg('cc', 3, 1, 1), mapping, 'transpose', KEYS)).toBeNull();
  });
});

describe('learn', () => {
  test('binds a control to a target, replacing old bindings of that control and target', () => {
    const next = learn(mapping, { type: 'cc', channel: 0, number: 74 }, { t: 'master', key: 'filter' });
    expect(next).toHaveLength(mapping.length);
    expect(next.find((e) => e.control.number === 74)!.target).toEqual({ t: 'master', key: 'filter' });

    const moved = learn(mapping, { type: 'cc', channel: 0, number: 20 }, { t: 'param', channelIds: ['arp'], param: 'filter' });
    expect(moved).toHaveLength(mapping.length);
    expect(moved.some((e) => e.control.number === 74)).toBe(false);
  });
});

describe('persistence', () => {
  const store = () => {
    const data: Record<string, string> = {};
    return {
      getItem: (k: string) => data[k] ?? null,
      setItem: (k: string, v: string) => { data[k] = v; },
    } as unknown as Storage;
  };
  test('save then load round-trips', () => {
    const s = store();
    saveMapping(s, mapping);
    expect(loadMapping(s, [])).toEqual(mapping);
  });
  test('corrupt JSON falls back', () => {
    const s = store();
    s.setItem('musicai.midiMapping.v1', '{nope');
    expect(loadMapping(s, mapping)).toBe(mapping);
  });
});

describe('MiniLab 3 default mapping (measured on the device)', () => {
  test('pads 36–43 toggle channels, key mode and transport; pads 44–49 drums; 50–51 tempo', async () => {
    const { MINILAB3_DEFAULT, MINILAB3_KEYS_CHANNEL } = await import('./minilab3');
    const hit = (n: number) => resolveAction(msg('noteon', 9, n, 100), MINILAB3_DEFAULT, 'transpose', MINILAB3_KEYS_CHANNEL);
    expect(hit(36)).toMatchObject({ action: { type: 'toggleChannel', channelId: 'arp' } });
    expect(hit(41)).toMatchObject({ action: { type: 'toggleChannel', channelId: 'noise' } });
    expect(hit(42)).toEqual({ kind: 'keyMode', op: 'toggle' });
    expect(hit(43)).toEqual({ kind: 'transport', op: 'toggle' });
    expect(hit(44)).toEqual({ kind: 'drumHit', pad: 'kick', velocity: 100 });
    expect(hit(49)).toEqual({ kind: 'drumHit', pad: 'rim', velocity: 100 });
    expect(hit(43)).toEqual({ kind: 'transport', op: 'toggle' }); // kanal bankında Pad 8 hâlâ play/stop
    expect(hit(50)).toEqual({ kind: 'tempoGlide', delta: -4, bars: 8 }); // sahne bankında Pad 7: tempo -4
    expect(hit(51)).toEqual({ kind: 'tempoGlide', delta: 4, bars: 8 }); // sahne bankında Pad 8: tempo +4
  });
});

describe('lead strips', () => {
  const strips: Mapping = [
    { control: { type: 'cc', channel: 0, number: 1 }, target: { t: 'leadVolume' } },
    { control: { type: 'pitchbend', channel: 0, number: 0 }, target: { t: 'leadBend' } },
  ];
  test('mod strip sets lead volume 0..1', () => {
    expect(resolveAction(msg('cc', 0, 1, 127), strips, 'lead', KEYS)).toEqual({ kind: 'leadVolume', value: 1 });
  });
  test('pitch bend strip maps to -1..+1 around the centre', () => {
    expect(resolveAction(msg('pitchbend', 0, 0, 8192), strips, 'lead', KEYS)).toEqual({ kind: 'leadBend', value: 0 });
    expect(resolveAction(msg('pitchbend', 0, 0, 0), strips, 'lead', KEYS)).toEqual({ kind: 'leadBend', value: -1 });
    expect((resolveAction(msg('pitchbend', 0, 0, 16383), strips, 'lead', KEYS) as { value: number }).value).toBeCloseTo(1, 3);
  });
  test('MiniLab default mapping includes both strips', async () => {
    const { MINILAB3_DEFAULT } = await import('./minilab3');
    expect(resolveAction(msg('cc', 0, 1, 64), MINILAB3_DEFAULT, 'transpose', KEYS)).toMatchObject({ kind: 'leadVolume' });
    expect(resolveAction(msg('pitchbend', 0, 0, 100), MINILAB3_DEFAULT, 'transpose', KEYS)).toMatchObject({ kind: 'leadBend' });
  });
});

describe('review fixes', () => {
  const store = (saved: unknown) => {
    const data: Record<string, string> = { 'musicai.midiMapping.v1': JSON.stringify(saved) };
    return { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; } } as unknown as Storage;
  };

  test('an old saved mapping gains new default controls it does not already use', () => {
    const custom = { control: { type: 'cc' as const, channel: 0, number: 74 }, target: { t: 'master' as const, key: 'filter' as const } };
    const defaults: Mapping = [
      { control: { type: 'cc', channel: 0, number: 74 }, target: { t: 'param', channelIds: ['arp'], param: 'filter' } },
      { control: { type: 'cc', channel: 0, number: 1 }, target: { t: 'leadVolume' } },
    ];
    const loaded = loadMapping(store([custom]), defaults);
    expect(loaded).toContainEqual(custom); // kullanıcının eşlemesi korunur
    expect(loaded).toContainEqual(defaults[1]); // yeni şerit eklenir
    expect(loaded.filter((e) => e.control.number === 74)).toHaveLength(1); // çakışan varsayılan eklenmez
  });

  test('pitch bend learned onto a continuous target is scaled over its 14-bit range', () => {
    const m: Mapping = [{ control: { type: 'pitchbend', channel: 0, number: 0 }, target: { t: 'master', key: 'filter' } }];
    expect(resolveAction(msg('pitchbend', 0, 0, 16383), m, 'lead', KEYS)).toMatchObject({ action: { value: 1 } });
    expect((resolveAction(msg('pitchbend', 0, 0, 8192), m, 'lead', KEYS) as { action: { value: number } }).action.value).toBeCloseTo(0.5, 2);
  });

  test('pitch bend never fires trigger targets and cannot be learned onto them', () => {
    const m: Mapping = [{ control: { type: 'pitchbend', channel: 0, number: 0 }, target: { t: 'transport' } }];
    expect(resolveAction(msg('pitchbend', 0, 0, 16383), m, 'lead', KEYS)).toBeNull();
    const pb = { type: 'pitchbend' as const, channel: 0, number: 0 };
    expect(learn([], pb, { t: 'transport' })).toEqual([]);
    expect(learn([], pb, { t: 'scene', sceneId: 'drop' })).toEqual([]);
    expect(learn([], pb, { t: 'leadVolume' })).toHaveLength(1);
  });

  test('a CC learned onto lead bend maps 0..127 to -1..+1', () => {
    const m: Mapping = [{ control: { type: 'cc', channel: 0, number: 20 }, target: { t: 'leadBend' } }];
    expect(resolveAction(msg('cc', 0, 20, 0), m, 'lead', KEYS)).toEqual({ kind: 'leadBend', value: -1 });
    expect(resolveAction(msg('cc', 0, 20, 127), m, 'lead', KEYS)).toEqual({ kind: 'leadBend', value: 1 });
  });
});

describe('fx key mode', () => {
  test('white keys switch effects on and off', () => {
    expect(resolveAction(msg('noteon', KEYS, 48, 100), [], 'fx', KEYS)).toEqual({
      kind: 'song', action: { type: 'fxOn', id: 'stutter4' }, when: 'now',
    });
    expect(resolveAction(msg('noteoff', KEYS, 48, 0), [], 'fx', KEYS)).toEqual({
      kind: 'song', action: { type: 'fxOff', id: 'stutter4' }, when: 'now',
    });
  });
  test('keys without an effect do nothing', () => {
    expect(resolveAction(msg('noteon', KEYS, 49, 100), [], 'fx', KEYS)).toBeNull();
    expect(resolveAction(msg('noteon', KEYS, 72, 100), [], 'fx', KEYS)).toBeNull();
  });
});

describe('transpose keys follow the genre root', () => {
  test('in La minör (root 9) the La key keeps the key, Do goes up 3', () => {
    expect(tonicTranspose(69, 9)).toBe(0);
    expect(tonicTranspose(60, 9)).toBe(3);
    expect(tonicTranspose(62, 5)).toBe(-3); // Fa minörde Re → -3
  });
  test('resolveAction passes the root through', () => {
    expect(resolveAction(msg('noteon', KEYS, 69, 90), [], 'transpose', KEYS, 9)).toMatchObject({ action: { semitones: 0 } });
  });
});

describe('tempo pad', () => {
  test('MiniLab pad 8 of the scene bank nudges the tempo up by 4 over 8 bars', async () => {
    const { MINILAB3_DEFAULT } = await import('./minilab3');
    expect(resolveAction(msg('noteon', 9, 51, 100), MINILAB3_DEFAULT, 'transpose', KEYS)).toEqual({ kind: 'tempoGlide', delta: 4, bars: 8 });
  });
  test('pitch bend can not be learned onto the tempo pad', () => {
    expect(learn([], { type: 'pitchbend', channel: 0, number: 0 }, { t: 'tempoUp' })).toEqual([]);
  });
});

describe('tempo down pad', () => {
  test('pitch bend can not be learned onto it', () => {
    expect(learn([], { type: 'pitchbend', channel: 0, number: 0 }, { t: 'tempoDown' })).toEqual([]);
  });
});

describe('drum pads and scene key mode', () => {
  test('bank B pads play drums with their velocity; releasing does nothing', async () => {
    const { MINILAB3_DEFAULT } = await import('./minilab3');
    const ids = [44, 45, 46, 47, 48, 49].map((n) => (resolveAction(msg('noteon', 9, n, 64), MINILAB3_DEFAULT, 'transpose', KEYS) as { pad: string }).pad);
    expect(ids).toEqual(['kick', 'clap', 'snare', 'hh', 'oh', 'rim']);
    expect(resolveAction(msg('noteon', 9, 44, 30), MINILAB3_DEFAULT, 'transpose', KEYS)).toMatchObject({ velocity: 30 });
    expect(resolveAction(msg('noteoff', 9, 44, 0), MINILAB3_DEFAULT, 'transpose', KEYS)).toBeNull();
  });
  test('pitch bend can not be learned onto a drum pad', () => {
    expect(learn([], { type: 'pitchbend', channel: 0, number: 0 }, { t: 'drum', pad: 'kick' })).toEqual([]);
  });
  test('scene key mode: white keys Do3..Sol3 pick the five scenes (quantized)', () => {
    const scene = (n: number) => resolveAction(msg('noteon', KEYS, n, 90), [], 'scene', KEYS);
    expect(scene(48)).toEqual({ kind: 'song', action: { type: 'applyScene', sceneId: 'intro' }, when: 'quantized' });
    expect([50, 52, 53, 55].map((n) => (scene(n) as { action: { sceneId: string } }).action.sceneId)).toEqual(['breakdown', 'buildup', 'drop', 'outro']);
    expect(scene(49)).toBeNull();
    expect(resolveAction(msg('noteoff', KEYS, 48, 0), [], 'scene', KEYS)).toBeNull();
  });
});

describe('mapping migration (old defaults are upgraded, user changes are kept)', () => {
  test('saved old-default scene pads become drum pads; a user-learned pad stays', async () => {
    const { MINILAB3_DEFAULT, MINILAB3_LEGACY } = await import('./minilab3');
    const saved: Mapping = [
      { control: { type: 'note', channel: 9, number: 44 }, target: { t: 'scene', sceneId: 'intro' } }, // eski varsayılan
      { control: { type: 'note', channel: 9, number: 45 }, target: { t: 'toggleChannel', channelId: 'arp' } }, // kullanıcı öğretmiş
    ];
    const data: Record<string, string> = { 'musicai.midiMapping.v1': JSON.stringify(saved) };
    const storage = { getItem: (k: string) => data[k] ?? null, setItem: () => {} } as unknown as Storage;
    const m = loadMapping(storage, MINILAB3_DEFAULT, MINILAB3_LEGACY);
    const t = (n: number) => m.find((e) => e.control.type === 'note' && e.control.number === n)?.target;
    expect(t(44)).toEqual({ t: 'drum', pad: 'kick' });
    expect(t(45)).toEqual({ t: 'toggleChannel', channelId: 'arp' });
  });
});

describe('keyboard on another MIDI channel', () => {
  test('notes, mod strip and pitch bend from any non-pad channel count as the keyboard', () => {
    expect(followKeyboardChannel(msg('noteon', 6, 60, 90), [], 9, KEYS)).toEqual(msg('noteon', KEYS, 60, 90));
    expect(followKeyboardChannel(msg('pitchbend', 6, 0, 8192), [], 9, KEYS).channel).toBe(KEYS);
    expect(followKeyboardChannel(msg('cc', 6, 1, 70), [], 9, KEYS).channel).toBe(KEYS);
  });
  test('pad channel and explicitly learned controls stay as they are', () => {
    expect(followKeyboardChannel(msg('noteon', 9, 44, 90), [], 9, KEYS).channel).toBe(9);
    const learned: Mapping = [{ control: { type: 'note', channel: 6, number: 60 }, target: { t: 'transport' } }];
    expect(followKeyboardChannel(msg('noteon', 6, 60, 90), learned, 9, KEYS).channel).toBe(6);
  });
});
