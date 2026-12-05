import { describe, expect, test } from 'vitest';
import { generate } from './codegen';
import { allowedPlaceholders, checkTemplate, validatePattern } from './patterns';
import { GENRES, genreById } from './presets/genres';
import { songReducer } from './reducer';
import type { SongState } from './song';

const trance = genreById('trance')!.song;
const house = genreById('house')!.song;
const ch = (s: SongState, id: string) => s.channels.find((c) => c.id === id)!;

describe('validatePattern', () => {
  test.each(['<7 _ _ 6 5 _ _ 6>*2', '[~ hh]*4, ~ oh ~ oh', 'bd!4', '[0,2,4]', 'x*4', '<0 3 4>'])('accepts %s', (p) => {
    expect(validatePattern(p)).toBeNull();
  });
  test.each(['hh*16', 'bd(3,8)', 'x*64', 'bd!4', '[0 7]*2'])('accepts reasonable repeats %s', (p) => {
    expect(validatePattern(p)).toBeNull();
  });
  test.each(['bd*99999999', 'x!9999999', 'bd(99999,100000)', 'hh*1600', 'bd@500', 'bd/1000'])('rejects huge repeats %s (would freeze the page)', (p) => {
    expect(validatePattern(p)).not.toBeNull();
  });
  test.each([
    ['bd\nbd', 'newline'],
    ['bd\tbd', 'control'],
    ['<7 _ _ 6', 'parse'],
    ['0 4 ((', 'parse'],
    ['0 "); evil("', 'quote'],
    ["0 ' 1", 'quote'],
    ['0 ` 1', 'quote'],
    ['0 \\ 1', 'quote'],
    ['', 'empty'],
    ['1 '.repeat(120), 'length'],
  ])('rejects %s', (p) => {
    expect(validatePattern(p)).not.toBeNull();
  });
});

describe('templates and pattern placeholders', () => {
  test.each(GENRES)('$id: every {p_*} placeholder has a valid pattern and vice versa', ({ song }) => {
    for (const c of song.channels) {
      const used = [...c.template.matchAll(/\{p_([a-z]+)\}/g)].map((m) => m[1]).sort();
      expect(used, `${song.genre}.${c.id}`).toEqual(Object.keys(c.patterns).sort());
      for (const v of Object.values(c.patterns)) expect(validatePattern(v), `${song.genre}.${c.id}: ${v}`).toBeNull();
    }
  });
  test('trance arp keeps the video\'s progression as a pattern field', () => {
    expect(ch(trance, 'arp').patterns).toEqual({ notes: '<0 4 0 9 7>*16', chords: '<7 _ _ 6 5 _ _ 6>*2' });
    expect(generate(trance)).toContain('n("<0 4 0 9 7>*16".add("<7 _ _ 6 5 _ _ 6>*2"))');
  });
});

describe('setPattern', () => {
  test('changes the pattern in the generated code', () => {
    const next = songReducer(trance, { type: 'setPattern', channelId: 'arp', name: 'chords', value: '<5 _ _ 3>*2' });
    expect(ch(next, 'arp').patterns.chords).toBe('<5 _ _ 3>*2');
    expect(generate(next)).toContain('.add("<5 _ _ 3>*2")');
  });
  test('invalid pattern, unknown field or channel → same state', () => {
    expect(songReducer(trance, { type: 'setPattern', channelId: 'arp', name: 'chords', value: '<5 _' })).toBe(trance);
    expect(songReducer(trance, { type: 'setPattern', channelId: 'arp', name: 'rhythm', value: 'x*4' })).toBe(trance);
    expect(songReducer(trance, { type: 'setPattern', channelId: 'bass', name: 'notes', value: '0' })).toBe(trance);
  });
});

describe('setTemplate / resetChannelCode', () => {
  const custom = 'n("{p_notes}".add("{p_chords}")).scale("g:minor").s("{sound}").acidenv({filter}).room(.3)';
  test('a custom template replaces the default in the code', () => {
    const next = songReducer(trance, { type: 'setTemplate', channelId: 'arp', template: custom });
    expect(ch(next, 'arp').customTemplate).toBe(custom);
    expect(generate(next)).toContain('.room(.3)');
  });
  test('rejects unknown placeholders, empty and oversized code', () => {
    expect(songReducer(trance, { type: 'setTemplate', channelId: 'arp', template: 's("x").gain({volume})' })).toBe(trance);
    expect(songReducer(trance, { type: 'setTemplate', channelId: 'arp', template: '   ' })).toBe(trance);
    expect(songReducer(trance, { type: 'setTemplate', channelId: 'arp', template: 'x'.repeat(2001) })).toBe(trance);
  });
  test('reset brings back the genre default code and patterns', () => {
    let s = songReducer(trance, { type: 'setTemplate', channelId: 'arp', template: custom });
    s = songReducer(s, { type: 'setPattern', channelId: 'arp', name: 'notes', value: '0 2 4' });
    s = songReducer(s, { type: 'resetChannelCode', channelId: 'arp' });
    expect(ch(s, 'arp').customTemplate).toBeUndefined();
    expect(ch(s, 'arp').patterns).toEqual(ch(trance, 'arp').patterns);
  });
  test('checkTemplate lists controls that no longer reach the channel', () => {
    const arp = ch(trance, 'arp');
    expect(checkTemplate(custom, arp).missing).toEqual(expect.arrayContaining(['transpose', 'delay', 'fm']));
    expect(checkTemplate(arp.template, arp).missing).toEqual([]);
    expect(allowedPlaceholders(arp)).toEqual(expect.arrayContaining(['filter', 'sound', 'transpose', 'p_notes', 'p_chords']));
  });
});

describe('per-genre memory of edits', () => {
  test('edits survive a round trip through another genre; knobs do not', () => {
    let s = songReducer(house, { type: 'setPattern', channelId: 'pad', name: 'chords', value: '<[0,2,4] [1,3,5]>' });
    s = songReducer(s, { type: 'setParam', channelIds: ['pad'], param: 'filter', value: 0.1 });
    s = songReducer(s, { type: 'setGenre', genreId: 'techno' });
    expect(ch(s, 'pad').patterns).toEqual(ch(genreById('techno')!.song, 'pad').patterns);
    s = songReducer(s, { type: 'setPattern', channelId: 'kick', name: 'rhythm', value: 'bd*4 ~' });
    s = songReducer(s, { type: 'setGenre', genreId: 'house' });
    expect(ch(s, 'pad').patterns.chords).toBe('<[0,2,4] [1,3,5]>');
    expect(ch(s, 'pad').params.filter).toBe(ch(house, 'pad').params.filter);
    s = songReducer(s, { type: 'setGenre', genreId: 'techno' });
    expect(ch(s, 'kick').patterns.rhythm).toBe('bd*4 ~');
  });
});

describe('setTemplate normalisation (review)', () => {
  test('applying the default template is not an edit', () => {
    const arp = ch(trance, 'arp');
    const next = songReducer(trance, { type: 'setTemplate', channelId: 'arp', template: arp.template });
    expect(ch(next, 'arp').customTemplate).toBeUndefined();
  });
  test('reset on an unedited channel changes nothing', () => {
    expect(songReducer(trance, { type: 'resetChannelCode', channelId: 'arp' })).toBe(trance);
  });
});
