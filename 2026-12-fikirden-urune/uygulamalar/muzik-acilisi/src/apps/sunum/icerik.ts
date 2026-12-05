// Sunumun 11 sayfası. Metinler ve kod örnekleri TASLAKTIR, kullanıcı kendi cümleleriyle değiştirecek.
// Bu dosya DJ aracından hiçbir şey import etmez (sunum bağımsızdır).

export type Tarz = 'A' | 'B' | 'C';

/** Bir kod adımı: `kod` o adımdaki TAM koddur (birikimli, yalnızca yeni satır değil). */
export interface KodAdimi {
  etiket: string;
  kod: string;
}

export interface Sayfa {
  id: string;
  tarz: Tarz;
  baslik: string;
  /** Küçük üst etiket, ör. "ÖRNEK 1" */
  ust?: string;
  /** Paragraflar / maddeler */
  metin?: string[];
  /** Varsa kod sayfası */
  adimlar?: KodAdimi[];
  gorseller?: { src: string; alt: string }[];
  /** Tek görsel sayfanın büyük kısmını kaplar (ör. MiniLab şeması); maddeler yerine görseldeki etiketler okunur */
  buyukGorsel?: boolean;
  /** Girişte ses kesilir (1 ve 7) */
  sustur?: boolean;
  /** 7: DJ sekmesine geçiş sayfası */
  sahne?: boolean;
}

const satirlar = (...s: string[]) => s.join('\n');

// 0. sayfa: salon dolarken tek bir döngü
const KAPI_KODU = satirlar(
  'setcpm(30)',
  '$: note("<c3 eb3 g3 bb3>*8").s("triangle").room(.6).lpf(1200).gain(.5)',
  '$: s("bd ~ ~ bd ~ ~ bd ~").bank("RolandTR909")',
);

// 3. sayfa: her satır bir enstrüman, birikimli
const DAVUL = '$: s("bd*4").bank("RolandTR909")';
const HIHAT = '$: s("~ hh ~ hh").bank("RolandTR909")';
const BAS = '$: note("c2 c2 eb2 g1").s("sawtooth").lpf(600)';

const ENSTRUMAN_ADIMLARI: KodAdimi[] = [
  { etiket: 'davul', kod: satirlar('setcpm(30)', DAVUL) },
  { etiket: 'hi-hat', kod: satirlar('setcpm(30)', DAVUL, HIHAT) },
  { etiket: 'bas', kod: satirlar('setcpm(30)', DAVUL, HIHAT, BAS) },
];

// 4. sayfa: enstrüman sayfasının son adımından başlar; her adım bir öncekinin üzerine tek değişiklik ekler.
// .replace ile türetilir ki iki sayfa birbirinden kopmasın.
const HIS_BASLANGIC = ENSTRUMAN_ADIMLARI[ENSTRUMAN_ADIMLARI.length - 1].kod;
const HIS_FILTRE = HIS_BASLANGIC.replace('lpf(600)', 'lpf(2000)');
const HIS_HIZ = HIS_FILTRE.replace('setcpm(30)', 'setcpm(35)');
const HIS_NOTA = HIS_HIZ.replace('"c2 c2 eb2 g1"', '"c2 eb2 g2 bb1"');

const HIS_ADIMLARI: KodAdimi[] = [
  { etiket: 'başlangıç', kod: HIS_BASLANGIC },
  { etiket: 'filtre açılır', kod: HIS_FILTRE },
  { etiket: 'hızlanır', kod: HIS_HIZ },
  { etiket: 'notalar değişir', kod: HIS_NOTA },
];

// 5. sayfa: küçük bir DJ performansı. Parça katman katman kurulur, sonra break → yükseliş → drop.
// Satır başındaki `_$:` o satırı susturur; tek karakterle enstrüman girer/çıkar.
const P_KICK = 's("bd*4").bank("RolandTR909")';
const P_HAT = 's("[~ hh]*4").bank("RolandTR909")';
const P_CLAP = 's("~ cp ~ cp").bank("RolandTR909")';
const P_BAS = satirlar(
  'note("c2 c2 c3 c2 eb2 c2 g1 bb1")',
  '  .s("sawtooth").lpq(10)',
  '  .lpf(sine.range(300,3000).slow(8))',
);
const P_AKOR = satirlar('note("<[c4,eb4,g4] [ab3,c4,eb4]>*2")', '  .s("supersaw").gain(.4).room(.5)');
const P_YUKSELIS = 's("sd*<4 8 16 16>").bank("RolandTR909")';

/** Satırları sırayla dizer; `false` olanlar `_$:` ile susturulur, `undefined` olanlar hiç yazılmaz. */
function performans(acik: { kick: boolean; hat?: boolean; clap?: boolean; bas?: boolean; akor?: boolean; yukselis?: boolean }) {
  const satir = (kod: string, durum: boolean | undefined) => (durum === undefined ? null : `${durum ? '$:' : '_$:'} ${kod}`);
  return satirlar(
    'setcpm(32)',
    ...[
      satir(P_KICK, acik.kick),
      satir(P_HAT, acik.hat),
      satir(P_CLAP, acik.clap),
      satir(P_BAS, acik.bas),
      satir(P_AKOR, acik.akor),
      satir(P_YUKSELIS, acik.yukselis),
    ].filter((s): s is string => s !== null),
  );
}

const PERFORMANS_ADIMLARI: KodAdimi[] = [
  { etiket: 'kick', kod: performans({ kick: true }) },
  { etiket: 'hi-hat + clap', kod: performans({ kick: true, hat: true, clap: true }) },
  { etiket: 'acid bas', kod: performans({ kick: true, hat: true, clap: true, bas: true }) },
  { etiket: 'akorlar', kod: performans({ kick: true, hat: true, clap: true, bas: true, akor: true }) },
  { etiket: 'break', kod: performans({ kick: false, hat: true, clap: false, bas: true, akor: true }) },
  { etiket: 'yükseliş', kod: performans({ kick: false, hat: true, clap: false, bas: true, akor: true, yukselis: true }) },
  { etiket: 'drop', kod: performans({ kick: true, hat: true, clap: true, bas: true, akor: true, yukselis: false }) },
];

export const SAYFALAR: Sayfa[] = [
  {
    id: 'kapi',
    tarz: 'A',
    baslik: 'Kodla Müzik',
    adimlar: [{ etiket: 'döngü', kod: KAPI_KODU }],
  },
  {
    id: 'kim',
    tarz: 'C',
    baslik: 'Bu müziği kim yaptı?',
    metin: ['Bir satır kod.', 'Bunu kaçınız yazabilir?'],
    sustur: true,
  },
  {
    id: 'strudel',
    tarz: 'C',
    baslik: 'Strudel',
    ust: 'ARAÇ',
    metin: [
      'Tarayıcıda çalışır.',
      'Ücretsizdir.',
      'Kurulum gerektirmez: strudel.cc',
    ],
  },
  {
    id: 'enstruman',
    tarz: 'B',
    baslik: 'Her satır bir enstrüman',
    ust: 'ÖRNEK 1',
    metin: ['Davul, hi-hat, bas: her biri tek satır.'],
    adimlar: ENSTRUMAN_ADIMLARI,
  },
  {
    id: 'his',
    tarz: 'B',
    baslik: 'Bir kelime değişir, his değişir',
    ust: 'ÖRNEK 2',
    metin: ['Hız, filtre ve notalar canlı olarak değişir.'],
    adimlar: HIS_ADIMLARI,
  },
  {
    id: 'performans',
    tarz: 'B',
    baslik: 'Kodla bir DJ seti',
    ust: 'ÖRNEK 3',
    metin: ['Katman katman kur, sonra break, yükseliş ve drop.'],
    adimlar: PERFORMANS_ADIMLARI,
  },
  {
    id: 'kirilma',
    tarz: 'C',
    baslik: 'Peki bunu sahnede nasıl çalarım?',
    metin: ['Kod yazarak çalmak yavaştır.'],
  },
  {
    id: 'yz',
    tarz: 'C',
    baslik: 'YZ ile birlikte yaptım',
    ust: '26 Eylül – 5 Ekim 2026 · 68 commit',
    metin: [
      'Ben fikri ve kararları verdim, YZ kodu yazdı.',
      'DJ aracı',
      'Türkçe komut asistanı',
      'Görsel editör fikri',
    ],
    gorseller: [
      { src: '/sunum/img/dj.png', alt: 'DJ aracının ekranı' },
      { src: '/sunum/img/ipad.png', alt: 'iPad kumandası' },
    ],
  },
  {
    id: 'midi',
    tarz: 'C',
    baslik: 'MIDI kontrol cihazı',
    ust: 'DONANIM · ARTURIA MINILAB 3',
    metin: ['Ses çıkarmaz, komut gönderir: “şu tuşa basıldı, şu düğme çevrildi.”'],
    gorseller: [{ src: '/sunum/img/minilab.svg', alt: 'MiniLab 3 şeması: 8 knob, 4 fader, 8 pad, 25 tuş' }],
    buyukGorsel: true,
  },
  {
    id: 'sahne',
    tarz: 'A',
    baslik: 'Sahneye geç',
    metin: ['DJ sekmesine geç: Ctrl+Shift+Tab (soldaki sekme)'],
    sustur: true,
    sahne: true,
  },
  {
    id: 'kopru',
    tarz: 'C',
    baslik: 'Fikirden ürüne',
    metin: [
      'Az önce gördüğünüzü bir yazılımcı yapmadı.',
      'Bugün aynısını pazarlamada yapacağız.',
    ],
  },
];
