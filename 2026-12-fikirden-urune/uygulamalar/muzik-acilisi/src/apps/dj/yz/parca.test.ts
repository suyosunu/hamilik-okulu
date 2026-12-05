import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as core from '@strudel/core';
import * as mini from '@strudel/mini';
import * as tonal from '@strudel/tonal';
import { transpiler } from '@strudel/transpiler';
import kitsFixture from '../../../core/drumKits.fixture.json';
import { BOLUM_ADLARI, parcaOrnekleri, YZ_PARCA } from './parca';
import { adimBaslangici, toplamSn } from './zaman';

// Kurulu @kabelsalat/web sürümü @strudel/core'un beklediği SalatRepl'i dışa vermiyor
// (@strudel/web kendi kopyasını paketliyor). Parça kabelsalat kullanmadığı için boş bir sahtesi yeter.
vi.mock('@kabelsalat/web', () => ({ SalatRepl: class {} }));

const IZINLI_SETLER = ['RolandTR909', 'RolandTR808', 'RolandTR707', 'LinnDrum', 'AkaiMPC60', 'OberheimDMX', 'EmuDrumulator'];
const SYNTHLER = ['sawtooth', 'square', 'triangle', 'sine', 'supersaw'];
const DAVUL = /\bs\("[^"]*\b(bd|sd|hh|oh|cp|rim|perc|lt|mt|ht|cr|rd|cb|sh|tb)\b/;
const kits = (kitsFixture as { kits: Record<string, string[]> }).kits;
const { adimlar } = YZ_PARCA;
/** Oryantal'in ilk adımı ("Hicaz fısıldar"); bir öncekiyle birlikte geçişi oluşturur */
const G = adimlar.findIndex((a) => a.bolum === 2);
/** Re minörle Hicaz'ın ortak perdeleri (Re, Sol, La, Si♭, Do) */
const ORTAK_PERDELER = [2, 7, 9, 10, 0];

/** Kodu `$:` / `_$:` ile başlayan bloklara böler (devam satırları bloğa dahil) */
function bloklar(kod: string): { sessiz: boolean; metin: string }[] {
  const out: { sessiz: boolean; metin: string }[] = [];
  for (const satir of kod.split('\n')) {
    const m = /^(_?)\$:/.exec(satir);
    if (m) out.push({ sessiz: m[1] === '_', metin: satir });
    else if (out.length && /^\s+\./.test(satir)) out[out.length - 1].metin += '\n' + satir;
  }
  return out;
}

describe('YZ_PARCA', () => {
  it('bölüm adları', () => {
    expect(BOLUM_ADLARI).toEqual({ 1: 'Giriş', 2: 'Oryantal', 3: 'Kapanış' });
  });

  it('tempo 105–110 BPM, toplam 110–130 sn', () => {
    expect(YZ_PARCA.bpm).toBeGreaterThanOrEqual(105);
    expect(YZ_PARCA.bpm).toBeLessThanOrEqual(110);
    expect(toplamSn(YZ_PARCA)).toBeGreaterThanOrEqual(110);
    expect(toplamSn(YZ_PARCA)).toBeLessThanOrEqual(130);
  });

  it('bölüm sırası azalmaz ve üç bölüm de var', () => {
    const b = adimlar.map((a) => a.bolum);
    for (let i = 1; i < b.length; i++) expect(b[i]).toBeGreaterThanOrEqual(b[i - 1]);
    expect(new Set(b)).toEqual(new Set([1, 2, 3]));
  });

  it('her adımın süresi pozitif tam sayı döngü', () => {
    for (const a of adimlar) {
      expect(Number.isInteger(a.dongu)).toBe(true);
      expect(a.dongu).toBeGreaterThan(0);
    }
  });

  it('her kod setcpm( ile başlar ve tempoyla uyumludur', () => {
    for (const a of adimlar) {
      expect(a.kod.startsWith('setcpm(')).toBe(true);
      expect(a.kod.startsWith(`setcpm(${YZ_PARCA.bpm / 4})`)).toBe(true);
    }
  });

  it('ardışık adımların kodu farklı', () => {
    for (let i = 1; i < adimlar.length; i++) expect(adimlar[i].kod).not.toBe(adimlar[i - 1].kod);
  });

  it('kod kutusuna sığar: satır ≤ 48 karakter, adım ≤ 14 satır', () => {
    for (const [i, a] of adimlar.entries()) {
      const satirlar = a.kod.split('\n');
      expect(satirlar.length, `adım ${i}`).toBeLessThanOrEqual(14);
      for (const s of satirlar) expect(s.length, `adım ${i}: ${s}`).toBeLessThanOrEqual(48);
    }
  });

  it('yalnızca izinli davul setleri', () => {
    for (const a of adimlar) {
      for (const m of a.kod.matchAll(/\.bank\(([^)]*)\)/g)) {
        expect(IZINLI_SETLER.map((s) => `"${s}"`)).toContain(m[1]);
      }
    }
  });

  it('Oryantal bölümde Hicaz (phrygian:dominant) var', () => {
    expect(adimlar.some((a) => a.bolum === 2 && a.kod.includes('phrygian:dominant'))).toBe(true);
    for (const a of adimlar.filter((x) => x.bolum === 2)) expect(a.kod).toContain('phrygian:dominant');
  });

  it("geçiş dışında her sesli adım 4'ün katı döngüde başlar (akor dizileri ve slow(8) hizalı)", () => {
    for (let i = 0; i < adimlar.length - 1; i++) {
      if (i === G - 1 || i === G) continue; // geçiş: 2 + 2 döngü
      expect(adimBaslangici(YZ_PARCA, i) % 4, `adım ${i}`).toBe(0);
    }
  });

  it('Giriş → Oryantal geçişi iki kısa adımdır (toplam 4 döngü)', () => {
    expect(adimlar[G - 1].bolum).toBe(1);
    expect(adimlar[G - 1].dongu).toBe(2);
    expect(adimlar[G].dongu).toBe(2);
  });

  it("Oryantal'in ilk adımında arpej yok, davul yalnızca rim/perc", () => {
    const kod = adimlar[G].kod;
    expect(kod).not.toContain('color("cyan")'); // arpej
    for (const b of bloklar(kod).filter((x) => !x.sessiz && /\.bank\(/.test(x.metin))) {
      const ritim = /\bs\("([^"]*)"\)/.exec(b.metin)![1];
      for (const ses of ritim.match(/[a-z]+/g) ?? []) expect(['rim', 'perc']).toContain(ses);
    }
  });

  it("tam grup Hicaz'a girerken arpejin filtresi yumuşak (≤ 1600 Hz, lpq ≤ 3)", () => {
    const arp = bloklar(adimlar[G + 1].kod).find((b) => b.metin.includes('color("cyan")'))!;
    expect(Number(/sine\.range\(\d+,(\d+)\)/.exec(arp.metin)![1])).toBeLessThanOrEqual(1600);
    expect(Number(/\.lpq\(([\d.]+)\)/.exec(arp.metin)![1])).toBeLessThanOrEqual(3);
  });

  it('son adımda çalan davul satırı yok', () => {
    const son = adimlar[adimlar.length - 1].kod;
    for (const b of bloklar(son).filter((x) => !x.sessiz)) {
      expect(b.metin).not.toMatch(/bank\(/);
      expect(b.metin).not.toMatch(DAVUL);
    }
  });

  it('melodik katmanlar Strudel piyano rulosunu çağırır', () => {
    for (const a of adimlar) expect(a.kod).toMatch(/\.pianoroll\(/);
  });
});

// Her adım Strudel'in kendi transpiler'ı ve çekirdeğiyle gerçekten değerlendirilir (ses yok).
// Piyano rulosu tarayıcı ister; burada yalnızca zincirde kalması için etkisiz bir sahtesi var.
describe('YZ_PARCA Strudel\'de', () => {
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

  it('"kapı aralanıyor": davul yok, yalnızca iki dizinin ortak perdeleri', async () => {
    const { pat, hata } = await degerlendir(adimlar[G - 1].kod);
    expect(hata).toBeUndefined();
    const haps = pat!.queryArc(0, 4).filter((h) => h.hasOnset());
    expect(haps.length).toBeGreaterThan(0);
    for (const h of haps) {
      expect(h.value.bank).toBeUndefined();
      const midi = typeof h.value.note === 'string' ? core.noteToMidi(h.value.note) : (h.value.note as number);
      expect(ORTAK_PERDELER).toContain(((midi % 12) + 12) % 12);
    }
  });

  it('önyükleme listesi parçanın çaldığı her davul örneğini içerir', async () => {
    const calinan = new Set<string>();
    for (const a of adimlar) {
      const { pat } = await degerlendir(a.kod);
      for (const h of pat!.queryArc(0, 4)) {
        if (h.value.bank !== undefined) calinan.add(`${h.value.bank as string}_${h.value.s as string}`);
      }
    }
    const liste = parcaOrnekleri(YZ_PARCA);
    expect(new Set(liste)).toEqual(calinan);
    expect(liste).toHaveLength(calinan.size); // tekrar yok
    for (const ad of ['RolandTR909_bd', 'RolandTR909_hh', 'RolandTR909_cp', 'RolandTR808_bd', 'RolandTR808_rim', 'RolandTR808_hh', 'RolandTR808_cp']) {
      expect(liste).toContain(ad);
    }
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
      expect(typeof v.s).toBe('string');
      if (v.bank !== undefined) {
        expect(IZINLI_SETLER).toContain(v.bank);
        expect(kits[v.bank as string]).toContain(v.s);
      } else {
        expect(SYNTHLER).toContain(v.s);
        const midi = typeof v.note === 'string' ? core.noteToMidi(v.note) : v.note;
        expect(typeof midi).toBe('number');
        expect(midi as number).toBeGreaterThanOrEqual(26); // D1'in altı yok
        expect(midi as number).toBeLessThanOrEqual(96);
      }
      if (v.gain !== undefined) expect(v.gain as number).toBeLessThanOrEqual(0.8);
    }
  });
});
