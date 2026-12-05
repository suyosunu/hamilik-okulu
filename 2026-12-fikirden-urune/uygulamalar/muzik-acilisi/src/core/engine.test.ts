import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createEngine, msUntilCycle, throttle, type Backend } from './engine';

function fakeBackend(overrides: Partial<Backend> = {}) {
  let cycle = 3.25;
  const backend: Backend & { evaluated: string[]; setCycle(c: number): void } = {
    evaluated: [],
    setCycle(c) { cycle = c; },
    init: vi.fn(async () => {}),
    evaluate: vi.fn(async (code: string) => { backend.evaluated.push(code); }),
    stop: vi.fn(),
    nowCycle: () => cycle,
    cps: () => 0.5,
    noteOn: vi.fn(),
    noteOff: vi.fn(),
    hit: vi.fn(),
    preload: vi.fn(),
    setLeadVolume: vi.fn(),
    setLeadBend: vi.fn(),
    outputLatencyMs: () => 84,
    fadeTo: vi.fn(),
    analyser: () => null,
    ...overrides,
  };
  return backend;
}

describe('msUntilCycle', () => {
  test('waits for the next multiple of cycles; exactly on a boundary waits a full span', () => {
    expect(msUntilCycle(3.25, 0.5, 1)).toBe(1500);
    expect(msUntilCycle(4, 0.5, 1)).toBe(2000);
    expect(msUntilCycle(3.25, 0.5, 4)).toBe(1500);
    expect(msUntilCycle(5, 0.5, 4)).toBe(6000);
  });
});

describe('engine.fadeTo / analyser', () => {
  test("fadeTo ve analyser backend'e geçer", () => {
    const node = {} as AnalyserNode;
    const b = fakeBackend({ analyser: () => node });
    const engine = createEngine(b);
    engine.fadeTo(0, 2);
    expect(b.fadeTo).toHaveBeenCalledWith(0, 2);
    expect(engine.analyser()).toBe(node);
  });
});

describe('engine.apply', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test('now evaluates immediately', async () => {
    const b = fakeBackend();
    const engine = createEngine(b);
    await engine.apply('A', 'now');
    expect(b.evaluated).toEqual(['A']);
  });

  test('nextCycle waits for the cycle boundary', async () => {
    const b = fakeBackend();
    const engine = createEngine(b);
    await engine.apply('A', 'nextCycle');
    expect(b.evaluated).toEqual([]);
    expect(engine.pending).toBe(true);
    await vi.advanceTimersByTimeAsync(1500);
    expect(b.evaluated).toEqual(['A']);
    expect(engine.pending).toBe(false);
  });

  test('"now" while a quantized apply is pending evaluates immediately and keeps the pending code', async () => {
    const b = fakeBackend();
    const engine = createEngine(b);
    await engine.apply('A', 'nextCycle');
    await engine.apply('K', 'now');
    expect(b.evaluated).toEqual(['K']);
    expect(engine.pending).toBe(true);
    await vi.advanceTimersByTimeAsync(1500);
    expect(b.evaluated).toEqual(['K', 'A']);
  });

  test('a quantized apply while one is pending replaces the pending code without rescheduling', async () => {
    const b = fakeBackend();
    const engine = createEngine(b);
    await engine.apply('A', 'nextCycle');
    b.setCycle(3.9);
    await engine.apply('B', { cycles: 4 });
    await vi.advanceTimersByTimeAsync(1500);
    expect(b.evaluated).toEqual(['B']);
  });

  test('onApplied reports successful evaluations and whether they were a quantized flush', async () => {
    const b = fakeBackend();
    const engine = createEngine(b);
    const applied = vi.fn();
    engine.onApplied(applied);
    await engine.apply('K', 'now');
    await engine.apply('A', 'nextCycle');
    await vi.advanceTimersByTimeAsync(1500);
    expect(applied.mock.calls).toEqual([[{ code: 'K', flushed: false }], [{ code: 'A', flushed: true }]]);
  });

  test('{cycles: 4} waits for the 4-bar boundary', async () => {
    const b = fakeBackend();
    b.setCycle(5);
    const engine = createEngine(b);
    await engine.apply('A', { cycles: 4 });
    await vi.advanceTimersByTimeAsync(5999);
    expect(b.evaluated).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(b.evaluated).toEqual(['A']);
  });

  test('evaluate errors go to onError and apply does not reject', async () => {
    const err = new Error('bad code');
    const b = fakeBackend({ evaluate: vi.fn(async () => { throw err; }) });
    const engine = createEngine(b);
    const onError = vi.fn();
    engine.onError(onError);
    await expect(engine.apply('X', 'now')).resolves.toBeUndefined();
    expect(onError).toHaveBeenCalledWith(err);
  });

  test('stop cancels a pending apply', async () => {
    const b = fakeBackend();
    const engine = createEngine(b);
    await engine.apply('A', 'nextCycle');
    engine.stop();
    await vi.advanceTimersByTimeAsync(5000);
    expect(b.evaluated).toEqual([]);
    expect(b.stop).toHaveBeenCalled();
  });
});

describe('engine.latencyMs', () => {
  test('reports the backend output latency', () => {
    expect(createEngine(fakeBackend()).latencyMs()).toBe(84);
  });
});

describe('throttle', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test('runs first call immediately and one trailing call with the last args', () => {
    const fn = vi.fn();
    const t = throttle(fn, 100);
    for (let i = 1; i <= 5; i++) t(i);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenLastCalledWith(1);
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenLastCalledWith(5);
  });

  test('cancel drops a queued trailing call', () => {
    const fn = vi.fn();
    const t = throttle(fn, 100);
    t(1);
    t(2);
    t.cancel();
    vi.advanceTimersByTime(200);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
