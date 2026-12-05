import { test } from "node:test";
import assert from "node:assert/strict";
import { denetle } from "../lib/kural.js";
import { sablonMetin } from "../lib/sablon.js";

const girdi = [
  { ad: "Sütlaç", fiyat: "90" },
  { ad: "San Sebastian", fiyat: "160" },
  { ad: "Türk kahvesi", fiyat: "60" },
];

const temiz = {
  gonderi: "Sabahın ilk sütlaçları hazır, San Sebastian da vitrinde. Türk kahvenizi içmeye bekleriz.",
  hikaye: "Sütlaç hazır!",
  etiketler: ["#peraköşekafe", "#kafe"],
  urunler: ["Sütlaç", "San Sebastian", "Türk kahvesi"],
};

const metin = (degisiklik) => ({ ...temiz, ...degisiklik });

test("temiz metin kabul edilir", () => {
  const s = denetle(temiz, girdi, "kafe");
  assert.deepEqual(s.sorunlar, []);
  assert.equal(s.gecti, true);
});

test("uydurma fiyat reddedilir", () => {
  const s = denetle(metin({ gonderi: "Sütlaç sadece 50 TL!" }), girdi, "kafe");
  assert.equal(s.gecti, false);
});

test("girdideki fiyat bile olsa yapay zekâ metninde rakam reddedilir", () => {
  const s = denetle(metin({ hikaye: "Sütlaç 160 TL" }), girdi, "kafe");
  assert.equal(s.gecti, false);
});

test("yüzde işareti reddedilir", () => {
  const s = denetle(metin({ etiketler: ["#yüzdeyüz", "%fırsat"] }), girdi, "kafe");
  assert.equal(s.gecti, false);
});

test("uydurma indirim reddedilir", () => {
  const s = denetle(metin({ gonderi: "Bugüne özel indirim var, kaçırmayın!" }), girdi, "kafe");
  assert.equal(s.gecti, false);
});

test("büyük harfle yazılmış kampanya sözcüğü de reddedilir", () => {
  const s = denetle(metin({ hikaye: "İKRAM bizden!" }), girdi, "kafe");
  assert.equal(s.gecti, false);
});

test("kampanya sözcüğü girdideki ürün adında geçiyorsa serbesttir", () => {
  const g = [...girdi, { ad: "Hediye kutusu kurabiye", fiyat: "200" }];
  const s = denetle(metin({ gonderi: "Hediye kutusu kurabiye de vitrinde.", urunler: [] }), g, "kafe");
  assert.deepEqual(s.sorunlar, []);
});

test("menüde olmayan sözlük ürünü reddedilir", () => {
  const s = denetle(metin({ gonderi: "Taze simitlerimiz de hazır." }), girdi, "kafe");
  assert.equal(s.gecti, false);
  assert.match(s.sorunlar.join(" "), /simit/);
});

test("başka türün sözlüğündeki ürün de yakalanır", () => {
  const s = denetle(metin({ gonderi: "Yanında ayran da var." }), girdi, "kafe");
  assert.equal(s.gecti, false);
});

test("etiketteki uydurma ürün reddedilir", () => {
  const s = denetle(metin({ etiketler: ["#peraköşekafe", "#börek"] }), girdi, "kafe");
  assert.equal(s.gecti, false);
});

test("yapay zekânın ürün listesinde girdide olmayan ürün reddedilir", () => {
  const s = denetle(metin({ urunler: ["Sütlaç", "Kestaneli pasta"] }), girdi, "kafe");
  assert.equal(s.gecti, false);
});

test("Türkçe ekli ürün adları yanlışlıkla reddedilmez", () => {
  const s = denetle(
    metin({ gonderi: "Sütlacımız ve San Sebastian'ı denediniz mi? Türk kahvemiz de hazır." }),
    girdi,
    "kafe",
  );
  assert.deepEqual(s.sorunlar, []);
});

test("girdide geçen ürün sözcüğü metinde serbesttir", () => {
  const s = denetle(
    metin({ gonderi: "Kahvenizi alın, sütlacınızı yiyin.", urunler: ["Türk kahvesi"] }),
    girdi,
    "kafe",
  );
  assert.deepEqual(s.sorunlar, []);
});

test("adında rakam olan ürün metinde geçebilir", () => {
  const g = [{ ad: "3 peynirli tost", fiyat: "120" }];
  const s = denetle({ gonderi: "3 peynirli tost hazır!", hikaye: "Tost zamanı", etiketler: [], urunler: ["3 peynirli tost"] }, g, "bufe");
  assert.deepEqual(s.sorunlar, []);
});

for (const uydurma of [
  "Sütlacımız bugün sadece elli lira",
  "Yüzde yirmi daha hesaplı",
  "Türk kahvesi alana ikincisi bizden!",
  "İkinci sütlaç yarım fiyatına",
  "Bugüne özel sütlaç fiyatı!",
  "Sütlaç doksan TL",
]) {
  test(`rakamsız uydurma fiyat ya da teklif reddedilir: "${uydurma}"`, () => {
    const s = denetle(metin({ gonderi: uydurma }), girdi, "kafe");
    assert.equal(s.gecti, false);
  });
}

test("sayı sözcüğü girdideki ürün adında geçiyorsa serbesttir", () => {
  const g = [{ ad: "Yarım ekmek döner", fiyat: "150" }];
  const s = denetle({ gonderi: "Yarım ekmek döner hazır.", hikaye: "Döner hazır", etiketler: [], urunler: [] }, g, "bufe");
  assert.deepEqual(s.sorunlar, []);
});

test("sıradan sözcükler ürün sanılmaz", () => {
  const s = denetle(
    metin({ gonderi: "Kremalı sütlacımız pastanemizde, kapıyı açmadan kokusu geliyor." }),
    girdi,
    "kafe",
  );
  assert.deepEqual(s.sorunlar, []);
});

test("kısa ürün adı ekli biçimiyle de yakalanır", () => {
  const s = denetle(metin({ gonderi: "Çayımız da demlendi." }), girdi, "kafe");
  assert.equal(s.gecti, false);
});

test("dükkân adındaki ürün sözcüğü ve rakam metinde serbesttir", () => {
  const s = denetle(
    metin({ gonderi: "Kahve Durağı 34 olarak sütlaçla bekliyoruz.", etiketler: ["#kahvedurağı34"], urunler: ["Sütlaç"] }),
    girdi.filter((u) => u.ad !== "Türk kahvesi"),
    "kafe",
    "Kahve Durağı 34",
  );
  assert.deepEqual(s.sorunlar, []);
});

test("şablon metinler her türde kuraldan geçer", () => {
  for (const tur of ["kafe", "firin", "bufe"]) {
    for (let gun = 0; gun < 5; gun++) {
      const m = sablonMetin({ ad: "Pera Köşe Kafe", tur }, girdi, gun);
      const s = denetle(m, girdi, tur);
      assert.deepEqual(s.sorunlar, [], `${tur}/${gun}: ${m.gonderi}`);
    }
  }
});
