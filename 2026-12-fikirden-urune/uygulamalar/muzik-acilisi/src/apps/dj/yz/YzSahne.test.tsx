// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { DjController } from '../useDjController';
import type { YzDurum, YzDurumAdi } from './oynatici';
import { RULO_ID, RULO_Z, VURGU_MS, YzSahne, renklendir } from './YzSahne';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Yz = DjController['yz'];

const durum = (durumAdi: YzDurumAdi, ek: Partial<YzDurum> = {}): YzDurum => ({
  durum: durumAdi, adim: 0, bolum: 2, bolumAdi: 'Oryantal', kalanSn: 72, kod: 'setcpm(27)\n$: s("bd")', hata: null, ...ek,
});

let kap: HTMLDivElement;
let kok: Root;
let api: { baslat: ReturnType<typeof vi.fn>; durdur: ReturnType<typeof vi.fn>; kapat: ReturnType<typeof vi.fn>; analyser: () => AnalyserNode | null };

const ciz = (d: YzDurum, djCaliyor = false) => {
  const yz: Yz = { durum: d, ...api } as unknown as Yz;
  act(() => kok.render(<YzSahne yz={yz} djCaliyor={djCaliyor} />));
};
const esc = (repeat = false) => {
  const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, repeat });
  act(() => { document.body.dispatchEvent(e); });
  return e;
};

beforeEach(() => {
  // jsdom'da tuval bağlamı yok; bileşen bunu sessizce geçmeli
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  api = { baslat: vi.fn(), durdur: vi.fn(), kapat: vi.fn(), analyser: () => null };
  kap = document.createElement('div');
  document.body.appendChild(kap);
  kok = createRoot(kap);
});

afterEach(() => {
  act(() => kok.unmount());
  kap.remove();
  document.getElementById(RULO_ID)?.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('YzSahne', () => {
  test("'bos' iken hiçbir şey çizilmez", () => {
    ciz(durum('bos'));
    expect(document.querySelector('.yz-sahne')).toBeNull();
    expect(document.querySelector('.yz-zemin')).toBeNull();
  });

  test('çalarken üst şerit metni', () => {
    ciz(durum('caliyor'));
    expect(document.querySelector('.yz-durum')?.textContent).toBe('● YZ ÇALIYOR · Bölüm 2/3: Oryantal · 01:12 kaldı · ■ durdur');
    expect(document.querySelector('.yz-kod')).not.toBeNull();
    expect(document.querySelector('.yz-osiloskop')).not.toBeNull();
  });

  test('"■ durdur" düğmesi durdurur', () => {
    ciz(durum('caliyor'));
    act(() => (document.querySelector('.yz-durdur') as HTMLButtonElement).click());
    expect(api.durdur).toHaveBeenCalledTimes(1);
  });

  test.each(['basliyor', 'caliyor'] as const)("Esc '%s' iken durdurur", (d) => {
    ciz(durum(d));
    esc();
    expect(api.durdur).toHaveBeenCalledTimes(1);
    expect(api.kapat).not.toHaveBeenCalled();
  });

  test("Esc 'bitti' iken kapatır; son karede yalnızca \"kapat\" var", () => {
    ciz(durum('bitti'));
    expect(document.querySelector('.yz-serit')).toBeNull();
    expect(document.querySelector('.yz-kapat')?.textContent).toBe('kapat');
    esc();
    expect(api.kapat).toHaveBeenCalledTimes(1);
    expect(api.durdur).not.toHaveBeenCalled();
  });

  test("Esc 'kisiliyor' iken bir şey yapmaz; basılı tutulan Esc yok sayılır", () => {
    ciz(durum('kisiliyor'));
    esc();
    ciz(durum('bitti'));
    esc(true);
    expect(api.durdur).not.toHaveBeenCalled();
    expect(api.kapat).not.toHaveBeenCalled();
  });

  test("katman açıkken Esc DJ'in diğer dinleyicilerine ulaşmaz; kapalıyken ulaşır", () => {
    const dj = vi.fn();
    window.addEventListener('keydown', dj);
    try {
      ciz(durum('caliyor'));
      const e = esc();
      expect(dj).not.toHaveBeenCalled();
      expect(e.defaultPrevented).toBe(true);
      ciz(durum('bos'));
      esc();
      expect(dj).toHaveBeenCalledTimes(1);
      expect(api.durdur).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener('keydown', dj);
    }
  });

  test('değişen satırlar 2 sn vurgulanır', () => {
    vi.useFakeTimers();
    ciz(durum('caliyor', { kod: 'a\nb' }));
    expect(document.querySelectorAll('.yz-satir.degisti')).toHaveLength(0);
    ciz(durum('caliyor', { kod: 'a\nB\nc' }));
    const vurgulu = () => [...document.querySelectorAll('.yz-satir')].map((s) => s.classList.contains('degisti'));
    expect(vurgulu()).toEqual([false, true, true]);
    act(() => { vi.advanceTimersByTime(VURGU_MS - 1); });
    expect(vurgulu()).toEqual([false, true, true]);
    act(() => { vi.advanceTimersByTime(1); });
    expect(vurgulu()).toEqual([false, false, false]);
  });

  test('piyano rulosu: çalarken zeminin üstünde, sönerken saydamlaşır, bitince ve kapanınca gizli', () => {
    const tuval = document.createElement('canvas');
    tuval.id = RULO_ID;
    document.body.prepend(tuval);
    ciz(durum('basliyor'));
    expect(tuval.style.display).toBe('none');
    ciz(durum('caliyor'));
    expect(tuval.style.display).toBe('');
    expect(tuval.style.zIndex).toBe(String(RULO_Z));
    ciz(durum('kisiliyor'));
    expect(tuval.style.opacity).toBe('0');
    ciz(durum('bitti'));
    expect(tuval.style.display).toBe('none');
    ciz(durum('bos'));
    expect(tuval.style.display).toBe('none');
    expect(tuval.style.zIndex).toBe('');
  });

  test('piyano rulosu tuvali katman açıldıktan sonra oluşursa da ayarlanır', async () => {
    ciz(durum('caliyor'));
    const tuval = document.createElement('canvas');
    tuval.id = RULO_ID;
    await act(async () => { document.body.prepend(tuval); });
    expect(tuval.style.zIndex).toBe(String(RULO_Z));
  });

  test('açılınca odak katmana geçer ("🤖 YZ" düğmesinde kalmaz), kapanınca geri verilmez', () => {
    const yzDugme = document.createElement('button');
    document.body.appendChild(yzDugme);
    try {
      yzDugme.focus();
      ciz(durum('bos'));
      expect(document.activeElement).toBe(yzDugme);
      ciz(durum('basliyor'));
      const sahne = document.querySelector('.yz-sahne')!;
      expect(sahne.contains(document.activeElement)).toBe(true);
      ciz(durum('bitti'));
      expect(sahne.contains(document.activeElement)).toBe(true);
      ciz(durum('bos'));
      expect(document.activeElement).not.toBe(yzDugme);
    } finally {
      yzDugme.remove();
    }
  });

  test("son karede DJ çalmaya başlarsa katman kapanır; çalarken DJ sinyali kapatmaz", () => {
    ciz(durum('caliyor'), true);
    expect(api.kapat).not.toHaveBeenCalled();
    ciz(durum('bitti'), false);
    expect(api.kapat).not.toHaveBeenCalled();
    ciz(durum('bitti'), true);
    expect(api.kapat).toHaveBeenCalledTimes(1);
  });

  test('renklendirme metni bozmaz ve türleri ayırır', () => {
    const satir = 'setcpm(27) // 1 · "giriş"';
    expect(renklendir(satir).map((p) => p.metin).join('')).toBe(satir);
    expect(renklendir('$: n("0 2").scale(dizi)')).toEqual([
      { metin: '$:', tur: 'anahtar' },
      { metin: ' ', tur: 'duz' },
      { metin: 'n', tur: 'fonksiyon' },
      { metin: '(', tur: 'duz' },
      { metin: '"0 2"', tur: 'metin' },
      { metin: ').', tur: 'duz' },
      { metin: 'scale', tur: 'fonksiyon' },
      { metin: '(dizi)', tur: 'duz' },
    ]);
    expect(renklendir(satir)[0]).toEqual({ metin: 'setcpm', tur: 'anahtar' });
    expect(renklendir(satir).at(-1)).toEqual({ metin: '// 1 · "giriş"', tur: 'yorum' });
  });
});
