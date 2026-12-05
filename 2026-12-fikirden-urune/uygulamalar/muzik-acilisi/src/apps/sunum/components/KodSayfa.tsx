import { useMemo, type CSSProperties } from 'react';
import type { Sayfa } from '../icerik';
import { degisenSatirlar } from '../fark';
import { renklendir } from '../renk';
import { Cubuklar } from './Cubuklar';
import { YedekDugme } from './YedekDugme';
import type { Yedek } from '../yedek';

/** Sıfır genişlikli boşluk: boş satırın yüksekliğini korur, görünmez */
const SIFIR_GENISLIK = String.fromCharCode(0x200b);

interface Ozellikler {
  sayfa: Sayfa;
  adim: number;
  /** Düzenleyicideki kod (App tutar; adım değişince o adımın kodu yüklenir) */
  kod: string;
  onKod: (kod: string) => void;
  /** Son çalmanın hata mesajı; yoksa null */
  hata: string | null;
  analyser: () => AnalyserNode | null;
  /** Yedek ses ve kayıt düğmesi için (App sağlar) */
  yedek: { yedek: Yedek; sesiKes: () => void; cikis: () => AudioNode | null; kayit: boolean };
}

/**
 * Düzenleyici: görünmez yazılı bir textarea ve arkasında aynı ölçülerle hizalı, renklendirilmiş bir <pre>.
 * Önceki adıma göre eklenen/değişen satırlar yeşil zeminle vurgulanır.
 */
function Duzenleyici({ kod, onceki, onKod }: { kod: string; onceki: string | null; onKod: (kod: string) => void }) {
  const degisen = useMemo(() => new Set(degisenSatirlar(onceki, kod)), [onceki, kod]);
  const satirlar = kod.split('\n');
  return (
    <div className="duzenleyici">
      <pre className="kod-katman" aria-hidden="true">
        {satirlar.map((satir, i) => (
          <span key={i} className={degisen.has(i) ? 'satir degisti' : 'satir'}>
            {/* boş satır da bir satır yüksekliği kaplasın (textarea ile hizalı kalsın) */}
            {satir === ''
              ? SIFIR_GENISLIK
              : renklendir(satir).map((p, j) => (
                  <span key={j} className={`r-${p.tur}`}>
                    {p.metin}
                  </span>
                ))}
          </span>
        ))}
      </pre>
      <textarea
        className="kod-yazi"
        value={kod}
        onChange={(e) => onKod(e.target.value)}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        aria-label="Kod düzenleyici (Ctrl+Enter çalar, Esc susturur)"
      />
    </div>
  );
}

/** Kod sayfası. B: solda başlık ve adım listesi, sağda düzenleyici. A (kapı): yalnızca düzenleyici ve çubuklar. */
export function KodSayfa({ sayfa, adim, kod, onKod, hata, analyser, yedek }: Ozellikler) {
  const adimlar = sayfa.adimlar ?? [];
  const onceki = adim > 0 ? (adimlar[adim - 1]?.kod ?? null) : null;
  const bolunmus = sayfa.tarz === 'B';
  // B'de kod sütunu, adımların en uzun satırı (+1 karakter pay) tek satıra sığacak kadar geniştir (sunum.css)
  const enUzun = Math.max(0, ...adimlar.flatMap((a) => a.kod.split('\n').map((s) => s.length)));
  const stil = { '--kod-sutun': `${enUzun + 1}ch` } as CSSProperties;
  return (
    <section className={bolunmus ? 'kod-sayfa bolunmus' : 'kod-sayfa tam'} style={stil}>
      {bolunmus && (
        <div className="sol">
          {sayfa.ust && <div className="ust-etiket">{sayfa.ust}</div>}
          <h1>{sayfa.baslik}</h1>
          {sayfa.metin?.map((m) => (
            <p key={m}>{m}</p>
          ))}
          <ol className="adim-listesi">
            {adimlar.map((a, i) => (
              <li key={a.etiket} className={i === adim ? 'aktif' : i < adim ? 'gecti' : 'sirada'}>
                {a.etiket}
                {i === adim && <span className="simdi"> ← şimdi</span>}
              </li>
            ))}
          </ol>
        </div>
      )}
      <div className="sag">
        <Duzenleyici kod={kod} onceki={onceki} onKod={onKod} />
        <Cubuklar analyser={analyser} />
        <div className="kod-hata" role="status">
          {hata ?? ''}
        </div>
      </div>
      <YedekDugme sayfaId={sayfa.id} adim={adim} {...yedek} />
    </section>
  );
}
