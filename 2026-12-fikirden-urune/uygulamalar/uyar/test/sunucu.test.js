import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { uygulamaOlustur } from "../sunucu.js";
import { uyarla } from "../src/uyarla.js";
import { basvuruDeposu } from "../src/basvurular.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ORNEK_CV, ORNEK_ILANLAR } from "../src/ornekler.js";

let sunucu;
let adres;

before(async () => {
  // Testler gerçek API'ye gitmez (anahtarsız uyarlayıcı demo yolunu kullanır) ve gerçek başvuru dosyasına yazmaz.
  const depo = basvuruDeposu(path.join(fs.mkdtempSync(path.join(os.tmpdir(), "uyar-")), "basvurular.json"));
  sunucu = uygulamaOlustur({ uyarlayici: (g) => uyarla(g, { anahtar: "" }), depo }).listen(0);
  await new Promise((r) => sunucu.once("listening", r));
  adres = `http://127.0.0.1:${sunucu.address().port}`;
});
after(() => sunucu.close());

const gonder = (yol, govde) =>
  fetch(adres + yol, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(govde) });

test("örnekler: bir CV ve 3 ilan döner", async () => {
  const veri = await (await fetch(adres + "/api/ornekler")).json();
  assert.ok(veri.cv.includes("DENİZ ARSLAN"));
  assert.equal(veri.ilanlar.length, 3);
  assert.ok(veri.ilanlar.every((i) => i.metin && i.baslik && !i.demo));
});

test("uyarla: örnek girdiyle demo sonucu döner", async () => {
  const yanit = await gonder("/api/uyarla", { cv: ORNEK_CV, ilan: ORNEK_ILANLAR[0].metin, onYazi: true });
  assert.equal(yanit.status, 200);
  const sonuc = await yanit.json();
  assert.equal(sonuc.kaynak, "demo");
  assert.ok(sonuc.cv.length > 5);
  assert.ok(sonuc.cv.some((s) => s.degisti));
  assert.ok(sonuc.onYazi.length > 50);
});

test("uyarla: ön yazı istenmezse null", async () => {
  const sonuc = await (await gonder("/api/uyarla", { cv: ORNEK_CV, ilan: ORNEK_ILANLAR[1].metin, onYazi: false })).json();
  assert.equal(sonuc.onYazi, null);
});

test("uyarla: boş CV için Türkçe hata", async () => {
  const yanit = await gonder("/api/uyarla", { cv: "  ", ilan: "bir ilan" });
  assert.equal(yanit.status, 400);
  assert.match((await yanit.json()).hata, /CV metni boş/);
});

test("uyarla: çok uzun ilan kesilmez, uyarı verilir", async () => {
  const yanit = await gonder("/api/uyarla", { cv: ORNEK_CV, ilan: "a".repeat(20001) });
  assert.equal(yanit.status, 400);
  assert.match((await yanit.json()).hata, /çok uzun/);
});

test("temel kural sunucuda: uyduran bir uyarlayıcının sonucu kullanıcıya gitmez", async () => {
  const uyduran = async () => ({
    kaynak: "claude",
    not: "",
    sirket: "X",
    pozisyon: "Y",
    cv: [{ metin: "Beceriler: Excel, SAP, Minitab", degisti: true, neden: "ilana uydu" }],
    eksikler: [],
    onYazi: null,
  });
  const s = uygulamaOlustur({ uyarlayici: uyduran }).listen(0);
  await new Promise((r) => s.once("listening", r));
  try {
    const yanit = await fetch(`http://127.0.0.1:${s.address().port}/api/uyarla`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cv: ORNEK_CV, ilan: ORNEK_ILANLAR[0].metin }),
    });
    const sonuc = await yanit.json();
    assert.equal(sonuc.kaynak, "yedek");
    const metin = sonuc.cv.map((x) => x.metin).join("\n");
    assert.ok(!metin.includes("SAP"));
    assert.ok(!metin.includes("Minitab"));
    assert.match(sonuc.not, /uydurmaz/);
    assert.ok(sonuc.eksikler.some((e) => e.beceri === "SAP"));
  } finally {
    s.close();
  }
});

test("word: uyarlanmış CV .docx olarak iner", async () => {
  const sonuc = await (await gonder("/api/uyarla", { cv: ORNEK_CV, ilan: ORNEK_ILANLAR[0].metin, onYazi: true })).json();
  const yanit = await gonder("/api/word", sonuc);
  assert.equal(yanit.status, 200);
  assert.match(yanit.headers.get("content-type"), /wordprocessingml/);
  assert.match(yanit.headers.get("content-disposition"), /Demirkaya/);
  const buf = Buffer.from(await yanit.arrayBuffer());
  assert.equal(buf.subarray(0, 2).toString(), "PK");
});

test("word: CV yoksa Türkçe hata", async () => {
  const yanit = await gonder("/api/word", { sirket: "X" });
  assert.equal(yanit.status, 400);
  assert.match((await yanit.json()).hata, /Önce uyarla/);
});

test("takip: uyarlanan CV kendiliğinden listeye düşer, durum değiştirilebilir", async () => {
  const sonuc = await (await gonder("/api/uyarla", { cv: ORNEK_CV, ilan: ORNEK_ILANLAR[2].metin })).json();
  assert.ok(sonuc.basvuruId);
  const liste = await (await fetch(adres + "/api/basvurular")).json();
  const kayit = liste.basvurular.find((b) => b.id === sonuc.basvuruId);
  assert.equal(kayit.sirket, "Mavikuş Perakende");
  assert.equal(kayit.durum, "Başvurdum");
  assert.deepEqual(liste.durumlar, ["Başvurdum", "Görüşme", "Red", "Dönüş yok"]);

  const degis = (durum) =>
    fetch(`${adres}/api/basvurular/${sonuc.basvuruId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ durum }),
    });
  assert.equal((await degis("Görüşme")).status, 200);
  assert.equal((await degis("Uydurma durum")).status, 400);

  const word = await fetch(`${adres}/api/basvurular/${sonuc.basvuruId}/word`);
  assert.equal(word.status, 200);
  assert.equal(Buffer.from(await word.arrayBuffer()).subarray(0, 2).toString(), "PK");
});

test("takip: yedek sonuç (uyarlanmamış CV) listeye girmez", async () => {
  const sonuc = await (await gonder("/api/uyarla", { cv: "ALİ YILMAZ\nExcel", ilan: "Bir ilan, SAP istiyor" })).json();
  assert.equal(sonuc.kaynak, "yedek");
  assert.equal(sonuc.basvuruId, undefined);
});
