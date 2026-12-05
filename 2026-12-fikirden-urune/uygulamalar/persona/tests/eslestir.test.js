import { test } from "node:test";
import assert from "node:assert/strict";
import { yerelEslestir, orijinalMetin } from "../src/eslestir.js";
import { ornekProfil, ornekIlanlar } from "../src/ornekler.js";

const lojistik = ornekIlanlar.find((i) => i.id === "lojistik").metin;
const profilMetinleri = new Set(ornekProfil.maddeler.map(orijinalMetin));

test("ilana en uygun madde başa gelir", () => {
  const s = yerelEslestir(ornekProfil, lojistik);
  assert.equal(s.maddeler[0].profilId, "p2"); // depo yerleşim projesi
});

test("yerel eşleştirme metni değiştirmez: her madde profilde birebir var", () => {
  const s = yerelEslestir(ornekProfil, lojistik);
  for (const m of s.maddeler) assert.ok(profilMetinleri.has(m.metin), m.metin);
});

test("ilanda olup profilde olmayan beceri eksiklere düşer", () => {
  const s = yerelEslestir(ornekProfil, lojistik);
  assert.ok(s.eksikler.some((e) => e.konu === "SAP"));
  assert.ok(!s.eksikler.some((e) => e.konu === "Excel"));
});

test("şirket ve pozisyon ilandaki satırlardan alınır", () => {
  const s = yerelEslestir(ornekProfil, lojistik);
  assert.equal(s.sirket, "Örnek Lojistik A.Ş.");
  assert.equal(s.pozisyon, "Depo Operasyonları Stajyeri");
  assert.equal(s.kaynak, "yerel");
});

test("boş ilanda bile CV boş kalmaz", () => {
  const s = yerelEslestir(ornekProfil, "");
  assert.ok(s.maddeler.length > 0);
  assert.ok(s.maddeler.length <= 8);
});

test("başlık satırı yoksa ilk satır 40 karakterle kullanılır", () => {
  const s = yerelEslestir(ornekProfil, "Büyük bir perakende zincirinde yaz stajı fırsatı arıyoruz ve çok heyecanlıyız\nExcel bilen");
  assert.ok(s.sirket.length <= 40);
  assert.ok(s.sirket.startsWith("Büyük bir perakende"));
});
