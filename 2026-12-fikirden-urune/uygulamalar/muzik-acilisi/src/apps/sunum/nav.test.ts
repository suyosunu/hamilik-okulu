import { describe, it, expect } from 'vitest';
import { SAYFALAR } from './icerik';
import { ileri, geri, sayfaNo } from './nav';

const no = (id: string) => SAYFALAR.findIndex((s) => s.id === id);

describe('nav', () => {
  it('kod sayfasında ileri önce adımları açar', () => {
    const e = no('enstruman');
    let k = ileri({ sayfa: e, adim: 0 }, SAYFALAR);
    expect(k).toEqual({ sayfa: e, adim: 1 });
    k = ileri(k, SAYFALAR);
    expect(k).toEqual({ sayfa: e, adim: 2 });
    k = ileri(k, SAYFALAR);
    expect(k).toEqual({ sayfa: e + 1, adim: 0 });
  });

  it('kod olmayan sayfada ileri sayfa değiştirir', () => {
    expect(ileri({ sayfa: no('kim'), adim: 0 }, SAYFALAR)).toEqual({ sayfa: no('kim') + 1, adim: 0 });
  });

  it('son sayfada ileri yerinde kalır', () => {
    const son = { sayfa: SAYFALAR.length - 1, adim: 0 };
    expect(ileri(son, SAYFALAR)).toEqual(son);
  });

  it('ilk sayfada geri yerinde kalır', () => {
    expect(geri({ sayfa: 0, adim: 0 }, SAYFALAR)).toEqual({ sayfa: 0, adim: 0 });
  });

  it('geri önce adımı azaltır', () => {
    const e = no('enstruman');
    expect(geri({ sayfa: e, adim: 2 }, SAYFALAR)).toEqual({ sayfa: e, adim: 1 });
    expect(geri({ sayfa: e, adim: 1 }, SAYFALAR)).toEqual({ sayfa: e, adim: 0 });
  });

  it('geri gelince son adıma iner', () => {
    const h = no('his');
    expect(geri({ sayfa: no('performans'), adim: 0 }, SAYFALAR)).toEqual({ sayfa: h, adim: 3 });
    expect(geri({ sayfa: no('kirilma'), adim: 0 }, SAYFALAR)).toEqual({ sayfa: no('performans'), adim: 6 });
  });

  it('geri gelince kod olmayan sayfada adım 0 kalır', () => {
    expect(geri({ sayfa: no('strudel'), adim: 0 }, SAYFALAR)).toEqual({ sayfa: no('kim'), adim: 0 });
  });

  it('sayfaNo iki haneli indeks / iki haneli son indeks', () => {
    expect(sayfaNo(3, 9)).toBe('03 / 08');
    expect(sayfaNo(0, 9)).toBe('00 / 08');
  });
});
