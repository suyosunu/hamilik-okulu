// "YZ sahnede" kod kutusu: bir önceki adıma göre eklenen ya da değişen satırlar.
// Sunum uygulamasındaki eşinden bağımsızdır (DJ tarafı sunumdan import etmez).

/**
 * `simdiki` kodun, `onceki` kodda birebir bulunmayan satırlarının 0 tabanlı indeksleri.
 * `onceki === null` (ilk adım) → boş dizi.
 */
export function degisenSatirlar(onceki: string | null, simdiki: string): number[] {
  if (onceki === null) return [];
  const eskiler = new Set(onceki.split('\n'));
  const sonuc: number[] = [];
  simdiki.split('\n').forEach((satir, i) => {
    if (!eskiler.has(satir)) sonuc.push(i);
  });
  return sonuc;
}
