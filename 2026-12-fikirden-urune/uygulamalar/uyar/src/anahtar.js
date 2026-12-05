import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const KLASOR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const YEREL_DOSYA = path.join(KLASOR, ".env.local");
export const ORTAK_DOSYA = "C:\\Claude\\hamilik\\anahtar.env";

/** .env biçimindeki bir dosyadan ANTHROPIC_API_KEY değerini okur. Yoksa null. Değeri asla yazdırmaz. */
export function dosyadanOku(dosya) {
  let icerik;
  try {
    icerik = fs.readFileSync(dosya, "utf8");
  } catch {
    return null;
  }
  for (const satir of icerik.split(/\r?\n/)) {
    const m = satir.match(/^\s*(?:export\s+)?ANTHROPIC_API_KEY\s*=\s*(.*)\s*$/);
    if (!m) continue;
    const deger = m[1].trim().replace(/^(['"])(.*)\1$/, "$2").trim();
    if (deger) return deger;
  }
  return null;
}

/** Anahtarı önce .env.local'dan, yoksa ortak dosyadan bulur. Bulamazsa null. */
export function anahtariBul({ yerel = YEREL_DOSYA, ortak = ORTAK_DOSYA } = {}) {
  return dosyadanOku(yerel) ?? dosyadanOku(ortak);
}
