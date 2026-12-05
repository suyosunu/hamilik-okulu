import { BOLUM_ADLARI, type BolumNo, type YzParca } from './parca';

// YZ parçasının saf zaman çizelgesi: hangi döngüde hangi adım/bölüm, ne kadar süre kaldı.

/** Kayan nokta payı: 54 × (240/108) gibi çarpımlar 120.00000001 çıkıp 121'e yuvarlanmasın */
const PAY = 1e-6;

/** Bir döngünün süresi (sn); bir döngü 4 vuruştur */
export const donguSn = (p: YzParca): number => 240 / p.bpm;

export const toplamDongu = (p: YzParca): number => p.adimlar.reduce((t, a) => t + a.dongu, 0);

export const toplamSn = (p: YzParca): number => toplamDongu(p) * donguSn(p);

/** `i`. adımın başladığı döngü (parçanın başından) */
export function adimBaslangici(p: YzParca, i: number): number {
  let t = 0;
  for (let j = 0; j < i && j < p.adimlar.length; j++) t += p.adimlar[j].dongu;
  return t;
}

export interface YzKonum {
  adim: number;
  bolum: BolumNo;
  bolumAdi: string;
  /** Yukarı yuvarlanmış tam saniye */
  kalanSn: number;
  bitti: boolean;
}

/** Parçanın başından beri geçen döngüye göre konum */
export function konum(p: YzParca, gecenDongu: number): YzKonum {
  const toplam = toplamDongu(p);
  const son = Math.max(0, p.adimlar.length - 1);
  const sonuc = (adim: number, kalanSn: number, bitti: boolean): YzKonum => {
    const bolum = p.adimlar[adim]?.bolum ?? 1;
    return { adim, bolum, bolumAdi: (p.bolumAdlari ?? BOLUM_ADLARI)[bolum], kalanSn, bitti };
  };
  if (gecenDongu >= toplam) return sonuc(son, 0, true);
  const g = Math.max(0, gecenDongu);
  let adim = 0;
  let bas = 0;
  while (adim < son && g >= bas + p.adimlar[adim].dongu) {
    bas += p.adimlar[adim].dongu;
    adim++;
  }
  const kalanSn = Math.max(0, Math.ceil((toplam - g) * donguSn(p) - PAY));
  return sonuc(adim, kalanSn, false);
}

/** Saniyeyi `mm:ss` biçiminde yazar (ör. 72 → "01:12") */
export function sureMetni(sn: number): string {
  const t = Math.max(0, Math.ceil(sn - PAY));
  const iki = (n: number) => String(n).padStart(2, '0');
  return `${iki(Math.floor(t / 60))}:${iki(t % 60)}`;
}
