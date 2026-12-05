import { describe, expect, test, vi } from 'vitest';
import { createLimiter, insertLimiter, LIMITER } from './limiter';

function fakeCtx() {
  const param = () => ({ value: 0, setValueAtTime(v: number) { this.value = v; } });
  const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
  return {
    currentTime: 0,
    createDynamicsCompressor: () => ({ ...node(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }),
    createGain: () => ({ ...node(), gain: param() }),
  } as unknown as BaseAudioContext;
}

describe('master limiter', () => {
  test('a hard, fast compressor keeps peaks under the ceiling', () => {
    const lim = createLimiter(fakeCtx());
    const comp = lim.compressor as unknown as Record<string, { value: number }>;
    expect(comp.threshold.value).toBe(LIMITER.threshold);
    expect(comp.ratio.value).toBe(20);
    expect(comp.knee.value).toBe(0);
    expect(comp.attack.value).toBeLessThanOrEqual(0.003);
    expect(LIMITER.threshold).toBeLessThan(0);
  });

  test('trims the input so normal playing barely touches the limiter (it only catches peaks)', () => {
    const lim = createLimiter(fakeCtx());
    expect((lim.input as unknown as { gain: { value: number } }).gain.value).toBe(LIMITER.inputGain);
    expect(LIMITER.inputGain).toBeLessThan(1);
  });

  test('is inserted between the mix output and the speakers', () => {
    const ctx = fakeCtx();
    const lim = createLimiter(ctx);
    const source = { connect: vi.fn(), disconnect: vi.fn() } as unknown as AudioNode;
    const destination = {} as AudioNode;
    insertLimiter(source, destination, lim);
    expect(source.disconnect).toHaveBeenCalledWith(destination);
    expect(source.connect).toHaveBeenCalledWith(lim.input);
    expect(lim.output.connect).toHaveBeenCalledWith(destination);
  });
});
