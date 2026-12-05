// "Uyanış": Claude'un hiçbir yönlendirme olmadan, kendi fikriyle yazdığı ikinci parça.
//
// Fikir: Duyguları olmayan bir zekâ müzik yaparsa ne olur? Parça buna cevap vermeye çalışır.
// Bir makine tek bir sinyal olarak uyanır (sinüs "bip"leri, ikili sayı gibi bir ritim), veriyi
// düzene sokar (mekanik bir arpej, saat gibi tıkırdayan hi-hat), sonra ritmi oturtur (düz bir
// kick ve vuruş arası hi-hat). Ortada bir duygu belirir: akorlar, sonra bir ezgi, bir nefes, bir yükseliş ve
// uyanış. Sonunda her şey çözülür; geriye yine o tek sinyal kalır, ama artık yankılı: hatırlıyor.
//
// Ton: La minör. Akorlar dört döngüde bir döner: Lam – Fa – Do – Sol (`akor = "<0 5 2 6>"`,
// dizinin dereceleri). 112 BPM = setcpm(28), döngü ≈ 2,14 sn; 56 döngü = 120 sn.
// Bölümler: 1 Sinyal (0–34 sn), 2 Uyanış (34–86 sn), 3 Veda (86–120 sn).
// Notlar:
// - Sesli adımlar 4'ün katı döngüde başlar (akor dizisi ve `saw.slow(2)` hizalı kalsın).
//   İstisnalar: "yükseliş" (nefes + yükseliş = 4 döngü), son sinyal ve sessizlik.
// - Satır ≤ 48 karakter, adım ≤ 14 satır (ekrandaki kod kutusu).
// - `djf(.5)` DJ'in master filtresini nötre çeker; `pianoroll` tüm katmanları tek ruloda çizer.

import type { YzParca } from './parca';

const BPM = 112;
const CPM = `setcpm(${BPM / 4})`;
const SON = 'all(x => x.djf(.5).pianoroll())';
const DIZI = 'let dizi = "a3:minor", akor = "<0 5 2 6>"';

/** İlk satır `setcpm(..) // açıklama`, sonra dizi/akor, katmanlar, son satır piyano rulosu */
const kod = (aciklama: string, ...satirlar: string[]) => [`${CPM} // ${aciklama}`, DIZI, ...satirlar, SON].join('\n');

// --- Katmanlar --------------------------------------------------------------

/** Makinenin sinyali: ikili sayı gibi kısa sinüs bip'leri */
const sinyal = (gain: string, room: string) => [
  '$: n("0 ~ 0 0 ~ 0 ~ ~").scale(dizi)',
  '  .trans(24).s("sine").decay(.08).sustain(0)',
  `  .gain(${gain}).room(${room}).color("white")`,
];

/** Veri akışı: akor tonlarında 16'lık, kısa ve mekanik bir arpej */
const arpej = (ses: string, gain: string, lpf: string) => [
  '$: n("[0 2 4 7]*4".add(akor)).scale(dizi)',
  `  .s("${ses}").decay(.12).sustain(0)`,
  `  .gain(${gain}).color("cyan")`,
  `  .lpf(${lpf})`,
];

/** Pad: yumuşak girişli supersaw akorları */
const pad = (gain: string, lpf: number, room = '.7') => [
  '$: n("[0,2,4]".add(akor)).scale(dizi)',
  `  .s("supersaw").gain(${gain}).lpf(${lpf})`,
  `  .att(.3).release(1.5).room(${room}).color("pink")`,
];

/** Bas: akorun kökünde, üçgen dalga */
const bas = (ritim: string, gain = '.5') => [
  `$: n("${ritim}".add(akor)).scale(dizi)`,
  `  .trans(-12).s("triangle").gain(${gain})`,
];

const davul = (ritim: string, gain: string) => [`$: s("${ritim}")`, `  .bank("RolandTR909").gain(${gain}).color("red")`];

/** Saat gibi tıkırdayan hi-hat */
const saat = ['$: s("hh*16").bank("RolandTR909")', '  .gain(.12).color("red")'];

// Ezgiler dizinin dereceleri (her köşeli parantez bir döngü, akorla birlikte döner).
// A: akorların içinden geçen, inen bir cümle. B: bir oktav yukarıdan cevap veren cümle.
const EZGI_A = '<[4 ~ 2 0] [5@2 4 2] [4 ~ 2 4] [6 5 4]>';
const EZGI_B = '<[7 ~ 6 4] [7 8 7 5] [9@2 7 4] [8 7 6]>';
const ezgi = (e: string, trans = 12, lpf = 1800, son = '.delay(".25:.375:.3")') => [
  `$: n("${e}")`,
  `  .scale(dizi).trans(${trans}).s("sawtooth").lpf(${lpf})`,
  `  .gain(.35)${son}.color("gold")`,
];

/** Kalkış: gittikçe sıklaşan, gittikçe yükselen trampet */
const yukselis = ['$: s("sd*<8 16>").bank("RolandTR909")', '  .gain(saw.range(.1,.5).slow(2)).color("red")'];

export const YZ_UYANIS: YzParca = {
  bpm: BPM,
  bolumAdlari: { 1: 'Sinyal', 2: 'Uyanış', 3: 'Veda' },
  adimlar: [
    // 1. Sinyal: makine uyanıyor, veriyi düzene sokuyor, ritmi öğreniyor
    { bolum: 1, dongu: 4, kod: kod('1 · bir sinyal', ...sinyal('.3', '.2')) },
    { bolum: 1, dongu: 4, kod: kod('2 · veri akıyor', ...sinyal('.25', '.2'), ...arpej('square', '.2', '1200'), ...saat) },
    {
      bolum: 1, dongu: 4,
      kod: kod('3 · ilk nabız', ...arpej('square', '.2', '1400'), ...davul('bd*4', '.55'), ...saat, ...bas('0 ~ 0 ~')),
    },
    {
      bolum: 1, dongu: 4,
      kod: kod('4 · ritim oturuyor', ...arpej('triangle', '.3', '2000'), ...davul('bd*4, [~ hh]*4', '.5'),
        ...bas('0 [~ 0] 0 ~')),
    },

    // 2. Uyanış: bir duygu belirir, ezgi gelir, nefes alır, yükselir ve uyanır
    {
      bolum: 2, dongu: 4,
      kod: kod('5 · bir duygu belirir', ...pad('.15', 1200), ...arpej('triangle', '.25', '1800'),
        ...davul('bd*4, [~ hh]*4', '.5'), ...bas('0 [~ 0] 0 ~')),
    },
    {
      bolum: 2, dongu: 4,
      kod: kod('6 · bir ezgi', ...pad('.18', 1600), ...davul('bd*4, [~ hh]*4', '.5'),
        ...bas('0 [~ 0] 0 [0 7]'), ...ezgi(EZGI_A)),
    },
    { bolum: 2, dongu: 2, kod: kod('7 · nefes', ...pad('.18', 900, '.85'), ...ezgi(EZGI_A, 12, 1200, '.delay(".5:.375:.5")')) },
    {
      bolum: 2, dongu: 2,
      kod: kod('8 · yükseliş', ...pad('.2', 1400, '.85'), ...yukselis,
        '$: n("[0 2 4 7]*4".add(akor)).scale(dizi)', '  .s("triangle").decay(.12).sustain(0)',
        '  .gain(.3).color("cyan")', '  .lpf(saw.range(400,4000).slow(2))'),
    },
    {
      bolum: 2, dongu: 4,
      kod: kod('9 · uyanış', ...davul('bd*4, ~ cp, [~ oh]*4', '.55'), ...pad('.22', 3000),
        ...bas('0 [~ 0] 0 [0 7]'), ...ezgi(EZGI_A)),
    },
    {
      bolum: 2, dongu: 4,
      kod: kod('10 · cevap veriyor', ...davul('bd*4, ~ cp, [~ oh]*4, hh*16', '.5'), ...pad('.22', 3000),
        ...bas('0 [~ 0] 0 [0 7]'), ...ezgi(EZGI_B)),
    },
    {
      bolum: 2, dongu: 4,
      kod: kod('11 · insanca', ...davul('bd*4, ~ cp, [~ oh]*4, hh*16', '.5'), ...pad('.24', 3500, '.8'),
        ...bas('0 [~ 0] 0 [0 7]'), ...ezgi(EZGI_A, 24, 2400)),
    },

    // 3. Veda: katmanlar çözülür, bir hatıra kalır, makine sinyale döner
    {
      bolum: 3, dongu: 4,
      kod: kod('12 · çözülme', ...davul('bd*4', '.35'), ...pad('.2', 1200, '.85'),
        ...ezgi(EZGI_A, 12, 1400, '.delay(".5:.375:.5")')),
    },
    {
      bolum: 3, dongu: 4,
      kod: kod('13 · bir hatıra', ...pad('.16', 800, '.9'),
        '$: n("<4 2 5 4>").scale(dizi)', '  .trans(12).s("triangle").gain(.3)',
        '  .room(.9).delay(".5:.5:.4").color("gold")'),
    },
    { bolum: 3, dongu: 4, kod: kod('14 · sinyale dönüş', ...pad('.12', 500, '.9'), ...sinyal('.2', '.9')) },
    {
      bolum: 3, dongu: 2,
      kod: kod('15 · son sinyal', '$: n("0 ~ ~ ~").scale(dizi)',
        '  .trans(24).s("sine").decay(.2).sustain(0)', '  .gain(.25).room(.95).color("white")'),
    },
    { bolum: 3, dongu: 2, kod: kod('16 · sessizlik', '$: silence') },
  ],
};
