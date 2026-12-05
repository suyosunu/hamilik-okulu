import { describe, expect, test } from 'vitest';
import { isTonicKey, noteName, tonicName } from './notes';

describe('solfej nota isimleri', () => {
  test('noteName', () => {
    expect(noteName(60)).toBe('Do');
    expect(noteName(61)).toBe('Do#');
    expect(noteName(67)).toBe('Sol');
    expect(noteName(71)).toBe('Si');
    expect(noteName(48)).toBe('Do');
  });
  test('tonicName follows the transpose from Sol', () => {
    expect(tonicName(0)).toBe('Sol');
    expect(tonicName(-5)).toBe('Re');
    expect(tonicName(5)).toBe('Do');
    expect(tonicName(3)).toBe('La#');
  });
  test('isTonicKey marks every octave of the current tonic', () => {
    expect(isTonicKey(55, 0)).toBe(true);
    expect(isTonicKey(67, 0)).toBe(true);
    expect(isTonicKey(62, -5)).toBe(true);
    expect(isTonicKey(67, -5)).toBe(false);
  });
});

describe('other keys (genre root)', () => {
  test('tonic name and tonic keys follow the genre root', () => {
    expect(tonicName(0, 9)).toBe('La');
    expect(tonicName(2, 5)).toBe('Sol');
    expect(isTonicKey(57, 0, 9)).toBe(true);
    expect(isTonicKey(67, 0, 9)).toBe(false);
  });
});
