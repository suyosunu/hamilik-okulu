import { evaluate, getAudioContext, getSuperdoughAudioController, hush, initAudio, initStrudel, samples, superdough } from '@strudel/web';
import type { Backend } from './engine';
import { createLeadSynth, type LeadSynth } from './lead/leadSynth';
import { createLimiter, insertLimiter } from './limiter';
import { drumMapUrl } from './sampleSource';

export function createStrudelBackend(): Backend {
  let repl: any = null;
  let initPromise: Promise<void> | null = null;
  let lastEvalError: Error | undefined;
  let lead: LeadSynth | null = null;
  let analyserNode: AnalyserNode | null = null;

  return {
    init() {
      // Tek sefer: init sürerken tekrar Play'e basılırsa aynı promise beklenir; hata olursa yeniden denenebilir.
      initPromise ??= (async () => {
        const r = await initStrudel({
          // Davul örnekleri: yerel klasör önce, internet yedek
          prebake: async () => samples(await drumMapUrl()),
          onEvalError: (err: Error) => { lastEvalError = err; },
        });
        // initStrudel sesi "ilk tıklamada" başlatır; init zaten bir tıklamanın içinde çağrıldığı için
        // o dinleyici bu tıklamayı kaçırır. Worklet'lar (supersaw vb.) için sesi burada açıkça başlatıyoruz.
        await initAudio();
        const ac = getAudioContext();
        // Ana çıkış limiter'ı: Strudel'in karışımı ve lead synth aynı limiter'dan geçer
        const limiter = createLimiter(ac);
        insertLimiter(getSuperdoughAudioController().output.destinationGain, ac.destination, limiter);
        lead = createLeadSynth(ac, limiter.input);
        // Osiloskop için: limiter çıkışından (duyulan her şey) pasif bir dal alınır, sesi değiştirmez
        const an = ac.createAnalyser();
        an.fftSize = 2048;
        limiter.output.connect(an);
        analyserNode = an;
        // Geliştirme modunda ölçüm için (seviye/tepe testi); üretim paketinde yok
        if (import.meta.env.DEV) (globalThis as { __musicaiLimiter?: unknown }).__musicaiLimiter = limiter;
        repl = r;
      })().catch((e) => {
        initPromise = null;
        throw e;
      });
      return initPromise;
    },
    async evaluate(code) {
      lastEvalError = undefined;
      await evaluate(code);
      // repl.evaluate hatayı yutar ve önceki pattern'i çalmaya devam eder; biz hatayı yukarı iletiyoruz.
      if (lastEvalError) throw lastEvalError;
    },
    stop() {
      lead?.allOff();
      if (repl) hush();
    },
    outputLatencyMs() {
      if (!repl) return null;
      const ac = getAudioContext();
      return Math.round(((ac.baseLatency ?? 0) + (ac.outputLatency ?? 0)) * 1000);
    },
    fadeTo(level, seconds) {
      if (!repl) return;
      const g = getSuperdoughAudioController().output.destinationGain.gain;
      const target = Math.min(1, Math.max(0, level));
      const now = getAudioContext().currentTime;
      // Önce süren kaydırmayı iptal edip şimdiki değerden başla (ani sıçrama olmasın)
      const current = g.value;
      g.cancelScheduledValues(now);
      g.setValueAtTime(current, now);
      if (seconds <= 0) g.setValueAtTime(target, now);
      else g.linearRampToValueAtTime(target, now + seconds);
    },
    analyser: () => analyserNode,
    nowCycle: () => (repl ? repl.scheduler.now() : 0),
    cps: () => (repl ? repl.scheduler.cps : 0.5),
    noteOn(midi, velocity, preset) {
      lead?.noteOn(midi, velocity, preset);
    },
    noteOff(midi) {
      lead?.noteOff(midi);
    },
    preload(names) {
      if (!repl) return;
      // Sessiz (gain 0) tetikleme örneği önbelleğe alır
      const t = getAudioContext().currentTime + 0.05;
      for (const s of names) void superdough({ s, gain: 0 }, t, 0.05);
    },
    hit(sample, velocity) {
      if (!repl) return;
      // Küçük bir planlama payı: örnek önbellekteyse anında çalar, yükleniyorsa "geçmiş" sayılıp atlanmaz
      const t = getAudioContext().currentTime + 0.02;
      void superdough({ s: sample, gain: (velocity / 127) * 0.9 }, t, 0.5);
    },
    setLeadVolume(v) {
      lead?.setVolume(v);
    },
    setLeadBend(b) {
      lead?.setBend(b);
    },
  };
}
