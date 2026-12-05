import { describe, expect, test, vi } from 'vitest';
import { createYedek, kaydet, kayitModu, yedekDosyaAdi, yedekYolu, type SesLike } from './yedek';

describe('yedek dosya adı ve yolu', () => {
  test('dosya adı sayfa ve adımdan kurulur', () => {
    expect(yedekDosyaAdi('enstruman', 2)).toBe('enstruman-2.webm');
    expect(yedekDosyaAdi('his', 0)).toBe('his-0.webm');
  });
  test('yol /sunum/yedek/ önekini taşır', () => {
    expect(yedekYolu('enstruman', 2)).toBe('/sunum/yedek/enstruman-2.webm');
  });
});

describe('kayıt modu', () => {
  test('yalnızca ?kayit=1', () => {
    expect(kayitModu('?kayit=1')).toBe(true);
    expect(kayitModu('?x=2&kayit=1')).toBe(true);
    expect(kayitModu('')).toBe(false);
    expect(kayitModu('?kayit=0')).toBe(false);
    expect(kayitModu('?kayit=')).toBe(false);
    expect(kayitModu('?kayit=10')).toBe(false);
  });
});

class SahteSes implements SesLike {
  src = '';
  loop = false;
  oynadi = 0;
  durdu = 0;
  oynatSonucu: Promise<void> = Promise.resolve();
  private dinleyiciler: Record<string, Array<() => void>> = {};
  constructor(src: string) {
    this.src = src;
  }
  play() {
    this.oynadi++;
    return this.oynatSonucu;
  }
  pause() {
    this.durdu++;
  }
  addEventListener(t: string, f: () => void) {
    (this.dinleyiciler[t] ??= []).push(f);
  }
  removeEventListener(t: string, f: () => void) {
    this.dinleyiciler[t] = (this.dinleyiciler[t] ?? []).filter((x) => x !== f);
  }
  tetikle(t: string) {
    (this.dinleyiciler[t] ?? []).slice().forEach((f) => f());
  }
}

function kur() {
  const sesler: SahteSes[] = [];
  const yedek = createYedek((yol) => {
    const s = new SahteSes(yol);
    sesler.push(s);
    return s;
  });
  return { yedek, sesler };
}

const mikro = () => new Promise<void>((r) => setTimeout(r, 0));

describe('yedek çalıcı', () => {
  test('cal: döngüde çalar ve çalan yolu bildirir', () => {
    const { yedek, sesler } = kur();
    yedek.cal('/a.webm');
    expect(sesler[0].loop).toBe(true);
    expect(sesler[0].oynadi).toBe(1);
    expect(yedek.calan()).toBe('/a.webm');
  });

  test('dur: durdurur; ikinci dur zararsız', () => {
    const { yedek, sesler } = kur();
    yedek.cal('/a.webm');
    yedek.dur();
    expect(sesler[0].durdu).toBe(1);
    expect(yedek.calan()).toBeNull();
    yedek.dur();
    expect(sesler[0].durdu).toBe(1);
  });

  test('yeni cal öncekini durdurur', () => {
    const { yedek, sesler } = kur();
    yedek.cal('/a.webm');
    yedek.cal('/b.webm');
    expect(sesler[0].durdu).toBe(1);
    expect(yedek.calan()).toBe('/b.webm');
  });

  test('error olayı: dosya yok sayılır, çalma biter', () => {
    const { yedek, sesler } = kur();
    yedek.cal('/a.webm');
    sesler[0].tetikle('error');
    expect(yedek.eksik('/a.webm')).toBe(true);
    expect(yedek.eksik('/b.webm')).toBe(false);
    expect(yedek.calan()).toBeNull();
  });

  test('play NotSupportedError ile reddedilirse (kaynak açılamadı) dosya yok sayılır', async () => {
    const s = new SahteSes('/x');
    s.oynatSonucu = Promise.reject(new DOMException('kaynak yok', 'NotSupportedError'));
    const y = createYedek(() => s);
    y.cal('/x');
    await mikro();
    expect(y.eksik('/x')).toBe(true);
    expect(y.reddedildi('/x')).toBe(false);
    expect(y.calan()).toBeNull();
  });

  test('play başka bir nedenle reddedilirse (ör. NotAllowedError) dosya yok sayılmaz, yeniden denenebilir', async () => {
    const s = new SahteSes('/x');
    s.oynatSonucu = Promise.reject(new DOMException('izin yok', 'NotAllowedError'));
    let ilk = true;
    const f = vi.fn();
    const y = createYedek((yol) => {
      if (ilk) {
        ilk = false;
        return s;
      }
      return new SahteSes(yol);
    });
    y.abone(f);
    y.cal('/x');
    await mikro();
    expect(y.eksik('/x')).toBe(false);
    expect(y.reddedildi('/x')).toBe(true);
    expect(y.reddedildi('/y')).toBe(false);
    expect(y.calan()).toBeNull();
    expect(f).toHaveBeenCalledTimes(2); // cal + red
    // yeniden deneme çalar ve red durumu kalkar
    y.cal('/x');
    expect(y.calan()).toBe('/x');
    expect(y.reddedildi('/x')).toBe(false);
  });

  test('dur red durumunu da temizler ve haber verir', async () => {
    const s = new SahteSes('/x');
    s.oynatSonucu = Promise.reject(new DOMException('izin yok', 'NotAllowedError'));
    const y = createYedek(() => s);
    y.cal('/x');
    await mikro();
    const f = vi.fn();
    y.abone(f);
    y.dur();
    expect(y.reddedildi('/x')).toBe(false);
    expect(f).toHaveBeenCalledTimes(1);
  });

  test('durdurulmuş sesin gecikmiş reddi (AbortError) dosyayı yok saymaz', async () => {
    const s = new SahteSes('/x');
    s.oynatSonucu = Promise.reject(new Error('AbortError'));
    const y = createYedek(() => s);
    y.cal('/x');
    y.dur();
    await mikro();
    expect(y.eksik('/x')).toBe(false);
  });

  test('eksik dosyaya tekrar cal çalmaz', () => {
    const { yedek, sesler } = kur();
    yedek.cal('/a.webm');
    sesler[0].tetikle('error');
    yedek.cal('/a.webm');
    expect(sesler).toHaveLength(1);
    expect(yedek.calan()).toBeNull();
  });

  test('abone değişikliklerde haber alır; abonelik iptal edilebilir', () => {
    const { yedek } = kur();
    const f = vi.fn();
    const iptal = yedek.abone(f);
    yedek.cal('/a.webm');
    yedek.dur();
    expect(f).toHaveBeenCalledTimes(2);
    iptal();
    yedek.cal('/a.webm');
    expect(f).toHaveBeenCalledTimes(2);
  });
});

// Kayıt: sahte AudioNode, MediaStreamDestination ve MediaRecorder
function kayitKur() {
  const dest = { stream: {} as MediaStream };
  const baglandi: unknown[] = [];
  const ayrildi: unknown[] = [];
  const cikis = {
    context: { createMediaStreamDestination: () => dest },
    connect: (d: unknown) => baglandi.push(d),
    disconnect: (d: unknown) => ayrildi.push(d),
  } as unknown as AudioNode;
  const kaydediciler: SahteKaydedici[] = [];
  class SahteKaydedici {
    ondataavailable: ((e: { data: Blob }) => void) | null = null;
    onstop: (() => void) | null = null;
    basladi = false;
    constructor(
      public akis: unknown,
      public secenek: { mimeType: string },
    ) {
      kaydediciler.push(this);
    }
    start() {
      this.basladi = true;
    }
    stop() {
      this.ondataavailable?.({ data: new Blob(['ses'], { type: 'audio/webm' }) });
      this.onstop?.();
    }
  }
  return { dest, baglandi, ayrildi, cikis, kaydediciler, Kaydedici: SahteKaydedici as unknown as typeof MediaRecorder };
}

describe('kayıt', () => {
  test('bağlar, 12 sn sonra durdurur (setcpm 30 ve 35 için tam döngü), blob verir ve yalnızca kendi bağlantısını keser', async () => {
    vi.useFakeTimers();
    const k = kayitKur();
    const sonuc = kaydet(k.cikis, { Kaydedici: k.Kaydedici });
    expect(k.baglandi).toEqual([k.dest]);
    expect(k.kaydediciler[0].basladi).toBe(true);
    expect(k.kaydediciler[0].secenek.mimeType).toBe('audio/webm');
    await vi.advanceTimersByTimeAsync(11999);
    expect(k.ayrildi).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(2);
    const blob = await sonuc.bitti;
    expect(blob).toBeInstanceOf(Blob);
    expect(blob!.size).toBeGreaterThan(0);
    expect(k.ayrildi).toEqual([k.dest]);
    vi.useRealTimers();
  });

  test('iptal: kayıt durur, bağlantı kesilir, sonuç null', async () => {
    const k = kayitKur();
    const sonuc = kaydet(k.cikis, { Kaydedici: k.Kaydedici });
    sonuc.iptal();
    expect(await sonuc.bitti).toBeNull();
    expect(k.ayrildi).toEqual([k.dest]);
  });

  test('kaydedici kurulamazsa bağlantı geri alınır ve hata fırlar', () => {
    const k = kayitKur();
    const Bozuk = function () {
      throw new Error('desteklenmiyor');
    } as unknown as typeof MediaRecorder;
    expect(() => kaydet(k.cikis, { Kaydedici: Bozuk })).toThrow('desteklenmiyor');
    expect(k.ayrildi).toEqual([k.dest]);
  });
});
