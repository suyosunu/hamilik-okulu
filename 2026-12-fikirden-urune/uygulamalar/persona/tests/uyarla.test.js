import { test } from "node:test";
import assert from "node:assert/strict";
import { uyarla } from "../src/uyarla.js";
import { denetle } from "../src/kural.js";
import { HAZIR_SONUCLAR } from "../src/hazirSonuclar.js";
import { ornekProfil, ornekIlanlar } from "../src/ornekler.js";

const ilan = ornekIlanlar[0].metin;
const patlayan = async () => { throw new Error("internet yok"); };

test("anahtar yoksa ve örnek ilan + örnek profil ise hazır sonuç döner", async () => {
  const s = await uyarla(ornekProfil, ilan, { anahtar: null, ilanId: "lojistik", cagir: patlayan });
  assert.equal(s.kaynak, "hazir");
  assert.equal(s.sirket, "Örnek Lojistik A.Ş.");
});

test("anahtar yoksa ve kendi ilanı ise yerel eşleştirme döner", async () => {
  const s = await uyarla(ornekProfil, "Excel bilen stajyer", { anahtar: null, ilanId: null, cagir: patlayan });
  assert.equal(s.kaynak, "yerel");
  assert.ok(s.maddeler.length > 0);
});

test("hazır sonuç, örnek profil dışında bir profille kullanılmaz", async () => {
  const baska = { ...ornekProfil, ornek: false };
  const s = await uyarla(baska, ilan, { anahtar: null, ilanId: "lojistik", cagir: patlayan });
  assert.equal(s.kaynak, "yerel");
});

test("çağrı hata atarsa ekran boş kalmaz: demo yedeğine düşer", async () => {
  const s = await uyarla(ornekProfil, "Excel bilen stajyer", { anahtar: "x", cagir: patlayan });
  assert.equal(s.kaynak, "yerel");
  assert.ok(s.maddeler.length > 0);
});

test("yapay zekâ uydurma madde döndürse bile CV'ye girmez", async () => {
  const cagir = async () => ({
    sirket: "Örnek Lojistik A.Ş.", pozisyon: "Stajyer",
    maddeler: [
      { profilId: "p2", metin: "Depo raf yerleşimini 4 kişilik ekiple yeniden tasarladık." },
      { profilId: "hayali", metin: "Global bir şirkette 1 yıl lojistik deneyimi." },
      { profilId: "k2", metin: "SAP ile stok sayımı yaptım." },
    ],
    eksikler: [],
  });
  const s = await uyarla(ornekProfil, ilan, { anahtar: "x", cagir });
  assert.equal(s.kaynak, "claude");
  const metinler = s.maddeler.map((m) => m.metin).join(" ");
  assert.ok(!metinler.includes("Global"));
  assert.ok(!metinler.includes("SAP"));
  assert.ok(s.eksikler.some((e) => e.konu === "SAP"));
  assert.equal(s.reddedilen, 2);
});

test("yapay zekâ hiç geçerli madde döndürmezse yerel eşleştirmeye düşer", async () => {
  const cagir = async () => ({ sirket: "X", pozisyon: "Y", maddeler: [{ profilId: "yok", metin: "..." }], eksikler: [] });
  const s = await uyarla(ornekProfil, ilan, { anahtar: "x", cagir });
  assert.equal(s.kaynak, "yerel");
  assert.ok(s.maddeler.length > 0);
});

test("hazır sonuçların hepsi kural denetiminden reddedilmeden geçer", () => {
  for (const i of ornekIlanlar) {
    const s = denetle(ornekProfil, HAZIR_SONUCLAR[i.id], i.metin);
    assert.equal(s.reddedilen, 0, i.id);
    assert.ok(s.maddeler.length >= 4, i.id);
  }
});

test("üç örnek ilan birbirinden farklı CV üretir", () => {
  const ilkUc = ornekIlanlar.map((i) => HAZIR_SONUCLAR[i.id].maddeler.slice(0, 3).map((m) => m.profilId).join());
  assert.equal(new Set(ilkUc).size, 3);
});
