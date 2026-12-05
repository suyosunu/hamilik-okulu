// Selma Hanım'ın yazdığı menüyü satır satır okur.
// Her satır: ürün adı ve (varsa) sonda fiyat. "Sütlaç 90", "Sütlaç - 90 TL", "Su 12,50₺"

// Fiyattan önce boşluk ya da "-", ":" gerekir; böylece "1.250" ikiye bölünmez.
// Fiyat: "90", "12,50", "1.250", "1.450,50"; önünde ya da arkasında ₺/TL olabilir.
const SATIR = /^(.+?)(?:\s*[-–:]\s*|\s+)(?:₺\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(?:tl|₺|lira)?\.?$/i;

export function parseMenu(metin) {
  return String(metin ?? "")
    .split(/\r?\n/)
    .map((s) => s.replace(/^[\s•*\-–]+/, "").trim())
    .filter(Boolean)
    .map((satir) => {
      const m = satir.match(SATIR);
      if (!m) return { ad: satir, fiyat: null };
      return { ad: m[1].replace(/[\s\-–:]+$/, "").trim(), fiyat: m[2] };
    })
    .filter((u) => /\p{L}/u.test(u.ad)); // harfsiz satır ("90") ürün değildir
}

// Fiyat listesi yapay zekâdan değil, doğrudan girdiden yazılır.
export function fiyatListesi(urunler) {
  const satirlar = urunler.map((u) => (u.fiyat ? `• ${u.ad} ${u.fiyat} TL` : `• ${u.ad}`));
  return ["Bugün vitrinde:", ...satirlar].join("\n");
}
