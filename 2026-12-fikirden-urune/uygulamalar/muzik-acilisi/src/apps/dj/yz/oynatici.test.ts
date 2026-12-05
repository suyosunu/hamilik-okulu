import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createYzOynatici, YZ_BASLA_KISMA_SN, YZ_DUR_KISMA_SN, YZ_KUYRUK_SN } from './oynatici';
import { parcaOrnekleri, YZ_PARCA, type YzParca } from './parca';
import { toplamSn } from './zaman';

// El yapımı küçük parça: 120 BPM (bir döngü 2 sn), 3 adım × 2 döngü = 6 döngü = 12 sn
const p: YzParca = {
  bpm: 120,
  adimlar: [
    { bolum: 1, dongu: 2, kod: 'a' },
    { bolum: 2, dongu: 2, kod: 'b' },
    { bolum: 3, dongu: 2, kod: 'c' },
  ],
};

/**
 * Sahte motor: döngü konumu sahte saatten türetilir (cps 0.5 → 2 sn/döngü).
 * Strudel gibi: `stop()` sonrası planlayıcı durur ve 0 gösterir; durmuşken `apply('now')`
 * onu yeniden başlatır (`basOfset`: başlangıçtaki küçük eksi sapma). Çağrılar `log`'a yazılır.
 */
function sahteMotor(baslangicDongu = 0, basOfset = 0) {
  const log: string[] = [];
  let taban = Date.now();
  let ofset = baslangicDongu;
  let durmus = false;
  const hatalar: Array<(err: Error) => void> = [];
  const engine = {
    init: vi.fn(async () => { log.push('init'); }),
    preload: vi.fn((names: string[]) => { log.push(`preload(${names.join(' ')})`); }),
    apply: vi.fn(async (kod: string, when: unknown) => {
      log.push(`apply(${kod},${typeof when === 'string' ? when : JSON.stringify(when)})`);
      if (durmus && when === 'now') {
        durmus = false;
        taban = Date.now();
        ofset = basOfset;
      }
    }),
    stop: vi.fn(() => {
      log.push('stop');
      durmus = true;
    }),
    nowCycle: () => (durmus ? 0 : ofset + (Date.now() - taban) / 2000),
    cps: () => 0.5,
    fadeTo: vi.fn((level: number, seconds: number) => { log.push(`fadeTo(${level},${seconds})`); }),
    onError: vi.fn((cb: (err: Error) => void) => { hatalar.push(cb); }),
  };
  /** Strudel değerlendirme hatası bildirir */
  const hataVer = () => hatalar.forEach((cb) => cb(new Error('ham')));
  /** Saat ilerlemeden döngü konumunu atlatır (yavaşlatılmış sekme) */
  const ileri = (dongu: number) => { ofset += dongu; };
  return { engine, log, hataVer, ileri };
}

function kur(o: { djCaliyor?: boolean; parca?: YzParca | null; baslangicDongu?: number; basOfset?: number } = {}) {
  const { engine, log, hataVer, ileri } = sahteMotor(o.baslangicDongu ?? 0, o.basOfset ?? 0);
  let djCaliyor = o.djCaliyor ?? false;
  const djDurdur = vi.fn(() => { log.push('djDurdur'); djCaliyor = false; });
  const oy = createYzOynatici({
    engine,
    djCaliyor: () => djCaliyor,
    djDurdur,
    ...(o.parca === null ? {} : { parca: o.parca ?? p }),
  });
  return { oy, engine, log, djDurdur, hataVer, ileri };
}

const applyler = (log: string[]) => log.filter((l) => l.startsWith('apply'));
const sonFade = (log: string[]) => log.filter((l) => l.startsWith('fadeTo')).at(-1);

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('YZ oynatıcı', () => {
  it('kısma süreleri', () => {
    expect(YZ_BASLA_KISMA_SN).toBe(2);
    expect(YZ_DUR_KISMA_SN).toBe(3);
    expect(YZ_KUYRUK_SN).toBe(1.5);
  });

  it('başlamadan önce snapshot adım 0 ve tüm süreyi gösterir', () => {
    const { oy } = kur();
    expect(oy.getSnapshot()).toEqual({
      durum: 'bos', adim: 0, bolum: 1, bolumAdi: 'Giriş', kalanSn: 12, kod: 'a', hata: null,
    });
  });

  it("DJ durmuşken baslat, motoru durdurup adım 0'ı hemen uygular ve caliyor olur", async () => {
    const { oy, log, djDurdur } = kur({ baslangicDongu: 7.3 });
    await oy.baslat();
    expect(log).toEqual(['init', 'preload()', 'stop', 'fadeTo(1,0)', 'apply(a,now)']);
    expect(djDurdur).not.toHaveBeenCalled();
    expect(oy.getSnapshot().durum).toBe('caliyor');
  });

  it('DJ çalıyorsa önce 2 sn kısar, sonra djDurdur, sonra başlar', async () => {
    const { oy, log } = kur({ djCaliyor: true, baslangicDongu: 7.3 });
    const s = oy.baslat();
    expect(oy.getSnapshot().durum).toBe('basliyor');
    expect(log).toEqual(['fadeTo(0,2)']);
    await vi.advanceTimersByTimeAsync(1999);
    expect(log).toEqual(['fadeTo(0,2)']);
    await vi.advanceTimersByTimeAsync(1);
    // DJ durdu, motor durdu; DJ'in yankı kuyruğu kazanç 0'dayken söner
    expect(log).toEqual(['fadeTo(0,2)', 'djDurdur', 'init', 'preload()', 'stop']);
    await vi.advanceTimersByTimeAsync(1499);
    expect(log).toEqual(['fadeTo(0,2)', 'djDurdur', 'init', 'preload()', 'stop']);
    expect(oy.getSnapshot().durum).toBe('basliyor');
    await vi.advanceTimersByTimeAsync(1);
    await s;
    expect(log).toEqual(['fadeTo(0,2)', 'djDurdur', 'init', 'preload()', 'stop', 'fadeTo(1,0)', 'apply(a,now)']);
    expect(oy.getSnapshot().durum).toBe('caliyor');
  });

  it('adımlar sırayla ve birer kez uygulanır', async () => {
    const { oy, log } = kur();
    await oy.baslat();
    await vi.advanceTimersByTimeAsync(1990); // döngü ~1: b'ye 1 döngüden fazla var
    expect(applyler(log)).toEqual(['apply(a,now)']);
    await vi.advanceTimersByTimeAsync(110); // döngü ~1.05: b'nin başlangıcına (2) 1 döngüden az
    expect(applyler(log)).toEqual(['apply(a,now)', 'apply(b,nextCycle)']);
    await vi.advanceTimersByTimeAsync(1800); // döngü ~1.95: b yeniden uygulanmaz
    expect(applyler(log)).toEqual(['apply(a,now)', 'apply(b,nextCycle)']);
    await vi.advanceTimersByTimeAsync(9000);
    expect(applyler(log)).toEqual(['apply(a,now)', 'apply(b,nextCycle)', 'apply(c,nextCycle)']);
  });

  it('snapshot bölüm, bölüm adı ve kalan süreyi gösterir', async () => {
    const { oy } = kur();
    await oy.baslat();
    expect(oy.getSnapshot()).toEqual({
      durum: 'caliyor', adim: 0, bolum: 1, bolumAdi: 'Giriş', kalanSn: 12, kod: 'a', hata: null,
    });
    await vi.advanceTimersByTimeAsync(4000); // döngü 2
    expect(oy.getSnapshot()).toMatchObject({ adim: 1, bolum: 2, bolumAdi: 'Oryantal', kalanSn: 8, kod: 'b' });
    await vi.advanceTimersByTimeAsync(5000); // döngü 4.5
    expect(oy.getSnapshot()).toMatchObject({ adim: 2, bolum: 3, bolumAdi: 'Kapanış', kalanSn: 3, kod: 'c' });
  });

  it('snapshot değişince aboneler haber alır, değişmeyince yeni nesne yok', async () => {
    const { oy } = kur();
    const cb = vi.fn();
    const birak = oy.subscribe(cb);
    await oy.baslat();
    expect(cb).toHaveBeenCalled();
    const once = oy.getSnapshot();
    await vi.advanceTimersByTimeAsync(100); // kalan saniye aynı
    expect(oy.getSnapshot()).toBe(once);
    cb.mockClear();
    birak();
    await vi.advanceTimersByTimeAsync(4000);
    expect(cb).not.toHaveBeenCalled();
  });

  it('doğal bitişte stop ve bitti', async () => {
    const { oy, log } = kur();
    await oy.baslat();
    await vi.advanceTimersByTimeAsync(11900);
    expect(oy.getSnapshot().durum).toBe('caliyor');
    await vi.advanceTimersByTimeAsync(200);
    expect(oy.getSnapshot()).toMatchObject({ durum: 'bitti', adim: 2, kalanSn: 0 });
    expect(log.slice(-2)).toEqual(['stop', 'fadeTo(1,0)']);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('durdur 3 sn kısar, sonra stop ve bitti', async () => {
    const { oy, log } = kur();
    await oy.baslat();
    await vi.advanceTimersByTimeAsync(3000);
    oy.durdur();
    expect(oy.getSnapshot().durum).toBe('kisiliyor');
    expect(log.at(-1)).toBe('fadeTo(0,3)');
    const n = log.length;
    await vi.advanceTimersByTimeAsync(2999);
    expect(log.length).toBe(n); // kısma sürerken adım uygulanmaz, stop yok
    await vi.advanceTimersByTimeAsync(1);
    // piyano rulosu boşa sorgulamasın: önce sessiz son adım, sonra stop
    expect(log.slice(-2)).toEqual(['apply(c,now)', 'stop']);
    expect(oy.getSnapshot().durum).toBe('bitti'); // son kare hemen
    // kuyruk kazanç 0'dayken söner, sonra kazanç kısa bir rampayla 1'e döner
    await vi.advanceTimersByTimeAsync(1499);
    expect(log.at(-1)).toBe('stop');
    await vi.advanceTimersByTimeAsync(1);
    expect(log.slice(-2)).toEqual(['stop', 'fadeTo(1,0.3)']);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("her bitiş yolunda kazanç 1'e döner", async () => {
    // doğal bitiş
    const a = kur();
    await a.oy.baslat();
    await vi.advanceTimersByTimeAsync(13000);
    expect(a.log.slice(-2)).toEqual(['stop', 'fadeTo(1,0)']);
    // durdur
    const b = kur();
    await b.oy.baslat();
    b.oy.durdur();
    await vi.advanceTimersByTimeAsync(4500);
    expect(b.log.slice(-2)).toEqual(['stop', 'fadeTo(1,0.3)']); // kuyruk penceresi: kısa rampa
    // init hatası (DJ çalarken kısıldıktan sonra)
    const c = kur({ djCaliyor: true });
    c.engine.init.mockRejectedValueOnce(new Error('AudioContext'));
    const s = c.oy.baslat();
    await vi.advanceTimersByTimeAsync(2000);
    await s;
    expect(c.log.slice(-2)).toEqual(['stop', 'fadeTo(1,0)']);
    expect(sonFade(c.log)).toBe('fadeTo(1,0)');
  });

  it('kısma sürerken baslat/durdur yok sayılır', async () => {
    const { oy, log } = kur({ djCaliyor: true });
    const s1 = oy.baslat();
    const s2 = oy.baslat(); // basliyor iken
    await s2;
    expect(log).toEqual(['fadeTo(0,2)']);
    await vi.advanceTimersByTimeAsync(3500);
    await s1;
    expect(log.filter((l) => l === 'init')).toHaveLength(1);
    oy.durdur();
    const n = log.length;
    oy.durdur(); // kisiliyor iken
    await oy.baslat(); // kisiliyor iken
    expect(log.length).toBe(n);
    expect(oy.getSnapshot().durum).toBe('kisiliyor');
    await vi.advanceTimersByTimeAsync(3000);
    expect(log.filter((l) => l === 'fadeTo(0,3)')).toHaveLength(1);
    expect(oy.getSnapshot().durum).toBe('bitti');
  });

  it("DJ'in kısılması sırasında durdur: DJ yine durdurulur, parça başlamaz", async () => {
    const { oy, log, djDurdur } = kur({ djCaliyor: true });
    const s = oy.baslat();
    await vi.advanceTimersByTimeAsync(1000);
    oy.durdur();
    await s;
    await vi.advanceTimersByTimeAsync(4500);
    expect(djDurdur).toHaveBeenCalledTimes(1);
    expect(applyler(log)).toEqual([]); // parça hiç gönderilmedi: sessiz son adım da gerekmez
    expect(log.slice(-2)).toEqual(['stop', 'fadeTo(1,0.3)']);
    expect(oy.getSnapshot().durum).toBe('bitti');
    expect(vi.getTimerCount()).toBe(0);
  });

  it("bitti'den baslat en baştan başlar", async () => {
    const { oy, log } = kur();
    await oy.baslat();
    await vi.advanceTimersByTimeAsync(5000);
    oy.durdur();
    await vi.advanceTimersByTimeAsync(4500);
    expect(oy.getSnapshot().durum).toBe('bitti');
    log.length = 0;
    await oy.baslat();
    expect(log).toEqual(['init', 'preload()', 'stop', 'fadeTo(1,0)', 'apply(a,now)']);
    expect(oy.getSnapshot()).toMatchObject({ durum: 'caliyor', adim: 0, kalanSn: 12, kod: 'a' });
    await vi.advanceTimersByTimeAsync(2100);
    expect(applyler(log)).toEqual(['apply(a,now)', 'apply(b,nextCycle)']);
  });

  it("bitti'den kuyruk beklemesi sürerken baslat: kazancı kendisi açar, geç fadeTo gelmez", async () => {
    const { oy, log } = kur();
    await oy.baslat();
    oy.durdur();
    await vi.advanceTimersByTimeAsync(3500); // bitti, kuyruk beklemesi sürüyor
    expect(oy.getSnapshot().durum).toBe('bitti');
    expect(log.at(-1)).toBe('stop');
    log.length = 0;
    await oy.baslat();
    expect(log).toEqual(['init', 'preload()', 'stop', 'fadeTo(1,0)', 'apply(a,now)']);
    await vi.advanceTimersByTimeAsync(3000);
    expect(log.filter((l) => l.startsWith('fadeTo'))).toEqual(['fadeTo(1,0)']);
    expect(oy.getSnapshot().durum).toBe('caliyor');
  });

  it("başlangıçta eksi döngü konumu c0'ı kaydırmaz", async () => {
    const { oy, log } = kur({ basOfset: -0.05 });
    await oy.baslat();
    expect(oy.getSnapshot()).toMatchObject({ adim: 0, kalanSn: 12 });
    await vi.advanceTimersByTimeAsync(1990); // döngü ~0.95
    expect(applyler(log)).toEqual(['apply(a,now)']);
    await vi.advanceTimersByTimeAsync(210); // döngü ~1.05
    expect(applyler(log)).toEqual(['apply(a,now)', 'apply(b,nextCycle)']);
    await vi.advanceTimersByTimeAsync(2000); // döngü ~2.05
    expect(oy.getSnapshot()).toMatchObject({ adim: 1, kod: 'b' });
  });

  it('geç kalan adım hemen (now) uygulanır', async () => {
    const { oy, log, ileri } = kur();
    await oy.baslat();
    ileri(2.5); // tik çalışmadan b'nin başlangıcı (2) geçildi
    await vi.advanceTimersByTimeAsync(50);
    expect(applyler(log)).toEqual(['apply(a,now)', 'apply(b,now)']);
    expect(oy.getSnapshot()).toMatchObject({ adim: 1, kod: 'b' });
    ileri(2); // döngü ~4.5: c de geçildi
    await vi.advanceTimersByTimeAsync(50);
    expect(applyler(log)).toEqual(['apply(a,now)', 'apply(b,now)', 'apply(c,now)']);
    expect(oy.getSnapshot()).toMatchObject({ adim: 2, kod: 'c' });
  });

  it('adım 0 duyulurken değerlendirme hatası: hata ve bos', async () => {
    const { oy, log, hataVer } = kur();
    hataVer(); // bos iken yok sayılır
    expect(oy.getSnapshot()).toMatchObject({ durum: 'bos', hata: null });
    await oy.baslat();
    await vi.advanceTimersByTimeAsync(1000);
    hataVer();
    expect(oy.getSnapshot()).toMatchObject({ durum: 'bos', hata: 'Ses başlatılamadı', adim: 0 });
    expect(log.slice(-2)).toEqual(['stop', 'fadeTo(1,0)']);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('adım 0 uygulanırken gelen hata (gerçek motor gibi) başlatmayı sakin bitirir', async () => {
    const { oy, engine, log, hataVer } = kur();
    engine.apply.mockImplementationOnce(async (kod: string, when: unknown) => {
      log.push(`apply(${kod},${String(when)})`);
      hataVer();
    });
    await oy.baslat();
    expect(oy.getSnapshot()).toMatchObject({ durum: 'bos', hata: 'Ses başlatılamadı' });
    expect(log.slice(-2)).toEqual(['stop', 'fadeTo(1,0)']);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("DJ kısılırken gelen hata (DJ'in kodu) yok sayılır", async () => {
    const { oy, hataVer } = kur({ djCaliyor: true });
    const s = oy.baslat();
    hataVer();
    expect(oy.getSnapshot()).toMatchObject({ durum: 'basliyor', hata: null });
    await vi.advanceTimersByTimeAsync(3500);
    await s;
    expect(oy.getSnapshot().durum).toBe('caliyor');
  });

  it('sonraki adımlarda değerlendirme hatası: parça sürer', async () => {
    const { oy, log, hataVer } = kur();
    await oy.baslat();
    await vi.advanceTimersByTimeAsync(2100); // b gönderildi
    const n = log.length;
    hataVer();
    expect(oy.getSnapshot()).toMatchObject({ durum: 'caliyor', hata: null });
    expect(log.length).toBe(n);
    await vi.advanceTimersByTimeAsync(4000);
    expect(applyler(log)).toEqual(['apply(a,now)', 'apply(b,nextCycle)', 'apply(c,nextCycle)']);
  });

  it('init reddederse hata ve bos', async () => {
    const { oy, engine, log } = kur();
    engine.init.mockRejectedValueOnce(new Error('NotAllowedError: ham metin'));
    await oy.baslat();
    expect(oy.getSnapshot()).toMatchObject({ durum: 'bos', hata: 'Ses başlatılamadı', adim: 0, kalanSn: 12 });
    expect(applyler(log)).toEqual([]);
    expect(log.slice(-2)).toEqual(['stop', 'fadeTo(1,0)']);
    expect(vi.getTimerCount()).toBe(0);
    // sonraki baslat hatayı temizler
    await oy.baslat();
    expect(oy.getSnapshot()).toMatchObject({ durum: 'caliyor', hata: null });
  });

  it('sonraki adımın apply’ı reddederse hata ve bos', async () => {
    const { oy, engine, log } = kur();
    await oy.baslat();
    engine.apply.mockRejectedValueOnce(new Error('ham'));
    await vi.advanceTimersByTimeAsync(2100);
    expect(oy.getSnapshot()).toMatchObject({ durum: 'bos', hata: 'Ses başlatılamadı' });
    expect(log.slice(-2)).toEqual(['stop', 'fadeTo(1,0)']);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("kapat bitti'den bos'a", async () => {
    const { oy } = kur();
    oy.kapat(); // bos iken bir şey yapmaz
    expect(oy.getSnapshot().durum).toBe('bos');
    await oy.baslat();
    oy.kapat(); // caliyor iken yok sayılır
    expect(oy.getSnapshot().durum).toBe('caliyor');
    oy.durdur();
    await vi.advanceTimersByTimeAsync(3000);
    oy.kapat();
    expect(oy.getSnapshot()).toEqual({
      durum: 'bos', adim: 0, bolum: 1, bolumAdi: 'Giriş', kalanSn: 12, kod: 'a', hata: null,
    });
  });

  it("parçanın davul örnekleri init'ten sonra, adım 0'dan önce önyüklenir", async () => {
    const davullu: YzParca = {
      bpm: 120,
      adimlar: [
        { bolum: 1, dongu: 2, kod: '$: s("bd [~ hh]").bank("RolandTR909")' },
        { bolum: 3, dongu: 2, kod: '$: silence' },
      ],
    };
    const { oy, log } = kur({ parca: davullu });
    await oy.baslat();
    expect(log).toEqual([
      'init', 'preload(RolandTR909_bd RolandTR909_hh)', 'stop', 'fadeTo(1,0)', `apply(${davullu.adimlar[0].kod},now)`,
    ]);
  });

  it('elle durdurmada sessiz son adım (now) stop’tan önce uygulanır', async () => {
    const { oy, log } = kur();
    await oy.baslat();
    await vi.advanceTimersByTimeAsync(2100); // b gönderildi
    oy.durdur();
    log.length = 0;
    await vi.advanceTimersByTimeAsync(3000);
    expect(log).toEqual(['apply(c,now)', 'stop']);
    await vi.advanceTimersByTimeAsync(1500);
    expect(log).toEqual(['apply(c,now)', 'stop', 'fadeTo(1,0.3)']);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('varsayılan parça YZ_PARCA', async () => {
    const { oy, log } = kur({ parca: null });
    expect(oy.getSnapshot()).toMatchObject({ kod: YZ_PARCA.adimlar[0].kod, kalanSn: Math.ceil(toplamSn(YZ_PARCA) - 1e-6) });
    await oy.baslat();
    expect(applyler(log)).toEqual([`apply(${YZ_PARCA.adimlar[0].kod},now)`]);
    expect(log[1]).toBe(`preload(${parcaOrnekleri(YZ_PARCA).join(' ')})`);
    oy.durdur();
    await vi.advanceTimersByTimeAsync(3000);
  });
});
