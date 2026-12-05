/**
 * `simdiki` kodun, `onceki` kodda birebir bulunmayan satırlarının 0 tabanlı indeksleri.
 * Kod sayfasında bir önceki adıma göre eklenen ya da değişen satırları vurgulamak için.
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
