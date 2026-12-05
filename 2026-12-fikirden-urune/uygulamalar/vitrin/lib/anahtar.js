// Claude API anahtarını okur: önce ürün klasöründeki .env.local, yoksa ortak dosya.
// Anahtar hiçbir yere yazdırılmaz ve tarayıcıya gönderilmez.
import fs from "node:fs";
import path from "node:path";

export const ORTAK_ANAHTAR_DOSYASI = "C:\\Claude\\hamilik\\anahtar.env";

function dosyadanOku(dosya) {
  let metin;
  try {
    metin = fs.readFileSync(dosya, "utf8");
  } catch {
    return null;
  }
  for (const satir of metin.split(/\r?\n/)) {
    const m = satir.match(/^\s*ANTHROPIC_API_KEY\s*=\s*(.*?)\s*$/);
    if (m) {
      const deger = m[1].replace(/^(['"])(.*)\1$/, "$2").trim();
      if (deger) return deger;
    }
  }
  return null;
}

export function anahtarOku(klasor, ortakDosya = ORTAK_ANAHTAR_DOSYASI) {
  return dosyadanOku(path.join(klasor, ".env.local")) ?? dosyadanOku(ortakDosya);
}
