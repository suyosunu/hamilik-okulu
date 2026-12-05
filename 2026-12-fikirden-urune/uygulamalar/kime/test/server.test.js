import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { uygulamaOlustur } from "../server.js";
import { ORNEKLER } from "../lib/ornekler.js";

let sunucu;
let adres;

before(async () => {
  sunucu = uygulamaOlustur();
  await new Promise((r) => sunucu.listen(0, "127.0.0.1", r));
  adres = `http://127.0.0.1:${sunucu.address().port}`;
});

after(() => sunucu.close());

const gonder = (govde) =>
  fetch(`${adres}/api/oner`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(govde),
  });

test("GET / sayfayı HTML olarak döner", async () => {
  const r = await fetch(`${adres}/`);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("content-type"), /text\/html/);
  assert.match(await r.text(), /Kime\?/);
});

test("POST /api/oner: Deniz için demo öneri döner", async () => {
  const d = ORNEKLER[0];
  const r = await gonder({ ad: d.ad, anlatim: d.anlatim, butce: d.butce });
  assert.equal(r.status, 200);
  const y = await r.json();
  assert.equal(y.mod, "demo");
  assert.ok(y.oneriler.length >= 1);
});

test("POST /api/oner: çok kısa anlatım 400 ve Türkçe mesaj döner", async () => {
  const r = await gonder({ ad: "Can", anlatim: "kısa metin", butce: 500 });
  assert.equal(r.status, 400);
  assert.match((await r.json()).hata, /anlat/i);
});

test("POST /api/oner: bütçe 50–3000 dışında 400 döner", async () => {
  const r = await gonder({ ad: "Can", anlatim: "a".repeat(100), butce: 10 });
  assert.equal(r.status, 400);
});

test("POST /api/oner: bozuk JSON 400 döner, sunucu çökmez", async () => {
  const r = await fetch(`${adres}/api/oner`, { method: "POST", body: "{bozuk" });
  assert.equal(r.status, 400);
});

test("Klasör dışına çıkan yol istenemez", async () => {
  const r = await fetch(`${adres}/..%2fserver.js`);
  assert.equal(r.status, 404);
});

test("GET /api/ornekler: örnek arkadaşları hazır yanıtları olmadan döner", async () => {
  const r = await fetch(`${adres}/api/ornekler`);
  assert.equal(r.status, 200);
  const liste = await r.json();
  assert.deepEqual(liste.map((o) => o.ad), ["Deniz", "Ece", "Mert"]);
  assert.ok(liste[0].anlatim.length >= 80);
  assert.equal(liste[0].oneriler, undefined);
});

test("demoZorlandi: --demo argümanı ya da KIME_DEMO=1 demo modunu zorlar", async () => {
  const { demoZorlandi } = await import("../server.js");
  assert.equal(demoZorlandi(["node", "server.js", "--demo"], {}), true);
  assert.equal(demoZorlandi(["node", "server.js"], { KIME_DEMO: "1" }), true);
  assert.equal(demoZorlandi(["node", "server.js"], {}), false);
});

test("GET /api/durum: sunucunun modunu döner", async () => {
  const s = uygulamaOlustur({ mod: "demo" });
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  try {
    const r = await fetch(`http://127.0.0.1:${s.address().port}/api/durum`);
    assert.equal(r.status, 200);
    assert.deepEqual(await r.json(), { mod: "demo" });
  } finally {
    s.closeAllConnections();
    s.close();
  }
});

test("tarayiciAcilsin: --ac argümanıyla açılır", async () => {
  const { tarayiciAcilsin } = await import("../server.js");
  assert.equal(tarayiciAcilsin(["node", "server.js", "--ac"]), true);
  assert.equal(tarayiciAcilsin(["node", "server.js"]), false);
});
