import { useEffect, useRef } from 'react';

const SAYI = 16;
// Taslaktaki renkler sırayla: pembe, mavi, yeşil
const RENKLER = ['#ff5c8a', '#5cc8ff', '#9cff5c'];
/** Ses yokken çubuklar bu yükseklikte kalır: düz bir çizgi */
const EN_AZ = 0.04;
/** Kullanılan frekans kutusu sayısı (fftSize 256 → 128 kutu; üst kısım çoğunlukla boştur) */
const KUTU = 80;

/**
 * Çubuk i'nin kutu aralığı [bas, son). Alçak frekanslar dar, yüksekler geniş aralık alır
 * (kulak ve müzik enerjisi alçakta yoğun). `+ i` her çubuğun en az bir kutusu olmasını sağlar.
 * 0. kutu (DC) atlanır.
 */
const sinir = (i: number) => 1 + i + Math.floor((i / SAYI) ** 2 * (KUTU - SAYI));
const ARALIKLAR = Array.from({ length: SAYI }, (_, i) => [sinir(i), sinir(i + 1)] as const);

/** Sesle hareket eden 16 frekans çubuğu. `analyser` null döndürdükçe (ses başlamadan) düz çizgi çizer. */
export function Cubuklar({ analyser }: { analyser: () => AnalyserNode | null }) {
  const cubuklar = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    let kare = 0;
    let veri: Uint8Array<ArrayBuffer> | null = null;
    const ciz = () => {
      const a = analyser();
      if (a) {
        if (!veri || veri.length !== a.frequencyBinCount) veri = new Uint8Array(a.frequencyBinCount);
        a.getByteFrequencyData(veri);
      }
      cubuklar.current.forEach((el, i) => {
        if (!el) return;
        let deger = 0;
        if (a && veri) {
          const [bas, son] = ARALIKLAR[i];
          let toplam = 0;
          for (let k = bas; k < son; k++) toplam += veri[k] ?? 0;
          deger = toplam / (son - bas) / 255;
        }
        el.style.transform = `scaleY(${Math.max(EN_AZ, Math.min(1, deger * 1.25))})`;
      });
      kare = requestAnimationFrame(ciz);
    };
    kare = requestAnimationFrame(ciz);
    return () => cancelAnimationFrame(kare);
  }, [analyser]);

  return (
    <div className="cubuklar" aria-hidden="true">
      {ARALIKLAR.map((_, i) => (
        <div
          key={i}
          ref={(el) => {
            cubuklar.current[i] = el;
          }}
          className="cubuk"
          style={{ background: RENKLER[i % RENKLER.length] }}
        />
      ))}
    </div>
  );
}
