import { test } from "node:test";
import assert from "node:assert/strict";
import { denetle, eksikleriBul } from "../src/denetim.js";
import { ORNEK_CV, ORNEK_ILANLAR, demoSonucu } from "../src/ornekler.js";

const CV = `ALİ YILMAZ
Kuzeykent Üniversitesi, Endüstri Mühendisliği
Çınar Kafe, yarı zamanlı çalışan (2025)
- 150 kişilik etkinliğin kayıt masasını yönettim.
Beceriler: Excel, temel Python
Şehir: İSTANBUL`;

const ILAN = `Demirkaya Lojistik - Depo Stajyeri
Excel ve SAP bilgisi aranıyor. Minitab tercih sebebidir.`;

const sonuc = (satirlar, onYazi = null) => ({
  cv: satirlar.map((metin) => ({ metin, degisti: false, neden: "" })),
  onYazi,
});

test("CV'de olmayan beceri (SAP) eklenirse ihlal", () => {
  const r = denetle(sonuc(["Beceriler: Excel, SAP, temel Python"]), CV, ILAN);
  assert.equal(r.gecti, false);
  assert.ok(r.yasakAdlar.includes("SAP"));
});

test("CV'de olmayan şirket eklenirse ihlal", () => {
  const r = denetle(sonuc(["- Stajımı Demirkaya Lojistik deposunda yaptım."]), CV, ILAN);
  assert.equal(r.gecti, false);
  assert.ok(r.yasakAdlar.some((a) => a.startsWith("Demirkaya")));
});

test("CV'de olmayan sayı eklenirse ihlal", () => {
  const r = denetle(sonuc(["- 300 kişilik etkinliğin kayıt masasını yönettim."]), CV, ILAN);
  assert.equal(r.gecti, false);
  assert.ok(r.yasakAdlar.includes("300"));
});

test("yalnızca yeniden ifade edilmiş CV geçer", () => {
  const r = denetle(
    sonuc([
      "ALİ YILMAZ",
      "Kuzeykent Üniversitesi, Endüstri Mühendisliği",
      "- 150 kişilik etkinlikte kayıt masasını ekip içinde yönettim ve Excel'de takip ettim.",
      "Çınar Kafe, yarı zamanlı çalışan (2025)",
    ]),
    CV,
    ILAN
  );
  assert.deepEqual(r.ihlaller, []);
  assert.equal(r.gecti, true);
});

test("satır ve cümle başındaki büyük harf uydurma sayılmaz", () => {
  const r = denetle(sonuc(["Yönettim ve düzenledim. Sonra raporladım: Kayıtlar tamam.", "- Organize ettim."]), CV, ILAN);
  assert.equal(r.gecti, true, r.ihlaller.join(", "));
});

test("bölüm başlıkları (ÖZET, KİŞİSEL ÖZET) uydurma sayılmaz", () => {
  const r = denetle(sonuc(["KİŞİSEL ÖZET", "ÖZET"]), CV, ILAN);
  assert.equal(r.gecti, true, r.ihlaller.join(", "));
});

test("Türkçe büyük/küçük harf eşleşir: İSTANBUL ve İstanbul", () => {
  const r = denetle(sonuc(["Şehir olarak İstanbul'da yaşıyorum."]), CV, ILAN);
  assert.equal(r.gecti, true, r.ihlaller.join(", "));
});

test("ön yazıda ilandaki şirket adı geçebilir", () => {
  const r = denetle(sonuc(["ALİ YILMAZ"], "Merhaba,\nBu yüzden Demirkaya Lojistik ekibine katılmak isterim."), CV, ILAN);
  assert.equal(r.gecti, true, r.ihlaller.join(", "));
});

test("ön yazıda CV'de olmayan beceri iddia edilemez, ilanda geçse bile", () => {
  const r = denetle(sonuc(["ALİ YILMAZ"], "Merhaba,\nDerslerimde SAP kullandım."), CV, ILAN);
  assert.equal(r.gecti, false);
  assert.ok(r.yasakAdlar.includes("SAP"));
});

test("ön yazıda ne CV'de ne ilanda olan ad ihlaldir", () => {
  const r = denetle(sonuc(["ALİ YILMAZ"], "Merhaba,\nGeçen yaz Karaçam Otomotiv'de çalıştım."), CV, ILAN);
  assert.equal(r.gecti, false);
});

test("eksikleriBul: ilanda olup CV'de olmayan becerileri bulur", () => {
  const adlar = eksikleriBul(CV, ILAN).map((e) => e.beceri);
  assert.deepEqual(adlar.sort(), ["Minitab", "SAP"]);
});

test("hazır demo sonuçlarının hepsi denetimden geçer", () => {
  for (const ornek of ORNEK_ILANLAR) {
    const r = denetle(demoSonucu(ornek, true), ORNEK_CV, ornek.metin);
    assert.equal(r.gecti, true, `${ornek.kimlik}: ${r.ihlaller.join(", ")}`);
  }
});
