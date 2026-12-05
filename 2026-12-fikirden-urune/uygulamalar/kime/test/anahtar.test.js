import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { anahtarBul } from "../lib/anahtar.js";

const klasor = mkdtempSync(path.join(tmpdir(), "kime-anahtar-"));
const yaz = (ad, icerik) => {
  const yol = path.join(klasor, ad);
  writeFileSync(yol, icerik);
  return yol;
};

test("anahtarBul: yerel dosya ortak dosyadan önce gelir", () => {
  const yerel = yaz("yerel.env", "ANTHROPIC_API_KEY=yerel-sahte\n");
  const ortak = yaz("ortak.env", "ANTHROPIC_API_KEY=ortak-sahte\n");
  assert.equal(anahtarBul({ yerel, ortak }), "yerel-sahte");
});

test("anahtarBul: yerel yoksa ortak dosyayı okur, tırnak ve boşlukları temizler", () => {
  const ortak = yaz("ortak2.env", '# yorum\r\nBASKA=1\r\n ANTHROPIC_API_KEY = "ortak-sahte" \r\n');
  assert.equal(anahtarBul({ yerel: path.join(klasor, "yok.env"), ortak }), "ortak-sahte");
});

test("anahtarBul: yerel dosyada değişken yoksa ortak dosyaya geçer", () => {
  const yerel = yaz("bos.env", "BASKA=1\n");
  const ortak = yaz("ortak3.env", "ANTHROPIC_API_KEY=ortak-sahte\n");
  assert.equal(anahtarBul({ yerel, ortak }), "ortak-sahte");
});

test("anahtarBul: iki dosya da yoksa null döner", () => {
  assert.equal(anahtarBul({ yerel: path.join(klasor, "a.env"), ortak: path.join(klasor, "b.env") }), null);
});
