// Claude API anahtarını bulur: önce ürün klasöründeki .env.local, yoksa ortak dosya.
// Anahtarın değeri hiçbir yerde yazdırılmaz.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const ORTAK_ANAHTAR_DOSYASI = "C:\\Claude\\hamilik\\anahtar.env";

function dosyadanOku(yol) {
  let icerik;
  try {
    icerik = readFileSync(yol, "utf8");
  } catch {
    return null;
  }
  for (const satir of icerik.split(/\r?\n/)) {
    const m = satir.match(/^\s*ANTHROPIC_API_KEY\s*=\s*(.*)$/);
    if (m) {
      const deger = m[1].trim().replace(/^["']|["']$/g, "").trim();
      return deger || null;
    }
  }
  return null;
}

export function anahtarOku(klasor, ortakYol = ORTAK_ANAHTAR_DOSYASI) {
  return dosyadanOku(join(klasor, ".env.local")) ?? dosyadanOku(ortakYol);
}

// Sahnede "demo modu" zorlanabilir: PERSONA_DEMO=1 ise anahtar hiç kullanılmaz.
export function etkinAnahtar(klasor, ortam = process.env, ortakYol = ORTAK_ANAHTAR_DOSYASI) {
  if (ortam.PERSONA_DEMO === "1") return null;
  return anahtarOku(klasor, ortakYol);
}
