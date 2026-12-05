import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize, dayanakGecerli, butceUygun, denetle, bilgiOlustur } from "../lib/kural.js";
import { ORNEKLER } from "../lib/ornekler.js";
import { demoYanit } from "../lib/demo.js";

const ANLATIM = "Deniz her sabah kahvesini kendi demliyor. İSTANBUL'DA YAŞIYOR ve kedisi var.";

test("normalize: Türkçe küçük harf, tırnaksız, tek boşluk", () => {
  assert.equal(normalize("  “İstanbul”   ve\nIşık "), "istanbul ve ışık");
});

test("dayanak: metinde birebir geçen 3+ kelimelik alıntı geçerli", () => {
  assert.equal(dayanakGecerli("her sabah kahvesini", ANLATIM), true);
});

test("dayanak: metinde geçmeyen (uydurma) alıntı geçersiz", () => {
  assert.equal(dayanakGecerli("her akşam çay içiyor", ANLATIM), false);
});

test("dayanak: 2 kelimelik alıntı geçersiz", () => {
  assert.equal(dayanakGecerli("kedisi var", ANLATIM), false);
});

test("dayanak: akıllı tırnak ve büyük harf reddedilme nedeni değil", () => {
  assert.equal(dayanakGecerli("“Her Sabah Kahvesini”", ANLATIM), true);
});

test("dayanak: Türkçe İ/ı büyük-küçük harf eşleşir", () => {
  assert.equal(dayanakGecerli("istanbul'da yaşıyor ve", ANLATIM), true);
});

test("dayanak: satır sonu içeren alıntı eşleşir", () => {
  assert.equal(dayanakGecerli("her sabah\nkahvesini kendi", ANLATIM), true);
});

test("dayanak: boş ya da metin olmayan değer geçersiz", () => {
  assert.equal(dayanakGecerli(undefined, ANLATIM), false);
  assert.equal(dayanakGecerli("", ANLATIM), false);
});

test("bütçe: üst sınır bütçeyi aşarsa uygun değil", () => {
  assert.equal(butceUygun({ fiyatMin: 300, fiyatMax: 450 }, 400), false);
  assert.equal(butceUygun({ fiyatMin: 300, fiyatMax: 400 }, 400), true);
});

test("bütçe: sayı olmayan ya da ters fiyat uygun değil", () => {
  assert.equal(butceUygun({ fiyatMin: "100", fiyatMax: 200 }, 400), false);
  assert.equal(butceUygun({ fiyatMin: 300, fiyatMax: 200 }, 400), false);
});

const oneri = (ek) => ({
  ad: "Hediye",
  neden: "Çünkü",
  dayanak: "her sabah kahvesini",
  fiyatMin: 100,
  fiyatMax: 200,
  nereden: "dukkan",
  kart: { motif: "kahve", mesaj: "Nice sabahlara!" },
  ...ek,
});

test("denetle: uydurma dayanaklı, bütçeyi aşan ve geçersiz 'nereden' olanı eler", () => {
  const sonuc = denetle(
    {
      oneriler: [
        oneri({ ad: "iyi" }),
        oneri({ ad: "uydurma", dayanak: "hiç söylenmemiş bir şey" }),
        oneri({ ad: "pahalı", fiyatMax: 5000 }),
        oneri({ ad: "yurt dışı", nereden: "yurtdisi" }),
      ],
      kart: { motif: "kahve", mesaj: "İyi ki doğdun", dayanak: "her sabah kahvesini" },
    },
    { anlatim: ANLATIM, butce: 400 },
  );
  assert.deepEqual(sonuc.oneriler.map((o) => o.ad), ["iyi"]);
  assert.deepEqual(sonuc.reddedilen, { dayanak: 1, butce: 1 });
});

test("denetle: 5 geçerli öneriden ilk 3'ünü alır", () => {
  const ham = { oneriler: [1, 2, 3, 4, 5].map((i) => oneri({ ad: `h${i}` })), kart: {} };
  assert.deepEqual(denetle(ham, { anlatim: ANLATIM, butce: 400 }).oneriler.map((o) => o.ad), ["h1", "h2", "h3"]);
});

test("denetle: her öneri kendi kartını taşır", () => {
  const s = denetle(
    {
      oneriler: [
        oneri({ ad: "a", kart: { motif: "kitap", mesaj: "Birinci kart" } }),
        oneri({ ad: "b", kart: { motif: "muzik", mesaj: "İkinci kart" } }),
      ],
    },
    { anlatim: ANLATIM, butce: 400 },
  );
  assert.deepEqual(s.oneriler.map((o) => o.kart), [
    { motif: "kitap", mesaj: "Birinci kart" },
    { motif: "muzik", mesaj: "İkinci kart" },
  ]);
});

test("denetle: geçersiz motif 'kahve' olur, 200 karakteri aşan mesaj null olur", () => {
  const s = denetle({ oneriler: [oneri({ kart: { motif: "uzay", mesaj: "x".repeat(201) } })] }, { anlatim: ANLATIM, butce: 400 });
  assert.deepEqual(s.oneriler[0].kart, { motif: "kahve", mesaj: null });
});

test("denetle: kartı eksik ya da bozuk öneri yine gösterilir, kartı boş kalır", () => {
  const s = denetle({ oneriler: [oneri({ kart: undefined }), oneri({ ad: "iki", kart: "bozuk" })] }, { anlatim: ANLATIM, butce: 400 });
  assert.equal(s.oneriler.length, 2);
  assert.deepEqual(s.oneriler[0].kart, { motif: "kahve", mesaj: null });
});

test("denetle: bozuk yanıt (oneriler dizi değil) çökmeden boş döner", () => {
  const s = denetle({ oneriler: "bozuk" }, { anlatim: ANLATIM, butce: 400 });
  assert.deepEqual(s.oneriler, []);
});

test("bilgiOlustur: öneri varsa null, yoksa ret nedenine göre mesaj", () => {
  assert.equal(bilgiOlustur({ dayanak: 2, butce: 0 }, 1), null);
  assert.equal(bilgiOlustur({ dayanak: 2, butce: 1 }, 0).tur, "dayanak");
  assert.equal(bilgiOlustur({ dayanak: 1, butce: 3 }, 0).tur, "butce");
});

for (const o of ORNEKLER) {
  test(`hazır örnek ${o.ad}: kendi bütçesiyle 3 öneri, her birinin kartı dolu`, () => {
    const y = demoYanit({ ad: o.ad, anlatim: o.anlatim, butce: o.butce });
    assert.equal(y.oneriler.length, 3);
    for (const x of y.oneriler) assert.ok(x.kart.mesaj, `${x.ad} kartı boş`);
  });

  test(`hazır örnek ${o.ad}: her öneri kartı farklı, hediyenin adını söylemez`, () => {
    const mesajlar = o.oneriler.map((x) => x.kart.mesaj);
    assert.equal(new Set(mesajlar).size, mesajlar.length);
    for (const x of o.oneriler)
      assert.ok(!x.kart.mesaj.toLocaleLowerCase("tr").includes(x.ad.toLocaleLowerCase("tr")), `${x.ad} adı kartta geçiyor`);
  });
}

test("Deniz örneği: bütçe 200 ₺ iken en az 1 öneri kalır, hepsi ≤ 200", () => {
  const d = ORNEKLER.find((o) => o.id === "deniz");
  const y = demoYanit({ ad: "Deniz", anlatim: d.anlatim, butce: 200 });
  assert.ok(y.oneriler.length >= 1);
  assert.ok(y.oneriler.every((x) => x.fiyatMax <= 200));
});

test("Deniz örneği: bütçe 50 ₺ iken öneri kalmaz, bütçe mesajı çıkar", () => {
  const d = ORNEKLER.find((o) => o.id === "deniz");
  const y = demoYanit({ ad: "Deniz", anlatim: d.anlatim, butce: 50 });
  assert.deepEqual(y.oneriler, []);
  assert.equal(y.bilgi.tur, "butce");
});

test("dayanak: kelime ortasından kesilmiş parça geçersiz", () => {
  assert.equal(dayanakGecerli("abah kahvesini kendi", ANLATIM), false);
});

test("dayanak: „…“ gibi başka tırnaklar ve NFD yazımı reddedilme nedeni değil", () => {
  assert.equal(dayanakGecerli("„Her Sabah Kahvesini“", ANLATIM), true);
  const nfd = "Ece her gün Cafe\u0301 Lale'ye uğrar ve çay içer.";
  assert.equal(dayanakGecerli("Café Lale'ye uğrar", nfd), true);
});

test("dayanak: eğik çizgiyle ayrılmış kelimeler ayrı sayılır", () => {
  assert.equal(dayanakGecerli("kitaplar onu mutlu ediyor", "Plaklar/kitaplar onu mutlu ediyor."), true);
});

test("dayanak: sembol (&, +, /) kelime sayılmaz, 3 kelime sınırı delinemez", () => {
  const metin = "Can kahve & çay sever.";
  assert.equal(dayanakGecerli("kahve & çay", metin), false);
});
