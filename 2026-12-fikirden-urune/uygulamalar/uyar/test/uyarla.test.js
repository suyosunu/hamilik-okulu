import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { uyarla } from "../src/uyarla.js";
import { anahtariBul, dosyadanOku } from "../src/anahtar.js";
import { ORNEK_CV, ORNEK_ILANLAR } from "../src/ornekler.js";

const CV = `ALİ YILMAZ
Kuzeykent Üniversitesi, Endüstri Mühendisliği
Beceriler: Excel, temel Python`;
const ILAN = `Demirkaya Lojistik - Depo Stajyeri
Excel ve SAP bilgisi aranıyor.`;

const dogruCikti = {
  sirket: "Demirkaya Lojistik",
  pozisyon: "Depo Stajyeri",
  cv: [
    { metin: "ALİ YILMAZ", degisti: false, neden: "" },
    { metin: "Beceriler: Excel, temel Python", degisti: true, neden: "İlan Excel istiyor, öne alındı." },
    { metin: "Kuzeykent Üniversitesi, Endüstri Mühendisliği", degisti: false, neden: "" },
  ],
  eksikler: [{ beceri: "SAP", oneri: "İlan SAP istiyor." }],
  onYazi: "Merhaba,\nDemirkaya Lojistik ekibine katılmak isterim.",
};
const uyduranCikti = {
  ...dogruCikti,
  cv: [{ metin: "Beceriler: Excel, SAP, temel Python", degisti: true, neden: "ilana uydu" }],
};

/** Sırayla verilen çıktıları döndüren sahte istemci. İstekleri de kaydeder. */
function sahteIstemci(...ciktilar) {
  const istekler = [];
  return {
    istekler,
    beta: {
      messages: {
        parse: async (istek) => {
          istekler.push(istek);
          const c = ciktilar[Math.min(istekler.length - 1, ciktilar.length - 1)];
          if (c instanceof Error) throw c;
          return { stop_reason: "end_turn", parsed_output: c, content: [] };
        },
      },
    },
  };
}

test("temiz çıktı: kaynak claude, ön yazı istenmişse gelir", async () => {
  const istemci = sahteIstemci(dogruCikti);
  const s = await uyarla({ cv: CV, ilan: ILAN, onYazi: true }, { istemci });
  assert.equal(s.kaynak, "claude");
  assert.equal(s.sirket, "Demirkaya Lojistik");
  assert.match(s.onYazi, /Demirkaya/);
  assert.equal(istemci.istekler[0].model, "claude-opus-5-5");
});

test("ön yazı istenmezse null döner", async () => {
  const s = await uyarla({ cv: CV, ilan: ILAN, onYazi: false }, { istemci: sahteIstemci(dogruCikti) });
  assert.equal(s.onYazi, null);
});

test("ilk deneme uydurursa yasak adlarla tekrar sorulur, düzelirse kabul edilir", async () => {
  const istemci = sahteIstemci(uyduranCikti, dogruCikti);
  const s = await uyarla({ cv: CV, ilan: ILAN, onYazi: false }, { istemci });
  assert.equal(s.kaynak, "claude");
  assert.equal(istemci.istekler.length, 2);
  assert.match(istemci.istekler[1].messages[0].content, /REDDEDİLDİ.*SAP/s);
});

test("hep uyduruyorsa yedek sonuç döner ve çıktıda yasak ad yoktur", async () => {
  const s = await uyarla({ cv: CV, ilan: ILAN, onYazi: false }, { istemci: sahteIstemci(uyduranCikti) });
  assert.equal(s.kaynak, "yedek");
  assert.ok(!s.cv.map((x) => x.metin).join("\n").includes("SAP"));
  assert.ok(s.eksikler.some((e) => e.beceri === "SAP"));
});

test("çağrı hata verirse yedek sonuç döner, hata fırlatmaz", async () => {
  const s = await uyarla({ cv: CV, ilan: ILAN, onYazi: false }, { istemci: sahteIstemci(new Error("ağ yok")) });
  assert.equal(s.kaynak, "yedek");
  assert.match(s.not, /ulaşılamadı/);
});

test("çağrı hata verir ve girdi örnekse demo sonucu döner", async () => {
  const s = await uyarla(
    { cv: ORNEK_CV, ilan: ORNEK_ILANLAR[2].metin, onYazi: true },
    { istemci: sahteIstemci(new Error("ağ yok")) }
  );
  assert.equal(s.kaynak, "demo");
  assert.equal(s.sirket, "Mavikuş Perakende");
});

test("anahtar yok ve girdi örnekse demo sonucu döner", async () => {
  const s = await uyarla({ cv: ORNEK_CV, ilan: ORNEK_ILANLAR[0].metin, onYazi: false }, { anahtar: "" });
  assert.equal(s.kaynak, "demo");
  assert.match(s.not, /anahtarı bulunamadı/);
});

test("anahtar dosyası: .env.local önce, yoksa ortak dosya; tırnaklar soyulur", () => {
  const klasor = fs.mkdtempSync(path.join(os.tmpdir(), "uyar-"));
  const yerel = path.join(klasor, ".env.local");
  const ortak = path.join(klasor, "anahtar.env");
  fs.writeFileSync(ortak, "# yorum\nANTHROPIC_API_KEY=\"ortak-deger\"\n");
  assert.equal(anahtariBul({ yerel, ortak }), "ortak-deger");
  fs.writeFileSync(yerel, "ANTHROPIC_API_KEY=yerel-deger\r\n");
  assert.equal(anahtariBul({ yerel, ortak }), "yerel-deger");
  assert.equal(dosyadanOku(path.join(klasor, "yok.env")), null);
  fs.rmSync(klasor, { recursive: true });
});

test("UYAR_DEMO=1 iken anahtar olsa bile API'ye gidilmez, demo sonucu döner", async () => {
  process.env.UYAR_DEMO = "1";
  try {
    const s = await uyarla({ cv: ORNEK_CV, ilan: ORNEK_ILANLAR[0].metin, onYazi: true }, { anahtar: "sahte-anahtar" });
    assert.equal(s.kaynak, "demo");
    assert.match(s.not, /demo modunda/);
  } finally {
    delete process.env.UYAR_DEMO;
  }
});
