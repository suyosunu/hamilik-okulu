import { describe, expect, test } from 'vitest';
import { FX, fxChain, fxForKey } from './fx';
import { tranceSong } from './presets/trance';

const ch = (id: string) => tranceSong.channels.find((c) => c.id === id)!;

describe('fx definitions', () => {
  test('13 effects on white keys from Do3 (48) to La4 (69)', () => {
    expect(FX.map((f) => f.key)).toEqual([48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69]);
    expect(fxForKey(48)?.id).toBe('stutter4');
    expect(fxForKey(69)?.id).toBe('tapeStop');
    expect(fxForKey(49)).toBeUndefined();
  });
});

describe('fxChain', () => {
  test('no effects → empty chain', () => {
    expect(fxChain(ch('arp'), [], 138)).toBe('');
  });
  test('never touches the kick', () => {
    expect(fxChain(ch('kick'), [{ id: 'lowpass' }, { id: 'stutter8', offset: 2 }], 138)).toBe('');
  });
  test('stutter loops the slice at the captured offset', () => {
    expect(fxChain(ch('arp'), [{ id: 'stutter8', offset: 3.25 }], 138)).toBe('.ribbon(3.25, 0.125)');
    expect(fxChain(ch('hats'), [{ id: 'stutter32', offset: 1 }], 138)).toBe('.ribbon(1, 0.03125)');
  });
  test('filters and space; the low-pass also flattens the acid filter envelope so it really muffles', () => {
    expect(fxChain(ch('arp'), [{ id: 'lowpass' }], 138)).toBe('.lpf(400).lpenv(0).lpq(6)');
    expect(fxChain(ch('pad'), [{ id: 'highpass' }], 138)).toBe('.hpf(1500)');
    expect(fxChain(ch('clap'), [{ id: 'reverb' }], 138)).toBe('.room(0.55).roomsize(4)');
  });
  test('echo is a dotted eighth at the current tempo', () => {
    expect(fxChain(ch('arp'), [{ id: 'echo' }], 138)).toBe('.delay(0.5).delaytime(0.326).delayfeedback(0.55)');
    expect(fxChain(ch('arp'), [{ id: 'echo' }], 120)).toBe('.delay(0.5).delaytime(0.375).delayfeedback(0.55)');
  });
  test('gate chops sustained synths but only masks drums and noise (no retriggered hits)', () => {
    expect(fxChain(ch('pad'), [{ id: 'gate16' }], 138)).toBe('.segment(32).mask("[1 0]*8")');
    expect(fxChain(ch('clap'), [{ id: 'gate8' }], 138)).toBe('.mask("[1 0]*4")');
    expect(fxChain(ch('noise'), [{ id: 'gate16' }], 138)).toBe('.mask("[1 0]*8")');
  });
  test('pitch: synths transpose, samples change speed, noise is left alone', () => {
    expect(fxChain(ch('arp'), [{ id: 'octaveUp' }], 138)).toBe('.transpose(12)');
    expect(fxChain(ch('hats'), [{ id: 'octaveDown' }], 138)).toBe('.speed(0.5)');
    expect(fxChain(ch('noise'), [{ id: 'octaveUp' }], 138)).toBe('');
  });
  test('tape stop slows down from the press position instead of jumping elsewhere in the song', () => {
    expect(fxChain(ch('arp'), [{ id: 'tapeStop', offset: 5.5 }], 138)).toBe('.early(5.5).slow(2).late(5.5).transpose(-12).lpf(800).lpenv(0)');
    expect(fxChain(ch('clap'), [{ id: 'tapeStop', offset: 2 }], 138)).toBe('.early(2).slow(2).late(2).speed(0.5).lpf(800).lpenv(0)');
  });
  test('only the last held effect of a group is heard; releasing it falls back to the earlier one', () => {
    const held = [{ id: 'stutter4' as const, offset: 0 }, { id: 'stutter8' as const, offset: 1 }];
    expect(fxChain(ch('arp'), held, 138)).toBe('.ribbon(1, 0.125)');
    expect(fxChain(ch('arp'), held.slice(0, 1), 138)).toBe('.ribbon(0, 0.25)');
  });
  test('effects from different groups stack in definition order', () => {
    expect(fxChain(ch('arp'), [{ id: 'echo' }, { id: 'stutter4', offset: 0 }], 138)).toBe(
      '.ribbon(0, 0.25).delay(0.5).delaytime(0.326).delayfeedback(0.55)',
    );
  });
});
