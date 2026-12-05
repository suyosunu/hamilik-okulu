import { test } from "node:test";
import assert from "node:assert/strict";
import { onerOlustur } from "../lib/oner.js";
import { ORNEKLER } from "../lib/ornekler.js";

const ANLATIM =
  "Can her sabah kahvesini kendi demliyor ve hafta sonları uzun yürüyüşlere çıkıyor. " +
  "Geçen ay yeni bir bisiklet aldı, şimdi her yere onunla gidiyor.";
const GIRDI = { ad: "Can", anlatim: ANLATIM, butce: 500 };

const oneri = (ad, dayanak) => ({
  ad,
  neden: "Çünkü",
  dayanak,
  fiyatMin: 100,
  fiyatMax: 300,
  nereden: "dukkan",
  kart: { motif: "kahve", mesaj: `${ad} kartı` },
});
const IYI = [
  oneri("Kahve", "her sabah kahvesini kendi"),
  oneri("Matara", "uzun yürüyüşlere çıkıyor"),
  oneri("Zil", "yeni bir bisiklet aldı"),
];
const KART = { motif: "kahve", mesaj: "Nice kahvelere!", dayanak: "her sabah kahvesini" };
const bekle = (ms, sinyal) =>
  new Promise((coz, reddet) => {
    const t = setTimeout(coz, ms);
    sinyal?.addEventListener("abort", () => {
      clearTimeout(t);
      reddet(new Error("iptal"));
    });
  });

test("anahtar yoksa demo moduna geçer", async () => {
  const oner = onerOlustur({ anahtar: null, istemci: async () => assert.fail("çağrılmamalı") });
  const y = await oner(GIRDI);
  assert.equal(y.mod, "demo");
  assert.equal(y.bilgi.tur, "cevrimdisi");
});

test("istemci hata fırlatırsa demo moduna geçer (örnek arkadaşta öneriler gelir)", async () => {
  const d = ORNEKLER[0];
  const oner = onerOlustur({ anahtar: "sahte", istemci: async () => { throw new Error("ağ yok"); } });
  const y = await oner({ ad: d.ad, anlatim: d.anlatim, butce: d.butce });
  assert.equal(y.mod, "demo");
  assert.equal(y.oneriler.length, 3);
});

test("ilk çağrı süreyi aşarsa demo moduna geçer", async () => {
  const oner = onerOlustur({
    anahtar: "sahte",
    ilkSure: 50,
    istemci: async (_g, { sinyal }) => (await bekle(1000, sinyal), { oneriler: IYI, kart: KART }),
  });
  const basla = Date.now();
  const y = await oner(GIRDI);
  assert.equal(y.mod, "demo");
  assert.ok(Date.now() - basla < 500);
});

test("geçerli yanıt canlı modda denetlenmiş olarak döner", async () => {
  const oner = onerOlustur({ anahtar: "sahte", istemci: async () => ({ oneriler: IYI, kart: KART }) });
  const y = await oner(GIRDI);
  assert.equal(y.mod, "canli");
  assert.equal(y.oneriler.length, 3);
  assert.deepEqual(y.oneriler.map((o) => o.kart.mesaj), ["Kahve kartı", "Matara kartı", "Zil kartı"]);
  assert.equal(y.kart, undefined);
  assert.equal(y.bilgi, null);
});

test("ilk yanıtta 2 geçerli öneri varsa ikinci çağrıyla 3'e tamamlanır", async () => {
  const cagrilar = [];
  const oner = onerOlustur({
    anahtar: "sahte",
    istemci: async (_g, secenek) => {
      cagrilar.push(secenek);
      if (cagrilar.length === 1)
        return { oneriler: [IYI[0], IYI[1], oneri("Uydurma", "hiç söylenmemiş bir şey")], kart: KART };
      return { oneriler: [IYI[2]], kart: KART };
    },
  });
  const y = await oner(GIRDI);
  assert.equal(cagrilar.length, 2);
  assert.equal(cagrilar[1].eksik, 1);
  assert.match(cagrilar[1].ret, /birebir/);
  assert.deepEqual(y.oneriler.map((o) => o.ad), ["Kahve", "Matara", "Zil"]);
});

test("ikinci çağrı süreyi aşarsa elde olan 2 öneriyle canlı döner", async () => {
  let n = 0;
  const oner = onerOlustur({
    anahtar: "sahte",
    toplamSure: 150,
    ikinciMin: 0,
    istemci: async (_g, { sinyal }) => {
      if (++n === 1) return { oneriler: [IYI[0], IYI[1]], kart: KART };
      await bekle(2000, sinyal);
      return { oneriler: [IYI[2]], kart: KART };
    },
  });
  const y = await oner(GIRDI);
  assert.equal(y.mod, "canli");
  assert.equal(y.oneriler.length, 2);
});

test("ikinci çağrı aynı öneriyi tekrar verirse kopya eklenmez", async () => {
  let n = 0;
  const oner = onerOlustur({
    anahtar: "sahte",
    istemci: async () => (++n === 1 ? { oneriler: [IYI[0]], kart: KART } : { oneriler: [IYI[0], IYI[1]], kart: KART }),
  });
  const y = await oner(GIRDI);
  assert.deepEqual(y.oneriler.map((o) => o.ad), ["Kahve", "Matara"]);
});

test("bozuk yanıt çökme yaratmaz", async () => {
  const oner = onerOlustur({ anahtar: "sahte", istemci: async () => ({ oneriler: "bozuk", kart: 5 }) });
  const y = await oner(GIRDI);
  assert.equal(y.mod, "canli");
  assert.deepEqual(y.oneriler, []);
  assert.equal(y.bilgi.tur, "dayanak");
});

test("kalan süre ikinci çağrı için yetersizse ikinci çağrı yapılmaz", async () => {
  let n = 0;
  const oner = onerOlustur({
    anahtar: "sahte",
    toplamSure: 5000,
    ikinciMin: 6000,
    istemci: async () => (n++, { oneriler: [IYI[0]], kart: KART }),
  });
  const y = await oner(GIRDI);
  assert.equal(n, 1);
  assert.equal(y.oneriler.length, 1);
});

test("ikinci çağrıya kabul edilen önerilerin adları iletilir", async () => {
  const cagrilar = [];
  const oner = onerOlustur({
    anahtar: "sahte",
    istemci: async (_g, s) => (cagrilar.push(s), { oneriler: [IYI[0], IYI[1]], kart: KART }),
  });
  await oner(GIRDI);
  assert.deepEqual(cagrilar[1].kabul, ["Kahve", "Matara"]);
});

test("varsayılan süreler: toplam 19 sn, ikinci çağrı için en az 6 sn", () => {
  assert.deepEqual(onerOlustur.VARSAYILAN, { ilkSure: 18_500, toplamSure: 19_000, ikinciMin: 6_000 });
});
