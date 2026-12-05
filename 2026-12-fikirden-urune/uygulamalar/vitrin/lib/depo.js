// Dünün menüsünü ve son metinleri küçük bir dosyada saklar (veri/gecmis.json).
import fs from "node:fs";
import path from "node:path";

const DOSYA = "gecmis.json";
const SAKLANAN_METIN = 5;

export function depoOku(klasor) {
  try {
    const v = JSON.parse(fs.readFileSync(path.join(klasor, DOSYA), "utf8"));
    return {
      sonMenu: typeof v.sonMenu === "string" ? v.sonMenu : null,
      sonMetinler: Array.isArray(v.sonMetinler) ? v.sonMetinler.filter((m) => typeof m === "string") : [],
    };
  } catch {
    return { sonMenu: null, sonMetinler: [] };
  }
}

export function depoYaz(klasor, { sonMenu, yeniMetin }) {
  const eski = depoOku(klasor);
  const sonMetinler = yeniMetin ? [...eski.sonMetinler, yeniMetin].slice(-SAKLANAN_METIN) : eski.sonMetinler;
  try {
    fs.mkdirSync(klasor, { recursive: true });
    fs.writeFileSync(path.join(klasor, DOSYA), JSON.stringify({ sonMenu, sonMetinler }, null, 2));
  } catch (hata) {
    console.warn("Geçmiş kaydedilemedi:", hata.message);
  }
}
