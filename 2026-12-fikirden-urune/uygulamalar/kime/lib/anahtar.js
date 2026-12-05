// API anahtarını bulur. Önce ürün klasöründeki .env.local, yoksa ortak dosya.
// Anahtar hiçbir yere yazdırılmaz, loglanmaz, tarayıcıya gönderilmez.
import { readFileSync } from "node:fs";

export const ORTAK_ANAHTAR = "C:\\Claude\\hamilik\\anahtar.env";

function dosyadanOku(yol) {
  let icerik;
  try {
    icerik = readFileSync(yol, "utf8");
  } catch {
    return null;
  }
  const satir = icerik.match(/^\s*(?:export\s+)?ANTHROPIC_API_KEY\s*=\s*(.*?)\s*$/m);
  if (!satir) return null;
  const deger = satir[1].replace(/^["']|["']$/g, "").trim();
  return deger || null;
}

export function anahtarBul({ yerel, ortak = ORTAK_ANAHTAR }) {
  return dosyadanOku(yerel) ?? dosyadanOku(ortak);
}
