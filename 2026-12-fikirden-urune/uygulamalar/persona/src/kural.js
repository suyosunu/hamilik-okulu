// TEMEL KURAL: Persona, CV'ye öğrencinin vermediği hiçbir bilgiyi eklemez.
// Yalnızca seçer, sıralar ve yeniden ifade eder. Bu dosya kuralı kodla denetler:
// yapay zekâ ne derse desin, buradan geçmeyen hiçbir şey CV'ye girmez.
import { buyukHarfliKelimeler, kucuk, terimGeciyor } from "./metin.js";
import { BECERI_SOZLUGU, eksikOnerisi } from "./sozluk.js";
import { orijinalMetin, profilMetni } from "./eslestir.js";

// Kaynakta yoksa rol şişirme ya da uydurma deneyim sayılan ifadeler (kök hâlinde).
export const IDDIA_FIILLERI = [
  "yönet", "lider", "sorumlu", "koordine", "başkan", "kurucu", "kurdum", "öncülük",
  "organize", "idare", "rehberlik", "kaptan", "temsilci", "staj",
];

// Rakamla yazılmamış sayılar da sayıdır.
export const SAYI_KELIMELERI = [
  "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz", "on", "yirmi", "otuz", "kırk",
  "elli", "yüz", "bin", "yüzde", "onlarca", "yüzlerce", "binlerce", "düzinelerce",
];

const EN_FAZLA_MADDE = 8;
const EN_FAZLA_EKSIK = 8;

const sayilar = (s) => (String(s).match(/\d+(?:[.,]\d+)?/g) ?? []).map((x) => x.replace(",", "."));
const yeniMi = (metin, kaynak, terim) => terimGeciyor(metin, terim) && !terimGeciyor(kaynak, terim);

// Bir maddenin kaynağına göre neden reddedildiğini döndürür; temizse null.
// yasakTerimler: yapay zekânın kendisinin "eksik" saydığı konular.
export function redSebebi(metin, kaynak, ilan = "", yasakTerimler = []) {
  const kaynakSayilari = new Set(sayilar(kaynak));
  const sayi = sayilar(metin).find((n) => !kaynakSayilari.has(n))
    ?? SAYI_KELIMELERI.find((k) => yeniMi(metin, kaynak, k));
  if (sayi) return { tur: "sayi", deger: sayi };

  const terim = BECERI_SOZLUGU.find((t) => yeniMi(metin, kaynak, t))
    ?? yasakTerimler.find((t) => yeniMi(metin, kaynak, t));
  if (terim) return { tur: "beceri", deger: terim };

  // İlanda da geçen özel ad / araç adı / kısaltma (Jira, Trello, KPI, İSG…) kaynakta yoksa.
  const ad = buyukHarfliKelimeler(metin).find((k) => terimGeciyor(ilan, k) && !terimGeciyor(kaynak, k));
  if (ad) return { tur: "beceri", deger: ad };

  const fiil = IDDIA_FIILLERI.find((f) => kucuk(metin).includes(f) && !kucuk(kaynak).includes(f));
  if (fiil) return { tur: "iddia", deger: fiil };

  return null;
}

const yazi = (x, uzunluk) => (typeof x === "string" ? x.trim().slice(0, uzunluk) : "");

// "Minitab veya benzeri araç deneyimi" → ["Minitab veya benzeri araç deneyimi", "Minitab"]
function eksikTerimleri(eksikler) {
  const terimler = [];
  for (const e of eksikler) {
    terimler.push(e.konu);
    for (const k of buyukHarfliKelimeler(e.konu)) if (k.length >= 2) terimler.push(k);
  }
  return terimler;
}

export function denetle(profil, ham, ilan = "") {
  const kaynaklar = new Map(profil.maddeler.map((m) => [m.id, m]));
  const gorulen = new Set();
  const eksikler = [];
  const eksikEkle = (konu, oneri) => {
    if (!konu || eksikler.some((e) => kucuk(e.konu) === kucuk(konu))) return;
    eksikler.push({ konu, oneri: oneri || eksikOnerisi(konu) });
  };

  for (const e of Array.isArray(ham?.eksikler) ? ham.eksikler : []) {
    eksikEkle(yazi(e?.konu, 60), yazi(e?.oneri, 300));
  }
  const yasakTerimler = eksikTerimleri(eksikler);

  let reddedilen = 0;
  const maddeler = [];
  for (const m of Array.isArray(ham?.maddeler) ? ham.maddeler : []) {
    const kaynak = kaynaklar.get(m?.profilId);
    if (!kaynak) { reddedilen++; continue; }          // profilde olmayan madde: asla girmez
    if (gorulen.has(kaynak.id)) continue;
    gorulen.add(kaynak.id);

    const orijinal = orijinalMetin(kaynak);
    const metin = yazi(m.metin, 400) || orijinal;
    const sebep = metin === orijinal ? null : redSebebi(metin, profilMetni(kaynak), ilan, yasakTerimler);
    if (sebep) {
      reddedilen++;
      if (sebep.tur === "beceri") eksikEkle(sebep.deger);
      maddeler.push({ profilId: kaynak.id, metin: orijinal }); // öğrencinin kendi cümlesi
    } else {
      maddeler.push({ profilId: kaynak.id, metin });
    }
    if (maddeler.length >= EN_FAZLA_MADDE) break;
  }

  return {
    sirket: yazi(ham?.sirket, 80) || "İsimsiz ilan",
    pozisyon: yazi(ham?.pozisyon, 80) || "Staj",
    maddeler,
    eksikler: eksikler.slice(0, EN_FAZLA_EKSIK),
    kaynak: ham?.kaynak ?? "claude",
    reddedilen,
  };
}
