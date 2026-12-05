import { describe, expect, test } from 'vitest';
import fixture from './drumKits.fixture.json';
import { DRUM_PADS, drumSample } from './drums';
import { genreById } from './presets/genres';
import { DRUM_KITS } from './presets/trance';
import { songReducer } from './reducer';

const trance = genreById('trance')!.song;

describe('drum pads', () => {
  test('six pads: kick, clap, snare, closed hat, open hat, rim', () => {
    expect(DRUM_PADS.map((p) => p.id)).toEqual(['kick', 'clap', 'snare', 'hh', 'oh', 'rim']);
  });
  test('every pad sound exists in every drum kit of the menu', () => {
    const kits = fixture.kits as Record<string, string[]>;
    for (const kit of DRUM_KITS) for (const pad of DRUM_PADS) expect(kits[kit.id], `${kit.id}.${pad.sample}`).toContain(pad.sample);
  });
  test('the sound follows the kit chosen on the related channel', () => {
    expect(drumSample('kick', trance)).toBe('RolandTR909_bd');
    const s = songReducer(trance, { type: 'setSound', channelId: 'kick', sound: 'RolandTR808' });
    expect(drumSample('kick', s)).toBe('RolandTR808_bd');
    expect(drumSample('snare', s)).toBe('RolandTR909_sd'); // snare clap kanalının setini kullanır
    const h = songReducer(trance, { type: 'setSound', channelId: 'hats', sound: 'LinnDrum' });
    expect(drumSample('oh', h)).toBe('LinnDrum_oh');
    expect(drumSample('nope', trance)).toBeUndefined();
  });
});
