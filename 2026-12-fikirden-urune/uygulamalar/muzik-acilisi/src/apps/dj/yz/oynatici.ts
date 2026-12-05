import type { Engine } from '../../../core/engine';
import { parcaOrnekleri, YZ_PARCA, type BolumNo, type YzParca } from './parca';
import { adimBaslangici, konum, toplamDongu } from './zaman';

// "YZ sahnede" oynatıcısı: önceden yazılmış parçayı DJ'in motoruyla çalar.
// Parçanın kalıpları Strudel'in mutlak döngüsüne göre yazılmıştır (akor dizileri, slow(8)
// süpürmeleri); bu yüzden başlarken motor durdurulur (döngü 0'a döner) ve adım 0 hemen
// uygulanır. Sonraki adımlar, başlangıçlarına 1 döngüden az kalınca `nextCycle` ile birer kez
// uygulanır, böylece tam ölçü başında devreye girerler.

export type YzDurumAdi = 'bos' | 'basliyor' | 'caliyor' | 'kisiliyor' | 'bitti';

export interface YzDurum {
  durum: YzDurumAdi;
  adim: number;
  bolum: BolumNo;
  bolumAdi: string;
  kalanSn: number;
  /** Şu an duyulan adımın kodu */
  kod: string;
  hata: string | null;
}

export interface YzOynatici {
  getSnapshot(): YzDurum;
  subscribe(cb: () => void): () => void;
  /** 'bos' | 'bitti' iken; diğer durumlarda yok sayılır */
  baslat(): Promise<void>;
  /** 'basliyor' | 'caliyor' iken 3 sn kısar → 'bitti'; diğerlerinde yok sayılır */
  durdur(): void;
  /** 'bitti' → 'bos' */
  kapat(): void;
}

export const YZ_BASLA_KISMA_SN = 2;
export const YZ_DUR_KISMA_SN = 3;
/**
 * `stop()` (hush) yankı/gecikme kuyruklarını kesmez: kazanç 0'da bu kadar beklenir,
 * sonra 1'e döner (DJ'in ya da parçanın kuyruğu geri patlamasın)
 */
export const YZ_KUYRUK_SN = 1.5;
/** Kuyruk beklemesinden sonra kazancın 1'e dönüş rampası (sn): ani sıçrama tıkırdamasın */
export const YZ_KUYRUK_RAMPA_SN = 0.3;

/** Zamanlayıcı aralığı (ms) */
const TIK_MS = 50;
const HATA = 'Ses başlatılamadı';

type Timers = {
  setTimeout: typeof setTimeout;
  clearTimeout: typeof clearTimeout;
  setInterval: typeof setInterval;
  clearInterval: typeof clearInterval;
};

export function createYzOynatici(d: {
  engine: Pick<Engine, 'init' | 'preload' | 'apply' | 'stop' | 'nowCycle' | 'cps' | 'fadeTo' | 'onError'>;
  djCaliyor(): boolean;
  djDurdur(): void;
  parca?: YzParca;
  timers?: Timers;
}): YzOynatici {
  const { engine } = d;
  const parca = d.parca ?? YZ_PARCA;
  const toplam = toplamDongu(parca);
  const ornekler = parcaOrnekleri(parca);
  /** Parçanın sessiz son adımı: elle durdurmada stop'tan önce uygulanır */
  const sonKod = parca.adimlar[parca.adimlar.length - 1]?.kod ?? '';
  // Global zamanlayıcılar çağrı anında okunur (testlerdeki sahte zamanlayıcılar da çalışsın)
  const t: Timers = d.timers ?? ({
    setTimeout: (cb: () => void, ms?: number) => setTimeout(cb, ms),
    clearTimeout: (id?: ReturnType<typeof setTimeout>) => clearTimeout(id),
    setInterval: (cb: () => void, ms?: number) => setInterval(cb, ms),
    clearInterval: (id?: ReturnType<typeof setInterval>) => clearInterval(id),
  } as unknown as Timers);

  const dinleyiciler = new Set<() => void>();

  /** Belirli bir döngü konumunun snapshot alanları */
  const konumdan = (gecen: number) => {
    const k = konum(parca, gecen);
    return { adim: k.adim, bolum: k.bolum, bolumAdi: k.bolumAdi, kalanSn: k.kalanSn, kod: parca.adimlar[k.adim]?.kod ?? '' };
  };

  let snap: YzDurum = { durum: 'bos', ...konumdan(0), hata: null };

  /** Yalnızca bir alan değiştiyse yeni nesne üretir ve haber verir */
  const guncelle = (yeni: Partial<YzDurum>) => {
    const s = { ...snap, ...yeni };
    const degisti = (Object.keys(s) as Array<keyof YzDurum>).some((k) => s[k] !== snap[k]);
    if (!degisti) return;
    snap = s;
    dinleyiciler.forEach((cb) => cb());
  };

  // Her başlatma/bitiş oturumu artırır; geç gelen async sonuçlar eski oturuma aitse yok sayılır
  let oturum = 0;
  let c0 = 0;
  /** Uygulanmış son adımın sırası; -1 = adım 0 henüz gönderilmedi */
  let uygulanan = -1;
  let tik: ReturnType<typeof setInterval> | null = null;
  let kisma: ReturnType<typeof setTimeout> | null = null;
  /** Kuyruk beklemesi bitince kazancı 1'e döndüren zamanlayıcı */
  let kuyruk: ReturnType<typeof setTimeout> | null = null;
  /** baslat içindeki beklemenin zamanlayıcısı ve bekleyeni serbest bırakan çözücü */
  let bekleme: { id: ReturnType<typeof setTimeout>; coz: () => void } | null = null;
  /** DJ kısılmaya başladı ama henüz djDurdur çağrılmadı */
  let djDurdurulacak = false;

  const temizle = () => {
    if (tik !== null) t.clearInterval(tik);
    tik = null;
    if (kisma !== null) t.clearTimeout(kisma);
    kisma = null;
    if (kuyruk !== null) t.clearTimeout(kuyruk);
    kuyruk = null;
    if (bekleme !== null) {
      t.clearTimeout(bekleme.id);
      const { coz } = bekleme;
      bekleme = null;
      coz(); // baslat askıda kalmasın; oturum değiştiği için devam etmez
    }
  };

  /**
   * Her çıkış yolu: zamanlayıcılar temizlenir, motor durur, kazanç 1'e döner.
   * `kuyrukla`: kazanç 0'da kalırken önce yankı kuyruğu sönsün (elle durdurma).
   */
  const bitir = (son: YzDurum, kuyrukla = false) => {
    oturum++;
    temizle();
    if (djDurdurulacak) {
      djDurdurulacak = false;
      d.djDurdur();
    }
    engine.stop();
    if (kuyrukla) {
      guncelle(son);
      kuyruk = t.setTimeout(() => {
        kuyruk = null;
        engine.fadeTo(1, YZ_KUYRUK_RAMPA_SN);
      }, YZ_KUYRUK_SN * 1000);
      return;
    }
    engine.fadeTo(1, 0);
    guncelle(son);
  };

  const hataylaBitir = () => bitir({ ...snap, durum: 'bos', ...konumdan(0), hata: HATA });

  // Strudel değerlendirme hatası: yalnızca adım 0 duyulurken parçayı sakin bir hatayla bitirir.
  // Sonraki adımlarda Strudel önceki kalıbı çalmayı sürdürür, parça devam eder.
  engine.onError(() => {
    if (snap.durum !== 'basliyor' && snap.durum !== 'caliyor') return;
    if (uygulanan === 0) hataylaBitir();
  });

  const bekle = (ms: number) =>
    new Promise<void>((coz) => {
      bekleme = { id: t.setTimeout(() => { bekleme = null; coz(); }, ms), coz };
    });

  const uygula = (i: number, when: 'now' | 'nextCycle') => {
    const no = oturum;
    engine.apply(parca.adimlar[i].kod, when).catch(() => {
      if (no === oturum) hataylaBitir();
    });
  };

  const tikla = () => {
    const gecen = engine.nowCycle() - c0;
    if (gecen >= toplam) {
      bitir({ ...snap, durum: 'bitti', ...konumdan(toplam) });
      return;
    }
    const k = konumdan(gecen);
    // Adım geç kaldıysa (ör. arka planda yavaşlatılmış sekme) hemen uygula: kalıplar mutlak
    // döngüyü izlediği için 'now' da doğru yere oturur
    if (k.adim > uygulanan) {
      uygulanan = k.adim;
      uygula(uygulanan, 'now');
    }
    // Sonraki adımın başlangıcına 1 döngüden az kaldıysa bir kez uygula (ölçü başında girer)
    if (uygulanan + 1 < parca.adimlar.length && adimBaslangici(parca, uygulanan + 1) - gecen < 1) {
      uygulanan++;
      uygula(uygulanan, 'nextCycle');
    }
    guncelle(k);
  };

  return {
    getSnapshot: () => snap,
    subscribe(cb) {
      dinleyiciler.add(cb);
      return () => { dinleyiciler.delete(cb); };
    },

    async baslat() {
      if (snap.durum !== 'bos' && snap.durum !== 'bitti') return;
      // Önceki durdurmanın kuyruk zamanlayıcısı iptal: kazancı aşağıda bu oturum kendisi açar
      temizle();
      const no = ++oturum;
      uygulanan = -1;
      guncelle({ durum: 'basliyor', ...konumdan(0), hata: null });
      try {
        const djKisildi = d.djCaliyor();
        if (djKisildi) {
          djDurdurulacak = true;
          engine.fadeTo(0, YZ_BASLA_KISMA_SN);
          await bekle(YZ_BASLA_KISMA_SN * 1000);
          if (no !== oturum) return;
          djDurdurulacak = false;
          d.djDurdur();
        }
        await engine.init();
        if (no !== oturum) return;
        // superdough yüklenmekte olan örneğin vuruşunu atlar: davullar ilk girişlerinden çok önce yüklensin
        engine.preload(ornekler);
        // Durmuş planlayıcı döngü 0'dan başlar: parçanın 1. ölçüsü tam başta duyulur
        engine.stop();
        if (djKisildi) {
          // DJ'in yankı kuyruğu kazanç 0'dayken sönsün
          await bekle(YZ_KUYRUK_SN * 1000);
          if (no !== oturum) return;
        }
        engine.fadeTo(1, 0);
        uygulanan = 0;
        await engine.apply(parca.adimlar[0].kod, 'now');
        if (no !== oturum) return;
        // Başladıktan hemen sonra planlayıcı biraz eksi gösterebilir (-0.05 gibi): yuvarla, 0'ın altına inme
        c0 = Math.max(0, Math.round(engine.nowCycle()));
        guncelle({ durum: 'caliyor' });
        tik = t.setInterval(tikla, TIK_MS);
        tikla();
      } catch {
        if (no === oturum) hataylaBitir();
      }
    },

    durdur() {
      if (snap.durum !== 'basliyor' && snap.durum !== 'caliyor') return;
      const no = ++oturum;
      temizle();
      guncelle({ durum: 'kisiliyor' });
      engine.fadeTo(0, YZ_DUR_KISMA_SN);
      kisma = t.setTimeout(() => {
        kisma = null;
        const son = () => { if (no === oturum) bitir({ ...snap, durum: 'bitti' }, true); };
        // Piyano rulosu stop'tan sonra da son kalıbı sorgulamayı sürdürür: önce sessiz son adım
        // (yalnızca parçadan bir adım gönderildiyse; DJ kısılırken durdurulduysa motorda DJ'in kodu var)
        if (uygulanan < 0) son();
        else engine.apply(sonKod, 'now').catch(() => {}).then(son);
      }, YZ_DUR_KISMA_SN * 1000);
    },

    kapat() {
      if (snap.durum !== 'bitti') return;
      guncelle({ durum: 'bos', ...konumdan(0), hata: null });
    },
  };
}
