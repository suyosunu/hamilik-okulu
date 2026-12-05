// Türkçe metin yardımcıları (sunucu ve testler ortak kullanır).

// Karşılaştırma için katlama: I, İ, ı ve i aynı sayılır ("MINITAB" = "Minitab", "Ingilizce" = "İngilizce").
export const kucuk = (s) =>
  String(s ?? "").replace(/[İI]/g, "i").replace(/ı/g, "i").toLocaleLowerCase("tr");

const kacir = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Terim, harf/rakamla bitişik olmayan yerde geçiyor mu? ("Excel'de" eşleşir, "Excellent" eşleşmez.)
// Terimdeki boşluklar isteğe bağlıdır: "Power BI" hem "power bi" hem "PowerBI" ile eşleşir.
export function terimGeciyor(metin, terim) {
  const desen = kacir(kucuk(terim).trim()).replace(/\s+/g, "\\s*");
  if (!desen) return false;
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${desen}(?![\\p{L}\\p{N}])`, "u");
  return re.test(kucuk(metin));
}

// Kelime kökü: ilk 5 harf (Türkçe ekleri kabaca atmak için).
export function kokler(metin) {
  return new Set(
    kucuk(metin)
      .split(/[^\p{L}\p{N}]+/u)
      .filter((k) => k.length >= 3)
      .map((k) => k.slice(0, 5))
  );
}

// Büyük harfle başlayan kelimeler (özel adlar, araç adları, kısaltmalar).
export function buyukHarfliKelimeler(metin) {
  return String(metin).match(/(?<![\p{L}\p{N}])\p{Lu}[\p{L}\p{N}]*/gu) ?? [];
}
