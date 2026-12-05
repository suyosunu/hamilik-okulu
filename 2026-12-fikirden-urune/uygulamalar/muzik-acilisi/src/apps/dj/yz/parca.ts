// "YZ sahnede": yapay zekânın (Claude) önceden yazdığı ~2 dakikalık parça.
// Her adımın `kod`'u tam Strudel kodudur: oynatıcı adımları sırayla, döngü başında uygular,
// her biri bir öncekinin yerine geçer. Ekranda da aynen bu kod görünür
// (satır ≤ 48 karakter, adım ≤ 14 satır). Müziği düzeltmek için yalnızca bu dosya yeterlidir.
//
// Ton: Re. Giriş Re minör (Daft Punk havası, özgün), Oryantal aynı tonikte Hicaz
// (phrygian:dominant), Kapanış yeniden minör ve sessizlik. 108 BPM = setcpm(27), döngü ≈ 2,22 sn.
// `akor` dört döngülük kök dizisidir (Giriş: Rem–Si♭–Solm–Lam; Hicaz: Re–Mi♭–Re–Dom).
// Giriş → Oryantal geçişi bir "an" olarak tasarlandı (adım 6–7, 2 + 2 döngü ≈ 9 sn): önce davul
// susar ve filtre kapanır, Re'de dem kalır (iki dizinin ortak perdeleri: Re Sol La Si♭ Do); sonra
// tek bir ney Hicaz'ın Mi♭ ve Fa#'ını fısıldar, kısık darbuka girer; tüm grup adım 8'de gelir.
// Notlar:
// - Adımlar 4'ün katı döngüde başlasın: `<...>` dizileri ve `slow(8)` sinüsleri ölçü başına
//   hizalı kalır. İstisnalar: geçişin iki yarısı (toplamı 4, adım 8 yine 24. döngüde) ve
//   sondaki sessizlik (kalıbı yok).
// - Yankının `size`'ı (room ".9:8" gibi) aynı orbit'te değişince yeniden üretilir; yalnızca
//   Kapanış'ta ve adımlar boyunca aynı değerle kullanılıyor.
// - `djf(.5)`: DJ'in master filtresi Strudel'de açık kalmışsa nötre çekilir (parçayı etkilemesin).
// - `all(x => x.pianoroll())`: tüm katmanlar tek piyano rulosunda, her biri kendi renginde.

export type BolumNo = 1 | 2 | 3;

export const BOLUM_ADLARI: Record<BolumNo, string> = { 1: 'Giriş', 2: 'Oryantal', 3: 'Kapanış' };

/** `dongu`: bu adımın süresi (tam sayı döngü) */
export interface YzAdim {
  bolum: BolumNo;
  dongu: number;
  kod: string;
}

export interface YzParca {
  bpm: number;
  adimlar: YzAdim[];
  /** Parçanın kendi bölüm adları; yoksa BOLUM_ADLARI */
  bolumAdlari?: Record<BolumNo, string>;
}

const BPM = 108;
const CPM = `setcpm(${BPM / 4})`;
const SON = 'all(x => x.djf(.5).pianoroll())';

/** Satırları birleştirir: ilk satır `setcpm(..) // açıklama`, son satır piyano rulosu */
const kod = (aciklama: string, ...satirlar: string[]) =>
  [`${CPM} // ${aciklama}`, ...satirlar, SON].join('\n');

// --- Ortak satırlar --------------------------------------------------------

const MINOR = ['let dizi = "d4:minor"', 'let akor = "<0 -2 -4 -3>"'];
const HICAZ = ['let dizi = "d4:phrygian:dominant"', 'let akor = "<0 1 0 -1>"'];
// Geçiş adımları: akor yürümez, her şey Re'nin üstünde durur (dem)
const DEM_MINOR = ['let dizi = "d4:minor"', 'let akor = "0"'];
const DEM_HICAZ = ['let dizi = "d4:phrygian:dominant"', 'let akor = "0"'];

/** Arpej: 16'lık, filtresi bir sinüsle yavaşça açılıp kapanır */
const arp = (lpf: string, notalar = '[0 2 4 7 9 7 4 2]*2', gain = '.4', son = '.lpq(8)') => [
  `$: n("${notalar}".add(akor)).gain(${gain})`,
  '  .scale(dizi).s("sawtooth").color("cyan")',
  `  .lpf(${lpf})${son}`,
];

/** Pad: yavaş açılan, yankılı akorlar */
const pad = (lpf: number, room = '.6', release = '1', gain = '.2', notalar = '"[0,2,4]".add(akor)') => [
  `$: n(${notalar}).scale(dizi)`,
  `  .trans(-12).s("sawtooth").lpf(${lpf}).gain(${gain})`,
  `  .att(.5).release(${release}).room(${room}).color("pink")`,
];

/** Bas: iki oktav aşağıda, yumuşak üçgen dalga */
const bas = (ritim: string) => [`$: n("${ritim}".add(akor)).scale(dizi)`, '  .trans(-24).s("triangle").gain(.6)'];

const davul = (ritim: string, set: string, gain: string) => [`$: s("${ritim}")`, `  .bank("${set}").gain(${gain}).color("red")`];

// Hicaz ezgileri (her köşeli parantez bir döngü): A, Fa#–Mi♭ artık ikilisini dolaşan ana cümle;
// B, bir oktav yukarıdan inen doruk cümlesi
const EZGI_A = '<[4@3 3] [2@3 1] [2 4 5 4] [3 2 1 0]>';
const EZGI_B = '<[7@3 6] [5@3 4] [5 4 3 2] [1 2 0@2]>';
const ney = (ezgi: string, son: string) => [
  `$: n("${ezgi}")`,
  '  .scale(dizi).s("triangle").vib("5:.2")',
  `  ${son}.color("gold")`,
];

const DUM_TEK = 'bd rim ~ rim bd ~ rim ~'; // düm tek . tek düm . tek . (Maksum)

// --- Parça -----------------------------------------------------------------

export const YZ_PARCA: YzParca = {
  bpm: BPM,
  adimlar: [
    // 1. Giriş: katmanlar teker teker
    { bolum: 1, dongu: 4, kod: kod('1 · bir arpej uyanıyor', ...MINOR, ...arp('sine.range(300,700).slow(8)')) },
    {
      bolum: 1, dongu: 4,
      kod: kod('2 · karanlık akorlar', ...MINOR, ...arp('sine.range(400,1000).slow(8)'), ...pad(700)),
    },
    {
      bolum: 1, dongu: 4,
      kod: kod('3 · yumuşak bir bas', ...MINOR, ...arp('sine.range(600,1600).slow(8)'), ...pad(800),
        ...bas('0@3 [~ 0]')),
    },
    {
      bolum: 1, dongu: 4,
      kod: kod('4 · hafif bir nabız', ...MINOR, ...arp('sine.range(800,2000).slow(8)'), ...pad(900),
        ...bas('0@3 [~ 0]'), ...davul('bd ~ ~ ~ bd ~ ~ ~, [~ hh]*4', 'RolandTR909', '.45')),
    },
    {
      bolum: 1, dongu: 4,
      kod: kod('5 · nabız tamamlanıyor', ...MINOR, ...arp('sine.range(1000,2500).slow(8)', undefined, undefined, '.lpq(6)'),
        ...pad(1000), ...bas('0 [~ 0] 0@2'), ...davul('bd ~ ~ ~ bd ~ ~ ~, ~ cp, [~ hh]*4', 'RolandTR909', '.5')),
    },
    // Geçiş, 1. yarı: davul susar, arpejin filtresi kaldığı yerden (≈1750 Hz) kapanır, bas Re'de
    // dem tutar; yalnızca iki dizinin ortak perdeleri çalar
    {
      bolum: 1, dongu: 2,
      kod: kod('6 · kapı aralanıyor', ...DEM_MINOR,
        ...arp('sine.range(250,3250).slow(8)', '[0 3 4 7 10 7 4 3]*2', '.35', '.lpq(3)'),
        ...pad(700, '.6', '1', '.18', '"[0,4,7]"'), ...bas('0')),
    },

    // 2. Oryantal: aynı tonik, Hicaz; en yoğun yer
    // Geçiş, 2. yarı: Re demi üstünde tek bir ney Hicaz'ın perdelerini (Mi♭, Fa#) teker teker
    // tanıtır, altta kısık bir darbuka (yalnızca tek'ler); akor ve arpej yok
    {
      bolum: 2, dongu: 2,
      kod: kod('7 · Hicaz fısıldar', ...DEM_HICAZ,
        ...pad(600, '.6', '1', '.15', '"[0,7]"'), ...bas('0'),
        ...davul('~ rim ~ rim ~ ~ rim ~', 'RolandTR808', '.3'),
        ...ney('<[~ 0 1@2] [2@3 1]>', '.gain(.4).room(.5)')),
    },
    // Tüm grup girer; yeni aralıklar en sert hallerinde duyulmasın diye arpejin filtresi kısık,
    // parlaklık adım 9 ve 10'da yeniden açılır
    {
      bolum: 2, dongu: 4,
      kod: kod("8 · tüm grup Hicaz'da", ...HICAZ, ...arp('sine.range(600,1600).slow(8)', undefined, '.35', '.lpq(3)'),
        ...pad(1000), ...bas('0@3 [~ 0]'), ...davul(DUM_TEK, 'RolandTR808', '.6')),
    },
    {
      bolum: 2, dongu: 4,
      kod: kod('9 · bir ney ezgisi', ...HICAZ, ...arp('sine.range(800,2000).slow(8)', undefined, '.35', '.lpq(4)'),
        ...bas('0@3 [~ 0]'), ...davul(DUM_TEK, 'RolandTR808', '.6'), ...ney(EZGI_A, '.gain(.45).room(.5)')),
    },
    {
      bolum: 2, dongu: 4,
      kod: kod('10 · darbuka süslemeleri', ...HICAZ,
        ...arp('sine.range(1200,3000).slow(8)', '[0 1 2 4 7 4 2 1]*2', '.35', '.lpq(6)'),
        ...bas('0 [~ 0] 0 [0 7]'), ...davul(`${DUM_TEK}, [~ hh]*8`, 'RolandTR808', '.6'),
        ...ney(EZGI_A, '.gain(.45).room(.5)')),
    },
    {
      bolum: 2, dongu: 4,
      kod: kod('11 · ezgi yükseliyor', ...HICAZ,
        ...arp('sine.range(1500,3500).slow(8)', '[0 1 2 4 7 4 2 1]*2', '.35', '.lpq(6)'),
        ...bas('0 [~ 0] 0 [0 7]'), ...davul(`${DUM_TEK}, [~ hh]*8`, 'RolandTR808', '.6'),
        ...ney(EZGI_B, '.gain(.45).delay(".3:.42:.4")')),
    },
    {
      bolum: 2, dongu: 4,
      kod: kod('12 · doruk: saz sesi', ...HICAZ,
        ...arp('sine.range(2000,4000).slow(8)', '[0 1 2 4 7 4 2 1]*2', '.35', '.lpq(6)'),
        ...bas('0 [~ 0] 0 [0 7]'), ...davul(`${DUM_TEK}, hh*16, ~ cp`, 'RolandTR808', '.55'),
        `$: n("${EZGI_B}")`, '  .scale(dizi).s("sawtooth").lpf(2000)', '  .gain(.4).delay(".3:.42:.4").color("gold")'),
    },

    // 3. Kapanış: katmanlar çekilir, filtre kapanır, yankı uzar, sessizlik
    {
      bolum: 3, dongu: 4,
      kod: kod('13 · başa dönüş', ...MINOR, ...arp('sine.range(800,1800).slow(8)'), ...pad(900),
        ...bas('0@3 [~ 0]'), ...davul('bd ~ ~ ~ bd ~ ~ ~', 'RolandTR808', '.4')),
    },
    {
      bolum: 3, dongu: 4,
      kod: kod('14 · filtre kapanıyor', ...MINOR, ...arp('sine.range(300,800).slow(8)', undefined, '.3', '.room(.6)'),
        ...pad(600, '".8:8"', '2')),
    },
    // İki döngü: arpejin tek turu Re'de biter (geçişe yer açmak için kısaltıldı)
    {
      bolum: 3, dongu: 2,
      kod: kod('15 · son yankı', ...MINOR, ...arp('400', '[0 2 4 7 9 7 4 2]/2', '.25', '.room(.8)'),
        ...pad(450, '".9:8"', '3', '.15', '"[0,2,4]"')),
    },
    { bolum: 3, dongu: 2, kod: kod('16 · sessizlik', '$: silence') },
  ],
};

/** Parçanın çaldığı davul örnekleri (`<Set>_<ses>`, tekrarsız): oynatıcı başlarken önceden yükler */
export function parcaOrnekleri(p: YzParca): string[] {
  const adlar = new Set<string>();
  for (const a of p.adimlar) {
    for (const m of a.kod.matchAll(/\bs\("([^"]*)"\)\s*\.bank\("([^"]+)"\)/g)) {
      for (const ses of m[1].match(/[a-z]+/g) ?? []) adlar.add(`${m[2]}_${ses}`);
    }
  }
  return [...adlar];
}
