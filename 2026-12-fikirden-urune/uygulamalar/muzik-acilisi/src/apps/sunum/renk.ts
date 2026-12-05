/** Kod düzenleyicisinin basit renklendirmesi. Tam bir ayrıştırıcı değildir, yalnızca okunabilirlik içindir. */
export type ParcaTuru = 'duz' | 'metin' | 'fonksiyon' | 'anahtar';

export interface Parca {
  metin: string;
  tur: ParcaTuru;
}

// Sırasıyla: tırnak içi (kapanmamışsa satır sonuna kadar), `$:`, `ad(` biçimindeki fonksiyon adı
const KALIP = /("[^"]*"?|'[^']*'?)|(\$:)|([A-Za-z_]\w*)(?=\()/g;
const ANAHTAR_ADLAR = new Set(['setcpm']);

/** Bir satırı renk parçalarına böler. Parçaların metinleri birleşince satırın kendisi çıkar. */
export function renklendir(satir: string): Parca[] {
  const parcalar: Parca[] = [];
  const ekle = (metin: string, tur: ParcaTuru) => {
    if (!metin) return;
    const son = parcalar[parcalar.length - 1];
    if (son && son.tur === tur) son.metin += metin;
    else parcalar.push({ metin, tur });
  };
  let i = 0;
  for (const m of satir.matchAll(KALIP)) {
    ekle(satir.slice(i, m.index), 'duz');
    if (m[1] !== undefined) ekle(m[1], 'metin');
    else if (m[2] !== undefined) ekle(m[2], 'anahtar');
    else ekle(m[3], ANAHTAR_ADLAR.has(m[3]) ? 'anahtar' : 'fonksiyon');
    i = m.index + m[0].length;
  }
  ekle(satir.slice(i), 'duz');
  return parcalar;
}
