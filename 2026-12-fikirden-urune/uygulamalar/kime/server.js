// Kime? sunucusu: sayfayı sunar ve POST /api/oner uç noktasını açar.
import http from "node:http";
import { exec } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { demoYanit } from "./lib/demo.js";
import { ORNEKLER } from "./lib/ornekler.js";
import { anahtarBul } from "./lib/anahtar.js";
import { onerOlustur } from "./lib/oner.js";
import { claudeIste } from "./lib/claude.js";

export const PORT = 5311;
const KLASOR = path.dirname(fileURLToPath(import.meta.url));
const GENEL = path.join(KLASOR, "public");

const TURLER = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

export const SINIRLAR = { adMaks: 20, anlatimMin: 80, anlatimMaks: 800, butceMin: 50, butceMaks: 3000 };

// Girdiyi doğrular. Geçerliyse { girdi }, değilse { hata } döner.
export function girdiDogrula(govde) {
  const ad = String(govde?.ad ?? "").trim();
  const anlatim = String(govde?.anlatim ?? "").trim();
  const butce = Number(govde?.butce);
  const S = SINIRLAR;
  if (!ad) return { hata: "Arkadaşının adını yazar mısın?" };
  if (ad.length > S.adMaks) return { hata: `Ad en fazla ${S.adMaks} karakter olabilir.` };
  if (anlatim.length < S.anlatimMin)
    return { hata: `Onu biraz daha anlat: en az ${S.anlatimMin} karakter lazım.` };
  if (anlatim.length > S.anlatimMaks) return { hata: `Anlatım en fazla ${S.anlatimMaks} karakter olabilir.` };
  if (!Number.isFinite(butce) || butce < S.butceMin || butce > S.butceMaks)
    return { hata: `Bütçe ${S.butceMin} ile ${S.butceMaks} ₺ arasında olmalı.` };
  return { girdi: { ad, anlatim, butce: Math.round(butce) } };
}

const jsonGonder = (res, durum, veri) => {
  res.writeHead(durum, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(veri));
};

function govdeOku(req, sinir = 16_000) {
  return new Promise((coz, reddet) => {
    let veri = "";
    req.setEncoding("utf8");
    req.on("data", (p) => {
      veri += p;
      if (veri.length > sinir) reddet(new Error("çok büyük"));
    });
    req.on("end", () => coz(veri));
    req.on("error", reddet);
  });
}

async function dosyaSun(req, res) {
  let yol;
  try {
    yol = decodeURIComponent(new URL(req.url, "http://x").pathname);
  } catch {
    yol = "";
  }
  if (yol === "/") yol = "/index.html";
  const tam = path.resolve(GENEL, "." + yol);
  if (!tam.startsWith(GENEL + path.sep)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const icerik = await readFile(tam);
    res.writeHead(200, {
      "content-type": TURLER[path.extname(tam)] ?? "application/octet-stream",
      "cache-control": "no-store",
    });
    res.end(icerik);
  } catch {
    res.writeHead(404).end();
  }
}

export function uygulamaOlustur({ oner = async (g) => demoYanit(g), mod = "demo" } = {}) {
  return http.createServer(async (req, res) => {
    if (req.method === "POST" && req.url === "/api/oner") {
      let govde;
      try {
        govde = JSON.parse(await govdeOku(req));
      } catch {
        return jsonGonder(res, 400, { hata: "İstek okunamadı, sayfayı yenileyip tekrar dener misin?" });
      }
      const { girdi, hata } = girdiDogrula(govde);
      if (hata) return jsonGonder(res, 400, { hata });
      try {
        return jsonGonder(res, 200, await oner(girdi));
      } catch {
        // Son güvenlik ağı: sahnede hata ekranı çıkmasın.
        return jsonGonder(res, 200, demoYanit(girdi));
      }
    }
    if (req.method === "GET" && req.url === "/api/durum") return jsonGonder(res, 200, { mod });
    if (req.method === "GET" && req.url === "/api/ornekler") {
      return jsonGonder(res, 200, ORNEKLER.map(({ id, ad, anlatim, butce }) => ({ id, ad, anlatim, butce })));
    }
    if (req.method === "GET") return dosyaSun(req, res);
    res.writeHead(405).end();
  });
}

const dogrudanCalisti = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
export const demoZorlandi = (argv, env) => argv.includes("--demo") || env.KIME_DEMO === "1";
export const tarayiciAcilsin = (argv) => argv.includes("--ac");

// Tarayıcıyı sunucu hazır olduktan sonra açar; böylece ilk ekran asla "bağlanılamadı" olmaz.
function tarayiciAc() {
  const adres = `http://localhost:${PORT}`;
  const komut = process.platform === "win32" ? `start "" "${adres}"` : `open "${adres}" || xdg-open "${adres}"`;
  exec(komut, () => {});
}

if (dogrudanCalisti) {
  const anahtar = demoZorlandi(process.argv, process.env) ? null : anahtarBul({ yerel: path.join(KLASOR, ".env.local") });
  const oner = onerOlustur({ istemci: claudeIste, anahtar });
  const sunucu = uygulamaOlustur({ oner, mod: anahtar ? "canli" : "demo" });
  const ac = tarayiciAcilsin(process.argv);
  sunucu.on("error", (h) => {
    if (h.code === "EADDRINUSE") {
      console.log(`Port ${PORT} zaten kullanımda: Kime? büyük olasılıkla başka bir pencerede açık.`);
      if (ac) tarayiciAc();
    } else {
      console.log(`Sunucu başlatılamadı: ${h.message}`);
    }
    process.exitCode = 1;
  });
  sunucu.listen(PORT, "127.0.0.1", () => {
    console.log(`Kime? hazır: http://localhost:${PORT}`);
    console.log(anahtar ? "Mod: canlı (Claude bağlı)" : "Mod: demo (hazır örneklerle)");
    if (ac) tarayiciAc();
  });
}
