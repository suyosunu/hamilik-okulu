import { test } from "node:test";
import assert from "node:assert/strict";
import { wordOlustur, dosyaAdi } from "../src/word.js";
import { ORNEK_ILANLAR, demoSonucu } from "../src/ornekler.js";

const metinIcerigi = (buf) => buf.toString("latin1");

test("Word dosyası üretilir: zip (PK) imzası ve boş olmayan içerik", async () => {
  const buf = await wordOlustur(demoSonucu(ORNEK_ILANLAR[0], false));
  assert.ok(Buffer.isBuffer(buf));
  assert.equal(buf.subarray(0, 2).toString(), "PK");
  assert.ok(buf.length > 3000);
});

test("ön yazı varsa dosya daha büyük olur (ikinci bölüm)", async () => {
  const yalniz = await wordOlustur(demoSonucu(ORNEK_ILANLAR[0], false));
  const onYazili = await wordOlustur(demoSonucu(ORNEK_ILANLAR[0], true));
  assert.ok(onYazili.length > yalniz.length);
  assert.ok(metinIcerigi(onYazili).includes("word/document.xml"));
});

test("dosya adı şirketten üretilir, geçersiz karakterler atılır", () => {
  assert.equal(dosyaAdi({ sirket: "Demirkaya Lojistik" }), "CV - Demirkaya Lojistik.docx");
  assert.equal(dosyaAdi({ sirket: 'A/B:C*"' }), "CV - ABC.docx");
  assert.equal(dosyaAdi({ sirket: "" }), "CV - uyarlanmis.docx");
});
