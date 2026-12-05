import { useEffect, useRef, useState } from 'react';
import { SAYFALAR, type Sayfa } from './icerik';
import { ileri, geri, sayfaNo, type Konum } from './nav';
import { tusEylemi, yenilemeTusu } from './tuslar';
import { createSes } from './ses';
import { hataMetni } from './hata';
import { tamEkranDegisti, tamEkranDegistir } from './tamEkran';
import { createYedek, kayitModu, type Yedek } from './yedek';
import { HikayeSayfa } from './components/HikayeSayfa';
import { SahneSayfa } from './components/SahneSayfa';
import { KodSayfa } from './components/KodSayfa';

/**
 * Kapı sayfası: döngü şu an çalmıyorsa ileri tuşu sayfayı geçmez, döngüyü başlatır.
 * İstisna: son canlı deneme hata verdiyse ya da yedek çalıyorsa ileri sayfayı geçer (sunum kapıda kilitlenmesin).
 */
const KAPI = 'kapi';

const adimKodu = (k: Konum): string | undefined => SAYFALAR[k.sayfa]?.adimlar?.[k.adim]?.kod;

interface KodYuvasi {
  kod: string;
  onKod: (kod: string) => void;
  hata: string | null;
  analyser: () => AnalyserNode | null;
  yedek: { yedek: Yedek; sesiKes: () => void; cikis: () => AudioNode | null; kayit: boolean };
}

/** Sayfa türüne göre görüntüleyen tek yer: sahne, kod (adımlı) ya da hikâye. */
function SayfaGoster({ sayfa, adim, yuva }: { sayfa: Sayfa; adim: number; yuva: KodYuvasi }) {
  if (sayfa.sahne) return <SahneSayfa sayfa={sayfa} />;
  if (sayfa.adimlar?.length) return <KodSayfa sayfa={sayfa} adim={adim} {...yuva} />;
  return <HikayeSayfa sayfa={sayfa} />;
}

export function App() {
  const [konum, setKonum] = useState<Konum>({ sayfa: 0, adim: 0 });
  const [kod, setKod] = useState(() => adimKodu({ sayfa: 0, adim: 0 }) ?? '');
  const [hata, setHata] = useState<string | null>(null);
  const [ses] = useState(() => createSes());
  const [yedek] = useState(() => createYedek());
  const [kayit] = useState(() => kayitModu(window.location.search));
  // Tuş dinleyicisi bir kez kurulur; güncel değerleri buradan okur
  const konumRef = useRef(konum);
  const kodRef = useRef(kod);
  const sayfa = SAYFALAR[konum.sayfa];

  // gövde sınıfı sayfa tarzını belirler: tarz-a | tarz-b | tarz-c
  useEffect(() => {
    document.body.className = `tarz-${sayfa.tarz.toLowerCase()}`;
  }, [sayfa.tarz]);

  const onKod = (yeni: string) => {
    kodRef.current = yeni;
    setKod(yeni);
  };

  useEffect(() => {
    // Son canlı çalma denemesi hata verdi mi (başlatma ya da kod hatası). Kapıda ileri buna bakar.
    let sonDenemeHatali = false;
    let denemeNo = 0;

    // Ses yalnızca bu dinleyicinin içinden (bir tuşa basılınca) başlar: tarayıcı kuralı
    // Canlı sesi kesen her olay yedeği de keser: iki ses üst üste binmesin.
    const sustur = () => {
      yedek.dur();
      ses.sustur();
    };

    // Canlı kod başlarken yedek durur (yedek başlarken canlı ses YedekDugme'de kesilir)
    const cal = (k: string) => {
      yedek.dur();
      const no = ++denemeNo;
      sonDenemeHatali = false;
      ses.cal(k).then(
        () => setHata(null),
        (e: unknown) => {
          if (no === denemeNo) sonDenemeHatali = true;
          // caldi(): önceki kod hâlâ çalıyor mu ("önceki çalmaya devam ediyor" ancak öyleyse denir)
          setHata(hataMetni(e, ses.caldi()));
        },
      );
    };

    // Yeni konuma geç: kod sayfasıysa adımın kodu düzenleyiciye yüklenir (yapılan düzenleme atılır) ve çalar;
    // `sustur` sayfasında ses kesilir; diğer sayfalarda müzik sürer.
    const git = (yeni: Konum) => {
      const eski = konumRef.current;
      if (yeni.sayfa === eski.sayfa && yeni.adim === eski.adim) return;
      yedek.dur();
      konumRef.current = yeni;
      setKonum(yeni);
      setHata(null);
      const s = SAYFALAR[yeni.sayfa];
      const adimKod = adimKodu(yeni);
      if (adimKod !== undefined) {
        kodRef.current = adimKod;
        setKod(adimKod);
      }
      if (s.sustur) ses.sustur();
      else if (adimKod !== undefined) cal(adimKod);
    };

    const onKey = (e: KeyboardEvent) => {
      // Yenileme (F5, Ctrl+R) desteyi başa sarar: her yerde engellenir, başka bir şey yapmaz
      if (yenilemeTusu(e)) {
        e.preventDefault();
        return;
      }
      const etkin = document.activeElement;
      const duzenleyicide = etkin instanceof HTMLTextAreaElement;
      const eylem = tusEylemi(e, duzenleyicide);
      if (!eylem) return;
      e.preventDefault();
      const s = SAYFALAR[konumRef.current.sayfa];
      switch (eylem) {
        case 'sustur':
          // Esc düzenleyiciden de çıkarır
          if (duzenleyicide) etkin.blur();
          sustur();
          break;
        case 'cal':
          if (s.adimlar?.length) cal(kodRef.current);
          break;
        case 'ileri':
          // Kapıda döngü çalmıyorsa (henüz başlamadı ya da Esc/sekme gizlenmesiyle sustu) ileri sayfayı geçmez,
          // döngüyü (yeniden) çalar. Son deneme hata verdiyse ya da yedek çalıyorsa ileri sayfayı geçer:
          // canlı ses hiç başlamıyorsa sunum kapıda kilitlenmez. Ctrl+Enter her zaman yeniden dener.
          if (s.id === KAPI && !ses.caldi() && !sonDenemeHatali && yedek.calan() === null) cal(kodRef.current);
          else git(ileri(konumRef.current, SAYFALAR));
          break;
        case 'geri':
          git(geri(konumRef.current, SAYFALAR));
          break;
        case 'tamEkran':
          tamEkranDegistir();
          break;
      }
    };

    // Sekme gizlenince (ör. DJ sekmesine geçildi) sunum susar; geri gelince kendiliğinden çalmaz
    const onGorunurluk = () => {
      if (document.visibilityState === 'hidden') sustur();
    };

    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onGorunurluk);
    // Tam ekrandan çıkılınca Esc kilidi açılır (bkz. tamEkran.ts)
    document.addEventListener('fullscreenchange', tamEkranDegisti);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onGorunurluk);
      document.removeEventListener('fullscreenchange', tamEkranDegisti);
    };
  }, [ses, yedek]);

  return (
    <div className="sunum">
      <div className="sayfa-no">{sayfaNo(konum.sayfa, SAYFALAR.length)}</div>
      <SayfaGoster sayfa={sayfa} adim={konum.adim} yuva={{ kod, onKod, hata, analyser: ses.analyser, yedek: { yedek, sesiKes: ses.sustur, cikis: ses.cikis, kayit } }} />
    </div>
  );
}
