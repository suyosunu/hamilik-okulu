import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { anahtarOku } from "../src/anahtar.js";

const gecici = () => mkdtempSync(join(tmpdir(), "persona-"));

test("önce klasördeki .env.local okunur", () => {
  const k = gecici();
  writeFileSync(join(k, ".env.local"), "ANTHROPIC_API_KEY=yerel-deneme\n");
  const ortak = join(gecici(), "anahtar.env");
  writeFileSync(ortak, "ANTHROPIC_API_KEY=ortak-deneme\n");
  assert.equal(anahtarOku(k, ortak), "yerel-deneme");
});

test(".env.local yoksa ortak dosya okunur, tırnak ve boşluk temizlenir", () => {
  const ortak = join(gecici(), "anahtar.env");
  writeFileSync(ortak, "# yorum\r\nBASKA=1\r\nANTHROPIC_API_KEY = \"ortak-deneme\" \r\n");
  assert.equal(anahtarOku(gecici(), ortak), "ortak-deneme");
});

test("ikisi de yoksa ya da değer boşsa null döner", () => {
  assert.equal(anahtarOku(gecici(), join(gecici(), "yok.env")), null);
  const ortak = join(gecici(), "anahtar.env");
  writeFileSync(ortak, "ANTHROPIC_API_KEY=\n");
  assert.equal(anahtarOku(gecici(), ortak), null);
});

test("PERSONA_DEMO=1 iken anahtar olsa bile kullanılmaz (zorunlu demo modu)", async () => {
  const { etkinAnahtar } = await import("../src/anahtar.js");
  const k = gecici();
  writeFileSync(join(k, ".env.local"), "ANTHROPIC_API_KEY=yerel-deneme\n");
  assert.equal(etkinAnahtar(k, { PERSONA_DEMO: "1" }), null);
  assert.equal(etkinAnahtar(k, {}), "yerel-deneme");
});
