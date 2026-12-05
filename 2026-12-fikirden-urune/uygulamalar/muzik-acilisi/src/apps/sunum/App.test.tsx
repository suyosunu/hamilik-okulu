// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { SAYFALAR } from './icerik';
import { baslatmaHatasi } from './hata';
import { sayfaNo as sayfaNoBicimi } from './nav';

// Sahte ses: App'in ses kurallarını tarayıcısız denetlemek için
// `cal` hatasız biterse `caldi()` true olur, `sustur` onu indirir (gerçek Ses gibi)
const ses = vi.hoisted(() => {
  const durum = { caldi: false };
  const basarili = async (_kod: string) => {
    durum.caldi = true;
  };
  return {
    durum,
    basarili,
    baslat: vi.fn(async () => {}),
    cal: vi.fn(basarili),
    caldi: vi.fn(() => durum.caldi),
    sustur: vi.fn(() => {
      durum.caldi = false;
    }),
    analyser: vi.fn(() => null),
    cikis: vi.fn(() => null),
  };
});
vi.mock('./ses', () => ({ createSes: () => ses }));

import { App } from './App';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SIFIR_GENISLIK = String.fromCharCode(0x200b);
const kodu = (id: string, adim = 0) => SAYFALAR.find((s) => s.id === id)!.adimlar![adim].kod;
const indeks = (id: string) => SAYFALAR.findIndex((s) => s.id === id);

// Sahte yedek ses: gerçek ses dosyası çalmadan yedek kurallarını denetler
class SahteAudio {
  static ornekler: SahteAudio[] = [];
  loop = false;
  caliyor = false;
  private dinleyiciler: Record<string, Array<() => void>> = {};
  constructor(public src: string) {
    SahteAudio.ornekler.push(this);
  }
  play() {
    this.caliyor = true;
    return Promise.resolve();
  }
  pause() {
    this.caliyor = false;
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

let kok: Root;
let kap: HTMLDivElement;

// async act: ses.cal'ın sonucu (hata satırı) da act içinde işlensin
async function tus(key: string, ek: Partial<KeyboardEventInit> = {}, hedef: EventTarget = window) {
  await act(async () => {
    hedef.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...ek }));
  });
}
const sayfaNo = () => kap.querySelector('.sayfa-no')!.textContent;
/** Sayfanın ekrandaki numarası, ör. '01 / 09' (sayfa sayısı değişince testler bozulmasın) */
const no = (id: string) => sayfaNoBicimi(indeks(id), SAYFALAR.length);
const textarea = () => kap.querySelector('textarea')!;
/** Verilen sayfaya gelene dek ileri basar (adımlı sayfalarda birden çok basış gerekir). */
async function sayfayaGit(id: string) {
  for (let i = 0; i < 50 && sayfaNo() !== no(id); i++) await tus('ArrowRight');
  expect(sayfaNo()).toBe(no(id));
}

beforeEach(() => {
  vi.clearAllMocks();
  ses.durum.caldi = false;
  ses.cal.mockImplementation(ses.basarili); // bir testteki kalıcı mockRejectedValue sonrakine taşınmasın
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.stubGlobal('Audio', SahteAudio);
  SahteAudio.ornekler = [];
  ses.cikis.mockReturnValue(null);
  kap = document.createElement('div');
  document.body.appendChild(kap);
  kok = createRoot(kap);
  act(() => kok.render(<App />));
});

afterEach(() => {
  act(() => kok.unmount());
  kap.remove();
  vi.unstubAllGlobals();
});

describe('sunum ses kuralları', () => {
  test('açılışta kendiliğinden çalmaz', async () => {
    expect(ses.cal).not.toHaveBeenCalled();
  });

  test('kapıda ilk ileri döngüyü çalar ve sayfayı geçmez, ikinci ileri geçer ve susar', async () => {
    await tus('ArrowRight');
    expect(ses.cal).toHaveBeenCalledWith(kodu('kapi'));
    expect(sayfaNo()).toBe(no('kapi'));
    await tus('ArrowRight');
    expect(sayfaNo()).toBe(no('kim'));
    expect(ses.sustur).toHaveBeenCalledTimes(1); // kim: sustur sayfası
  });

  test('kapıda canlı ses hiç başlamıyorsa: ilk ileri dener, ikinci ileri sayfayı geçer (sunum kilitlenmez)', async () => {
    ses.cal.mockRejectedValue(baslatmaHatasi(new Error('https://ornek.adres/harita.json alınamadı')));
    await tus('ArrowRight');
    expect(sayfaNo()).toBe(no('kapi'));
    expect(ses.cal).toHaveBeenCalledTimes(1);
    // başlatmaya özel kısa mesaj; adres ya da ham hata metni yok
    expect(kap.querySelector('.kod-hata')!.textContent).toBe('Ses başlatılamadı — yedek düğmesini kullan');
    await tus('ArrowRight');
    expect(sayfaNo()).toBe(no('kim'));
    expect(ses.cal).toHaveBeenCalledTimes(1);
  });

  test('kapıda başlatma hatasından sonra Ctrl+Enter yine dener; başarılı olursa ileri önce kapıyı geçer', async () => {
    ses.cal.mockRejectedValueOnce(baslatmaHatasi(new Error('ses açılamadı')));
    await tus('ArrowRight');
    await tus('Enter', { ctrlKey: true });
    expect(ses.cal).toHaveBeenCalledTimes(2);
    expect(kap.querySelector('.kod-hata')!.textContent).toBe('');
    await tus('ArrowRight');
    expect(sayfaNo()).toBe(no('kim'));
  });

  test('kapıda yedek çalıyorsa ileri canlı sesi denemeden sayfayı geçer', async () => {
    act(() => void kap.querySelector<HTMLButtonElement>('.yedek-dugme')!.click());
    expect(SahteAudio.ornekler[0].src).toBe('/sunum/yedek/kapi-0.webm');
    await tus('ArrowRight');
    expect(sayfaNo()).toBe(no('kim'));
    expect(ses.cal).not.toHaveBeenCalled();
    expect(SahteAudio.ornekler[0].caliyor).toBe(false);
  });

  test('kapıda ses denemesinden sonra Esc: ileri kapıda kalır ve döngüyü yeniden çalar', async () => {
    await tus('ArrowRight');
    await tus('Escape');
    await tus('ArrowRight');
    expect(sayfaNo()).toBe(no('kapi'));
    expect(ses.cal).toHaveBeenCalledTimes(2);
    expect(ses.cal).toHaveBeenLastCalledWith(kodu('kapi'));
    await tus('ArrowRight');
    expect(sayfaNo()).toBe(no('kim'));
  });

  test('kapıda ses denemesinden sonra sekme gizlenip dönülürse: ileri kapıda kalır ve döngüyü yeniden çalar', async () => {
    await tus('ArrowRight');
    const gorunurluk = vi.spyOn(document, 'visibilityState', 'get');
    gorunurluk.mockReturnValue('hidden');
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    gorunurluk.mockReturnValue('visible');
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    gorunurluk.mockRestore();
    await tus('ArrowRight');
    expect(sayfaNo()).toBe(no('kapi'));
    expect(ses.cal).toHaveBeenCalledTimes(2);
  });

  test('tam ekrandan çıkılınca (fullscreenchange) Esc kilidi açılır', async () => {
    const unlock = vi.fn();
    Object.defineProperty(navigator, 'keyboard', { configurable: true, value: { unlock } });
    act(() => document.dispatchEvent(new Event('fullscreenchange')));
    expect(unlock).toHaveBeenCalledTimes(1);
    delete (navigator as { keyboard?: unknown }).keyboard;
  });

  test('F5 ve Ctrl+R sayfayı yenilemez (kumandanın "slayt gösterisi" tuşu destesi sıfırlamasın)', async () => {
    for (const [key, ek] of [
      ['F5', {}],
      ['F5', { shiftKey: true }],
      ['r', { ctrlKey: true }],
      ['R', { ctrlKey: true, shiftKey: true }],
    ] as const) {
      const olay = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...ek });
      await act(async () => void window.dispatchEvent(olay));
      expect(olay.defaultPrevented).toBe(true);
    }
    expect(sayfaNo()).toBe(no('kapi'));
    expect(ses.cal).not.toHaveBeenCalled();
  });

  test('kapıda Ctrl+Enter de döngüyü başlatır', async () => {
    await tus('Enter', { ctrlKey: true });
    expect(ses.cal).toHaveBeenCalledWith(kodu('kapi'));
    await tus('ArrowRight');
    expect(sayfaNo()).toBe(no('kim'));
  });

  test('kod sayfasına girilince ve adım ilerleyince o adım çalar; düzenleme adımın koduyla değişir', async () => {
    await tus('ArrowRight'); // kapı çalar
    await sayfayaGit('enstruman');
    expect(ses.cal).toHaveBeenLastCalledWith(kodu('enstruman', 0));
    expect(textarea().value).toBe(kodu('enstruman', 0));
    // düzenle, sonra ileri: adımın kendi kodu gelir
    act(() => {
      const t = textarea();
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
      setter.call(t, 'düzenlendi');
      t.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(textarea().value).toBe('düzenlendi');
    expect(ses.cal).toHaveBeenLastCalledWith(kodu('enstruman', 0)); // düzenleme kendiliğinden çalmaz
    await tus('ArrowRight');
    expect(ses.cal).toHaveBeenLastCalledWith(kodu('enstruman', 1));
    expect(textarea().value).toBe(kodu('enstruman', 1));
    expect(kap.querySelector('.adim-listesi .aktif')!.textContent).toContain('← şimdi');
  });

  test('önceki adıma göre değişen satır vurgulanır', async () => {
    await tus('ArrowRight');
    await sayfayaGit('enstruman');
    expect(kap.querySelectorAll('.satir.degisti')).toHaveLength(0); // ilk adımda önceki yok
    await tus('ArrowRight');
    const eklenen = kap.querySelectorAll('.satir.degisti');
    expect(eklenen).toHaveLength(1);
    expect(eklenen[0].textContent).toContain('hh');
    await sayfayaGit('his');
    await tus('ArrowRight'); // filtre açılır
    const degisen = kap.querySelectorAll('.satir.degisti');
    expect(degisen).toHaveLength(1);
    expect(degisen[0].textContent).toContain('lpf(2000)');
  });

  test('renk katmanı textarea ile aynı satırları taşır (boş satırlar dahil)', async () => {
    const katman = () => [...kap.querySelectorAll('.kod-katman .satir')].map((el) => el.textContent!);
    expect(katman().join('\n')).toBe(textarea().value);
    act(() => {
      const t = textarea();
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
      setter.call(t, 'a\n\nb\n');
      t.dispatchEvent(new Event('input', { bubbles: true }));
    });
    // boş satır görünmez sıfır genişlikli boşlukla bir satır yüksekliği tutar
    expect(katman()).toEqual(['a', SIFIR_GENISLIK, 'b', SIFIR_GENISLIK]);
  });

  test('düzenleyicide Ctrl+Enter düzenlenmiş kodu çalar; Esc susturur ve düzenleyiciden çıkar', async () => {
    await tus('ArrowRight');
    const t = textarea();
    act(() => {
      t.focus();
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
      setter.call(t, 'setcpm(40)');
      t.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await tus('ArrowRight', {}, t); // düzenleyicide ok tuşu sayfa değiştirmez
    expect(sayfaNo()).toBe(no('kapi'));
    await tus('Enter', { ctrlKey: true }, t);
    expect(ses.cal).toHaveBeenLastCalledWith('setcpm(40)');
    await tus('Escape', {}, t);
    expect(ses.sustur).toHaveBeenCalled();
    expect(document.activeElement).not.toBe(t);
  });

  test('hatalı kodda küçük hata satırı görünür, sonraki başarılı çalmada kaybolur', async () => {
    await tus('ArrowRight'); // döngü çalıyor
    ses.cal.mockRejectedValueOnce(new Error('bozuk\nikinci satır'));
    await tus('Enter', { ctrlKey: true });
    expect(kap.querySelector('.kod-hata')!.textContent).toBe('Kod çalışmadı, önceki çalmaya devam ediyor: bozuk');
    await tus('Enter', { ctrlKey: true });
    expect(kap.querySelector('.kod-hata')!.textContent).toBe('');
  });

  test('hiçbir şey çalmazken hatalı kod: "önceki çalmaya devam ediyor" denmez', async () => {
    ses.cal.mockRejectedValueOnce(new Error('bozuk'));
    await tus('Enter', { ctrlKey: true });
    expect(kap.querySelector('.kod-hata')!.textContent).toBe('Kod çalışmadı: bozuk');
  });

  test('sekme gizlenince susar, geri gelince kendiliğinden çalmaz', async () => {
    await tus('ArrowRight');
    const calSayisi = ses.cal.mock.calls.length;
    const gorunurluk = vi.spyOn(document, 'visibilityState', 'get');
    gorunurluk.mockReturnValue('hidden');
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(ses.sustur).toHaveBeenCalledTimes(1);
    gorunurluk.mockReturnValue('visible');
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(ses.cal.mock.calls.length).toBe(calSayisi);
    gorunurluk.mockRestore();
  });

  test('kod olmayan sayfada müzik sürer, sahne sayfasında susar', async () => {
    await tus('ArrowRight'); // kapı çalar
    await sayfayaGit('kirilma');
    const susturSayisi = ses.sustur.mock.calls.length; // kim'de bir kez
    expect(susturSayisi).toBe(1);
    await tus('ArrowRight'); // yz: müzik sürer
    expect(ses.sustur).toHaveBeenCalledTimes(1);
    await tus('ArrowRight'); // midi: müzik sürer
    expect(sayfaNo()).toBe(no('midi'));
    expect(ses.sustur).toHaveBeenCalledTimes(1);
    await tus('ArrowRight'); // sahne
    expect(ses.sustur).toHaveBeenCalledTimes(2);
  });
});

describe('yedek ses', () => {
  const dugme = () => kap.querySelector<HTMLButtonElement>('.yedek-dugme')!;
  const tikla = () => act(() => void dugme().click());
  const son = () => SahteAudio.ornekler[SahteAudio.ornekler.length - 1];
  /** Yedeği enstruman sayfasının ilk adımında başlatır */
  async function yedekBaslat() {
    await tus('ArrowRight'); // kapı çalar
    await sayfayaGit('enstruman');
    ses.sustur.mockClear();
    tikla();
    expect(son().caliyor).toBe(true);
  }

  test('tıklanınca canlı sesi keser ve bu adımın dosyasını döngüde çalar; tekrar tıklanınca durur', async () => {
    await yedekBaslat();
    expect(ses.sustur).toHaveBeenCalledTimes(1);
    expect(son().src).toBe('/sunum/yedek/enstruman-0.webm');
    expect(son().loop).toBe(true);
    expect(dugme().textContent).toBe('■ yedek');
    tikla();
    expect(son().caliyor).toBe(false);
    expect(dugme().textContent).toBe('yedek');
  });

  test('adım değişince yedek durur', async () => {
    await yedekBaslat();
    await tus('ArrowRight');
    expect(son().caliyor).toBe(false);
    expect(dugme().textContent).toBe('yedek');
  });

  test('sayfa değişince (geri de) yedek durur', async () => {
    await yedekBaslat();
    await tus('ArrowLeft');
    expect(son().caliyor).toBe(false);
  });

  test('Escape yedeği de susturur', async () => {
    await yedekBaslat();
    await tus('Escape');
    expect(son().caliyor).toBe(false);
  });

  test('sekme gizlenince yedek durur', async () => {
    await yedekBaslat();
    const gorunurluk = vi.spyOn(document, 'visibilityState', 'get');
    gorunurluk.mockReturnValue('hidden');
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(son().caliyor).toBe(false);
    gorunurluk.mockRestore();
  });

  test('Ctrl+Enter canlı kodu çalarken yedeği durdurur', async () => {
    await yedekBaslat();
    await tus('Enter', { ctrlKey: true });
    expect(son().caliyor).toBe(false);
    expect(ses.cal).toHaveBeenLastCalledWith(kodu('enstruman', 0));
  });

  test('dosya yoksa (error olayı) düğme "yedek yok" yazar ve devre dışı kalır', async () => {
    await yedekBaslat();
    act(() => son().tetikle('error'));
    expect(dugme().textContent).toBe('yedek yok');
    expect(dugme().disabled).toBe(true);
    // diğer adımın dosyası etkilenmez
    await tus('ArrowRight');
    expect(dugme().textContent).toBe('yedek');
    expect(dugme().disabled).toBe(false);
  });

  test('play izin vb. nedenle reddedilirse düğme "yedek yok" demez, yeniden denenebilir kalır', async () => {
    await tus('ArrowRight'); // kapı çalar
    await sayfayaGit('enstruman');
    const play = vi.spyOn(SahteAudio.prototype, 'play').mockRejectedValueOnce(new DOMException('izin yok', 'NotAllowedError'));
    await act(async () => void dugme().click());
    expect(dugme().textContent).toBe('yedek: tekrar dene');
    expect(dugme().disabled).toBe(false);
    play.mockRestore();
    tikla();
    expect(son().caliyor).toBe(true);
    expect(dugme().textContent).toBe('■ yedek');
  });

  test('düğme odağı tutmaz (Boşluk sunum tuşu olarak kalır)', async () => {
    await yedekBaslat();
    expect(document.activeElement).not.toBe(dugme());
  });

  test('kayıt modunda düğme "● kaydet 12 sn" olur; ses başlamadıysa kayıt yerine bunu söyler', async () => {
    act(() => kok.unmount());
    window.history.replaceState(null, '', '/?kayit=1');
    kok = createRoot(kap);
    act(() => kok.render(<App />));
    expect(dugme().textContent).toBe('● kaydet 12 sn');
    tikla();
    expect(dugme().textContent).toBe('önce çal (Ctrl+Enter)');
    expect(SahteAudio.ornekler).toHaveLength(0);
    window.history.replaceState(null, '', '/');
  });
});

