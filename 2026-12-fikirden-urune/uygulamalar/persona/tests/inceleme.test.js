// Son incelemede bulunan uydurma kaçakları ve hatalar için testler.
import { test } from "node:test";
import assert from "node:assert/strict";
import { denetle } from "../src/kural.js";
import { yerelEslestir } from "../src/eslestir.js";
import { ornekProfil, ornekIlanlar } from "../src/ornekler.js";

const p = ornekProfil;
const ham = (metin, profilId = "b1", eksikler = []) => ({ sirket: "X", pozisyon: "Y", maddeler: [{ profilId, metin }], eksikler });
const gecti = (s, metin) => s.maddeler[0].metin === metin;

for (const uydurma of [
  "Excel ve MINITAB ile veri özetleme.",
  "Excel ve SOLIDWORKS ile veri özetleme.",
  "Excel ve SIX SIGMA ile veri özetleme.",
  "Excel ve Power Bi ile veri özetleme.",
  "Excel ve PowerBI ile veri özetleme.",
  "Excel ve İSG eğitimi ile veri özetleme.",
]) {
  test(`büyük/küçük harf hilesi geçmez: ${uydurma}`, () => {
    const s = denetle(p, ham(uydurma), "Minitab, SolidWorks, Six Sigma, Power BI, İSG bilgisi");
    assert.ok(!gecti(s, uydurma));
  });
}

test("yapay zekânın kendi eksik saydığı terim maddeye sızamaz", () => {
  const metin = "Excel ve Jira ile görev takibi.";
  const s = denetle(p, ham(metin, "b1", [{ konu: "Jira", oneri: "..." }]), "Jira deneyimi");
  assert.ok(!gecti(s, metin));
});

test("ilanda büyük harfle geçen araç adı kaynakta yoksa geçmez", () => {
  const metin = "Excel ve Trello ile görev takibi.";
  const s = denetle(p, ham(metin), "Trello ile proje takibi yapılacak.");
  assert.ok(!gecti(s, metin));
});

for (const [ad, metin, id] of [
  ["öncülük", "Kulüp etkinliklerine öncülük ederek söyleşi duyurularını hazırladım.", "k1"],
  ["staj", "Staj sırasında Excel ile pivot tablo hazırladım.", "b1"],
  ["sayı kelimesi", "Excel ile üç farklı rapor için pivot tablo hazırladım.", "b1"],
]) {
  test(`uydurma yakalanır: ${ad}`, () => {
    assert.ok(!gecti(denetle(p, ham(metin, id)), metin));
  });
}

test("öğrencinin gerçek becerisi Türkçe harf farkıyla eksik sayılmaz", () => {
  const profil = { ...p, maddeler: [{ id: "x", tur: "dil", baslik: "Ingilizce", aciklama: "B2" }, { id: "y", tur: "beceri", baslik: "power bi", aciklama: "panolar" }] };
  const ilan = "İngilizce ve Power BI bilen stajyer";
  const s = denetle(profil, { sirket: "X", pozisyon: "Y", maddeler: [{ profilId: "x", metin: "İngilizce B2" }, { profilId: "y", metin: "Power BI ile panolar" }], eksikler: [] }, ilan);
  assert.equal(s.reddedilen, 0);
  assert.equal(yerelEslestir(profil, ilan).eksikler.length, 0);
});

test("beceri ve dil maddelerinde adı (Excel, İngilizce) metnin içinde görünür", () => {
  const s = yerelEslestir(p, ornekIlanlar[0].metin);
  const metinler = s.maddeler.map((m) => m.metin).join(" | ");
  assert.match(metinler, /Excel: /);
  assert.match(metinler, /İngilizce: /);
});

test("reddedilen beceri maddesi yerine konan orijinal metin adını taşır", () => {
  const s = denetle(p, ham("SAP ile pivot tablo.", "b1"));
  assert.equal(s.maddeler[0].metin, "Excel: Pivot tablo, DÜŞEYARA ve grafiklerle veri özetleme.");
});
