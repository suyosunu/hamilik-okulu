import type { Sayfa } from '../icerik';

/** 7. sayfa (tarz A): sunum susar, DJ sekmesine geçiş için büyük bir işaret. */
export function SahneSayfa({ sayfa }: { sayfa: Sayfa }) {
  return (
    <section className="sahne-sayfa">
      <h1>{sayfa.baslik}</h1>
      {sayfa.metin?.map((m) => (
        <p key={m}>{m}</p>
      ))}
    </section>
  );
}
