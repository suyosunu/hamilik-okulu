// Sunumun kendi Strudel sesi. DJ aracının arka ucunu (src/core/strudelBackend.ts) örnek alır ama import etmez:
// DJ aracında ileride yapılacak bir değişiklik sunumu bozmasın (spec §4).
import { createLimiter, insertLimiter } from './limiter';
import { drumMapUrl } from './ornekler';
import { baslatmaHatasi } from './hata';

/** `@strudel/web`'in sunumun kullandığı kısmı. Testlerde sahtesi verilir. */
export interface StrudelApi {
  initStrudel(o: object): Promise<unknown>;
  initAudio(): Promise<void>;
  evaluate(code: string): Promise<unknown>;
  hush(): void;
  samples(url: string): Promise<unknown>;
  getAudioContext(): AudioContext;
  getSuperdoughAudioController(): { output: { destinationGain: AudioNode } };
}

export interface Ses {
  /** Strudel'i ve sesi bir kez başlatır. Bir tuş/tıklama sonrasında çağrılmalıdır (tarayıcı kuralı). */
  baslat(): Promise<void>;
  /**
   * Kodu çalar; gerekirse önce başlatmayı bekler. Hatalı kodda Error fırlatır, önceki kod çalmaya devam eder.
   * Ses başlatılamazsa `baslatmaHatasi` (hata.ts) fırlatır.
   * Sırada beklerken daha yeni bir `cal` gelirse bu kod hiç çalınmaz ve promise hatasız biter (art arda tuşa basılınca ses ekrandan geri kalmasın).
   */
  cal(kod: string): Promise<void>;
  /** Şu an hatasız çalan bir kod var mı: bir kod hatasız çalındı ve o zamandan beri susturulmadı (kapı kuralı) */
  caldi(): boolean;
  /** Sesi keser. Hiç başlamadıysa bir şey yapmaz; başlatma sürerken çağrılırsa bekleyen kod çalmaz. */
  sustur(): void;
  /** Çubuklar için frekans ölçer; başlamadan önce null. */
  analyser(): AnalyserNode | null;
  /** Limiter çıkışı (kayıt için); başlamadan önce null. */
  cikis(): AudioNode | null;
}

interface Hazir {
  api: StrudelApi;
  analyser: AnalyserNode;
  cikis: AudioNode;
}

/** Varsayılan api `@strudel/web`'dir; tarayıcı dışında yüklenemediği için ilk kullanımda içe aktarılır. */
export function createSes(api?: StrudelApi): Ses {
  let hazir: Hazir | null = null;
  let baslatma: Promise<void> | null = null;
  let sonHata: Error | undefined;
  // cal çağrıları sırayla işlenir: hata doğru koda ait olsun, çalma sırası korunsun
  let kuyruk: Promise<unknown> = Promise.resolve();
  // Her susturmada artar: susturmadan önce istenmiş ama henüz çalmamış kod artık çalmaz
  let nesil = 0;
  // Son istenen cal'ın sırası: sırada bekleyen daha eski istekler atlanır
  let sonIstek = 0;
  let caldi = false;

  const apiAl = async (): Promise<StrudelApi> => api ?? ((await import('@strudel/web')) as StrudelApi);

  function baslat(): Promise<void> {
    // Tek sefer: başlatma sürerken tekrar çağrılırsa aynı promise beklenir; hata olursa yeniden denenebilir.
    baslatma ??= (async () => {
      const s = await apiAl();
      await s.initStrudel({
        // Davul örnekleri: yerel klasör önce, internet yedek. Yüklenemezse (internet yok, yerel klasör yok)
        // başlatma yine sürer: yalnızca davullar susar, synth sesleri çalar.
        prebake: async () => {
          try {
            await s.samples(await drumMapUrl());
          } catch (e) {
            console.warn('Davul örnekleri yüklenemedi; davulsuz devam ediliyor.', e);
          }
        },
        onEvalError: (err: Error) => {
          sonHata = err;
        },
      });
      // initStrudel sesi "ilk tıklamada" başlatır; biz zaten bir tuşun içindeyiz, sesi burada açıkça başlatıyoruz.
      await s.initAudio();
      const ac = s.getAudioContext();
      // Ana çıkış limiter'ı: ani ses patlamaları hoparlöre gitmesin
      const limiter = createLimiter(ac);
      insertLimiter(s.getSuperdoughAudioController().output.destinationGain, ac.destination, limiter);
      // Çubuklar için: limiter çıkışını dinleyen küçük bir frekans ölçer (hoparlöre bağlı değil)
      const analyser = ac.createAnalyser();
      analyser.fftSize = 256;
      limiter.output.connect(analyser);
      hazir = { api: s, analyser, cikis: limiter.output };
    })().catch((e: unknown) => {
      baslatma = null;
      throw baslatmaHatasi(e);
    });
    return baslatma;
  }

  function cal(kod: string): Promise<void> {
    const istekNesli = nesil;
    const istekNo = ++sonIstek;
    const is = kuyruk.then(async () => {
      await baslat();
      // Arada susturulduysa ya da daha yeni bir kod istendiyse bu kod çalmaz
      if (istekNesli !== nesil || istekNo !== sonIstek || !hazir) return;
      sonHata = undefined;
      await hazir.api.evaluate(kod);
      // Değerlendirme sürerken susturulduysa, yeni başlayan çalmayı da kes
      if (istekNesli !== nesil) hazir.api.hush();
      // strudel hatayı yutar ve önceki pattern'i çalmaya devam eder; biz hatayı yukarı iletiyoruz
      if (sonHata) throw sonHata;
      if (istekNesli === nesil) caldi = true;
    });
    kuyruk = is.catch(() => {});
    return is;
  }

  return {
    baslat,
    cal,
    sustur() {
      nesil++;
      caldi = false;
      hazir?.api.hush();
    },
    analyser: () => hazir?.analyser ?? null,
    cikis: () => hazir?.cikis ?? null,
    caldi: () => caldi,
  };
}
