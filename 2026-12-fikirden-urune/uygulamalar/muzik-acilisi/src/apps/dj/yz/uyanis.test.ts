import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as core from '@strudel/core';
import * as mini from '@strudel/mini';
import * as tonal from '@strudel/tonal';
import { transpiler } from '@strudel/transpiler';
import kitsFixture from '../../../core/drumKits.fixture.json';
import { parcaOrnekleri } from './parca';
import { CALINACAK_PARCA } from './secim';
import { YZ_UYANIS } from './uyanis';
import { adimBaslangici, konum, toplamSn } from './zaman';

// parca.test.ts ile aynı gerekçe: kurulu @kabelsalat/web SalatRepl'i dışa vermiyor
vi.mock('@kabelsalat/web', () => ({ SalatRepl: class {} }));

const IZINLI_SETLER = ['RolandTR909', 'RolandTR808', 'RolandTR707', 'LinnDrum', 'AkaiMPC60', 'OberheimDMX', 'EmuDrumulator'];
const SYNTHLER = ['sawtooth', 'square', 'triangle', 'sine', 'supersaw'];
const kits = (kitsFixture as { kits: Record<string, string[]> }).kits;
const { adimlar } = YZ_UYANIS;
const etiket = (i: number) => adimlar[i].kod.split('\n')[0].split('// ')[1];

describe('YZ_UYANIS', () => {
  it('düğme bu parçayı çalar', () => {
    expect(CALINACAK_PARCA).toBe(YZ_UYANIS);
  });

  it('kendi bölüm adları ekranda görünür', () => {
    expect(YZ_UYANIS.bolumAdlari).toEqual({ 1: 'Sinyal', 2: 'Uyanış', 3: 'Veda' });
    expect(konum(YZ_UYANIS, 0).bolumAdi).toBe('Sinyal');
    expect(konum(YZ_UYANIS, 20).bolumAdi).toBe('Uyanış');
    expect(konum(YZ_UYANIS, 50).bolumAdi).toBe('Veda');
  });

  it('112 BPM, tam 120 sn, üç bölüm sırayla', () => {
    expect(YZ_UYANIS.bpm).toBe(112);
    expect(toplamSn(YZ_UYANIS)).toBeCloseTo(120, 5);
    const b = adimlar.map((a) => a.bolum);
    for (let i = 1; i < b.length; i++) expect(b[i]).toBeGreaterThanOrEqual(b[i - 1]);
    expect(new Set(b)).toEqual(new Set([1, 2, 3]));
  });

  it('her kod tempoyla başlar; ardışık adımların müziği farklı', () => {
    const govde = (k: string) => k.split('\n').slice(1).join('\n');
    for (const [i, a] of adimlar.entries()) {
      expect(a.kod.startsWith('setcpm(28) // ')).toBe(true);
      expect(Number.isInteger(a.dongu) && a.dongu > 0).toBe(true);
      if (i > 0) expect(govde(a.kod), `adım ${i}`).not.toBe(govde(adimlar[i - 1].kod));
    }
  });

  it('kod kutusuna sığar: satır ≤ 48 karakter, adım ≤ 14 satır', () => {
    for (const [i, a] of adimlar.entries()) {
      const satirlar = a.kod.split('\n');
      expect(satirlar.length, `adım ${i}`).toBeLessThanOrEqual(14);
      for (const s of satirlar) expect(s.length, `adım ${i}: ${s}`).toBeLessThanOrEqual(48);
    }
  });

  it("akorlu adımlar 4'ün katı döngüde başlar (yükseliş, son sinyal ve sessizlik hariç)", () => {
    const istisna = ['8 · yükseliş', '15 · son sinyal', '16 · sessizlik'];
    for (let i = 0; i < adimlar.length; i++) {
      if (istisna.includes(etiket(i))) continue;
      expect(adimBaslangici(YZ_UYANIS, i) % 4, etiket(i)).toBe(0);
    }
  });

  it('başı ve sonu aynı sinyal: makine sinyalle uyanır, sinyale döner', () => {
    expect(adimlar[0].kod).toContain('"0 ~ 0 0 ~ 0 ~ ~"');
    const donus = adimlar.findIndex((_, i) => etiket(i) === '14 · sinyale dönüş');
    expect(adimlar[donus].kod).toContain('"0 ~ 0 0 ~ 0 ~ ~"');
    expect(adimlar[donus].bolum).toBe(3);
  });
});

describe("YZ_UYANIS Strudel'de", () => {
  type Hap = { value: Record<string, unknown>; hasOnset(): boolean };
  type Pat = { queryArc(a: number, b: number): Hap[] };
  let degerlendir: (kod: string) => Promise<{ pat: Pat | undefined; hata: Error | undefined }>;

  beforeAll(async () => {
    (core.Pattern.prototype as unknown as { pianoroll: () => unknown }).pianoroll = function () {
      return this;
    };
    await core.evalScope(core, mini, tonal);
    let hata: Error | undefined;
    const r = core.repl({
      defaultOutput: async () => {},
      getTime: () => 0,
      transpiler,
      onEvalError: (e: Error) => { hata = e; },
    });
    degerlendir = async (kod) => {
      hata = undefined;
      const pat = (await r.evaluate(kod, false)) as Pat | undefined;
      return { pat, hata };
    };
  });

  it('önyükleme listesi parçanın çaldığı her davul örneğini içerir', async () => {
    const calinan = new Set<string>();
    for (const a of adimlar) {
      const { pat } = await degerlendir(a.kod);
      for (const h of pat!.queryArc(0, 4)) {
        if (h.value.bank !== undefined) calinan.add(`${h.value.bank as string}_${h.value.s as string}`);
      }
    }
    expect(new Set(parcaOrnekleri(YZ_UYANIS))).toEqual(calinan);
  });

  it.each(adimlar.map((a, i) => [i, a] as const))('adım %i hatasız değerlendirilir ve makul ses üretir', async (i, a) => {
    const { pat, hata } = await degerlendir(a.kod);
    expect(hata).toBeUndefined();
    expect(pat).toBeDefined();
    const haps = pat!.queryArc(0, 4).filter((h) => h.hasOnset());
    if (i === adimlar.length - 1) {
      expect(haps).toHaveLength(0); // son adım sessizlik
      return;
    }
    expect(haps.length).toBeGreaterThan(0);
    for (const h of haps) {
      const v = h.value;
      if (v.bank !== undefined) {
        expect(IZINLI_SETLER).toContain(v.bank);
        expect(kits[v.bank as string]).toContain(v.s);
      } else {
        expect(SYNTHLER).toContain(v.s);
        const midi = typeof v.note === 'string' ? core.noteToMidi(v.note) : v.note;
        expect(typeof midi).toBe('number');
        expect(midi as number).toBeGreaterThanOrEqual(26);
        expect(midi as number).toBeLessThanOrEqual(96);
      }
      if (typeof v.gain === 'number') expect(v.gain).toBeLessThanOrEqual(0.8);
    }
  });
});
