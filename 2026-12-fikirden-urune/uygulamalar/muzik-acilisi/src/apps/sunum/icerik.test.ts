import { describe, it, expect } from 'vitest';
import { SAYFALAR } from './icerik';

const bul = (id: string) => SAYFALAR.find((s) => s.id === id)!;

describe('SAYFALAR', () => {
  it('11 sayfa, kimlik sırası doğru', () => {
    expect(SAYFALAR).toHaveLength(11);
    expect(SAYFALAR.map((s) => s.id)).toEqual(['kapi', 'kim', 'strudel', 'enstruman', 'his', 'performans', 'kirilma', 'yz', 'midi', 'sahne', 'kopru']);
  });

  it('tarz sırası A C C B B B C C C A C', () => {
    expect(SAYFALAR.map((s) => s.tarz).join(' ')).toBe('A C C B B B C C C A C');
  });

  it('kim ve sahne sayfalarında ses kesilir', () => {
    expect(bul('kim').sustur).toBe(true);
    expect(bul('sahne').sustur).toBe(true);
    expect(SAYFALAR.filter((s) => s.sustur).map((s) => s.id)).toEqual(['kim', 'sahne']);
  });

  it('yalnızca sahne sayfası sahne: true', () => {
    expect(bul('sahne').sahne).toBe(true);
    expect(SAYFALAR.filter((s) => s.sahne).map((s) => s.id)).toEqual(['sahne']);
  });

  it('adımı olan sayfalar kapi, enstruman, his, performans', () => {
    expect(SAYFALAR.filter((s) => s.adimlar && s.adimlar.length > 0).map((s) => s.id)).toEqual(['kapi', 'enstruman', 'his', 'performans']);
  });

  it('her adımın etiketi ve kodu boş değil', () => {
    for (const s of SAYFALAR) {
      for (const a of s.adimlar ?? []) {
        expect(a.etiket.trim()).not.toBe('');
        expect(a.kod.trim()).not.toBe('');
      }
    }
  });

  it('adım sayıları: kapi 1, enstruman 3, his 4, performans 7', () => {
    expect(bul('kapi').adimlar).toHaveLength(1);
    expect(bul('enstruman').adimlar).toHaveLength(3);
    expect(bul('his').adimlar).toHaveLength(4);
    expect(bul('performans').adimlar).toHaveLength(7);
  });

  it('his ilk adımı enstruman son adımına eşit', () => {
    const e = bul('enstruman').adimlar!;
    expect(bul('his').adimlar![0].kod).toBe(e[e.length - 1].kod);
  });

  it('his adımları birbirinden farklı ve beklenen değişikliği içerir', () => {
    const a = bul('his').adimlar!;
    for (let i = 1; i < a.length; i++) expect(a[i].kod).not.toBe(a[i - 1].kod);
    expect(a[1].kod).toContain('lpf(2000)');
    expect(a[2].kod).toContain('setcpm(35)');
    expect(a[3].kod).toContain('"c2 eb2 g2 bb1"');
  });

  it('performans: her adım bir öncekinden farklı, sahne gibi kurulur', () => {
    const a = bul('performans').adimlar!;
    for (let i = 1; i < a.length; i++) expect(a[i].kod).not.toBe(a[i - 1].kod);
    const kick = (k: string) => k.split('\n').find((l) => l.includes('s("bd*4")'))!;
    // break: kick susar (_$:), drop: kick geri gelir ($:), yükseliş satırı drop'ta susar
    const breakAdimi = a.findIndex((x) => x.etiket === 'break');
    const drop = a[a.length - 1];
    expect(kick(a[0].kod).startsWith('$:')).toBe(true);
    expect(kick(a[breakAdimi].kod).startsWith('_$:')).toBe(true);
    expect(kick(drop.kod).startsWith('$:')).toBe(true);
    expect(drop.etiket).toBe('drop');
    expect(drop.kod).toContain('_$: s("sd');
    // projeksiyonda okunsun: satırlar kısa, adım en fazla 10 satır
    for (const x of a) {
      expect(x.kod.split('\n').length).toBeLessThanOrEqual(10);
      for (const l of x.kod.split('\n')) expect(l.length).toBeLessThanOrEqual(46);
    }
  });

  it('kimlikler benzersiz ve başlıklar dolu', () => {
    expect(new Set(SAYFALAR.map((s) => s.id)).size).toBe(SAYFALAR.length);
    for (const s of SAYFALAR) expect(s.baslik.trim()).not.toBe('');
  });

  it('sahne sayfası soldaki DJ sekmesine geçişi söyler (başlatıcı yeni pencerede yalnızca DJ ve sunumu açar)', () => {
    expect(bul('sahne').metin).toEqual(['DJ sekmesine geç: Ctrl+Shift+Tab (soldaki sekme)']);
  });

  it('kod sayfalarının üst etiketi adım listesiyle karışmaz: ÖRNEK 1 / 2 / 3', () => {
    expect(bul('enstruman').ust).toBe('ÖRNEK 1');
    expect(bul('his').ust).toBe('ÖRNEK 2');
    expect(bul('performans').ust).toBe('ÖRNEK 3');
  });

  it('midi sayfası MiniLab şemasını büyük gösterir', () => {
    const m = bul('midi');
    expect(m.gorseller?.map((g) => g.src)).toEqual(['/sunum/img/minilab.svg']);
    expect(m.buyukGorsel).toBe(true);
    expect(m.adimlar).toBeUndefined();
    expect(m.sustur).toBeUndefined();
  });

  it('yz sayfasında iki görsel var', () => {
    expect(bul('yz').gorseller?.map((g) => g.src)).toEqual(['/sunum/img/dj.png', '/sunum/img/ipad.png']);
  });
});
