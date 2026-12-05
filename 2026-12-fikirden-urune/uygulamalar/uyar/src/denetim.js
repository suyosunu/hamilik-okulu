// Uyar'ın temel kuralı: CV'de olmayan bir şeyi uydurmaz.
// Bu dosya yapay zekâya güvenmez; adları, becerileri ve sayıları kendisi çıkarır.
import { BECERILER } from "./beceriler.js";

const kucuk = (s) => String(s ?? "").normalize("NFC").toLocaleLowerCase("tr");

// Bölüm başlıklarında sık görülen, uydurma sayılmayacak sözcükler.
const BASLIK_SOZCUKLERI = new Set(
  [
    "özet", "profil", "hakkımda", "kişisel", "bilgiler", "deneyim", "deneyimler", "iş", "eğitim",
    "projeler", "proje", "beceriler", "yetkinlikler", "teknik", "diller", "sertifikalar", "referanslar",
    "ilgi", "alanları", "iletişim", "ilgili", "gönüllülük", "etkinlikler", "kulüpler", "başarılar", "ödüller",
    "kariyer", "hedefi", "stajlar", "staj",
  ].map(kucuk)
);

const SOZCUK = /[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu;
const CUMLE_SONU = /[.!?:;·•|]|\s[-–—]\s/;
const MADDE_ISARETI = /^[\s\-–—•*·▪●]+/u;

const kok = (sozcuk) => sozcuk.split(/['’]/)[0];

function kaynakSozcukleri(metin) {
  return new Set((kucuk(metin).match(SOZCUK) ?? []).map(kok));
}

/** Satır ya da cümle başında olmayan, büyük harfle başlayan sözcükleri (özel ad adayları) döndürür. */
function ozelAdAdaylari(metin) {
  const adaylar = [];
  for (const hamSatir of String(metin ?? "").split(/\r?\n/)) {
    const satir = hamSatir.replace(MADDE_ISARETI, "");
    let oncekiSon = -1;
    for (const m of satir.matchAll(SOZCUK)) {
      const arada = oncekiSon < 0 ? null : satir.slice(oncekiSon, m.index);
      const basta = arada === null || CUMLE_SONU.test(arada);
      oncekiSon = m.index + m[0].length;
      if (basta) continue;
      if (/^\p{Lu}/u.test(m[0])) adaylar.push(kok(m[0]));
    }
  }
  return adaylar;
}

function beceriDeseni(desen) {
  const kacisli = desen.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
  return new RegExp(`(?<![\\p{L}\\p{N}])${kacisli}(?![\\p{L}\\p{N}])`, "u");
}
const BECERI_DESENLERI = BECERILER.map((b) => ({ ad: b.ad, desenler: b.desenler.map(beceriDeseni) }));

function gecenBeceriler(metin) {
  const k = kucuk(metin);
  return BECERI_DESENLERI.filter((b) => b.desenler.some((d) => d.test(k))).map((b) => b.ad);
}

const sayilar = (metin) => new Set(String(metin ?? "").match(/\d+/g) ?? []);

/**
 * Bir metni kaynaklara göre denetler.
 * adKaynagi: özel adlar ve sayıların geçmesi gereken metin.
 * beceriKaynagi: becerilerin geçmesi gereken metin (her zaman yalnızca orijinal CV).
 */
function metniDenetle(metin, { adKaynagi, beceriKaynagi, yer }) {
  const ihlaller = [];
  const yasakAdlar = [];
  const ekle = (ad, aciklama) => {
    yasakAdlar.push(ad);
    ihlaller.push(`${yer}: "${ad}" ${aciklama}`);
  };

  const izinliSozcukler = kaynakSozcukleri(adKaynagi);
  for (const ad of new Set(ozelAdAdaylari(metin))) {
    const k = kucuk(ad);
    if (!izinliSozcukler.has(k) && !BASLIK_SOZCUKLERI.has(k)) ekle(ad, "kaynakta geçmiyor");
  }

  const izinliBeceriler = new Set(gecenBeceriler(beceriKaynagi));
  for (const beceri of gecenBeceriler(metin)) {
    if (!izinliBeceriler.has(beceri)) ekle(beceri, "orijinal CV'de yok");
  }

  const izinliSayilar = sayilar(adKaynagi);
  for (const sayi of sayilar(metin)) {
    if (!izinliSayilar.has(sayi)) ekle(sayi, "sayısı kaynakta geçmiyor");
  }

  return { ihlaller, yasakAdlar };
}

/**
 * Temel kural denetimi.
 * Uyarlanmış CV'de yalnızca orijinal CV'deki adlar, beceriler ve sayılar olabilir.
 * Ön yazıda adlar ve sayılar CV'den ya da ilandan gelebilir; beceriler yalnızca CV'den.
 * @returns {{ gecti: boolean, ihlaller: string[], yasakAdlar: string[] }}
 */
export function denetle(sonuc, cvMetni, ilanMetni) {
  const cvCiktisi = (sonuc?.cv ?? []).map((s) => s.metin).join("\n");
  const parcalar = [metniDenetle(cvCiktisi, { adKaynagi: cvMetni, beceriKaynagi: cvMetni, yer: "CV" })];
  if (sonuc?.onYazi) {
    parcalar.push(
      metniDenetle(sonuc.onYazi, { adKaynagi: `${cvMetni}\n${ilanMetni}`, beceriKaynagi: cvMetni, yer: "Ön yazı" })
    );
  }
  const ihlaller = parcalar.flatMap((p) => p.ihlaller);
  const yasakAdlar = [...new Set(parcalar.flatMap((p) => p.yasakAdlar))];
  return { gecti: ihlaller.length === 0, ihlaller, yasakAdlar };
}

/** İlanda geçip CV'de geçmeyen sözlük becerilerini, öneriyle birlikte döndürür. */
export function eksikleriBul(cvMetni, ilanMetni) {
  const cvde = new Set(gecenBeceriler(cvMetni));
  return gecenBeceriler(ilanMetni)
    .filter((ad) => !cvde.has(ad))
    .map((beceri) => ({
      beceri,
      oneri: `İlan ${beceri} istiyor, CV'nde görünmüyor. Gerçekten kullandıysan nerede kullandığınla birlikte ekle.`,
    }));
}
