import { test } from "node:test";
import assert from "node:assert/strict";
import { ornekBul, demoYanit } from "../lib/demo.js";
import { ORNEKLER } from "../lib/ornekler.js";

const deniz = ORNEKLER.find((o) => o.id === "deniz");

test("ornekBul: Deniz'in anlatımını büyük harfle ve fazla boşlukla da tanır", () => {
  const degisik = "  " + deniz.anlatim.toLocaleUpperCase("tr").replace(/ /g, "   ") + " ";
  assert.equal(ornekBul(degisik)?.id, "deniz");
});

test("ornekBul: anlatım değiştirilmişse örnek sayılmaz", () => {
  assert.equal(ornekBul(deniz.anlatim + " Bir de kedisi var."), null);
});

test("demoYanit: örnek arkadaşta demo önerileri döner", () => {
  const y = demoYanit({ ad: "Deniz", anlatim: deniz.anlatim, butce: deniz.butce });
  assert.equal(y.mod, "demo");
  assert.ok(y.oneriler.length >= 1);
  assert.equal(y.bilgi, null);
});

test("demoYanit: bilinmeyen metinde öneri uydurmaz, çevrimdışı mesajı verir", () => {
  const y = demoYanit({ ad: "Can", anlatim: "x".repeat(100), butce: 500 });
  assert.equal(y.mod, "demo");
  assert.deepEqual(y.oneriler, []);
  assert.equal(y.bilgi.tur, "cevrimdisi");
});
