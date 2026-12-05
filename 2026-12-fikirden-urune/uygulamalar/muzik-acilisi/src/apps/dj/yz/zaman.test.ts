import { describe, expect, it } from 'vitest';
import type { YzParca } from './parca';
import { adimBaslangici, donguSn, konum, sureMetni, toplamDongu, toplamSn } from './zaman';

// El yapımı küçük parça: 120 BPM (bir döngü 2 sn), 2 + 3 + 1 = 6 döngü = 12 sn
const p: YzParca = {
  bpm: 120,
  adimlar: [
    { bolum: 1, dongu: 2, kod: 'setcpm(30) // a' },
    { bolum: 2, dongu: 3, kod: 'setcpm(30) // b' },
    { bolum: 3, dongu: 1, kod: 'setcpm(30) // c' },
  ],
};

describe('zaman çizelgesi', () => {
  it('bir döngü 4 vuruştur', () => {
    expect(donguSn(p)).toBe(2);
    expect(donguSn({ bpm: 108, adimlar: [] })).toBeCloseTo(240 / 108);
  });

  it('toplam döngü ve saniye', () => {
    expect(toplamDongu(p)).toBe(6);
    expect(toplamSn(p)).toBe(12);
  });

  it('adımların başlangıç döngüsü', () => {
    expect(adimBaslangici(p, 0)).toBe(0);
    expect(adimBaslangici(p, 1)).toBe(2);
    expect(adimBaslangici(p, 2)).toBe(5);
  });

  it('başlamadan önce adım 0', () => {
    expect(konum(p, -1)).toEqual({ adim: 0, bolum: 1, bolumAdi: 'Giriş', kalanSn: 12, bitti: false });
  });

  it('bir adımın tam başlangıcı o adımdır', () => {
    expect(konum(p, 0).adim).toBe(0);
    expect(konum(p, 1.999).adim).toBe(0);
    expect(konum(p, 2)).toEqual({ adim: 1, bolum: 2, bolumAdi: 'Oryantal', kalanSn: 8, bitti: false });
    expect(konum(p, 4.99).adim).toBe(1);
    expect(konum(p, 5)).toEqual({ adim: 2, bolum: 3, bolumAdi: 'Kapanış', kalanSn: 2, bitti: false });
  });

  it('toplam döngüde ve sonrasında bitti', () => {
    const son = { adim: 2, bolum: 3, bolumAdi: 'Kapanış', kalanSn: 0, bitti: true };
    expect(konum(p, 6)).toEqual(son);
    expect(konum(p, 100)).toEqual(son);
  });

  it('kalan süre yukarı yuvarlanır', () => {
    expect(konum(p, 1.2).kalanSn).toBe(10); // 9.6 sn
    expect(konum(p, 5.9).kalanSn).toBe(1); // 0.2 sn
    // Kayan nokta payı: 54 döngü × 240/108 sn tam 120 sn'dir, 121 değil
    const uzun: YzParca = { bpm: 108, adimlar: [{ bolum: 1, dongu: 54, kod: 'setcpm(27)' }] };
    expect(konum(uzun, 0).kalanSn).toBe(120);
  });

  it('süre metni mm:ss', () => {
    expect(sureMetni(72)).toBe('01:12');
    expect(sureMetni(5)).toBe('00:05');
    expect(sureMetni(0)).toBe('00:00');
    expect(sureMetni(125)).toBe('02:05');
  });
});
