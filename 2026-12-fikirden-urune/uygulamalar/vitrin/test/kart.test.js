import { test } from "node:test";
import assert from "node:assert/strict";
import { satirlaraBol, menuYerlesimi, sigdir } from "../public/kart.js";

// Her harf 10 piksel sayan sahte ölçü.
const olc = (s) => s.length * 10;

test("satirlaraBol sözcükleri genişliğe göre satırlara böler", () => {
  assert.deepEqual(satirlaraBol("Havuçlu kek ve sütlaç", olc, 100), ["Havuçlu", "kek ve", "sütlaç"]);
});

test("satirlaraBol genişlikten uzun tek sözcüğü harf harf böler", () => {
  assert.deepEqual(satirlaraBol("Çokuzunbirsözcükburada", olc, 100), ["Çokuzunbir", "sözcükbura", "da"]);
});

test("satirlaraBol boş metinde boş liste döndürür", () => {
  assert.deepEqual(satirlaraBol("   ", olc, 100), []);
});

test("menuYerlesimi az ürünle büyük yazı kullanır", () => {
  const y = menuYerlesimi(3, 700);
  assert.equal(y.boy, 64);
  assert.equal(y.sigan, 3);
});

test("menuYerlesimi ürün arttıkça yazıyı küçültür ama sekiz ürünü sığdırır", () => {
  const y = menuYerlesimi(8, 700);
  assert.ok(y.boy < 64 && y.boy >= 34);
  assert.equal(y.sigan, 8);
  assert.ok(y.sigan * y.satirAraligi <= 700);
});

test("menuYerlesimi fotoğraflı kartın alanında sekiz ürünü sığdırır", () => {
  const y = menuYerlesimi(8, 590);
  assert.equal(y.sigan, 8);
  assert.ok(8 * y.satirAraligi <= 590);
});

test("menuYerlesimi sığmayan ürün sayısını bildirir, alanı aşmaz", () => {
  const y = menuYerlesimi(30, 700);
  assert.ok(y.sigan < 30);
  assert.ok((y.sigan + 1) * y.satirAraligi <= 700, "son satır 've daha fazlası' için yer kalmalı");
});

test("sigdir sığan metni olduğu gibi bırakır", () => {
  assert.equal(sigdir("Sütlaç", olc, 100), "Sütlaç");
});

test("sigdir sığmayan metni üç noktayla kısaltır", () => {
  const s = sigdir("Fıstıklı katmer tabağı", olc, 100);
  assert.ok(olc(s) <= 100);
  assert.ok(s.endsWith("…"));
});
