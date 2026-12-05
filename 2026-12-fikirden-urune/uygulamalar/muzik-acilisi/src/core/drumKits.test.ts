import { expect, test } from 'vitest';
import fixture from './drumKits.fixture.json';
import { DRUM_KITS } from './presets/trance';

test('every drum kit in the menu has kick, clap, rim and both hi-hats', () => {
  const kits = fixture.kits as Record<string, string[]>;
  for (const kit of DRUM_KITS) {
    expect(kits[kit.id], kit.id).toEqual(expect.arrayContaining(['bd', 'cp', 'rim', 'hh', 'oh']));
  }
  expect(DRUM_KITS.length).toBeGreaterThanOrEqual(5);
});
