// Sunucu hiçbir girdiyle çökmemeli (sahnede boş ekran = başarısızlık).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { uygulamaOlustur } from "../src/uygulama.js";

let sunucu, adres;
before(async () => {
  sunucu = uygulamaOlustur({ anahtarBul: () => null });
  await new Promise((r) => sunucu.listen(0, "127.0.0.1", r));
  adres = `http://127.0.0.1:${sunucu.address().port}`;
});
after(() => sunucu.close());

test("bozuk URL kodlaması sunucuyu çökertmez", async () => {
  const r = await fetch(`${adres}/%E0%A4%A`);
  assert.equal(r.status, 400);
  assert.equal((await fetch(`${adres}/api/ornekler`)).status, 200);
});

test("gövdesi null olan istek sunucuyu çökertmez", async () => {
  const r = await fetch(`${adres}/api/uyarla`, { method: "POST", body: "null" });
  assert.ok((await r.json()).hata);
  assert.equal((await fetch(`${adres}/api/ornekler`)).status, 200);
});
