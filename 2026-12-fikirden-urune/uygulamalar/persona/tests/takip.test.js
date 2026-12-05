import { test } from "node:test";
import assert from "node:assert/strict";
import { DURUMLAR, gunFarki, hatirlatmaVarMi, basvuruEkle, ornekBasvurular } from "../public/takip.js";

const bugun = new Date("2026-12-01T12:00:00");
const gunOnce = (n) => new Date(bugun.getTime() - n * 86_400_000).toISOString();

test("dört durum var", () => {
  assert.deepEqual(DURUMLAR, ["Gönderdim", "Ses yok", "Mülakat", "Olumsuz"]);
});

test("gün farkı tam gün olarak hesaplanır", () => {
  assert.equal(gunFarki(gunOnce(3), bugun), 3);
  assert.equal(gunFarki(gunOnce(0), bugun), 0);
});

test("Gönderdim + 9 gün: hatırlatma yok; 10 gün: var", () => {
  assert.equal(hatirlatmaVarMi({ durum: "Gönderdim", tarih: gunOnce(9) }, bugun), false);
  assert.equal(hatirlatmaVarMi({ durum: "Gönderdim", tarih: gunOnce(10) }, bugun), true);
});

test("başka durumlarda süre ne olursa olsun hatırlatma yok", () => {
  assert.equal(hatirlatmaVarMi({ durum: "Mülakat", tarih: gunOnce(30) }, bugun), false);
  assert.equal(hatirlatmaVarMi({ durum: "Ses yok", tarih: gunOnce(30) }, bugun), false);
});

test("yeni başvuru 'Gönderdim' durumuyla listenin başına eklenir, liste değiştirilmez", () => {
  const eski = [{ id: "a", sirket: "Eski" }];
  const sonuc = { sirket: "Yeni A.Ş.", pozisyon: "Stajyer", maddeler: [{ profilId: "d1", metin: "x" }], eksikler: [], kaynak: "yerel" };
  const yeni = basvuruEkle(eski, sonuc, "ilan metni", bugun);
  assert.equal(yeni.length, 2);
  assert.equal(eski.length, 1);
  assert.equal(yeni[0].sirket, "Yeni A.Ş.");
  assert.equal(yeni[0].durum, "Gönderdim");
  assert.equal(yeni[0].ilan, "ilan metni");
  assert.deepEqual(yeni[0].sonuc, sonuc);
});

test("örnek başvurular 3, 12 ve 20 gün öncesine tarihlenir", () => {
  const liste = ornekBasvurular(bugun);
  assert.deepEqual(liste.map((b) => gunFarki(b.tarih, bugun)), [3, 12, 20]);
  assert.equal(liste.filter((b) => hatirlatmaVarMi(b, bugun)).length, 1);
});
