// Temel kural: "Uydurma yok".
// Yapay zekânın yazdığı metinde yalnızca Selma Hanım'ın yazdığı ürünler geçer;
// rakam, fiyat, indirim ya da kampanya uydurulamaz.
import {
  KAMPANYA_SOZCUKLERI,
  URUN_SOZLUGU,
  FIYAT_SOZCUKLERI,
  SAYI_SOZCUKLERI,
  URUN_SANILMAYANLAR,
  KISA_SOZCUK_EKLERI,
} from "./sozluk.js";

const TUM_URUNLER = [...new Set(Object.values(URUN_SOZLUGU).flat())];

const kucuk = (s) => String(s ?? "").toLocaleLowerCase("tr");
const sozcukler = (s) => kucuk(s).split(/[^\p{L}]+/u).filter(Boolean);
const bitisik = (s) => kucuk(s).replace(/[^\p{L}\p{N}]+/gu, "");

// Türkçede sonda yumuşayan ünsüz atılır: "sütlaç" → "sütla" ("sütlacımız"),
// "simit" → "simi" ("simidi"), "börek" → "böre" ("böreği"). Kısa sözcüklere dokunulmaz.
export function kok(sozcuk) {
  const s = kucuk(sozcuk);
  return s.length > 4 && /[çktpg]$/.test(s) ? s.slice(0, -1) : s;
}

// Sözcük bu kökle mi başlıyor? Kısa köklerde ("çay") yalnızca bilinen ekler kabul edilir.
function eslesir(sozcuk, k) {
  if (!sozcuk.startsWith(k)) return false;
  return k.length > 3 || KISA_SOZCUK_EKLERI.includes(sozcuk.slice(k.length));
}

const geciyor = (k, liste) => liste.some((s) => eslesir(s, k));

export function denetle(cikti, girdiUrunleri, _tur, dukkanAdi = "") {
  const sorunlar = [];
  const serbestAdlar = [...girdiUrunleri.map((u) => u.ad), dukkanAdi].filter(Boolean);
  const girdiMetni = kucuk(serbestAdlar.join(" \n "));
  const girdiSozcukleri = sozcukler(girdiMetni);

  const metin = [cikti.gonderi, cikti.hikaye, ...(cikti.etiketler ?? [])].join("\n");
  const kucukMetin = kucuk(metin);
  const metinSozcukleri = sozcukler(metin);

  // 1) Rakam ve yüzde yok (ürün ve dükkân adının kendi rakamları hariç).
  let adsizMetin = kucukMetin;
  const cikarilacak = serbestAdlar.flatMap((ad) => [kucuk(ad), bitisik(ad)]).filter(Boolean);
  for (const ad of cikarilacak.sort((a, b) => b.length - a.length)) {
    adsizMetin = adsizMetin.split(ad).join(" ");
  }
  if (/\d/.test(adsizMetin)) sorunlar.push("Metinde rakam var (fiyatı yalnızca uygulama yazar).");
  if (/[%₺]/.test(adsizMetin)) sorunlar.push("Metinde yüzde ya da lira işareti var.");

  // 2) Rakamsız yazılmış fiyat ve sayılar ("elli lira", "yüzde yirmi", "ikincisi bizden").
  for (const s of FIYAT_SOZCUKLERI) {
    if (metinSozcukleri.some((m) => m.startsWith(s)) && !girdiSozcukleri.some((g) => g.startsWith(s))) {
      sorunlar.push(`Fiyat ya da teklif uyduruldu: ${s}`);
    }
  }
  for (const s of SAYI_SOZCUKLERI) {
    if (metinSozcukleri.includes(s) && !girdiSozcukleri.includes(s)) {
      sorunlar.push(`Sayı uyduruldu: ${s}`);
    }
  }

  // 3) Kampanya sözcüğü yalnızca girdide geçiyorsa serbest.
  for (const sozcuk of KAMPANYA_SOZCUKLERI) {
    if (kucukMetin.includes(sozcuk) && !girdiMetni.includes(sozcuk)) {
      sorunlar.push(`Kampanya sözcüğü uyduruldu: ${sozcuk}`);
    }
  }

  // 4) Yapay zekânın kendi ürün listesi girdiyle eşleşmeli.
  for (const ad of cikti.urunler ?? []) {
    const eslesmeyen = sozcukler(ad)
      .filter((s) => s.length >= 3)
      .filter((s) => !geciyor(kok(s), girdiSozcukleri));
    if (eslesmeyen.length > 0) sorunlar.push(`Listede menüde olmayan ürün: ${ad}`);
  }

  // 5) Sözlükteki bir ürün metinde geçiyor ama girdide yoksa ret.
  const taranacak = metinSozcukleri.filter((s) => !URUN_SANILMAYANLAR.some((y) => s.startsWith(y)));
  for (const urun of TUM_URUNLER) {
    const k = kok(urun);
    if (geciyor(k, taranacak) && !geciyor(k, girdiSozcukleri)) {
      sorunlar.push(`Menüde olmayan ürün: ${urun}`);
    }
  }

  return { gecti: sorunlar.length === 0, sorunlar };
}
