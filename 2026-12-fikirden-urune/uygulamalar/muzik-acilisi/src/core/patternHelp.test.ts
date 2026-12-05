import { describe, expect, test } from 'vitest';
import { helpFor } from './patternHelp';
import { validatePattern } from './patterns';
import { GENRES } from './presets/genres';

describe('pattern help', () => {
  test.each(GENRES)('$id: every pattern field has help with at least 4 valid examples', ({ song }) => {
    for (const ch of song.channels) {
      for (const field of Object.keys(ch.patterns)) {
        const help = helpFor(ch.id, field);
        expect(help, `${song.genre}.${ch.id}.${field}`).toBeDefined();
        expect(help!.text.length).toBeGreaterThan(20);
        expect(help!.examples.length).toBeGreaterThanOrEqual(4);
        for (const ex of help!.examples) {
          expect(validatePattern(ex.value), `${ch.id}.${field}: ${ex.label} = ${ex.value}`).toBeNull();
        }
      }
    }
  });

  test('drum help uses the right sample names for the slot', () => {
    expect(helpFor('kick', 'rhythm')!.examples.every((e) => /bd/.test(e.value))).toBe(true);
    expect(helpFor('hats', 'rhythm')!.examples.every((e) => /hh|oh/.test(e.value))).toBe(true);
  });

  test('pad chords are stacked chords, arp chords are progressions', () => {
    expect(helpFor('pad', 'chords')!.examples.some((e) => e.value.includes(','))).toBe(true);
    expect(helpFor('arp', 'chords')!.examples.every((e) => !e.value.includes(','))).toBe(true);
  });
});
