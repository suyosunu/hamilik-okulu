import { describe, expect, test } from 'vitest';
import { bpmValid, createFaderState, createTapTracker, dragValue, isPalm, pressBpmKey } from './gestures';

describe('isPalm', () => {
  test('large contacts are ignored, fingertips are not', () => {
    expect(isPalm({ width: 71, height: 10 })).toBe(true);
    expect(isPalm({ width: 10, height: 120 })).toBe(true);
    expect(isPalm({ width: 20, height: 20 })).toBe(false);
    expect(isPalm({ width: 45, height: 45 })).toBe(false); // geniş parmak ucu
  });
});

describe('tap tracker', () => {
  test('fires when the same finger lifts on the button', () => {
    const t = createTapTracker();
    t.down(1);
    expect(t.up(1)).toBe(true);
  });

  test('sliding off the button cancels', () => {
    const t = createTapTracker();
    t.down(1);
    t.leave(1);
    expect(t.up(1)).toBe(false);
  });

  test('pointercancel cancels; another finger does not fire', () => {
    const t = createTapTracker();
    t.down(1);
    t.cancel(1);
    expect(t.up(1)).toBe(false);
    t.down(2);
    expect(t.up(3)).toBe(false);
  });

  test('lifting without a press does nothing', () => {
    expect(createTapTracker().up(1)).toBe(false);
  });
});

describe('dragValue', () => {
  test('moves relative to the finger, clamped to 0..1', () => {
    expect(dragValue(0.5, 100, 50, 200)).toBe(0.75);
    expect(dragValue(0.5, 100, 150, 200)).toBe(0.25);
    expect(dragValue(0.9, 100, 0, 200)).toBe(1);
    expect(dragValue(0.1, 100, 300, 200)).toBe(0);
  });
});

describe('fader state', () => {
  test('touching without moving does not change the value', () => {
    const f = createFaderState();
    f.begin(0.4, 100, 200);
    expect(f.dragging()).toBe(true);
    f.end();
    expect(f.shown(0.4)).toBe(0.4);
  });

  test('while dragging the local value wins over incoming state', () => {
    const f = createFaderState();
    f.begin(0.4, 100, 200);
    expect(f.move(60)).toBeCloseTo(0.6);
    expect(f.shown(0.1)).toBeCloseTo(0.6);
    f.end(0);
    expect(f.dragging()).toBe(false);
    expect(f.shown(0.1, 2000)).toBe(0.1);
  });

  test('after release the sent value stays until the computer confirms it', () => {
    const f = createFaderState();
    f.begin(0.4, 100, 200);
    f.move(60);
    f.end(0);
    expect(f.shown(0.4, 100)).toBeCloseTo(0.6); // eski değer geldi: zıplama
    expect(f.shown(0.6, 200)).toBeCloseTo(0.6); // onay geldi
    expect(f.shown(0.3, 300)).toBe(0.3); // artık dışarıdan gelen değer (ör. MiniLab knob'u)
  });

  test('the hold expires if no confirmation arrives', () => {
    const f = createFaderState();
    f.begin(0.4, 100, 200);
    f.move(60);
    f.end(0);
    expect(f.shown(0.4, 1500)).toBe(0.4);
  });

  test('move without begin returns null', () => {
    expect(createFaderState().move(10)).toBeNull();
  });
});

describe('bpm pad', () => {
  test('typing digits, at most three', () => {
    expect(pressBpmKey('12', '8')).toBe('128');
    expect(pressBpmKey('128', '4')).toBe('128');
    expect(pressBpmKey('', '0')).toBe('');
  });

  test('backspace', () => {
    expect(pressBpmKey('128', '⌫')).toBe('12');
    expect(pressBpmKey('', '⌫')).toBe('');
  });

  test('valid range is 60..200', () => {
    expect(bpmValid('59')).toBe(false);
    expect(bpmValid('60')).toBe(true);
    expect(bpmValid('200')).toBe(true);
    expect(bpmValid('201')).toBe(false);
    expect(bpmValid('')).toBe(false);
  });
});
