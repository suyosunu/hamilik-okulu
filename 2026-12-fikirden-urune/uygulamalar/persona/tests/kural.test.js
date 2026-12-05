// Temel kural: Persona, CV'ye öğrencinin vermediği hiçbir bilgiyi eklemez.
import { test } from "node:test";
import assert from "node:assert/strict";
import { denetle } from "../src/kural.js";
import { yerelEslestir, orijinalMetin } from "../src/eslestir.js";
import { ornekProfil, ornekIlanlar } from "../src/ornekler.js";

const p = ornekProfil;
const orijinal = (id) => orijinalMetin(p.maddeler.find((m) => m.id === id));
const ham = (maddeler, eksikler = []) => ({ sirket: "X", pozisyon: "Y", maddeler, eksikler });

test("profilde olmayan madde (uydurma profilId) CV'ye girmez", () => {
  const s = denetle(p, ham([{ profilId: "uydurma9", metin: "ABC şirketinde 6 ay staj yaptım." }]));
  assert.equal(s.maddeler.length, 0);
  assert.equal(s.reddedilen, 1);
});

test("kaynakta olmayan beceri adı reddedilir, orijinal metin kullanılır, terim eksiklere düşer", () => {
  const s = denetle(p, ham([{ profilId: "k2", metin: "SAP ile stok sayımı ve bağış takibi yaptım." }]));
  assert.equal(s.maddeler[0].metin, orijinal("k2"));
  assert.ok(s.eksikler.some((e) => e.konu === "SAP"));
  assert.equal(s.reddedilen, 1);
});

test("kaynakta olmayan sayı reddedilir", () => {
  const s = denetle(p, ham([{ profilId: "p1", metin: "Kantin bekleme süresini %30 azaltan öneri sundum." }]));
  assert.equal(s.maddeler[0].metin, orijinal("p1"));
});

test("kaynakta olan sayı geçer", () => {
  const metin = "3 gün boyunca kantin bekleme sürelerini ölçüp Excel'de analiz ettim.";
  const s = denetle(p, ham([{ profilId: "p1", metin }]));
  assert.equal(s.maddeler[0].metin, metin);
  assert.equal(s.reddedilen, 0);
});

test("büyük/küçük harf farkı (Türkçe dahil) beceriyi uydurma saymaz", () => {
  const profil = { ...p, maddeler: [{ id: "x", tur: "beceri", baslik: "sql", aciklama: "temel sorgular, ingilizce kaynaklardan" }] };
  const metin = "SQL ile temel sorgular yazdım; İngilizce kaynaklardan öğrendim.";
  const s = denetle(profil, ham([{ profilId: "x", metin }]));
  assert.equal(s.maddeler[0].metin, metin);
});

test("iddia fiili (rol şişirme) kaynakta yoksa reddedilir", () => {
  const s = denetle(p, ham([{ profilId: "k1", metin: "Kulübün etkinlik ekibini yönettim ve 2 söyleşi düzenledim." }]));
  assert.equal(s.maddeler[0].metin, orijinal("k1"));
});

test("ilanda da geçen kısaltma (sözlükte olmasa bile) kaynakta yoksa reddedilir", () => {
  const ilan = "KPI takibi ve OEE hesaplarına destek.";
  const s = denetle(p, ham([{ profilId: "p2", metin: "Depo yerleşiminde KPI takibi yaparak toplama mesafesini iyileştirdik." }]), ilan);
  assert.equal(s.maddeler[0].metin, orijinal("p2"));
});

test("aynı profil maddesi iki kez gelirse bir kez yer alır", () => {
  const s = denetle(p, ham([{ profilId: "d1", metin: orijinal("d1") }, { profilId: "d1", metin: orijinal("d1") }]));
  assert.equal(s.maddeler.length, 1);
});

test("temiz, yeniden ifade edilmiş madde aynen geçer", () => {
  const metin = "Tesis planlama ödevinde 4 kişilik ekiple deponun raf yerleşimini toplama mesafesini kısaltacak biçimde yeniden tasarladık.";
  const s = denetle(p, ham([{ profilId: "p2", metin }]));
  assert.deepEqual(s.maddeler.map((m) => m.metin), [metin]);
  assert.equal(s.reddedilen, 0);
});

test("yerel eşleştirme çıktısı denetimden değişmeden geçer", () => {
  const ilan = ornekIlanlar[0].metin;
  const yerel = yerelEslestir(p, ilan);
  const s = denetle(p, yerel, ilan);
  assert.deepEqual(s.maddeler.map((m) => m.metin), yerel.maddeler.map((m) => m.metin));
  assert.equal(s.reddedilen, 0);
});

test("bozuk girdi (maddeler dizi değil) çökertmez", () => {
  const s = denetle(p, { sirket: "X", pozisyon: "Y", maddeler: "abc", eksikler: null });
  assert.deepEqual(s.maddeler, []);
  assert.deepEqual(s.eksikler, []);
});
