import { Scale } from '@tonaljs/tonal';
import { describe, expect, test } from 'vitest';
import { parseCommand } from '../commands/parser';
import { generate } from '../codegen';
import fixture from '../drumKits.fixture.json';
import { songReducer } from '../reducer';
import { FAMILIES, GENRES, genreById } from './genres';
import { DRUM_KITS } from './trance';

const SLOTS = ['arp', 'pad', 'kick', 'clap', 'hats', 'noise'];
const KNOB_PARAMS: Record<string, string[]> = {
  arp: ['gain', 'filter', 'delay', 'fm'],
  pad: ['gain', 'filter', 'detune'],
  kick: ['gain', 'duck'],
  clap: ['gain'],
  hats: ['gain'],
  noise: ['gain', 'attack'],
};
const SCENES = ['intro', 'breakdown', 'buildup', 'drop', 'outro'];

const PITCH: Record<string, number> = { c: 0, 'c#': 1, d: 2, 'd#': 3, e: 4, f: 5, 'f#': 6, g: 7, 'g#': 8, a: 9, 'a#': 10, b: 11 };
/** Her davul setinde bulunan sesler: davul desenleri yalnızca bunları kullanmalı ki set değişince susmasın */
const kits = fixture.kits as Record<string, string[]>;
const COMMON_DRUMS = DRUM_KITS.map((k) => kits[k.id]).reduce((a, b) => a.filter((s) => b.includes(s)));

describe('genre registry', () => {
  test('25 genres in five families, unique ids', () => {
    expect(GENRES).toHaveLength(25);
    expect(new Set(GENRES.map((g) => g.id)).size).toBe(25);
    for (const f of FAMILIES) expect(GENRES.filter((g) => g.family === f.id).length, f.id).toBeGreaterThanOrEqual(4);
    expect(GENRES.filter((g) => g.family === 'east').map((g) => g.id)).toEqual(['oryantalhouse', 'oryantal', 'romanhavasi', 'anadolupsych', 'maksum']);
    expect(genreById('house')?.song.bpm).toBe(124);
    expect(genreById('techno')?.song.bpm).toBe(132);
    expect(genreById('nope')).toBeUndefined();
  });
  test('no alias belongs to two genres', () => {
    const owner = new Map<string, string>();
    for (const g of GENRES) {
      for (const a of g.aliases.map((x) => x.replace(/\s+/g, ''))) {
        expect(owner.get(a) ?? g.id, a).toBe(g.id);
        owner.set(a, g.id);
      }
    }
  });
  test('every alias selects its genre, whichever genre is playing', () => {
    for (const from of GENRES) {
      for (const g of GENRES) {
        for (const alias of g.aliases) {
          if (g.id === from.id) continue;
          const { actions, unknown } = parseCommand(alias, from.song);
          expect(unknown, `${from.id}: "${alias}"`).toEqual([]);
          expect(actions, `${from.id}: "${alias}"`).toEqual([{ kind: 'song', action: { type: 'setGenre', genreId: g.id }, when: 'quantized' }]);
        }
      }
    }
  });
  test('Turkish suffixes and phrases work ("deep house\'a geç", "roman havasına geç")', () => {
    const trance = genreById('trance')!.song;
    const pick = (text: string) => parseCommand(text, trance).actions[0];
    expect(pick("deep house'a geç")).toMatchObject({ action: { genreId: 'deephouse' } });
    expect(pick('roman havasına geç')).toMatchObject({ action: { genreId: 'romanhavasi' } });
    expect(pick('oryantal house')).toMatchObject({ action: { genreId: 'oryantalhouse' } });
    expect(pick('oryantale geç')).toMatchObject({ action: { genreId: 'oryantal' } });
    expect(pick('Drum and Bass')).toMatchObject({ action: { genreId: 'dnb' } });
    expect(pick('lo-fi')).toMatchObject({ action: { genreId: 'lofi' } });
  });
});

describe.each(GENRES)('genre contract: $id', ({ id, song }) => {
  test('six fixed slots in order', () => {
    expect(song.channels.map((c) => c.id)).toEqual(SLOTS);
    expect(song.genre).toBe(id);
  });
  test('every slot has the parameters the knobs and faders expect', () => {
    for (const c of song.channels) {
      for (const p of KNOB_PARAMS[c.id]) expect(c.params, `${id}.${c.id}.${p}`).toHaveProperty(p);
    }
  });
  test('five scenes with the shared ids', () => {
    expect(song.scenes.map((s) => s.id)).toEqual(SCENES);
  });
  test('default sounds are valid options and templates use {sound}', () => {
    for (const c of song.channels) {
      expect(c.soundOptions.map((o) => o.id), `${id}.${c.id}`).toContain(c.sound);
      expect(c.template, `${id}.${c.id}`).toContain('{sound}');
    }
  });
  test('code generation leaves no placeholders, in every scene', () => {
    for (const scene of SCENES) {
      const code = generate(songReducer(song, { type: 'applyScene', sceneId: scene }));
      expect(code).not.toMatch(/\{[a-z]+\}/);
    }
  });
  test('scale is a valid Strudel scale on the root, templates use it', () => {
    const [tonic] = song.scale.split(':');
    expect(PITCH[tonic], song.scale).toBe(song.root);
    expect(Scale.get(song.scale.replaceAll(':', ' ')).empty, song.scale).toBe(false);
    expect(song.mode.length).toBeGreaterThan(0);
    for (const c of song.channels) {
      for (const m of c.template.matchAll(/\.scale\("([^"]+)"\)/g)) expect(m[1], `${id}.${c.id}`).toBe(song.scale);
    }
  });
  test('drum patterns only use sounds every drum kit has', () => {
    for (const c of song.channels.filter((c) => c.kind === 'drum')) {
      for (const name of Object.values(c.patterns).join(' ').match(/[a-z]+/g) ?? []) {
        expect(COMMON_DRUMS, `${id}.${c.id}: ${name}`).toContain(name);
      }
    }
  });
  test('sane key and tempo', () => {
    expect(song.root).toBeGreaterThanOrEqual(0);
    expect(song.root).toBeLessThan(12);
    expect(song.bpm).toBeGreaterThanOrEqual(60);
    expect(song.bpm).toBeLessThanOrEqual(200);
    expect(song.fx).toEqual([]);
    expect(song.transpose).toBe(0);
  });
});

describe('setGenre', () => {
  const trance = genreById('trance')!.song;
  test('loads the new genre, keeps the master, resets transpose', () => {
    const before = { ...trance, master: { gain: 0.6, filter: 0.4 }, transpose: 3, fx: [] };
    const next = songReducer(before, { type: 'setGenre', genreId: 'house' });
    expect(next.genre).toBe('house');
    expect(next.bpm).toBe(124);
    expect(next.root).toBe(9);
    expect(next.master).toEqual({ gain: 0.6, filter: 0.4 });
    expect(next.fx).toEqual([]);
    expect(next.transpose).toBe(0);
    expect(next.channels.find((c) => c.id === 'pad')?.name).toBe('Piyano');
  });
  test('choosing the genre that is already active keeps the mix', () => {
    const tweaked = { ...trance, channels: trance.channels.map((c) => (c.id === 'arp' ? { ...c, params: { ...c.params, filter: 0.1 } } : c)) };
    expect(songReducer(tweaked, { type: 'setGenre', genreId: 'trance' })).toBe(tweaked);
  });
  test('held effects survive a switch (they end when their key is released)', () => {
    const held = { ...trance, fx: [{ id: 'reverb' as const }] };
    expect(songReducer(held, { type: 'setGenre', genreId: 'techno' }).fx).toEqual([{ id: 'reverb' }]);
  });
  test('aliases are single words (tokens never contain spaces)', () => {
    for (const g of GENRES) for (const c of g.song.channels) for (const a of c.aliases) expect(a, `${g.id}.${c.id}`).not.toContain(' ');
  });
  test('unknown genre returns the same state', () => {
    expect(songReducer(trance, { type: 'setGenre', genreId: 'polka' })).toBe(trance);
  });
});
