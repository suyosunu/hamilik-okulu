// Yedek ses: canlı Strudel sahnede çalışmazsa her kod adımı için önceden kaydedilmiş bir ses dosyası çalınır.
// Dosyalar public/sunum/yedek/ klasöründedir. `?kayit=1` ile açılan kayıt modu bu dosyaları üretir.

export const YEDEK_KLASORU = '/sunum/yedek/';
/** Kayıt süresi (ms): 12 sn, setcpm(30) ile 6, setcpm(35) ile 7 tam döngüdür (döngü başa sararken kesik duyulmaz) */
export const KAYIT_SURESI = 12000;

export const yedekDosyaAdi = (sayfaId: string, adim: number): string => `${sayfaId}-${adim}.webm`;
export const yedekYolu = (sayfaId: string, adim: number): string => `${YEDEK_KLASORU}${yedekDosyaAdi(sayfaId, adim)}`;

/** Yalnızca `?kayit=1` kayıt modunu açar */
export const kayitModu = (search: string): boolean => new URLSearchParams(search).get('kayit') === '1';

/** HTMLAudioElement'in kullandığımız kısmı (testlerde sahtesi verilir) */
export interface SesLike {
  src: string;
  loop: boolean;
  play(): Promise<void> | void;
  pause(): void;
  addEventListener(tur: string, f: () => void): void;
  removeEventListener(tur: string, f: () => void): void;
}

export interface Yedek {
  /** Yedek sesi döngüde çalar; öncekini durdurur. Dosya yoksa çalmaz ve `eksik` olur. */
  cal(yol: string): void;
  /** Yedeği durdurur; çalmıyorsa bir şey yapmaz. */
  dur(): void;
  /** Şu an çalan dosyanın yolu; çalmıyorsa null */
  calan(): string | null;
  /** Bu dosya yüklenemedi (yok ya da çözülemedi): kalıcıdır */
  eksik(yol: string): boolean;
  /** Bu dosyanın son çalma denemesi başka bir nedenle (ör. tarayıcı izni) reddedildi: yeniden denenebilir */
  reddedildi(yol: string): boolean;
  /** Durum değişince haber alır; dönen işlev aboneliği bırakır. */
  abone(f: () => void): () => void;
}

export function createYedek(olustur: (yol: string) => SesLike = (yol) => new Audio(yol)): Yedek {
  let suanki: { yol: string; ses: SesLike; temizle: () => void } | null = null;
  const eksikler = new Set<string>();
  // Son denemesi geçici bir nedenle reddedilen dosya (yeni cal ya da dur bunu temizler)
  let reddedilen: string | null = null;
  const aboneler = new Set<() => void>();
  const haber = () => aboneler.forEach((f) => f());

  function birak() {
    if (!suanki) return false;
    const s = suanki;
    suanki = null;
    s.temizle();
    s.ses.pause();
    return true;
  }

  return {
    cal(yol) {
      birak();
      reddedilen = null;
      if (eksikler.has(yol)) {
        haber();
        return;
      }
      const ses = olustur(yol);
      ses.loop = true;
      // Dosya yoksa 404 (ya da HTML yanıtı) gelir ve çözülemez: error olayı gelir
      const yok = () => {
        if (suanki?.ses !== ses) return;
        eksikler.add(yol);
        birak();
        haber();
      };
      ses.addEventListener('error', yok);
      suanki = { yol, ses, temizle: () => ses.removeEventListener('error', yok) };
      // Yalnızca NotSupportedError (kaynak çözülemedi) dosyayı kalıcı olarak yok sayar; diğer redler
      // (ör. NotAllowedError) geçicidir: çalma biter, düğme yeniden denenebilir kalır.
      // Durdurulmuş sesin gecikmiş reddi (AbortError) yok sayılır: yalnızca hâlâ geçerli olan ses etkilenir.
      Promise.resolve(ses.play()).catch((e: unknown) => {
        if ((e as { name?: unknown } | null)?.name === 'NotSupportedError') {
          yok();
          return;
        }
        if (suanki?.ses !== ses) return;
        reddedilen = yol;
        birak();
        haber();
      });
      haber();
    },
    dur() {
      const vardi = reddedilen !== null;
      reddedilen = null;
      if (birak() || vardi) haber();
    },
    calan: () => suanki?.yol ?? null,
    eksik: (yol) => eksikler.has(yol),
    reddedildi: (yol) => reddedilen === yol,
    abone(f) {
      aboneler.add(f);
      return () => void aboneler.delete(f);
    },
  };
}

export interface Kayit {
  /** Kayıt bitince ses (webm), iptal edilirse null */
  bitti: Promise<Blob | null>;
  iptal(): void;
}

/**
 * `cikis` düğümünün sesini `KAYIT_SURESI` kadar kaydeder. Yalnızca bu kayıt için kurulan bağlantıyı keser;
 * hoparlöre giden bağlantılara dokunmaz. Kaydedici kurulamazsa bağlantıyı geri alıp hata fırlatır.
 */
export function kaydet(
  cikis: AudioNode,
  secenek: { Kaydedici?: typeof MediaRecorder; sureMs?: number } = {},
): Kayit {
  const Kaydedici = secenek.Kaydedici ?? MediaRecorder;
  const hedef = (cikis.context as AudioContext).createMediaStreamDestination();
  cikis.connect(hedef);
  const ayril = () => {
    try {
      cikis.disconnect(hedef);
    } catch {
      /* zaten ayrılmış */
    }
  };
  let kaydedici: MediaRecorder;
  try {
    kaydedici = new Kaydedici(hedef.stream, { mimeType: 'audio/webm' });
  } catch (e) {
    ayril();
    throw e;
  }
  const parcalar: Blob[] = [];
  let iptalEdildi = false;
  let zamanlayici: ReturnType<typeof setTimeout> | undefined;
  const bitti = new Promise<Blob | null>((coz) => {
    kaydedici.ondataavailable = (e) => {
      if (e.data.size > 0) parcalar.push(e.data);
    };
    kaydedici.onstop = () => {
      clearTimeout(zamanlayici);
      ayril();
      coz(iptalEdildi ? null : new Blob(parcalar, { type: 'audio/webm' }));
    };
  });
  try {
    kaydedici.start();
  } catch (e) {
    ayril();
    throw e;
  }
  zamanlayici = setTimeout(() => kaydedici.state !== 'inactive' && kaydedici.stop(), secenek.sureMs ?? KAYIT_SURESI);
  return {
    bitti,
    iptal() {
      iptalEdildi = true;
      if (kaydedici.state !== 'inactive') kaydedici.stop();
    },
  };
}
