import { test } from "node:test";
import assert from "node:assert/strict";
import { MOTIFLER as KART_MOTIFLERI, satirlaraBol, yaziSigdir, KART } from "../public/kart.js";
import { MOTIFLER } from "../lib/kural.js";

// Test ölçümü: her karakter, yazı boyutunun 0.6 katı genişlikte.
const olc = (s, boyut = 10) => s.length * boyut * 0.6;

test("kart: 10 motifin hepsi tanımlı, anahtarlar kuraldaki listeyle aynı", () => {
  assert.deepEqual(Object.keys(KART_MOTIFLERI).sort(), [...MOTIFLER].sort());
  for (const [ad, m] of Object.entries(KART_MOTIFLERI)) {
    assert.ok(m.arka && m.on && m.vurgu, `${ad} paleti eksik`);
    assert.equal(typeof m.cizim, "function", `${ad} çizimi eksik`);
  }
});

test("kart: boyut 1080×1920 (dikey hikâye)", () => {
  assert.deepEqual([KART.genislik, KART.yukseklik], [1080, 1920]);
});

test("satirlaraBol: hiçbir satır en büyük genişliği aşmaz", () => {
  const metin = "Kaş'taki o gece gibi sabaha kadar süren sohbetlere ve her sabah demlenen kahvelere! Yeni yaşın kare kare güzel geçsin.";
  const satirlar = satirlaraBol(metin, (s) => olc(s), 200);
  assert.ok(satirlar.length > 1);
  for (const s of satirlar) assert.ok(olc(s) <= 200, `taştı: ${s}`);
  assert.equal(satirlar.join(" "), metin);
});

test("satirlaraBol: tek başına sığmayan uzun kelime bölünür, taşmaz", () => {
  const satirlar = satirlaraBol("a".repeat(100), (s) => olc(s), 120);
  for (const s of satirlar) assert.ok(olc(s) <= 120);
  assert.equal(satirlar.join(""), "a".repeat(100));
});

test("yaziSigdir: 200 karakterlik mesaj satır sınırına sığar, boyut alt sınırın altına inmez", () => {
  const mesaj = "Sevgili dostum, ".repeat(13).slice(0, 200);
  const { boyut, satirlar } = yaziSigdir(mesaj, olc, 880, 8, 72, 40);
  assert.ok(satirlar.length <= 8);
  assert.ok(boyut >= 40 && boyut <= 72);
  for (const s of satirlar) assert.ok(olc(s, boyut) <= 880);
});

test("yaziSigdir: kısa metin en büyük boyutta kalır", () => {
  assert.equal(yaziSigdir("Nice yıllara!", olc, 880, 8, 72, 40).boyut, 72);
});

test("yaziSigdir: 20 karakterlik ad tek satıra sığar", () => {
  const { satirlar } = yaziSigdir("Ayşegül Nur Karaman", olc, 880, 1, 120, 56);
  assert.equal(satirlar.length, 1);
});
