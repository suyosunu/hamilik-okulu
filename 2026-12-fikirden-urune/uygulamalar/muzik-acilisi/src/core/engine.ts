import type { LeadPreset } from './lead/presets';

export interface Backend {
  init(): Promise<void>;
  /** hata fırlatabilir; hata durumunda önceki pattern çalmaya devam eder */
  evaluate(code: string): Promise<void>;
  stop(): void;
  nowCycle(): number;
  cps(): number;
  noteOn(midi: number, velocity: number, preset: LeadPreset): void;
  noteOff(midi: number): void;
  /** Tek bir örneği (ör. 'RolandTR909_bd') hemen çalar; velocity 0..127 */
  hit(sample: string, velocity: number): void;
  /** Örnekleri sessizce önceden yükler (ilk vuruş yüklenirken atlanmasın) */
  preload(samples: string[]): void;
  setLeadVolume(v: number): void;
  setLeadBend(b: number): void;
  /** Ses çıkışının işletim sistemi kaynaklı gecikmesi (ms); bilinmiyorsa null */
  outputLatencyMs(): number | null;
  /** Strudel karışımının kazancını `seconds` saniyede `level`'a (0..1) doğrusal kaydırır; seconds <= 0 → hemen */
  fadeTo(level: number, seconds: number): void;
  /** Ana çıkışa (limiter sonrası) bağlı analiz düğümü; başlamadan önce null */
  analyser(): AnalyserNode | null;
}

export type When = 'now' | 'nextCycle' | { cycles: number };

export interface Engine {
  init(): Promise<void>;
  apply(code: string, when: When): Promise<void>;
  stop(): void;
  noteOn(midi: number, velocity: number, preset: LeadPreset): void;
  noteOff(midi: number): void;
  hit(sample: string, velocity: number): void;
  preload(samples: string[]): void;
  setLeadVolume(v: number): void;
  setLeadBend(b: number): void;
  onError(cb: (err: Error) => void): void;
  /** Başarılı her uygulamadan sonra; flushed = bekleyen quantized kodun devreye girmesi */
  onApplied(cb: (e: { code: string; flushed: boolean }) => void): void;
  latencyMs(): number | null;
  fadeTo(level: number, seconds: number): void;
  analyser(): AnalyserNode | null;
  /** Planlayıcının döngü konumu (duyulandan biraz ileride) */
  nowCycle(): number;
  cps(): number;
  readonly pending: boolean;
}

type Timers = { setTimeout: typeof setTimeout; clearTimeout: typeof clearTimeout };

/** `cycles`'ın katı olan bir sonraki döngü sınırına kalan süre (ms). Tam sınırdaysa bir sonrakine. */
export function msUntilCycle(nowCycle: number, cps: number, cycles: number): number {
  const next = (Math.floor(nowCycle / cycles) + 1) * cycles;
  return Math.round(((next - nowCycle) / cps) * 1000);
}

export function createEngine(backend: Backend, timers?: Timers): Engine {
  // Global zamanlayıcılar çağrı anında okunur (testlerdeki sahte zamanlayıcılar da çalışsın)
  const t: Timers = timers ?? ({
    setTimeout: (cb: () => void, ms?: number) => setTimeout(cb, ms),
    clearTimeout: (id?: ReturnType<typeof setTimeout>) => clearTimeout(id),
  } as unknown as Timers);
  const errorHandlers: Array<(err: Error) => void> = [];
  const appliedHandlers: Array<(e: { code: string; flushed: boolean }) => void> = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pendingCode: string | null = null;

  const run = async (code: string, flushed: boolean) => {
    try {
      await backend.evaluate(code);
      appliedHandlers.forEach((cb) => cb({ code, flushed }));
    } catch (e) {
      const err = e instanceof Error ? e : new Error(String(e));
      errorHandlers.forEach((cb) => cb(err));
    }
  };

  return {
    init: () => backend.init(),
    async apply(code, when) {
      // "now" her zaman hemen çalar; bekleyen quantized uygulama (varsa) kendi kodunu korur.
      if (when === 'now') return run(code, false);
      if (timer !== null) {
        // Zaten bekleyen bir quantized uygulama var: kodunu güncelle, zamanlamayı değiştirme.
        pendingCode = code;
        return;
      }
      const cycles = when === 'nextCycle' ? 1 : when.cycles;
      pendingCode = code;
      timer = t.setTimeout(() => {
        const c = pendingCode!;
        timer = null;
        pendingCode = null;
        void run(c, true);
      }, msUntilCycle(backend.nowCycle(), backend.cps(), cycles));
    },
    stop() {
      if (timer !== null) t.clearTimeout(timer);
      timer = null;
      pendingCode = null;
      backend.stop();
    },
    noteOn: (midi, velocity, preset) => backend.noteOn(midi, velocity, preset),
    noteOff: (midi) => backend.noteOff(midi),
    hit: (sample, velocity) => backend.hit(sample, velocity),
    preload: (samples) => backend.preload(samples),
    setLeadVolume: (v) => backend.setLeadVolume(v),
    setLeadBend: (b) => backend.setLeadBend(b),
    onError: (cb) => { errorHandlers.push(cb); },
    onApplied: (cb) => { appliedHandlers.push(cb); },
    latencyMs: () => backend.outputLatencyMs(),
    fadeTo: (level, seconds) => backend.fadeTo(level, seconds),
    analyser: () => backend.analyser(),
    nowCycle: () => backend.nowCycle(),
    cps: () => backend.cps(),
    get pending() { return timer !== null; },
  };
}

/** İlk çağrı hemen, pencere içindeki son çağrı pencere sonunda (trailing) çalışır. */
export function throttle<A extends unknown[]>(fn: (...a: A) => void, ms: number): ((...a: A) => void) & { cancel(): void } {
  let last = -Infinity;
  let trailing: ReturnType<typeof setTimeout> | null = null;
  let lastArgs: A | null = null;
  const throttled = (...args: A) => {
    const now = Date.now();
    if (now - last >= ms && trailing === null) {
      last = now;
      fn(...args);
      return;
    }
    lastArgs = args;
    if (trailing === null) {
      trailing = setTimeout(() => {
        trailing = null;
        last = Date.now();
        fn(...lastArgs!);
      }, Math.max(0, ms - (now - last)));
    }
  };
  throttled.cancel = () => {
    if (trailing !== null) clearTimeout(trailing);
    trailing = null;
  };
  return throttled;
}
