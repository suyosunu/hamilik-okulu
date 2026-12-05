import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMenu, fiyatListesi } from "../lib/menu.js";

test("parseMenu farklı yazımlardaki fiyatları okur, boş satırları atlar", () => {
  const urunler = parseMenu("Sütlaç 90\nSan Sebastian - 160 TL\nÇay\nSu 12,50₺\n\n");
  assert.deepEqual(urunler, [
    { ad: "Sütlaç", fiyat: "90" },
    { ad: "San Sebastian", fiyat: "160" },
    { ad: "Çay", fiyat: null },
    { ad: "Su", fiyat: "12,50" },
  ]);
});

test("parseMenu boş metinde boş liste döndürür", () => {
  assert.deepEqual(parseMenu(""), []);
  assert.deepEqual(parseMenu("   \n  \n"), []);
});

test("parseMenu adın içindeki sayıyı fiyat sanmaz", () => {
  assert.deepEqual(parseMenu("3 peynirli tost 120"), [{ ad: "3 peynirli tost", fiyat: "120" }]);
});

test("parseMenu binlik ayraçlı fiyatı doğru okur", () => {
  assert.deepEqual(parseMenu("Bütün pasta 1.250 TL"), [{ ad: "Bütün pasta", fiyat: "1.250" }]);
  assert.deepEqual(parseMenu("Kilo baklava 1.450,50 ₺"), [{ ad: "Kilo baklava", fiyat: "1.450,50" }]);
});

test("parseMenu fiyatın önündeki ₺ işaretini adın parçası saymaz", () => {
  assert.deepEqual(parseMenu("Sütlaç ₺90"), [{ ad: "Sütlaç", fiyat: "90" }]);
});

test("parseMenu harf içermeyen satırı atlar", () => {
  assert.deepEqual(parseMenu("90\nSütlaç 90"), [{ ad: "Sütlaç", fiyat: "90" }]);
});

test("fiyatListesi girdideki fiyatları TL ile yazar, fiyatsız ürünü yalnızca adıyla yazar", () => {
  const metin = fiyatListesi([
    { ad: "Sütlaç", fiyat: "90" },
    { ad: "Çay", fiyat: null },
  ]);
  assert.equal(metin, "Bugün vitrinde:\n• Sütlaç 90 TL\n• Çay");
});
