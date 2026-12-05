// Vitrin sunucusu: sayfayı sunar, gönderi metnini hazırlar.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseMenu } from "./lib/menu.js";
import { hazirla } from "./lib/hazirla.js";
import { anahtarOku, ORTAK_ANAHTAR_DOSYASI } from "./lib/anahtar.js";
import { depoOku, depoYaz } from "./lib/depo.js";

const KOK = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(KOK, "public");
const VARSAYILAN_PORT = 5313; // prova; sahnede 5303
// Yalnızca bu bilgisayardan erişilir: salondaki Wi-Fi'dan kimse API kredisi harcayamaz,
// Windows güvenlik duvarı da sahnede soru sormaz.
export const DINLEME_ADRESI = "127.0.0.1";

export const ORNEK_DUKKAN = { ad: "Pera Köşe Kafe", tur: "kafe", renk: "#8B2E3C" };
export const ORNEK_MENU = "Sütlaç 90\nSan Sebastian 160\nHavuçlu kek 75\nTürk kahvesi 60";

const TURLER = { "text/html": [".html"], "text/css": [".css"], "text/javascript": [".js"], "image/png": [".png"], "image/svg+xml": [".svg"] };
const ICERIK_TURU = Object.fromEntries(
  Object.entries(TURLER).flatMap(([tur, uzantilar]) => uzantilar.map((u) => [u, tur])),
);

export function dukkanOku(klasor = KOK) {
  try {
    const d = JSON.parse(fs.readFileSync(path.join(klasor, "dukkan.json"), "utf8"));
    return { ...ORNEK_DUKKAN, ...d };
  } catch {
    return { ...ORNEK_DUKKAN };
  }
}

function gunNo() {
  return Math.floor(Date.now() / 86_400_000);
}

function json(yanit, durum, veri) {
  yanit.writeHead(durum, { "Content-Type": "application/json; charset=utf-8" });
  yanit.end(JSON.stringify(veri));
}

async function govdeOku(istek) {
  const parcalar = [];
  let boy = 0;
  for await (const parca of istek) {
    boy += parca.length;
    if (boy > 100_000) throw new Error("çok büyük");
    parcalar.push(parca);
  }
  const metin = Buffer.concat(parcalar).toString("utf8");
  return JSON.parse(metin || "{}");
}

function dosyaSun(istek, yanit) {
  let yol;
  try {
    yol = decodeURIComponent(new URL(istek.url, "http://x").pathname);
  } catch {
    return json(yanit, 404, { hata: "Bulunamadı" });
  }
  if (yol === "/") yol = "/index.html";
  const tam = path.resolve(PUBLIC, "." + yol);
  if (!tam.startsWith(PUBLIC + path.sep) || !fs.existsSync(tam) || !fs.statSync(tam).isFile()) {
    return json(yanit, 404, { hata: "Bulunamadı" });
  }
  const tur = ICERIK_TURU[path.extname(tam)] ?? "application/octet-stream";
  yanit.writeHead(200, { "Content-Type": `${tur}; charset=utf-8`, "Cache-Control": "no-store" });
  fs.createReadStream(tam).pipe(yanit);
}

// Anahtar varsa Claude istemcisi, yoksa null (demo modu).
// SDK geç yüklenir: paketler kurulamamışsa (internet yok) sunucu yine demo modunda açılır.
export async function istemciOlustur(
  klasor = KOK,
  ortakDosya = ORTAK_ANAHTAR_DOSYASI,
  yukle = () => import("@anthropic-ai/sdk"),
) {
  if (process.env.VITRIN_ANAHTAR_YOK === "1") return null;
  const apiKey = anahtarOku(klasor, ortakDosya);
  if (!apiKey) return null;
  try {
    const { default: Anthropic } = await yukle();
    return new Anthropic({ apiKey, timeout: 15_000, maxRetries: 0 });
  } catch (hata) {
    console.warn("Claude SDK yüklenemedi, şablon metinlerle devam ediliyor:", hata.message);
    return null;
  }
}

export function sunucuOlustur(ayar = {}) {
  const klasor = ayar.klasor ?? KOK;
  const veriKlasoru = ayar.veriKlasoru ?? path.join(klasor, "veri");
  const istemciHazir = "client" in ayar ? Promise.resolve(ayar.client) : istemciOlustur(klasor);

  const sunucu = http.createServer(async (istek, yanit) => {
    try {
      const yol = new URL(istek.url, "http://x").pathname;

      if (istek.method === "GET" && yol === "/api/dukkan") {
        const { sonMenu } = depoOku(veriKlasoru);
        return json(yanit, 200, { dukkan: dukkanOku(klasor), sonMenu: sonMenu ?? ORNEK_MENU });
      }

      if (istek.method === "POST" && yol === "/api/hazirla") {
        let govde;
        try {
          govde = await govdeOku(istek);
        } catch {
          return json(yanit, 400, { hata: "İstek okunamadı." });
        }
        const urunler = parseMenu(govde.menu);
        if (urunler.length === 0) return json(yanit, 400, { hata: "Önce bugünün menüsünü yazın." });

        const dukkan = dukkanOku(klasor);
        const { sonMetinler } = depoOku(veriKlasoru);
        const sonuc = await hazirla({
          dukkan,
          urunler,
          sonMetinler,
          client: govde.demo ? null : await istemciHazir,
          gun: gunNo(),
        });
        depoYaz(veriKlasoru, {
          sonMenu: String(govde.menu).trim(),
          yeniMetin: sonuc.kaynak === "yz" ? sonuc.yalinMetin : null,
        });
        return json(yanit, 200, {
          gonderiMetni: sonuc.gonderiMetni,
          hikayeMetni: sonuc.hikayeMetni,
          urunler,
          dukkan,
          kaynak: sonuc.kaynak,
        });
      }

      if (istek.method === "GET") return dosyaSun(istek, yanit);
      return json(yanit, 404, { hata: "Bulunamadı" });
    } catch (hata) {
      console.error("Beklenmeyen hata:", hata.message);
      if (!yanit.headersSent) json(yanit, 500, { hata: "Bir şeyler ters gitti, tekrar deneyin." });
    }
  });
  sunucu.istemciHazir = istemciHazir;
  return sunucu;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const port = Number(process.env.PORT) || VARSAYILAN_PORT;
  const sunucu = sunucuOlustur();
  const yapayZekaAcik = Boolean(await sunucu.istemciHazir);
  sunucu.on("error", (hata) => {
    if (hata.code === "EADDRINUSE") {
      console.log(`Vitrin zaten açık: http://localhost:${port} (bu pencereyi kapatabilirsiniz)`);
      process.exit(0);
    }
    throw hata;
  });
  sunucu.listen(port, DINLEME_ADRESI, () => {
    console.log(`Vitrin hazır: http://localhost:${port}`);
    console.log(yapayZekaAcik ? "Yapay zekâ: açık" : "Yapay zekâ: kapalı, şablon metinlerle çalışıyor (demo modu)");
  });
}
