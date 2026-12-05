// Sunumun kendi kopyası (src/core/limiter.ts ile aynı değerler). Sunum DJ kodunu import etmez; bkz. spec §4.
/**
 * Ana çıkış limiter'ı: çok hızlı, sert bir kompresör. Efektler üst üste binse bile sinyal
 * tavanı (0 dBFS) aşıp kırpılmasın, ani ses patlamaları olmasın.
 */
export const LIMITER = {
  /** Giriş kısıcı: karışım zaten sıcak; normal çalmada limiter neredeyse hiç devreye girmesin, sadece tepeleri yakalasın */
  inputGain: 0.7,
  /** dBFS; bunun üstü 20:1 ile bastırılır */
  threshold: -3,
  knee: 0,
  ratio: 20,
  attack: 0.002,
  release: 0.12,
  /** Limiter sonrası kazanç: tavanın altında biraz pay */
  outputGain: 0.9,
};

export interface Limiter {
  input: AudioNode;
  compressor: DynamicsCompressorNode;
  output: AudioNode;
}

export function createLimiter(ctx: BaseAudioContext): Limiter {
  const t = ctx.currentTime;
  const trim = ctx.createGain();
  trim.gain.setValueAtTime(LIMITER.inputGain, t);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.setValueAtTime(LIMITER.threshold, t);
  comp.knee.setValueAtTime(LIMITER.knee, t);
  comp.ratio.setValueAtTime(LIMITER.ratio, t);
  comp.attack.setValueAtTime(LIMITER.attack, t);
  comp.release.setValueAtTime(LIMITER.release, t);
  const out = ctx.createGain();
  out.gain.setValueAtTime(LIMITER.outputGain, t);
  trim.connect(comp);
  comp.connect(out);
  return { input: trim, compressor: comp, output: out };
}

/** `source → destination` bağlantısının arasına limiter'ı yerleştirir */
export function insertLimiter(source: AudioNode, destination: AudioNode, limiter: Limiter): void {
  source.disconnect(destination);
  source.connect(limiter.input);
  limiter.output.connect(destination);
}
