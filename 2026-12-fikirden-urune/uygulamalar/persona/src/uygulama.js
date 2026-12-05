// Persona'nın HTTP uygulaması: statik sayfa + CV uyarlama ucu.
// Yapay zekâ anahtarı yalnızca sunucuda okunur; tarayıcıya hiçbir zaman gitmez.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { uyarla } from "./uyarla.js";
import { etkinAnahtar } from "./anahtar.js";
import { ornekProfil, ornekIlanlar } from "./ornekler.js";
import { HAZIR_SONUCLAR } from "./hazirSonuclar.js";
import { profilTemizle } from "./profil.js";

const KLASOR = fileURLToPath(new URL("..", import.meta.url));
const PUBLIC = join(KLASOR, "public");
const EN_FAZLA_ILAN = 20000;
const EN_AZ_ILAN = 30;

const TURLER = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
};

function json(res, kod, veri) {
  res.writeHead(kod, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(veri));
}

async function govdeOku(req) {
  const parcalar = [];
  let boyut = 0;
  for await (const parca of req) {
    boyut += parca.length;
    if (boyut > 500_000) throw new Error("çok büyük");
    parcalar.push(parca);
  }
  const veri = JSON.parse(Buffer.concat(parcalar).toString("utf8") || "{}");
  return veri && typeof veri === "object" && !Array.isArray(veri) ? veri : {};
}

async function uyarlaIstegi(req, res, anahtarBul) {
  let govde;
  try {
    govde = await govdeOku(req);
  } catch {
    return json(res, 200, { hata: "İstek okunamadı. Sayfayı yenileyip tekrar dene." });
  }
  const profil = profilTemizle(govde.profil);
  const ilan = String(govde.ilan ?? "").slice(0, EN_FAZLA_ILAN);
  if (!profil.maddeler.length) {
    return json(res, 200, { hata: "Önce profilini doldur: en az bir ders, proje ya da beceri ekle." });
  }
  if (ilan.trim().length < EN_AZ_ILAN) {
    return json(res, 200, { hata: "İlan metni çok kısa. İlanın tamamını kopyalayıp yapıştır." });
  }
  const ilanId = typeof govde.ilanId === "string" ? govde.ilanId : null;
  return json(res, 200, await uyarla(profil, ilan, { anahtar: anahtarBul(), ilanId }));
}

async function statik(req, res) {
  let yol;
  try {
    yol = decodeURIComponent(new URL(req.url, "http://x").pathname);
  } catch {
    return json(res, 400, { hata: "Geçersiz adres" });
  }
  const dosya = normalize(join(PUBLIC, yol === "/" ? "index.html" : yol));
  if (!dosya.startsWith(PUBLIC)) return json(res, 404, { hata: "Bulunamadı" });
  try {
    const icerik = await readFile(dosya);
    res.writeHead(200, { "Content-Type": TURLER[extname(dosya)] ?? "application/octet-stream" });
    res.end(icerik);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bulunamadı");
  }
}

async function yonlendir(req, res, anahtarBul) {
  if (req.method === "POST" && req.url === "/api/uyarla") return uyarlaIstegi(req, res, anahtarBul);
  if (req.method === "GET" && req.url === "/api/ornekler") {
    return json(res, 200, { profil: ornekProfil, ilanlar: ornekIlanlar, sonuclar: HAZIR_SONUCLAR });
  }
  if (req.method === "GET") return statik(req, res);
  return json(res, 405, { hata: "Desteklenmeyen istek" });
}

export function uygulamaOlustur({ anahtarBul = () => etkinAnahtar(KLASOR) } = {}) {
  return http.createServer((req, res) => {
    yonlendir(req, res, anahtarBul).catch((hata) => {
      console.error("İstek hatası:", hata?.message);
      if (!res.headersSent) json(res, 200, { hata: "Bir sorun oldu. Bir kez daha dene." });
      else res.end();
    });
  });
}
