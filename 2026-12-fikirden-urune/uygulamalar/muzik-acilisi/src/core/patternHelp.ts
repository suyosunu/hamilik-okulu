/** Desen alanları için kısa Türkçe açıklama ve tıklayınca denenen örnekler */
export interface PatternHelp {
  text: string;
  examples: Array<{ label: string; value: string }>;
}

const RHYTHM_BASICS =
  'Bir döngü = bir ölçü. Boşlukla ayrılanlar ölçüyü eşit böler. ~ sessizlik, [ ] bir adıma birden fazla vuruş sığdırır, *4 dört kez tekrarlar, (3,8) sekiz adıma dengeli dağılmış üç vuruş, ? vuruşu rastgele atlar.';

const HELP: Record<string, PatternHelp> = {
  'kick.rhythm': {
    text: `${RHYTHM_BASICS} Kick sesi: bd.`,
    examples: [
      { label: 'Dörtlük (four on the floor)', value: 'bd*4' },
      { label: 'Yarım tempo', value: 'bd ~ ~ ~' },
      { label: 'Breakbeat', value: 'bd ~ [~ bd] ~' },
      { label: 'Galop', value: 'bd [~ bd] bd [~ bd]' },
      { label: 'Öklid 3/8', value: 'bd(3,8)' },
      { label: 'Drum & bass', value: 'bd ~ ~ [~ bd] ~ ~ bd ~' },
    ],
  },
  'clap.rhythm': {
    text: `${RHYTHM_BASICS} Sesler: cp clap, sd snare, rim rimshot.`,
    examples: [
      { label: 'Backbeat (2 ve 4)', value: '~ cp ~ cp' },
      { label: 'Snare backbeat', value: '~ sd ~ sd' },
      { label: 'Sonda çift', value: '~ cp ~ [cp cp]' },
      { label: 'Rim + clap (techno)', value: '~ rim ~ [rim cp]' },
      { label: 'Öklid rim', value: 'rim(3,8)' },
      { label: 'Kaydırılmış', value: '~ [~ cp] ~ cp' },
      { label: 'Maksum tek vuruşları', value: '~ rim ~ rim ~ ~ rim ~' },
      { label: '9/8 aksak (2+2+2+3)', value: '~ ~ rim ~ ~ ~ rim ~ rim' },
    ],
  },
  'hats.rhythm': {
    text: `${RHYTHM_BASICS} Sesler: hh kapalı hat, oh açık hat. Virgül iki ritmi üst üste koyar.`,
    examples: [
      { label: 'Ofbit (trance/house)', value: '[~ hh]*4' },
      { label: '8\'lik', value: 'hh*8' },
      { label: '16\'lık (techno)', value: 'hh*16' },
      { label: 'Rastgele 16\'lık', value: 'hh*16?' },
      { label: 'Açık ofbit + 8\'lik', value: '[~ oh]*4, hh*8' },
      { label: 'Öklid 5/8', value: 'hh(5,8)' },
    ],
  },
  'noise.rhythm': {
    text: `${RHYTHM_BASICS} Burada x "çal" demek; sesin kendisi menüden seçilir (beyaz, pembe, kahverengi gürültü).`,
    examples: [
      { label: 'Dörtlük', value: 'x*4' },
      { label: '8\'lik', value: 'x*8' },
      { label: '16\'lık shaker', value: 'x*16' },
      { label: 'Ofbit', value: '[~ x]*4' },
      { label: 'Öklid 3/8', value: 'x(3,8)' },
    ],
  },
  'pad.rhythm': {
    text: `${RHYTHM_BASICS} Burada x akorun çalacağı anı gösterir.`,
    examples: [
      { label: 'House stab', value: '[~ x] ~ [~ x] [~ ~ x ~]' },
      { label: 'Techno dub', value: '~ ~ x ~ ~ x ~ ~' },
      { label: 'Ofbit', value: '[~ x]*4' },
      { label: 'Charleston', value: 'x ~ ~ x ~ ~ x ~' },
      { label: 'Öklid 3/8', value: 'x(3,8)' },
      { label: 'Uzun akor', value: 'x' },
    ],
  },
  'noise.notes': {
    text:
      'Bu türde ekstra yuva bir bas hattı. Sayılar dizideki basamaklardır: 0 kök, 4 beşli, 7 bir oktav üst; ~ sessizlik. < > her döngüde sıradakini seçer.',
    examples: [
      { label: 'Dümlerle birlikte', value: '0 ~ ~ ~ 0 ~ ~ ~' },
      { label: 'Ofbit bas', value: '[~ 0]*4' },
      { label: 'Yürüyen', value: '[0 ~ 0 ~ 3 ~ 4 ~]' },
      { label: 'İki akorlu', value: '<0 -1> ~ ~ ~ <0 -1> ~ ~ ~' },
      { label: 'Uzun kök', value: '0' },
    ],
  },
  'arp.notes': {
    text:
      'Sayılar dizideki basamaklardır (nota adı değil): 0 kök, 2 üçlü, 4 beşli, 7 bir oktav üst. [ ] bir adıma sığdırır, *N hızlandırır, < > her döngüde sıradakini seçer.',
    examples: [
      { label: 'Videodaki arpej', value: '<0 4 0 9 7>*16' },
      { label: 'Yukarı çıkan', value: '[0 2 4 7]*4' },
      { label: 'Aşağı inen', value: '[7 4 2 0]*4' },
      { label: 'Oktav zıplama', value: '[0 7]*8' },
      { label: 'Ofbit bas', value: '[~ 0]*4' },
      { label: 'Acid 16\'lık', value: '[0 0 [0 7] 0 2 0 [4 0] 0]*2' },
    ],
  },
  'arp.chords': {
    text:
      'Notaların üstüne eklenen kaydırma = akor ilerleyişi. < > her döngüde sıradakine geçer, _ bir öncekini uzatır, *2 ilerleyişi iki kat hızlandırır. 0 kök akor; 5 ve 3 minörde hüzünlü, 4 ve 6 gerilimli.',
    examples: [
      { label: 'Videodaki (trance)', value: '<7 _ _ 6 5 _ _ 6>*2' },
      { label: 'Epik (i–VI–III–VII)', value: '<0 5 2 6>' },
      { label: 'Hüzünlü (i–iv–VI–v)', value: '<0 3 5 4>' },
      { label: 'Karanlık iki akor', value: '<0 5>' },
      { label: 'Tek akor (sabit)', value: '<0>' },
      { label: 'Yükselen', value: '<0 2 4 5>' },
    ],
  },
  'pad.chords': {
    text:
      'Köşeli parantez içinde virgül = aynı anda çalan notalar (akor). [0,2,4] kök akor; < > her döngüde sıradaki akora geçer. Tek sayı yazarsan tek nota çalar.',
    examples: [
      { label: 'Epik (i–VI–III–VII)', value: '<[0,2,4] [5,7,9] [2,4,6] [6,8,10]>' },
      { label: 'Hüzünlü (i–iv–VI–v)', value: '<[0,2,4] [3,5,7] [5,7,9] [4,6,8]>' },
      { label: 'House klasiği', value: '<[0,2,4] [-2,0,2] [-3,-1,1] [-4,-1,1]>' },
      { label: 'Tek karanlık akor', value: '[0,2,4]' },
      { label: 'Yedili akorlar', value: '<[0,2,4,6] [5,7,9,11]>' },
      { label: 'Videodaki (tek notalar)', value: '<7 _ _ 6 5 _ <5 3> <6 4>>*2' },
    ],
  },
};

/** Kanal yuvası + alan için yardım; yuva başka türde farklı rol oynasa da desen dili aynıdır */
export function helpFor(channelId: string, field: string): PatternHelp | undefined {
  return HELP[`${channelId}.${field}`];
}
