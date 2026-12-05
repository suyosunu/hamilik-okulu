import { describe, expect, test } from 'vitest';
import { LEAD_PRESETS, midiToHz, voiceDetunes } from './presets';
import { createLeadSynth } from './leadSynth';

describe('lead helpers', () => {
  test('midiToHz', () => {
    expect(midiToHz(69)).toBeCloseTo(440);
    expect(midiToHz(57)).toBeCloseTo(220);
  });
  test('voiceDetunes spreads symmetrically around 0', () => {
    expect(voiceDetunes(1, 30)).toEqual([0]);
    expect(voiceDetunes(3, 30)).toEqual([-30, 0, 30]);
    expect(voiceDetunes(4, 30)).toEqual([-30, -10, 10, 30]);
  });
  test('presets: trance lead first, all four present', () => {
    expect(LEAD_PRESETS.map((p) => p.id)).toEqual(['trance', 'pluck', 'acid', 'pad']);
  });
});

// --- Web Audio'nun test için küçük bir taklidi ---
class FakeParam {
  value = 0;
  events: Array<[string, number, number]> = [];
  setValueAtTime(v: number, t: number) { this.events.push(['set', v, t]); this.value = v; return this; }
  linearRampToValueAtTime(v: number, t: number) { this.events.push(['lin', v, t]); return this; }
  exponentialRampToValueAtTime(v: number, t: number) { this.events.push(['exp', v, t]); return this; }
  setTargetAtTime(v: number, t: number, c: number) { this.events.push(['target', v, t + c]); return this; }
  cancelScheduledValues(t: number) { this.events.push(['cancel', 0, t]); return this; }
}
class FakeNode {
  connect(n: unknown) { return n; }
  disconnect() {}
}
class FakeOsc extends FakeNode {
  type = 'sine';
  frequency = new FakeParam();
  detune = new FakeParam();
  started: number | null = null;
  stopped: number | null = null;
  onended: (() => void) | null = null;
  start(t: number) { this.started = t; }
  stop(t: number) { this.stopped = t; }
}
function fakeContext() {
  const oscs: FakeOsc[] = [];
  const ctx = {
    currentTime: 10,
    sampleRate: 48000,
    createOscillator: () => { const o = new FakeOsc(); oscs.push(o); return o; },
    createGain: () => Object.assign(new FakeNode(), { gain: new FakeParam() }),
    createBiquadFilter: () => Object.assign(new FakeNode(), { type: 'lowpass', frequency: new FakeParam(), Q: new FakeParam() }),
    createDelay: () => Object.assign(new FakeNode(), { delayTime: new FakeParam() }),
    createConvolver: () => Object.assign(new FakeNode(), { buffer: null }),
    createBuffer: (ch: number, len: number) => ({ getChannelData: () => new Float32Array(len), numberOfChannels: ch }),
    createStereoPanner: () => Object.assign(new FakeNode(), { pan: new FakeParam() }),
  };
  return { ctx: ctx as unknown as AudioContext, oscs };
}
const trance = LEAD_PRESETS[0];

describe('createLeadSynth', () => {
  test('noteOn starts one oscillator per voice at the note frequency, immediately', () => {
    const { ctx, oscs } = fakeContext();
    const synth = createLeadSynth(ctx, new FakeNode() as unknown as AudioNode);
    synth.noteOn(69, 100, trance);
    expect(oscs).toHaveLength(trance.voices);
    for (const o of oscs) {
      expect(o.started).toBe(10);
      expect(o.frequency.value).toBeCloseTo(440);
    }
  });

  test('noteOff releases the voice: oscillators stop after the release time', () => {
    const { ctx, oscs } = fakeContext();
    const synth = createLeadSynth(ctx, new FakeNode() as unknown as AudioNode);
    synth.noteOn(69, 100, trance);
    (ctx as unknown as { currentTime: number }).currentTime = 11;
    synth.noteOff(69);
    for (const o of oscs) expect(o.stopped).toBeCloseTo(11 + trance.release * 5, 3);
  });

  test('held notes keep sounding until noteOff', () => {
    const { ctx, oscs } = fakeContext();
    const synth = createLeadSynth(ctx, new FakeNode() as unknown as AudioNode);
    synth.noteOn(60, 100, trance);
    expect(oscs.every((o) => o.stopped === null)).toBe(true);
  });

  test('re-triggering the same note releases the previous voice', () => {
    const { ctx, oscs } = fakeContext();
    const synth = createLeadSynth(ctx, new FakeNode() as unknown as AudioNode);
    synth.noteOn(60, 100, trance);
    synth.noteOn(60, 100, trance);
    const first = oscs.slice(0, trance.voices);
    expect(first.every((o) => o.stopped !== null)).toBe(true);
  });

  test('noteOff for a note that is not playing is ignored; allOff releases everything', () => {
    const { ctx, oscs } = fakeContext();
    const synth = createLeadSynth(ctx, new FakeNode() as unknown as AudioNode);
    synth.noteOff(61);
    synth.noteOn(60, 100, trance);
    synth.noteOn(64, 100, trance);
    synth.allOff();
    expect(oscs.every((o) => o.stopped !== null)).toBe(true);
  });
});

describe('lead volume and bend', () => {
  test('setBend shifts sounding voices by up to +-200 cents on top of their spread', () => {
    const { ctx, oscs } = fakeContext();
    const synth = createLeadSynth(ctx, new FakeNode() as unknown as AudioNode);
    synth.noteOn(69, 100, trance);
    const spread = oscs.map((o) => o.detune.value);
    synth.setBend(1);
    oscs.forEach((o, i) => {
      const last = o.detune.events.at(-1)!;
      expect(last[1]).toBeCloseTo(spread[i] + 200);
    });
  });
  test('new notes start with the current bend', () => {
    const { ctx, oscs } = fakeContext();
    const synth = createLeadSynth(ctx, new FakeNode() as unknown as AudioNode);
    synth.setBend(-0.5);
    synth.noteOn(69, 100, LEAD_PRESETS[2]); // acid: tek ses, spread 0
    expect(oscs[0].detune.value).toBeCloseTo(-100);
  });
  test('setVolume sets the lead output level, default 0.5', () => {
    const { ctx } = fakeContext();
    const synth = createLeadSynth(ctx, new FakeNode() as unknown as AudioNode);
    expect(synth.volume).toBe(0.5);
    synth.setVolume(0.2);
    expect(synth.volume).toBe(0.2);
  });
});

describe('bend on released notes', () => {
  test('a note that is fading out still follows the pitch strip', () => {
    const { ctx, oscs } = fakeContext();
    const synth = createLeadSynth(ctx, new FakeNode() as unknown as AudioNode);
    synth.noteOn(69, 100, LEAD_PRESETS[2]);
    synth.noteOff(69);
    synth.setBend(1);
    expect(oscs[0].detune.events.at(-1)![1]).toBeCloseTo(200);
  });
  test('a finished note is forgotten', () => {
    const { ctx, oscs } = fakeContext();
    const synth = createLeadSynth(ctx, new FakeNode() as unknown as AudioNode);
    synth.noteOn(69, 100, LEAD_PRESETS[2]);
    synth.noteOff(69);
    oscs[0].onended?.();
    const before = oscs[0].detune.events.length;
    synth.setBend(1);
    expect(oscs[0].detune.events.length).toBe(before);
  });
});
