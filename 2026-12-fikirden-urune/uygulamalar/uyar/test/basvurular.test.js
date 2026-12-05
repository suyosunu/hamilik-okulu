import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { basvuruDeposu, DURUMLAR } from "../src/basvurular.js";

const geciciDosya = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), "uyar-")), "alt", "basvurular.json");
const sonuc = (sirket, pozisyon = "Stajyer") => ({
  kaynak: "claude",
  sirket,
  pozisyon,
  cv: [{ metin: "ALİ YILMAZ", degisti: false, neden: "" }],
  onYazi: null,
});

test("dosya yoksa liste boştur", () => {
  assert.deepEqual(basvuruDeposu(geciciDosya()).listele(), []);
});

test("ekle: listeye 'Başvurdum' durumuyla girer ve dosyaya yazılır", () => {
  const dosya = geciciDosya();
  const depo = basvuruDeposu(dosya);
  const kayit = depo.ekle(sonuc("Demirkaya Lojistik"));
  assert.equal(kayit.durum, "Başvurdum");
  assert.equal(kayit.sirket, "Demirkaya Lojistik");
  assert.ok(kayit.id && kayit.tarih);
  assert.equal(basvuruDeposu(dosya).listele().length, 1);
});

test("en yeni başvuru listenin başındadır", () => {
  const depo = basvuruDeposu(geciciDosya());
  depo.ekle(sonuc("A Şirketi"));
  depo.ekle(sonuc("B Şirketi"));
  assert.deepEqual(depo.listele().map((b) => b.sirket), ["B Şirketi", "A Şirketi"]);
});

test("aynı gün aynı ilana tekrar uyarlanırsa yeni satır açılmaz, CV güncellenir, durum korunur", () => {
  const depo = basvuruDeposu(geciciDosya());
  const ilk = depo.ekle(sonuc("Ekinova Gıda", "Üretim Planlama Stajyeri"));
  depo.durumDegistir(ilk.id, "Görüşme");
  const ikinci = depo.ekle({ ...sonuc("Ekinova Gıda", "Üretim Planlama Stajyeri"), cv: [{ metin: "YENİ", degisti: true, neden: "x" }] });
  assert.equal(ikinci.id, ilk.id);
  assert.equal(depo.listele().length, 1);
  assert.equal(depo.listele()[0].durum, "Görüşme");
  assert.equal(depo.listele()[0].cv[0].metin, "YENİ");
});

test("durumDegistir: geçerli durumlar kabul, geçersiz durum ve bilinmeyen kimlik reddedilir", () => {
  const depo = basvuruDeposu(geciciDosya());
  const k = depo.ekle(sonuc("Mavikuş Perakende"));
  for (const d of DURUMLAR) assert.equal(depo.durumDegistir(k.id, d).durum, d);
  assert.equal(depo.durumDegistir(k.id, "Kabul edildi galiba"), null);
  assert.equal(depo.durumDegistir("yok", "Red"), null);
});

test("bozuk dosya uygulamayı çökertmez, boş liste döner", () => {
  const dosya = geciciDosya();
  fs.mkdirSync(path.dirname(dosya), { recursive: true });
  fs.writeFileSync(dosya, "{bozuk");
  assert.deepEqual(basvuruDeposu(dosya).listele(), []);
});
