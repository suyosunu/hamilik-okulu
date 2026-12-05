import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

const SRC = resolve(__dirname, '..', '..');
const SUNUM = resolve(__dirname);

function dosyalar(dir: string): string[] {
  const out: string[] = [];
  for (const ad of readdirSync(dir)) {
    const yol = join(dir, ad);
    if (statSync(yol).isDirectory()) out.push(...dosyalar(yol));
    else if (/\.(ts|tsx)$/.test(ad)) out.push(yol);
  }
  return out;
}

// Bir kaynak metindeki tüm import belirteçlerini (static from, çıplak import, dinamik import) bulur.
export function importBelirtecleri(kaynak: string): string[] {
  const kaliplar = [/\bfrom\s*['"]([^'"]+)['"]/g, /\bimport\s*['"]([^'"]+)['"]/g, /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g];
  return kaliplar.flatMap((k) => [...kaynak.matchAll(k)].map((m) => m[1]));
}

const yasakBelirtec = /\.\.\/(dj|core|midi|remote)\b/;
const yasakImportVar = (kaynak: string) => importBelirtecleri(kaynak).some((b) => yasakBelirtec.test(b));

describe('yasak import eşleyicisi', () => {
  it('static, çıplak ve dinamik import biçimlerini yakalar', () => {
    expect(yasakImportVar("import { x } from '../dj/x';")).toBe(true);
    expect(yasakImportVar("import { y } from '../../core';")).toBe(true);
    expect(yasakImportVar("import '../dj/x.css';")).toBe(true);
    expect(yasakImportVar("const m = await import('../../midi/y');")).toBe(true);
    expect(yasakImportVar("import { z } from '../../remote';")).toBe(true);
  });

  it('izinli importları yakalamaz', () => {
    expect(yasakImportVar("import { a } from './icerik';")).toBe(false);
    expect(yasakImportVar("import { b } from '../icerik';")).toBe(false);
    expect(yasakImportVar("import { useState } from 'react';")).toBe(false);
  });
});

describe('sunum bağımsızlığı', () => {
  it('sunum DJ aracından, core, midi ve remote kodundan import etmez', () => {
    // bu test dosyası kuralları metin olarak içerdiği için dışarıda bırakılır
    const sunumDosyalari = dosyalar(SUNUM).filter((f) => !f.endsWith('bagimsizlik.test.ts'));
    expect(sunumDosyalari.length).toBeGreaterThan(0);
    for (const f of sunumDosyalari) {
      expect(yasakImportVar(readFileSync(f, 'utf8')), `${f} yasak import içeriyor`).toBe(false);
    }
  });

  it('sunum dışındaki hiçbir dosya apps/sunum import etmez', () => {
    const digerleri = dosyalar(SRC).filter((f) => !f.startsWith(SUNUM + sep));
    expect(digerleri.length).toBeGreaterThan(0);
    for (const f of digerleri) {
      const metin = readFileSync(f, 'utf8');
      expect(/apps\/sunum|from\s+['"][^'"]*\/sunum\//.test(metin), `${f} sunumu import ediyor`).toBe(false);
    }
  });
});
