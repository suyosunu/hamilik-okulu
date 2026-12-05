import { describe, expect, test } from 'vitest';
import { songReducer } from './reducer';
import { tranceSong } from './presets/trance';
import type { SongState } from './song';

function deepFreeze<T>(o: T): T {
  Object.values(o as object).forEach((v) => v && typeof v === 'object' && deepFreeze(v));
  return Object.freeze(o);
}

const base: SongState = deepFreeze(structuredClone(tranceSong));
const ch = (s: SongState, id: string) => s.channels.find((c) => c.id === id)!;

describe('songReducer', () => {
  test('toggleChannel flips only that channel', () => {
    const next = songReducer(base, { type: 'toggleChannel', channelId: 'arp' });
    expect(ch(next, 'arp').muted).toBe(!ch(base, 'arp').muted);
    for (const c of base.channels.filter((c) => c.id !== 'arp')) {
      expect(ch(next, c.id)).toEqual(c);
    }
  });

  test('setParam applies to every listed channel', () => {
    const next = songReducer(base, { type: 'setParam', channelIds: ['kick', 'clap', 'hats'], param: 'gain', value: 0.5 });
    for (const id of ['kick', 'clap', 'hats']) expect(ch(next, id).params.gain).toBe(0.5);
  });

  test('setParam clamps to 0..1', () => {
    expect(ch(songReducer(base, { type: 'setParam', channelIds: ['arp'], param: 'gain', value: 1.7 }), 'arp').params.gain).toBe(1);
    expect(ch(songReducer(base, { type: 'setParam', channelIds: ['arp'], param: 'gain', value: -3 }), 'arp').params.gain).toBe(0);
  });

  test('setTranspose clamps to -12..12 and rounds', () => {
    expect(songReducer(base, { type: 'setTranspose', semitones: 15 }).transpose).toBe(12);
    expect(songReducer(base, { type: 'setTranspose', semitones: -20 }).transpose).toBe(-12);
    expect(songReducer(base, { type: 'setTranspose', semitones: 2.6 }).transpose).toBe(3);
  });

  test('applyScene breakdown mutes drums, unmutes pad, keeps other params', () => {
    const next = songReducer(base, { type: 'applyScene', sceneId: 'breakdown' });
    for (const id of ['kick', 'clap', 'hats']) expect(ch(next, id).muted).toBe(true);
    expect(ch(next, 'pad').muted).toBe(false);
    expect(ch(next, 'kick').params).toEqual(ch(base, 'kick').params);
  });

  test('applyScene merges params without dropping unspecified ones', () => {
    const next = songReducer(base, { type: 'applyScene', sceneId: 'intro' });
    expect(ch(next, 'arp').params.filter).toBe(0.3);
    expect(ch(next, 'arp').params.delay).toBe(ch(base, 'arp').params.delay);
  });

  test('applyScene remembers the current scene; setGenre clears it', () => {
    const next = songReducer(base, { type: 'applyScene', sceneId: 'breakdown' });
    expect(next.scene).toBe('breakdown');
    expect(songReducer(next, { type: 'setGenre', genreId: 'house' }).scene).toBeUndefined();
  });

  test('unknown scene returns the same state reference', () => {
    expect(songReducer(base, { type: 'applyScene', sceneId: 'nope' })).toBe(base);
  });

  test('setMaster clamps and setBpm updates', () => {
    expect(songReducer(base, { type: 'setMaster', key: 'filter', value: 2 }).master.filter).toBe(1);
    expect(songReducer(base, { type: 'setBpm', bpm: 140 }).bpm).toBe(140);
  });

  test('setBpm clamps to 60..200 and ignores non-numbers', () => {
    expect(songReducer(base, { type: 'setBpm', bpm: 13 }).bpm).toBe(60);
    expect(songReducer(base, { type: 'setBpm', bpm: 999 }).bpm).toBe(200);
    expect(songReducer(base, { type: 'setBpm', bpm: Number.NaN })).toBe(base);
  });
});

describe('setSound', () => {
  test('applies a listed sound', () => {
    const next = songReducer(base, { type: 'setSound', channelId: 'arp', sound: 'square' });
    expect(ch(next, 'arp').sound).toBe('square');
  });
  test('ignores a sound that is not in the channel options', () => {
    expect(songReducer(base, { type: 'setSound', channelId: 'arp', sound: 'RolandTR808' })).toBe(base);
    expect(songReducer(base, { type: 'setSound', channelId: 'nope', sound: 'square' })).toBe(base);
  });
});

describe('fx', () => {
  test('fxOn keeps every held key in press order (the chain uses the last one per group)', () => {
    let s = songReducer(base, { type: 'fxOn', id: 'stutter8', offset: 1 });
    s = songReducer(s, { type: 'fxOn', id: 'lowpass' });
    s = songReducer(s, { type: 'fxOn', id: 'stutter16', offset: 2 });
    expect(s.fx).toEqual([{ id: 'stutter8', offset: 1 }, { id: 'lowpass' }, { id: 'stutter16', offset: 2 }]);
    // aynı tuşa tekrar basmak yinelenmez, en sona taşınır
    s = songReducer(s, { type: 'fxOn', id: 'stutter8', offset: 3 });
    expect(s.fx.map((f) => f.id)).toEqual(['lowpass', 'stutter16', 'stutter8']);
  });
  test('fxOff removes only that effect; fxClear removes all', () => {
    let s = songReducer(base, { type: 'fxOn', id: 'echo' });
    s = songReducer(s, { type: 'fxOn', id: 'reverb' });
    expect(songReducer(s, { type: 'fxOff', id: 'echo' }).fx).toEqual([{ id: 'reverb' }]);
    expect(songReducer(s, { type: 'fxClear' }).fx).toEqual([]);
  });
  test('fxOff for an inactive effect returns the same state', () => {
    expect(songReducer(base, { type: 'fxOff', id: 'echo' })).toBe(base);
  });
});

describe('setMuted', () => {
  test('sets the muted state directly', () => {
    expect(ch(songReducer(base, { type: 'setMuted', channelId: 'clap', muted: false }), 'clap').muted).toBe(false);
    expect(ch(songReducer(base, { type: 'setMuted', channelId: 'arp', muted: true }), 'arp').muted).toBe(true);
  });
  test('no change returns the same state', () => {
    expect(songReducer(base, { type: 'setMuted', channelId: 'arp', muted: false })).toBe(base);
  });
});

describe('setParam guards', () => {
  test('a parameter the channel does not have is ignored (no dead sliders)', () => {
    const next = songReducer(base, { type: 'setParam', channelIds: ['kick'], param: 'delay', value: 0.5 });
    expect(ch(next, 'kick').params).not.toHaveProperty('delay');
  });
});
