import { useState } from 'react';
import type { Sayfa } from '../icerik';

/** Yüklenemeyen görsel (dosya henüz yoksa) kendini gizler; sayfa bozulmaz. */
function Gorsel({ src, alt }: { src: string; alt: string }) {
  const [yok, setYok] = useState(false);
  if (yok) return null;
  return <img className="gorsel" src={src} alt={alt} onError={() => setYok(true)} />;
}

/** Tarz C: açık renk, büyük başlık ve cümleler. Görsel varsa ilk paragraf cümle, kalanlar madde olur. */
export function HikayeSayfa({ sayfa }: { sayfa: Sayfa }) {
  const metin = sayfa.metin ?? [];
  const maddeli = !!sayfa.gorseller?.length;
  const [giris, ...maddeler] = metin;
  return (
    <section className={sayfa.buyukGorsel ? 'hikaye buyuk' : 'hikaye'}>
      {sayfa.ust && <div className="ust-etiket">{sayfa.ust}</div>}
      <h1>{sayfa.baslik}</h1>
      {maddeli ? (
        <>
          {giris && <p>{giris}</p>}
          {maddeler.length > 0 && (
            <ul className="maddeler">
              {maddeler.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          )}
        </>
      ) : (
        metin.map((m) => <p key={m}>{m}</p>)
      )}
      {maddeli && (
        <div className="gorseller">
          {sayfa.gorseller!.map((g) => (
            <Gorsel key={g.src} src={g.src} alt={g.alt} />
          ))}
        </div>
      )}
    </section>
  );
}
