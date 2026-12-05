import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react';
import { kaydet, yedekDosyaAdi, yedekYolu, type Kayit, type Yedek } from '../yedek';

interface Ozellikler {
  sayfaId: string;
  adim: number;
  yedek: Yedek;
  /** Canlı Strudel sesini keser (yedek başlarken) */
  sesiKes: () => void;
  /** Limiter çıkışı (kayıt için); ses başlamadan önce null */
  cikis: () => AudioNode | null;
  /** `?kayit=1`: düğme yedek çalmak yerine bu adımın sesini kaydeder */
  kayit: boolean;
}

/** Blob'u verilen adla indirir (nesne adresi + gizli <a download>) */
function indir(blob: Blob, ad: string) {
  const adres = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = adres;
  a.download = ad;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(adres), 10_000);
}

type KayitDurumu = 'bos' | 'kayitta' | 'sesYok' | 'hata';

/**
 * Kod sayfasının sağ alt köşesinde küçük, soluk düğme (izleyici neredeyse fark etmez).
 * Normal modda bu adımın yedek sesini döngüde çalar/durdurur; kayıt modunda canlı sesi 12 sn kaydedip indirir.
 */
export function YedekDugme({ sayfaId, adim, yedek, sesiKes, cikis, kayit }: Ozellikler) {
  const yol = yedekYolu(sayfaId, adim);
  // Yedek durumu değişince yeniden çizilir. Anlık görüntü düğmenin bütün durumunu taşır:
  // `calan` değişmese de (ör. red durumu temizlendi) düğme güncellenir.
  useSyncExternalStore(yedek.abone, () => `${yedek.calan()}|${yedek.eksik(yol)}|${yedek.reddedildi(yol)}`);
  const calan = yedek.calan();
  const [durum, setDurum] = useState<KayitDurumu>('bos');
  const suankiKayit = useRef<Kayit | null>(null);

  // Adım değişince süren kayıt atılır: ses artık başka bir adıma ait
  useEffect(
    () => () => {
      const k = suankiKayit.current;
      if (!k) return;
      suankiKayit.current = null;
      k.iptal();
      setDurum('bos');
    },
    [sayfaId, adim],
  );

  // Odak düğmede kalırsa Boşluk/Enter sunum tuşlarıyla çakışır
  const birak = (e: MouseEvent<HTMLButtonElement>) => e.currentTarget.blur();

  if (kayit) {
    const kaydetTikla = (e: MouseEvent<HTMLButtonElement>) => {
      birak(e);
      if (suankiKayit.current) return;
      const c = cikis();
      if (!c) {
        setDurum('sesYok');
        return;
      }
      let k: Kayit;
      try {
        k = kaydet(c);
      } catch {
        setDurum('hata');
        return;
      }
      suankiKayit.current = k;
      setDurum('kayitta');
      const ad = yedekDosyaAdi(sayfaId, adim);
      void k.bitti.then((blob) => {
        if (suankiKayit.current !== k) return; // iptal edildi ya da başka kayıt başladı
        suankiKayit.current = null;
        setDurum('bos');
        if (blob) indir(blob, ad);
      });
    };
    const etiket =
      durum === 'kayitta'
        ? '● kayıtta…'
        : durum === 'sesYok'
          ? 'önce çal (Ctrl+Enter)'
          : durum === 'hata'
            ? 'kayıt desteklenmiyor'
            : '● kaydet 12 sn';
    return (
      <button type="button" className="yedek-dugme kayit" tabIndex={-1} disabled={durum === 'kayitta'} onClick={kaydetTikla}>
        {etiket}
      </button>
    );
  }

  const caliyor = calan === yol;
  const yok = yedek.eksik(yol);
  const red = yedek.reddedildi(yol);
  const tikla = (e: MouseEvent<HTMLButtonElement>) => {
    birak(e);
    if (caliyor) {
      yedek.dur();
    } else {
      sesiKes();
      yedek.cal(yol);
    }
  };
  return (
    <button type="button" className={`yedek-dugme${caliyor ? ' calan' : ''}`} tabIndex={-1} disabled={yok} onClick={tikla}>
      {yok ? 'yedek yok' : caliyor ? '■ yedek' : red ? 'yedek: tekrar dene' : 'yedek'}
    </button>
  );
}
