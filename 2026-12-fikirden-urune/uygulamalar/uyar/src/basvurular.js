import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

export const DURUMLAR = ["Başvurdum", "Görüşme", "Red", "Dönüş yok"];
export const VARSAYILAN_DOSYA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "veri", "basvurular.json");

const ayniGun = (a, b) => a.slice(0, 10) === b.slice(0, 10);

/** Başvuruları bir JSON dosyasında tutan küçük depo. */
export function basvuruDeposu(dosya = VARSAYILAN_DOSYA) {
  function oku() {
    try {
      const veri = JSON.parse(fs.readFileSync(dosya, "utf8"));
      return Array.isArray(veri) ? veri : [];
    } catch {
      return [];
    }
  }
  function yaz(liste) {
    fs.mkdirSync(path.dirname(dosya), { recursive: true });
    fs.writeFileSync(dosya, JSON.stringify(liste, null, 2), "utf8");
  }

  return {
    /** En yeni başta olacak şekilde tüm başvurular. */
    listele() {
      return oku().reverse(); // kayıtlar eklenme sırasıyla tutulur
    },

    /** Uyarlanmış bir sonucu listeye ekler. Aynı gün aynı ilan varsa onu günceller. */
    ekle(sonuc) {
      const liste = oku();
      const simdi = new Date().toISOString();
      const sirket = sonuc.sirket || "Şirket belirtilmemiş";
      const pozisyon = sonuc.pozisyon || "";
      const cv = (sonuc.cv ?? []).map(({ metin }) => ({ metin }));
      const onYazi = sonuc.onYazi ?? null;

      const var_ = liste.find((b) => b.sirket === sirket && b.pozisyon === pozisyon && ayniGun(b.tarih, simdi));
      if (var_) {
        Object.assign(var_, { cv, onYazi: onYazi ?? var_.onYazi });
        yaz(liste);
        return var_;
      }
      const kayit = { id: crypto.randomUUID(), tarih: simdi, sirket, pozisyon, durum: DURUMLAR[0], cv, onYazi };
      liste.push(kayit);
      yaz(liste);
      return kayit;
    },

    /** Durumu değiştirir. Geçersiz durum ya da bilinmeyen kimlikte null döner. */
    durumDegistir(id, durum) {
      if (!DURUMLAR.includes(durum)) return null;
      const liste = oku();
      const kayit = liste.find((b) => b.id === id);
      if (!kayit) return null;
      kayit.durum = durum;
      yaz(liste);
      return kayit;
    },

    bul(id) {
      return oku().find((b) => b.id === id) ?? null;
    },
  };
}
