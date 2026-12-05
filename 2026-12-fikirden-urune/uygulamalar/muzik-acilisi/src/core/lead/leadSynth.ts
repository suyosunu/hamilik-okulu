import { midiToHz, voiceDetunes, type LeadPreset } from './presets';

export interface LeadSynth {
  noteOn(midi: number, velocity: number, preset: LeadPreset): void;
  noteOff(midi: number): void;
  allOff(): void;
  /** Lead çıkış seviyesi 0..1 */
  setVolume(v: number): void;
  /** Pitch bend -1..+1 (±2 yarım ton) */
  setBend(b: number): void;
  readonly volume: number;
}

interface Voice {
  oscs: OscillatorNode[];
  /** Her osilatörün kendi yayılma (spread) kayması, cent */
  spread: number[];
  amp: GainNode;
  release: number;
}

/** Sönüm zaman sabitinin katı: bu süre sonunda ses ~%0.7'ye inmiş olur, osilatör durdurulur */
const RELEASE_TAILS = 5;
/** Tam bükmede kayma: ±2 yarım ton */
const BEND_RANGE_CENTS = 200;
const DEFAULT_VOLUME = 0.5;

function makeImpulse(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  }
  return buf;
}

/**
 * Strudel'in AudioContext'inde çalışan, tuş basılı kaldıkça çalan lead synth.
 * Ses zinciri: osilatörler → filtre (zarflı) → amp (ADSR) → bus → kuru + delay + reverb → çıkış.
 */
export function createLeadSynth(ctx: BaseAudioContext, out: AudioNode): LeadSynth {
  const voices = new Map<number, Voice>();
  /** Bırakılmış ama hâlâ sönen sesler: pitch bend onları da etkilesin */
  const releasing = new Set<Voice>();
  let volume = DEFAULT_VOLUME;
  let bendCents = 0;

  const bus = ctx.createGain();
  const master = ctx.createGain();
  master.gain.setValueAtTime(volume, ctx.currentTime);
  const dry = ctx.createGain();
  const delaySend = ctx.createGain();
  const delay = ctx.createDelay(2);
  const feedback = ctx.createGain();
  const reverbSend = ctx.createGain();
  const reverb = ctx.createConvolver();
  reverb.buffer = makeImpulse(ctx, 2.5);

  bus.connect(dry);
  dry.connect(master);
  bus.connect(delaySend);
  delaySend.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(master);
  bus.connect(reverbSend);
  reverbSend.connect(reverb);
  reverb.connect(master);
  master.connect(out);

  const release = (midi: number) => {
    const v = voices.get(midi);
    if (!v) return;
    voices.delete(midi);
    releasing.add(v);
    const now = ctx.currentTime;
    v.amp.gain.cancelScheduledValues(now);
    v.amp.gain.setTargetAtTime(0, now, v.release);
    for (const o of v.oscs) o.stop(now + v.release * RELEASE_TAILS);
  };

  return {
    noteOn(midi, velocity, p) {
      release(midi);
      const now = ctx.currentTime;

      delaySend.gain.setValueAtTime(p.delayMix, now);
      delay.delayTime.setValueAtTime(p.delayTime, now);
      feedback.gain.setValueAtTime(p.delayFeedback, now);
      reverbSend.gain.setValueAtTime(p.reverbMix, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(p.resonance, now);
      filter.frequency.setValueAtTime(p.cutoff + p.envAmount, now);
      filter.frequency.setTargetAtTime(p.cutoff, now, p.filterDecay / 3);

      const amp = ctx.createGain();
      const peak = p.gain * (velocity / 127);
      amp.gain.setValueAtTime(0, now);
      amp.gain.linearRampToValueAtTime(peak, now + p.attack);
      amp.gain.setTargetAtTime(peak * p.sustain, now + p.attack, p.decay / 3);

      const mix = ctx.createGain();
      mix.gain.setValueAtTime(1 / Math.sqrt(p.voices), now);
      mix.connect(filter);
      filter.connect(amp);
      amp.connect(bus);

      const spread = voiceDetunes(p.voices, p.detune);
      const oscs = spread.map((cents) => {
        const o = ctx.createOscillator();
        o.type = p.wave;
        o.frequency.value = midiToHz(midi);
        o.detune.value = cents + bendCents;
        o.connect(mix);
        o.start(now);
        return o;
      });
      const voice: Voice = { oscs, spread, amp, release: p.release };
      oscs[0].onended = () => {
        amp.disconnect();
        releasing.delete(voice);
      };

      voices.set(midi, voice);
    },
    noteOff: release,
    allOff() {
      for (const midi of [...voices.keys()]) release(midi);
    },
    setVolume(v) {
      volume = Math.min(1, Math.max(0, v));
      master.gain.setTargetAtTime(volume, ctx.currentTime, 0.02);
    },
    setBend(b) {
      bendCents = Math.min(1, Math.max(-1, b)) * BEND_RANGE_CENTS;
      const now = ctx.currentTime;
      for (const v of [...voices.values(), ...releasing]) {
        v.oscs.forEach((o, i) => o.detune.setTargetAtTime(v.spread[i] + bendCents, now, 0.01));
      }
    },
    get volume() { return volume; },
  };
}
