import { describe, expect, test } from 'vitest';
import { tranceSong } from '../presets/trance';
import { AssistantOutput, sanitizeAssistantOutput, songSummary, toCommandActions } from './schema';

describe('assistant output schema', () => {
  test('accepts a reply with allowed actions', () => {
    const out = AssistantOutput.parse({
      reply: 'Daha karanlık yaptım.',
      actions: [
        { type: 'setParam', channelIds: ['arp'], param: 'filter', value: 0.3 },
        { type: 'setSound', channelId: 'pad', sound: 'triangle' },
        { type: 'applyScene', sceneId: 'breakdown' },
      ],
    });
    expect(out.actions).toHaveLength(3);
  });
  test('rejects unknown action types and out-of-range values', () => {
    expect(() => AssistantOutput.parse({ reply: '', actions: [{ type: 'runCode', code: 'x' }] })).toThrow();
    expect(() => AssistantOutput.parse({ reply: '', actions: [{ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 3 }] })).toThrow();
  });
  test('maps actions to command actions with the right timing', () => {
    const acts = toCommandActions([
      { type: 'setMuted', channelId: 'arp', muted: true },
      { type: 'setBpm', bpm: 132 },
    ]);
    expect(acts).toEqual([
      { kind: 'song', action: { type: 'setMuted', channelId: 'arp', muted: true }, when: 'quantized' },
      { kind: 'song', action: { type: 'setBpm', bpm: 132 }, when: 'now' },
    ]);
  });
});

describe('songSummary', () => {
  test('lists channels with sound options and params, but no code templates', () => {
    const s = songSummary(tranceSong);
    expect(s).toContain('arp');
    expect(s).toContain('square');
    expect(s).toContain('RolandTR808');
    expect(s).toContain('filter');
    expect(s).not.toContain('acidenv');
  });
});

describe('sanitizeAssistantOutput', () => {
  test('keeps valid actions, clamps numbers and drops only the broken ones', () => {
    const out = sanitizeAssistantOutput({
      reply: 'Tamam',
      actions: [
        { type: 'setBpm', bpm: 210 },
        { type: 'setParam', channelIds: ['arp'], param: 'filter', value: 1.4 },
        { type: 'setMuted', channelId: 'bass', muted: true },
        { type: 'runCode', code: 'x' },
        { type: 'setTranspose', semitones: 2.6 },
      ],
    });
    expect(out.actions).toEqual([
      { type: 'setBpm', bpm: 200 },
      { type: 'setParam', channelIds: ['arp'], param: 'filter', value: 1 },
      { type: 'setTranspose', semitones: 3 },
    ]);
    expect(out.dropped).toBe(2);
    expect(out.reply).toBe('Tamam');
  });
  test('garbage becomes an empty, safe answer', () => {
    expect(sanitizeAssistantOutput(null)).toEqual({ reply: '', actions: [], dropped: 0 });
    expect(sanitizeAssistantOutput({ reply: 5, actions: 'x' })).toEqual({ reply: '', actions: [], dropped: 0 });
  });
});

describe('setGenre from the assistant', () => {
  test('is an allowed, quantized action', () => {
    const out = sanitizeAssistantOutput({ reply: '', actions: [{ type: 'setGenre', genreId: 'techno' }, { type: 'setGenre', genreId: 'polka' }] });
    expect(out.actions).toEqual([{ type: 'setGenre', genreId: 'techno' }]);
    expect(toCommandActions(out.actions)[0]).toMatchObject({ when: 'quantized' });
  });
  test('the summary names the genre, key and slot names', () => {
    const s = songSummary(tranceSong);
    expect(s).toContain('trance');
    expect(s).toContain('Sol minör');
  });
});

describe('assistant prompt and summary (review)', () => {
  test('the system prompt is not trance-only and puts genre switches first', async () => {
    const { ASSISTANT_SYSTEM } = await import('./schema');
    expect(ASSISTANT_SYSTEM).not.toContain('bir trance parçasını');
    expect(ASSISTANT_SYSTEM).toContain('setGenre');
    expect(ASSISTANT_SYSTEM).toMatch(/setGenre[^.]*önce|önce[^.]*setGenre/);
  });
  test('the summary tolerates an older song shape without aliases', () => {
    const old = { ...tranceSong, channels: tranceSong.channels.map(({ aliases: _a, ...c }) => c) } as unknown as typeof tranceSong;
    expect(() => songSummary(old)).not.toThrow();
  });
});

describe('setPattern from the assistant', () => {
  test('is allowed with a known field; the summary lists pattern fields', () => {
    const out = sanitizeAssistantOutput({ reply: '', actions: [{ type: 'setPattern', channelId: 'arp', name: 'chords', value: '<0 3 5 4>*2' }, { type: 'setPattern', channelId: 'arp', name: 'drums', value: 'x' }] });
    expect(out.actions).toHaveLength(1);
    expect(toCommandActions(out.actions)[0]).toMatchObject({ when: 'quantized' });
    expect(songSummary(tranceSong)).toContain('<7 _ _ 6 5 _ _ 6>*2');
  });
});
