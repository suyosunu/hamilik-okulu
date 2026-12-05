import type { Sayfa } from './icerik';

export interface Konum {
  sayfa: number;
  adim: number;
}

const adimSayisi = (s: Sayfa | undefined) => s?.adimlar?.length ?? 0;

/** Önce sayfadaki adımlar açılır, sonra sonraki sayfaya geçilir. Son sayfada yerinde kalır. */
export function ileri(k: Konum, sayfalar: Sayfa[]): Konum {
  if (k.adim < adimSayisi(sayfalar[k.sayfa]) - 1) return { sayfa: k.sayfa, adim: k.adim + 1 };
  if (k.sayfa >= sayfalar.length - 1) return k;
  return { sayfa: k.sayfa + 1, adim: 0 };
}

/** Önce adım azalır; önceki sayfaya dönünce kod sayfasıysa son adıma iner. İlk sayfada yerinde kalır. */
export function geri(k: Konum, sayfalar: Sayfa[]): Konum {
  if (k.adim > 0) return { sayfa: k.sayfa, adim: k.adim - 1 };
  if (k.sayfa <= 0) return k;
  const onceki = k.sayfa - 1;
  return { sayfa: onceki, adim: Math.max(0, adimSayisi(sayfalar[onceki]) - 1) };
}

/** "03 / 08": iki haneli indeks / iki haneli son indeks. */
export function sayfaNo(i: number, toplam: number): string {
  const iki = (n: number) => String(n).padStart(2, '0');
  return `${iki(i)} / ${iki(toplam - 1)}`;
}
