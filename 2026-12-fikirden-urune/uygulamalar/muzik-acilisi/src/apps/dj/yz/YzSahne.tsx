import { Fragment, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { DjController } from '../useDjController';
import { degisenSatirlar } from './fark';
import { sureMetni } from './zaman';
import './yzSahne.css';

// "YZ sahnede": performans çalarken DJ aracının üstüne açılan tam ekran katman (strudel.cc gibi).
// Fullscreen API değil, sayfa içi bir katmandır (Esc sayfaya ulaşsın).
//
// Katmanlar (body'de, aynı yığın bağlamında):
//   .yz-zemin   z 1000  koyu zemin, DJ arayüzünü örter
//   #test-canvas z 1001  Strudel'in piyano rulosu (@strudel/draw kendisi oluşturur)
//   .yz-sahne   z 1002  üst şerit, kod kutusu, osiloskop, "kapat"
// Zemin ile içerik ayrı kardeşlerdir; içerik zeminin içinde olsaydı tuvalin üstüne çıkamazdı.

type Yz = DjController['yz'];

/** Strudel'in `getDrawContext()` ile oluşturduğu tuvalin kimliği */
export const RULO_ID = 'test-canvas';
export const ZEMIN_Z = 1000;
export const RULO_Z = 1001;
export const SAHNE_Z = 1002;
/** Değişen satırların vurgu süresi (ms) */
export const VURGU_MS = 2000;
/** Durdururken ses 3 sn'de kısılır; piyano rulosu da aynı sürede söner */
const RULO_SONME_SN = 3;
const OSILOSKOP_RENK = '#9cff5c';

// --- Piyano rulosu tuvali ---------------------------------------------------

type RuloHali = 'gizli' | 'acik' | 'sonuyor';

const ruloTuvali = () => document.getElementById(RULO_ID) as HTMLCanvasElement | null;

function ruloyuTemizle(c: HTMLCanvasElement) {
  try {
    c.getContext('2d')?.clearRect(0, 0, c.width, c.height);
  } catch {
    // Tuval başka bir bağlam türüyle açılmışsa temizlenemez; gizlemek yeterli
  }
}

/** Tuvali katmanın istediği hale getirir. Tuval yoksa bir şey yapmaz. */
function ruloyuAyarla(hal: RuloHali) {
  const c = ruloTuvali();
  if (!c) return;
  if (hal === 'gizli') {
    // Strudel'in çizim döngüsü hush'tan sonra da sürebilir: gizli kalsın, DJ ekranına sızmasın
    c.style.display = 'none';
    c.style.opacity = '';
    c.style.transition = '';
    c.style.zIndex = '';
    ruloyuTemizle(c);
    return;
  }
  c.style.zIndex = String(RULO_Z);
  c.style.display = '';
  c.style.transition = `opacity ${RULO_SONME_SN}s linear`;
  c.style.opacity = hal === 'sonuyor' ? '0' : '1';
}

// --- Kod renklendirme -------------------------------------------------------

type ParcaTuru = 'duz' | 'metin' | 'fonksiyon' | 'anahtar' | 'yorum';

// Sırasıyla: tırnak içi (kapanmamışsa satır sonuna kadar), satır sonu yorumu, `$:`, `ad(` biçimindeki ad.
// Tam bir ayrıştırıcı değildir, yalnızca okunabilirlik içindir.
const KALIP = /("[^"]*"?|'[^']*'?)|(\/\/.*$)|(\$:)|([A-Za-z_]\w*)(?=\()/g;
const ANAHTAR_ADLAR = new Set(['setcpm']);

/** Bir satırı renk parçalarına böler; parçaların metinleri birleşince satırın kendisi çıkar */
export function renklendir(satir: string): Array<{ metin: string; tur: ParcaTuru }> {
  const parcalar: Array<{ metin: string; tur: ParcaTuru }> = [];
  const ekle = (metin: string, tur: ParcaTuru) => {
    if (metin) parcalar.push({ metin, tur });
  };
  let i = 0;
  for (const m of satir.matchAll(KALIP)) {
    const bas = m.index ?? 0;
    ekle(satir.slice(i, bas), 'duz');
    if (m[1] !== undefined) ekle(m[1], 'metin');
    else if (m[2] !== undefined) ekle(m[2], 'yorum');
    else if (m[3] !== undefined) ekle(m[3], 'anahtar');
    else ekle(m[4], ANAHTAR_ADLAR.has(m[4]) ? 'anahtar' : 'fonksiyon');
    i = bas + m[0].length;
  }
  ekle(satir.slice(i), 'duz');
  return parcalar;
}

// --- Osiloskop --------------------------------------------------------------

function osiloskopuCiz(c: HTMLCanvasElement, analyser: AnalyserNode | null, veri: { dizi: Float32Array<ArrayBuffer> | null }) {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(c.clientWidth * dpr));
  const h = Math.max(1, Math.round(c.clientHeight * dpr));
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = OSILOSKOP_RENK;
  ctx.lineWidth = 2 * dpr;
  ctx.beginPath();
  if (!analyser) {
    // Ses henüz başlamadı: düz çizgi
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
  } else {
    if (!veri.dizi || veri.dizi.length !== analyser.fftSize) veri.dizi = new Float32Array(analyser.fftSize);
    const d = veri.dizi;
    analyser.getFloatTimeDomainData(d);
    const n = d.length;
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * w;
      const v = Math.max(-1, Math.min(1, d[i]));
      const y = h / 2 - v * (h / 2 - ctx.lineWidth);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  }
  ctx.stroke();
}

function Osiloskop({ analyser }: { analyser: Yz['analyser'] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || typeof window.requestAnimationFrame !== 'function') return;
    const veri: { dizi: Float32Array<ArrayBuffer> | null } = { dizi: null };
    let id = 0;
    const kare = () => {
      osiloskopuCiz(c, analyser(), veri);
      id = window.requestAnimationFrame(kare);
    };
    id = window.requestAnimationFrame(kare);
    return () => window.cancelAnimationFrame(id);
  }, [analyser]);
  return <canvas ref={ref} className="yz-osiloskop" aria-hidden="true" />;
}

// --- Kod kutusu -------------------------------------------------------------

function KodKutusu({ kod }: { kod: string }) {
  const onceki = useRef<string | null>(null);
  const [vurgu, setVurgu] = useState<ReadonlySet<number>>(() => new Set());
  useEffect(() => {
    const eski = onceki.current;
    onceki.current = kod;
    if (eski === null || eski === kod) return;
    setVurgu(new Set(degisenSatirlar(eski, kod)));
    const id = setTimeout(() => setVurgu(new Set()), VURGU_MS);
    return () => clearTimeout(id);
  }, [kod]);
  return (
    <pre className="yz-kod" aria-label="Çalan kod">
      {kod.split('\n').map((satir, i) => (
        <div key={i} className={`yz-satir${vurgu.has(i) ? ' degisti' : ''}`}>
          {satir === '' ? ' ' : renklendir(satir).map((p, j) => (
            <span key={j} className={`yz-${p.tur}`}>{p.metin}</span>
          ))}
        </div>
      ))}
    </pre>
  );
}

// --- Katman -----------------------------------------------------------------

/**
 * `djCaliyor`: DJ'in kendi müziği çalıyor mu. Karanlık son karedeyken DJ başlarsa
 * (ör. boşluk tuşu) katman kapanır, DJ ekranı görünür.
 */
export function YzSahne({ yz, djCaliyor }: { yz: Yz; djCaliyor: boolean }) {
  const { durum: durumAdi, bolum, bolumAdi, kalanSn, kod } = yz.durum;
  const acik = durumAdi !== 'bos';
  const bitti = durumAdi === 'bitti';
  const { durdur, kapat, analyser } = yz;
  const sahneRef = useRef<HTMLDivElement>(null);

  // Odak katmana taşınır: arkadaki "🤖 YZ" düğmesi odakta kalıp boşluk/Enter ile yeniden
  // tetiklenmesin. Kapanınca odak o düğmeye geri verilmez, bırakılır.
  useEffect(() => {
    if (!acik) return;
    const sahne = sahneRef.current;
    const once = document.activeElement;
    if (once instanceof HTMLElement && once !== document.body) once.blur();
    sahne?.focus({ preventScroll: true });
    return () => {
      const simdi = document.activeElement;
      if (simdi instanceof HTMLElement && sahne?.contains(simdi)) simdi.blur();
    };
  }, [acik]);

  // Son karede DJ başlarsa katmanı kapat
  useEffect(() => {
    if (bitti && djCaliyor) kapat();
  }, [bitti, djCaliyor, kapat]);

  // Esc katmana gider, DJ'in başka bir işine (yardım penceresi vb.) ulaşmaz:
  // window'un yakalama evresinde durdurulur, sonraki hiçbir dinleyici görmez
  useEffect(() => {
    if (!acik) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return; // basılı tutulan Esc "durdur"dan sonra "kapat"a da geçmesin
      if (durumAdi === 'basliyor' || durumAdi === 'caliyor') durdur();
      else if (durumAdi === 'bitti') kapat();
      // 'kisiliyor': kısma sürerken bir şey yapmaz
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [acik, durumAdi, durdur, kapat]);

  // Piyano rulosu: yalnızca kalıp çalarken görünür. 'basliyor'da gizli (önceki performansın
  // eski çizimi görünmesin), 'kisiliyor'da sesle birlikte söner, 'bitti'de ve kapanınca gizlenir.
  const ruloHali: RuloHali = durumAdi === 'caliyor' ? 'acik' : durumAdi === 'kisiliyor' ? 'sonuyor' : 'gizli';
  useEffect(() => {
    if (!acik) return;
    ruloyuAyarla(ruloHali);
    // Tuval ilk değerlendirmede, katman açıldıktan sonra oluşur: oluşunca da ayarla
    const gozcu = typeof MutationObserver === 'function' ? new MutationObserver(() => ruloyuAyarla(ruloHali)) : null;
    gozcu?.observe(document.body, { childList: true });
    return () => gozcu?.disconnect();
  }, [acik, ruloHali]);
  useEffect(() => {
    if (!acik) return;
    return () => ruloyuAyarla('gizli');
  }, [acik]);

  // Katman açıkken sayfa kaymasın (projeksiyonda kaydırma çubuğu çıkmasın)
  useEffect(() => {
    if (!acik) return;
    const eski = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = eski; };
  }, [acik]);

  if (!acik) return null;

  return createPortal(
    <Fragment>
      <div className="yz-zemin" style={{ zIndex: ZEMIN_Z }} />
      <div className={`yz-sahne${bitti ? ' bitti' : ''}`} style={{ zIndex: SAHNE_Z }} role="dialog" aria-modal="true" aria-label="Yapay zekâ sahnede" tabIndex={-1} ref={sahneRef}>
        {bitti ? (
          <button type="button" className="yz-kapat" onClick={kapat}>kapat</button>
        ) : (
          <>
            <header className="yz-serit">
              <span className="yz-durum">
                <b className="yz-canli">● YZ ÇALIYOR</b> · Bölüm {bolum}/3: {bolumAdi} · {sureMetni(kalanSn)} kaldı ·{' '}
                <button type="button" className="yz-durdur" onClick={durdur} disabled={durumAdi === 'kisiliyor'}>■ durdur</button>
              </span>
            </header>
            <KodKutusu kod={kod} />
            <Osiloskop analyser={analyser} />
          </>
        )}
      </div>
    </Fragment>,
    document.body,
  );
}
