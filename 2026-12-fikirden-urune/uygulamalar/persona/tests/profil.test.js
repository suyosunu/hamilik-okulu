import { test } from "node:test";
import assert from "node:assert/strict";
import { profilTemizle } from "../src/profil.js";

test("bozuk profil çökertmez, boş profile dönüşür", () => {
  for (const bozuk of [null, undefined, "abc", { maddeler: "x" }, { maddeler: [null, 5, {}] }]) {
    const p = profilTemizle(bozuk);
    assert.deepEqual(p.maddeler, []);
    assert.equal(p.ornek, false);
    assert.equal(p.kimlik.ad, "");
  }
});

test("geçerli maddeler korunur, metinler kırpılır", () => {
  const p = profilTemizle({ ornek: true, kimlik: { ad: "  Ece  " }, maddeler: [{ id: "a", tur: "ders", baslik: " X ", aciklama: "y".repeat(1000) }] });
  assert.equal(p.ornek, true);
  assert.equal(p.kimlik.ad, "Ece");
  assert.equal(p.maddeler[0].baslik, "X");
  assert.equal(p.maddeler[0].aciklama.length, 400);
});

test("ornek bayrağı yalnızca gerçek true ise kabul edilir", () => {
  assert.equal(profilTemizle({ ornek: "true", maddeler: [] }).ornek, false);
});
