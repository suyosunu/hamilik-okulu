import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ORNEK_CV, ORNEK_ILANLAR } from "./src/ornekler.js";
import { yedekSonuc, sonKapi } from "./src/yedek.js";
import { uyarla } from "./src/uyarla.js";
import { wordOlustur, dosyaAdi } from "./src/word.js";
import { basvuruDeposu, DURUMLAR } from "./src/basvurular.js";

const burasi = path.dirname(fileURLToPath(import.meta.url));
export const PORT = 5312;
export const AZAMI_UZUNLUK = 20000;

/** Girdiyi denetler. Sorun varsa Türkçe hata metni, yoksa null döndürür. */
export function girdiHatasi({ cv, ilan }) {
  if (!String(cv ?? "").trim()) return "CV metni boş. Önce CV'ni yapıştır.";
  if (!String(ilan ?? "").trim()) return "İlan metni boş. Başvuracağın ilanı yapıştır.";
  if (cv.length > AZAMI_UZUNLUK) return `CV çok uzun (${cv.length} karakter). En fazla ${AZAMI_UZUNLUK} karakter olabilir.`;
  if (ilan.length > AZAMI_UZUNLUK) return `İlan çok uzun (${ilan.length} karakter). En fazla ${AZAMI_UZUNLUK} karakter olabilir.`;
  return null;
}

async function wordGonder(res, sonuc) {
  res.set({
    "content-type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "content-disposition": `attachment; filename="cv.docx"; filename*=UTF-8''${encodeURIComponent(dosyaAdi(sonuc))}`,
  });
  res.send(await wordOlustur(sonuc));
}

export function uygulamaOlustur({ uyarlayici = uyarla, depo = basvuruDeposu() } = {}) {
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  app.use(express.static(path.join(burasi, "public")));

  app.get("/api/ornekler", (_req, res) => {
    res.json({
      cv: ORNEK_CV,
      ilanlar: ORNEK_ILANLAR.map(({ kimlik, baslik, metin }) => ({ kimlik, baslik, metin })),
    });
  });

  app.post("/api/uyarla", async (req, res) => {
    const girdi = { cv: req.body?.cv ?? "", ilan: req.body?.ilan ?? "", onYazi: Boolean(req.body?.onYazi) };
    const hata = girdiHatasi(girdi);
    if (hata) return res.status(400).json({ hata });

    let sonuc;
    try {
      sonuc = await uyarlayici(girdi);
    } catch {
      sonuc = yedekSonuc(girdi, "Beklenmeyen bir sorun oldu. CV'n olduğu gibi gösteriliyor.");
    }
    // Temel kural: hangi yoldan gelirse gelsin, sonuç denetimden geçmeden gönderilmez.
    sonuc = sonKapi(sonuc, girdi);

    // Takip, uyarlamanın yan ürünü: uyarlanan her CV kendiliğinden listeye düşer.
    // Yedek sonuç uyarlanmış sayılmaz, listeye girmez.
    if (sonuc.kaynak !== "yedek") {
      try {
        sonuc.basvuruId = depo.ekle(sonuc).id;
      } catch (hata) {
        console.warn("Başvuru kaydedilemedi:", hata?.code ?? hata?.message);
      }
    }
    res.json(sonuc);
  });

  app.get("/api/basvurular", (_req, res) => {
    res.json({ durumlar: DURUMLAR, basvurular: depo.listele().map(({ cv, onYazi, ...ozet }) => ({ ...ozet, onYaziVar: Boolean(onYazi) })) });
  });

  app.patch("/api/basvurular/:id", (req, res) => {
    const kayit = depo.durumDegistir(req.params.id, req.body?.durum);
    if (!kayit) return res.status(400).json({ hata: "Durum değiştirilemedi." });
    res.json({ id: kayit.id, durum: kayit.durum });
  });

  app.get("/api/basvurular/:id/word", async (req, res) => {
    const kayit = depo.bul(req.params.id);
    if (!kayit) return res.status(404).json({ hata: "Başvuru bulunamadı." });
    wordGonder(res, kayit);
  });

  app.post("/api/word", async (req, res) => {
    const s = req.body ?? {};
    if (!Array.isArray(s.cv) || !s.cv.every((x) => typeof x?.metin === "string")) {
      return res.status(400).json({ hata: "İndirilecek CV bulunamadı. Önce uyarla." });
    }
    await wordGonder(res, { sirket: String(s.sirket ?? ""), cv: s.cv, onYazi: typeof s.onYazi === "string" ? s.onYazi : null });
  });

  return app;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  uygulamaOlustur().listen(PORT, "127.0.0.1", () => {
    console.log(`Uyar hazır: http://localhost:${PORT}`);
  });
}
