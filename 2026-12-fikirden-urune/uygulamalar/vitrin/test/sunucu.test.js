import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { sunucuOlustur, istemciOlustur } from "../sunucu.js";

let sunucu;
let adres;

async function ac(ayar) {
  const s = sunucuOlustur({
    veriKlasoru: fs.mkdtempSync(path.join(os.tmpdir(), "vitrin-veri-")),
    ...ayar,
  });
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  return { s, adres: `http://127.0.0.1:${s.address().port}` };
}

before(async () => {
  ({ s: sunucu, adres } = await ac({ client: null }));
});

after(() => sunucu.close());

const hazirla = (govde, hedef = adres) =>
  fetch(`${hedef}/api/hazirla`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(govde),
  });

test("ana sayfa açılır", async () => {
  const c = await fetch(`${adres}/`);
  assert.equal(c.status, 200);
  assert.match(await c.text(), /Vitrin/);
});

test("dükkân bilgisi ve son menü gelir", async () => {
  const c = await fetch(`${adres}/api/dukkan`);
  const veri = await c.json();
  assert.equal(c.status, 200);
  assert.ok(veri.dukkan.ad.length > 0);
  assert.equal(typeof veri.sonMenu, "string");
});

test("boş menüyle hazırla anlaşılır uyarı döndürür", async () => {
  const c = await hazirla({ menu: "  \n " });
  assert.equal(c.status, 400);
  assert.equal((await c.json()).hata, "Önce bugünün menüsünü yazın.");
});

test("bozuk istek gövdesi sunucuyu düşürmez", async () => {
  const c = await fetch(`${adres}/api/hazirla`, { method: "POST", body: "{bozuk" });
  assert.equal(c.status, 400);
});

test("anahtar yokken hazırla şablon metin ve girdiden fiyat listesi döndürür", async () => {
  const c = await hazirla({ menu: "Sütlaç 90\nSan Sebastian 160" });
  const veri = await c.json();
  assert.equal(c.status, 200);
  assert.equal(veri.kaynak, "sablon");
  assert.match(veri.gonderiMetni, /Bugün vitrinde:\n• Sütlaç 90 TL\n• San Sebastian 160 TL/);
  assert.ok(veri.hikayeMetni.length > 0);
  assert.equal(veri.urunler.length, 2);
});

test("hazırlanan menü bir sonraki açılışta hazır gelir", async () => {
  await hazirla({ menu: "Kestaneli kek 85\nSalep 70" });
  const veri = await (await fetch(`${adres}/api/dukkan`)).json();
  assert.equal(veri.sonMenu, "Kestaneli kek 85\nSalep 70");
});

test("demo modunda yapay zekâ çağrılmaz", async () => {
  let cagri = 0;
  const create = async () => {
    cagri++;
    throw new Error("çağrılmamalıydı");
  };
  const { s, adres: a } = await ac({ client: { messages: { create }, beta: { messages: { create } } } });
  try {
    const veri = await (await hazirla({ menu: "Sütlaç 90", demo: true }, a)).json();
    assert.equal(veri.kaynak, "sablon");
    assert.equal(cagri, 0);
  } finally {
    s.close();
  }
});

test("VITRIN_ANAHTAR_YOK=1 iken yapay zekâ istemcisi kurulmaz", async () => {
  const eski = process.env.VITRIN_ANAHTAR_YOK;
  process.env.VITRIN_ANAHTAR_YOK = "1";
  try {
    assert.equal(await istemciOlustur(), null);
  } finally {
    if (eski === undefined) delete process.env.VITRIN_ANAHTAR_YOK;
    else process.env.VITRIN_ANAHTAR_YOK = eski;
  }
});

test("anahtar dosyası olmayan klasörde istemci kurulmaz", async () => {
  const bos = fs.mkdtempSync(path.join(os.tmpdir(), "vitrin-bos-"));
  assert.equal(await istemciOlustur(bos, path.join(bos, "yok.env")), null);
});

test("SDK yüklenemezse (paketler kurulamadıysa) sunucu demo modunda açılır", async () => {
  const k = fs.mkdtempSync(path.join(os.tmpdir(), "vitrin-sdk-"));
  fs.writeFileSync(path.join(k, ".env.local"), "ANTHROPIC_API_KEY=deneme\n");
  const yukle = async () => {
    throw new Error("Cannot find package '@anthropic-ai/sdk'");
  };
  assert.equal(await istemciOlustur(k, path.join(k, "yok.env"), yukle), null);
});

test("klasör dışına çıkan adres reddedilir", async () => {
  const c = await fetch(`${adres}/..%2fpackage.json`);
  assert.equal(c.status, 404);
});
