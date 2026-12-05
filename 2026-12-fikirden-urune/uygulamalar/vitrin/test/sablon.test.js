import { test } from "node:test";
import assert from "node:assert/strict";
import { sablonMetin } from "../lib/sablon.js";

const urunler = [
  { ad: "Sütlaç", fiyat: "90" },
  { ad: "San Sebastian", fiyat: "160" },
  { ad: "Türk kahvesi", fiyat: "60" },
];
const turler = ["kafe", "firin", "bufe"];

test("sablonMetin her tür ve her gün için rakamsız metin üretir", () => {
  for (const tur of turler) {
    for (let gun = 0; gun < 7; gun++) {
      const m = sablonMetin({ ad: "Pera Köşe Kafe", tur }, urunler, gun);
      const hepsi = [m.gonderi, m.hikaye, ...m.etiketler].join(" ");
      assert.doesNotMatch(hepsi, /\d/, `${tur} / gün ${gun}: ${hepsi}`);
      assert.ok(m.gonderi.length > 0 && m.hikaye.length > 0);
      assert.ok(m.etiketler.length >= 2);
    }
  }
});

test("sablonMetin ardışık iki günde farklı kalıp kullanır", () => {
  for (const tur of turler) {
    for (let gun = 0; gun < 7; gun++) {
      const bugun = sablonMetin({ ad: "Pera Köşe Kafe", tur }, urunler, gun);
      const yarin = sablonMetin({ ad: "Pera Köşe Kafe", tur }, urunler, gun + 1);
      assert.notEqual(bugun.gonderi, yarin.gonderi);
    }
  }
});

test("sablonMetin girdideki ilk ürün adını metne koyar", () => {
  for (const tur of turler) {
    const m = sablonMetin({ ad: "Pera Köşe Kafe", tur }, urunler, 0);
    assert.match(m.gonderi, /Sütlaç/);
  }
});

test("sablonMetin tek ürünlü menüde başka ürün varmış gibi yazmaz", () => {
  for (const tur of turler) {
    for (let gun = 0; gun < 5; gun++) {
      const m = sablonMetin({ ad: "Pera Köşe Kafe", tur }, [{ ad: "Simit", fiyat: "15" }], gun);
      assert.doesNotMatch(m.gonderi, /daha fazla/, `${tur}/${gun}: ${m.gonderi}`);
    }
  }
});

test("sablonMetin tek ürünlü menüde de çalışır", () => {
  const m = sablonMetin({ ad: "Pera Köşe Kafe", tur: "kafe" }, [{ ad: "Sütlaç", fiyat: null }], 3);
  assert.match(m.gonderi, /Sütlaç/);
  assert.doesNotMatch(m.gonderi, /undefined/);
});
