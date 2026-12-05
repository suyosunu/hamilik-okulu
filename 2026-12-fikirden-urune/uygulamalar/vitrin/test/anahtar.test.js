import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { anahtarOku } from "../lib/anahtar.js";

function geciciKlasor() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "vitrin-anahtar-"));
}

test("yerel .env.local ortak dosyadan önce gelir", () => {
  const k = geciciKlasor();
  fs.writeFileSync(path.join(k, ".env.local"), 'ANTHROPIC_API_KEY="yerel-deneme"\n');
  const ortak = path.join(k, "ortak.env");
  fs.writeFileSync(ortak, "ANTHROPIC_API_KEY=ortak-deneme\n");
  assert.equal(anahtarOku(k, ortak), "yerel-deneme");
});

test("yerel dosya yoksa ortak dosya okunur", () => {
  const k = geciciKlasor();
  const ortak = path.join(k, "ortak.env");
  fs.writeFileSync(ortak, "# yorum\r\nBASKA=1\r\nANTHROPIC_API_KEY = ortak-deneme\r\n");
  assert.equal(anahtarOku(k, ortak), "ortak-deneme");
});

test("yerel dosyada anahtar yoksa ortak dosyaya geçilir", () => {
  const k = geciciKlasor();
  fs.writeFileSync(path.join(k, ".env.local"), "BASKA=1\n");
  const ortak = path.join(k, "ortak.env");
  fs.writeFileSync(ortak, "ANTHROPIC_API_KEY=ortak-deneme\n");
  assert.equal(anahtarOku(k, ortak), "ortak-deneme");
});

test("iki dosya da yoksa null döner", () => {
  const k = geciciKlasor();
  assert.equal(anahtarOku(k, path.join(k, "yok.env")), null);
});
