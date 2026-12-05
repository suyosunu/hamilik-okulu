import { describe, expect, test } from 'vitest';
import { songReducer } from '../core/reducer';
import { tranceSong } from '../core/presets/trance';
import {
  buildRemoteState,
  canApplyGenre,
  targetGenre,
  HostMessageSchema,
  parseMessage,
  pendingOf,
  quantizeId,
  RemoteMessageSchema,
  toCommand,
  whenOf,
  type RemoteAction,
} from './protocol';

const song = tranceSong;
const LEADS = ['trance', 'pluck'];
const msg = (action: unknown) => JSON.stringify({ type: 'action', action });

describe('RemoteMessageSchema', () => {
  test('accepts whitelisted actions', () => {
    expect(parseMessage(RemoteMessageSchema, msg({ type: 'applyScene', sceneId: 'drop' }))).not.toBeNull();
    expect(parseMessage(RemoteMessageSchema, msg({ type: 'setQuantize', value: 'cycles4' }))).not.toBeNull();
  });

  test('rejects out-of-range, unknown and malformed messages', () => {
    expect(parseMessage(RemoteMessageSchema, msg({ type: 'setBpm', bpm: 250 }))).toBeNull();
    expect(parseMessage(RemoteMessageSchema, msg({ type: 'setParam', channelId: 'arp', param: 'gain', value: 1.5 }))).toBeNull();
    expect(parseMessage(RemoteMessageSchema, msg({ type: 'toggleChannel', channelId: 'arp' }))).toBeNull();
    expect(parseMessage(RemoteMessageSchema, msg({ type: 'transport', op: 'stop' }))).toBeNull();
    expect(parseMessage(RemoteMessageSchema, '{not json')).toBeNull();
  });

  test('host enable requires a 64-char hex key', () => {
    expect(parseMessage(HostMessageSchema, JSON.stringify({ type: 'enable', key: 'a'.repeat(64) }))).not.toBeNull();
    expect(parseMessage(HostMessageSchema, JSON.stringify({ type: 'enable', key: 'short' }))).toBeNull();
  });
});

describe('toCommand', () => {
  const cmd = (a: RemoteAction) => toCommand(a, song, LEADS);

  test('scene, genre, sound and transpose are quantized', () => {
    for (const a of [
      { type: 'applyScene', sceneId: 'drop' },
      { type: 'setGenre', genreId: 'house' },
      { type: 'setSound', channelId: 'kick', sound: 'RolandTR808' },
      { type: 'setTranspose', semitones: 2 },
    ] as RemoteAction[]) {
      expect(cmd(a)).toEqual({ kind: 'dispatch', action: { kind: 'song', action: a, when: 'quantized' } });
    }
  });

  test('param and bpm apply now', () => {
    expect(cmd({ type: 'setParam', channelId: 'arp', param: 'filter', value: 0.3 })).toEqual({
      kind: 'dispatch',
      action: { kind: 'song', action: { type: 'setParam', channelIds: ['arp'], param: 'filter', value: 0.3 }, when: 'now' },
    });
    expect(cmd({ type: 'setBpm', bpm: 128 })).toMatchObject({ action: { when: 'now' } });
  });

  test('quantize and lead preset', () => {
    expect(cmd({ type: 'setQuantize', value: 'cycles4' })).toEqual({ kind: 'quantize', value: { cycles: 4 } });
    expect(cmd({ type: 'setLeadPreset', id: 'pluck' })).toEqual({ kind: 'leadPreset', id: 'pluck' });
  });

  test('channel on/off is quantized like the MiniLab pads', () => {
    const a: RemoteAction = { type: 'setMuted', channelId: 'kick', muted: true };
    expect(cmd(a)).toEqual({ kind: 'dispatch', action: { kind: 'song', action: a, when: 'quantized' } });
    expect(cmd({ type: 'setMuted', channelId: 'bongo', muted: true })).toBeNull();
  });

  test('patterns: only the help examples and the genre original can be chosen', () => {
    const ok: RemoteAction = { type: 'setPattern', channelId: 'kick', name: 'rhythm', value: 'bd ~ [~ bd] ~' };
    expect(cmd(ok)).toEqual({ kind: 'dispatch', action: { kind: 'song', action: ok, when: 'quantized' } });
    const original = song.channels.find((c) => c.id === 'kick')!.patterns.rhythm;
    expect(cmd({ type: 'setPattern', channelId: 'kick', name: 'rhythm', value: original })).not.toBeNull();
    expect(cmd({ type: 'setPattern', channelId: 'kick', name: 'rhythm', value: 'bd*3 ~' })).toBeNull(); // serbest desen
    expect(cmd({ type: 'setPattern', channelId: 'kick', name: 'notes', value: 'bd*4' })).toBeNull(); // kanalda olmayan alan
  });

  test('ids that do not exist in the current song are rejected', () => {
    expect(cmd({ type: 'applyScene', sceneId: 'nope' })).toBeNull();
    expect(cmd({ type: 'setGenre', genreId: 'polka' })).toBeNull();
    expect(cmd({ type: 'setSound', channelId: 'kick', sound: 'sawtooth' })).toBeNull();
    expect(cmd({ type: 'setSound', channelId: 'bongo', sound: 'RolandTR808' })).toBeNull();
    expect(cmd({ type: 'setParam', channelId: 'kick', param: 'delay', value: 0.5 })).toBeNull();
    expect(cmd({ type: 'setLeadPreset', id: 'kazoo' })).toBeNull();
  });
});

describe('pendingOf', () => {
  test('nothing waits without a heard state', () => {
    expect(pendingOf(song, null)).toEqual([]);
  });

  test('genre change hides other details', () => {
    const target = songReducer(song, { type: 'setGenre', genreId: 'techno' });
    expect(pendingOf(target, song)).toEqual([{ kind: 'genre', id: 'techno', label: 'Sırada: Techno' }]);
  });

  test('scene, transpose and sound changes', () => {
    let target = songReducer(song, { type: 'applyScene', sceneId: 'breakdown' });
    target = songReducer(target, { type: 'setTranspose', semitones: 2 });
    target = songReducer(target, { type: 'setSound', channelId: 'kick', sound: 'RolandTR808' });
    const p = pendingOf(target, song);
    expect(p.find((x) => x.kind === 'scene')).toMatchObject({ id: 'breakdown' });
    expect(p.find((x) => x.kind === 'transpose')?.label).toBe('Ton +2');
    expect(p.find((x) => x.kind === 'sound')).toMatchObject({ channelId: 'kick', id: 'RolandTR808' });
  });
});

describe('buildRemoteState', () => {
  test('shows the heard scene and the target channels', () => {
    const heard = songReducer(song, { type: 'applyScene', sceneId: 'intro' });
    const target = songReducer(heard, { type: 'applyScene', sceneId: 'drop' });
    const s = buildRemoteState({ song: target, live: heard, playing: true, tempo: 137.5, quantize: 'nextCycle', leadPresetId: 'trance' });
    expect(s.sceneId).toBe('intro');
    expect(s.pending[0]).toMatchObject({ kind: 'scene', id: 'drop' });
    expect(s.quantize).toBe('nextCycle');
    expect(s.tempo).toBe(137.5);
    expect(s.channels).toHaveLength(6);
    expect(s.keyLabel).toMatch(/minör/);
  });

  test('while a genre change waits, the heard genre is reported', () => {
    const target = songReducer(song, { type: 'setGenre', genreId: 'house' });
    const s = buildRemoteState({ song: target, live: song, playing: true, tempo: 138, quantize: 'nextCycle', leadPresetId: 'trance' });
    expect(s.genreId).toBe(song.genre);
    expect(s.sceneId).toBeNull();
  });
});

describe('genre apply', () => {
  test('needs a selection different from the target genre', () => {
    expect(canApplyGenre(null, 'trance')).toBe(false);
    expect(canApplyGenre('trance', 'trance')).toBe(false);
    expect(canApplyGenre('house', 'trance')).toBe(true);
  });

  test('the target is the waiting genre, else the heard one', () => {
    expect(targetGenre({ genreId: 'trance', pending: [] })).toBe('trance');
    expect(targetGenre({ genreId: 'trance', pending: [{ kind: 'genre', id: 'house', label: '' }] })).toBe('house');
  });

  test('a waiting mute shows the heard state and a pending label', () => {
    const kickWasMuted = song.channels.find((c) => c.id === 'kick')!.muted;
    const target = songReducer(song, { type: 'setMuted', channelId: 'kick', muted: !kickWasMuted });
    const s = buildRemoteState({ song: target, live: song, playing: true, tempo: 138, quantize: 'nextCycle', leadPresetId: 'trance' });
    const kick = s.channels.find((c) => c.id === 'kick')!;
    expect(kick.muted).toBe(!kickWasMuted);
    expect(kick.heardMuted).toBe(kickWasMuted);
    expect(s.pending.find((p) => p.kind === 'mute')).toMatchObject({ channelId: 'kick' });
  });

  test('a waiting pattern keeps the heard pattern and shows a pending label', () => {
    const target = songReducer(song, { type: 'setPattern', channelId: 'kick', name: 'rhythm', value: 'bd ~ [~ bd] ~' });
    const s = buildRemoteState({ song: target, live: song, playing: true, tempo: 138, quantize: 'nextCycle', leadPresetId: 'trance' });
    const kick = s.channels.find((c) => c.id === 'kick')!;
    expect(kick.patterns.rhythm).toBe('bd ~ [~ bd] ~');
    expect(kick.heardPatterns.rhythm).toBe(song.channels.find((c) => c.id === 'kick')!.patterns.rhythm);
    expect(kick.defaultPatterns.rhythm).toBe(kick.heardPatterns.rhythm);
    expect(s.pending.find((p) => p.kind === 'pattern')).toMatchObject({ channelId: 'kick', id: 'rhythm' });
  });

  test('a waiting sound keeps the heard sound separately', () => {
    const target = songReducer(song, { type: 'setSound', channelId: 'kick', sound: 'RolandTR808' });
    const s = buildRemoteState({ song: target, live: song, playing: true, tempo: 138, quantize: 'nextCycle', leadPresetId: 'trance' });
    const kick = s.channels.find((c) => c.id === 'kick')!;
    expect(kick.sound).toBe('RolandTR808');
    expect(kick.heardSound).toBe(song.channels.find((c) => c.id === 'kick')!.sound);
  });
});

describe('quantize ids', () => {
  test('round trip', () => {
    expect(quantizeId(whenOf('cycles4'))).toBe('cycles4');
    expect(quantizeId('now')).toBe('now');
    expect(quantizeId({ cycles: 2 })).toBeNull();
  });
});
