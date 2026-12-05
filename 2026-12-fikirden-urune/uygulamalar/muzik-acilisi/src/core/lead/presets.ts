export interface LeadPreset {
  id: string;
  name: string;
  wave: OscillatorType;
  /** Üst üste çalan osilatör sayısı (supersaw etkisi) */
  voices: number;
  /** En dıştaki sesin kayması (cent) */
  detune: number;
  attack: number;
  decay: number;
  /** 0..1 */
  sustain: number;
  /** Bırakınca sönüm zaman sabiti (s) */
  release: number;
  /** Filtre taban frekansı ve zarfın ekleyeceği miktar (Hz) */
  cutoff: number;
  envAmount: number;
  filterDecay: number;
  resonance: number;
  gain: number;
  delayMix: number;
  delayTime: number;
  delayFeedback: number;
  reverbMix: number;
}

// Delay süreleri 138 BPM'e göre: nokta'lı sekizlik ≈ 0.326 s, sekizlik ≈ 0.217 s
export const LEAD_PRESETS: LeadPreset[] = [
  {
    id: 'trance', name: 'Trance Lead', wave: 'sawtooth', voices: 7, detune: 25,
    attack: 0.01, decay: 0.3, sustain: 0.8, release: 0.15,
    cutoff: 1200, envAmount: 5000, filterDecay: 0.4, resonance: 1,
    gain: 0.25, delayMix: 0.25, delayTime: 0.326, delayFeedback: 0.35, reverbMix: 0.3,
  },
  {
    id: 'pluck', name: 'Pluck', wave: 'sawtooth', voices: 3, detune: 12,
    attack: 0.002, decay: 0.25, sustain: 0, release: 0.08,
    cutoff: 600, envAmount: 4000, filterDecay: 0.15, resonance: 2,
    gain: 0.35, delayMix: 0.3, delayTime: 0.217, delayFeedback: 0.3, reverbMix: 0.2,
  },
  {
    id: 'acid', name: 'Acid', wave: 'sawtooth', voices: 1, detune: 0,
    attack: 0.003, decay: 0.2, sustain: 0.6, release: 0.05,
    cutoff: 300, envAmount: 3000, filterDecay: 0.18, resonance: 12,
    gain: 0.3, delayMix: 0.15, delayTime: 0.326, delayFeedback: 0.3, reverbMix: 0.1,
  },
  {
    id: 'pad', name: 'Soft Pad', wave: 'sawtooth', voices: 5, detune: 15,
    attack: 0.6, decay: 1, sustain: 0.9, release: 0.8,
    cutoff: 900, envAmount: 800, filterDecay: 1.5, resonance: 0.7,
    gain: 0.2, delayMix: 0.1, delayTime: 0.326, delayFeedback: 0.3, reverbMix: 0.5,
  },
];

export const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** n sesi -spread..+spread arasına eşit aralıkla yayar */
export function voiceDetunes(n: number, spread: number): number[] {
  if (n <= 1) return [0];
  return Array.from({ length: n }, (_, i) => -spread + (2 * spread * i) / (n - 1));
}
