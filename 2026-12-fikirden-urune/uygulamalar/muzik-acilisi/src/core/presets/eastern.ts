import { makeSong, SYNTH_WAVES, T } from './build';

// Doğu ailesi. Makamlar batı notalarıyla yaklaşık: Hicaz = phrygian dominant, Kürdi = phrygian,
// Nihavend = armonik minör (komalar yok). Darbuka: düm = kick, tek = rim, ka = hat.
// Ud/saz/ney/klarnet yerine onlara benzeyen synth sesleri. İlk sürümler.

/** Ekstra yuvada bas (Doğu türlerinde gürültü yerine) */
const subBass = (notes: string) => ({
  name: 'Bas', aliases: ['bas', 'bass'],
  params: { gain: 0.6, attack: 0.01 },
  patterns: { notes },
  sound: 'sine', soundOptions: SYNTH_WAVES,
  template: T.subBass('.decay(.3).sustain(.5)'),
  muted: false,
});

// Oryantal House: 120 BPM, Re Hicaz. House groove üstünde saz motifi, yaylı akorlar, darbuka süslemeli hat'ler.
export const orientalHouseSong = makeSong({
  genre: 'oryantalhouse', root: 2, bpm: 120, scale: 'd:phrygian:dominant', mode: 'Hicaz',
  arp: {
    name: 'Saz', aliases: ['saz', 'bağlama', 'melodi'],
    params: { gain: 0.5, filter: 0.7, delay: 0.3, fm: 0.4 },
    patterns: { notes: '<[4 3 2 1] [2 1 0 ~] [0 1 2 3] [4 ~ 3 2]>*2', chords: '0' },
    sound: 'sawtooth', template: T.lead('.decay(.18).sustain(0)'),
  },
  pad: {
    name: 'Yaylı', aliases: ['yaylı', 'yayli', 'keman', 'akor'],
    params: { gain: 0.4, filter: 0.55, detune: 0.3 },
    patterns: { chords: '<[0,2,4] [3,5,7] [-1,1,3] [0,2,4]>' },
    sound: 'sawtooth', template: T.pad('.attack(.2).release(.5).vib(5).vibmod(.08)'),
  },
  kick: { name: 'Kick', params: { gain: 0.9, duck: 0.6 }, patterns: { rhythm: 'bd*4' } },
  clap: { name: 'Clap', params: { gain: 0.6 }, patterns: { rhythm: '~ cp ~ cp' } },
  hats: {
    name: 'Darbuka/Hat', aliases: ['darbuka', 'hat'],
    params: { gain: 0.45 }, patterns: { rhythm: '[~ oh]*4, ~ [~ rim] ~ [rim rim]' },
  },
  noise: subBass('[~ 0]*4'),
});

// Oryantal (Çiftetelli): 100 BPM, La Hicaz. Düm . tek tek düm . tek . ritmi, ud/saz melodisi, yaylılar.
export const orientalSong = makeSong({
  genre: 'oryantal', root: 9, bpm: 100, scale: 'a:phrygian:dominant', mode: 'Hicaz',
  arp: {
    name: 'Ud', aliases: ['ud', 'saz', 'melodi'],
    params: { gain: 0.55, filter: 0.7, delay: 0.15, fm: 0.3 },
    patterns: {
      notes: '<[4 ~ 3 2 1 ~ 0 ~] [0 1 2 1 2 3 4 ~] [5 4 3 2 3 ~ 2 1] [2 1 0 ~ 0 ~ ~ ~]>',
      chords: '0',
    },
    sound: 'triangle', template: T.lead('.decay(.25).sustain(.1)'),
  },
  pad: {
    name: 'Yaylı', aliases: ['yaylı', 'yayli', 'keman', 'akor'],
    params: { gain: 0.4, filter: 0.5, detune: 0.3 },
    patterns: { chords: '<[0,2,4] [0,2,4] [3,5,7] [0,2,4]>' },
    sound: 'sawtooth', template: T.pad('.attack(.3).release(.6).vib(5).vibmod(.1)'),
  },
  kick: { name: 'Düm', aliases: ['düm', 'dum'], params: { gain: 0.85, duck: 0.3 }, patterns: { rhythm: 'bd ~ ~ ~ bd ~ ~ ~' } },
  clap: { name: 'Tek', aliases: ['tek', 'darbuka'], params: { gain: 0.6 }, patterns: { rhythm: '~ ~ rim rim ~ ~ rim ~' } },
  hats: { name: 'Ka', aliases: ['ka', 'süsleme'], params: { gain: 0.3 }, patterns: { rhythm: '[~ hh]*8' } },
  noise: subBass('0 ~ ~ ~ 0 ~ ~ ~'),
});

// Roman Havası: 130 BPM, La Kürdi. 9/8 aksak (2+2+2+3), klarnet benzeri melodi, vuruşlu akorlar.
export const romanSong = makeSong({
  genre: 'romanhavasi', root: 9, bpm: 130, scale: 'a:phrygian', mode: 'Kürdi',
  arp: {
    name: 'Klarnet', aliases: ['klarnet', 'melodi'],
    params: { gain: 0.5, filter: 0.75, delay: 0.1, fm: 0.2 },
    patterns: {
      notes: '<[4 3 2 1 2 ~ 0 ~ ~] [0 1 2 3 4 ~ 3 ~ ~] [5 4 3 4 3 2 1 ~ ~] [2 1 0 1 0 ~ ~ ~ ~]>',
      chords: '0',
    },
    sound: 'square', template: T.lead('.decay(.3).sustain(.3).vib(6).vibmod(.15)'),
  },
  pad: {
    name: 'Akor', aliases: ['akor'],
    params: { gain: 0.35, filter: 0.55, detune: 0.2 },
    patterns: { chords: '<[0,2,4] [0,2,4] [-1,1,3] [0,2,4]>', rhythm: '~ ~ x ~ ~ ~ x ~ x' },
    sound: 'sawtooth', template: T.stab('.decay(.15).sustain(0)'),
  },
  kick: { name: 'Düm', aliases: ['düm', 'dum'], params: { gain: 0.9, duck: 0.4 }, patterns: { rhythm: 'bd ~ ~ ~ bd ~ ~ ~ ~' } },
  clap: { name: 'Tek', aliases: ['tek', 'darbuka'], params: { gain: 0.6 }, patterns: { rhythm: '~ ~ rim ~ ~ ~ rim ~ rim' } },
  hats: { name: 'Ka', aliases: ['ka', 'süsleme'], params: { gain: 0.3 }, patterns: { rhythm: 'hh*9' } },
  noise: subBass('<0 0 -1 0> ~ ~ ~ <0 0 -1 0> ~ ~ ~ ~'),
});

// Anadolu Psych: 110 BPM, Mi Nihavend. Funk davul, fuzz'lı elektro saz, org akorları, bas.
export const anatolianSong = makeSong({
  genre: 'anadolupsych', root: 4, bpm: 110, scale: 'e:harmonic:minor', mode: 'Nihavend',
  arp: {
    name: 'Elektro Saz', aliases: ['saz', 'bağlama', 'melodi'],
    params: { gain: 0.45, filter: 0.65, delay: 0.25, fm: 0.5 },
    patterns: { notes: '<[0 ~ 2 3 4 ~ 3 2] [1 ~ 0 ~ -1 ~ 0 ~]>', chords: '0' },
    template: T.lead('.decay(.2).sustain(.2).distort(.8)'),
  },
  pad: {
    name: 'Org', aliases: ['org', 'akor'],
    params: { gain: 0.35, filter: 0.6, detune: 0.2 },
    patterns: { chords: '<[0,2,4] [3,5,7] [4,6,8] [0,2,4]>', rhythm: '~ x ~ x ~ x ~ x' },
    sound: 'square', template: T.stab('.decay(.15).sustain(.2).room(.2)'),
  },
  kick: { name: 'Kick', params: { gain: 0.85, duck: 0.3 }, patterns: { rhythm: 'bd ~ ~ ~ ~ ~ bd ~ ~ ~ bd ~ ~ ~ ~ ~' }, sound: 'AkaiMPC60' },
  clap: { name: 'Trampet', aliases: ['trampet', 'snare'], params: { gain: 0.65 }, patterns: { rhythm: '~ sd ~ sd' }, sound: 'AkaiMPC60' },
  hats: { name: 'Hats', params: { gain: 0.35 }, patterns: { rhythm: 'hh*8, ~ ~ ~ [~ oh]' }, sound: 'AkaiMPC60' },
  noise: subBass('[0 ~ 0 ~ 3 ~ 4 ~]'),
});

// Arap Maksum: 105 BPM, Sol Hicaz. Düm tek . tek düm . tek . ritmi, ney benzeri melodi, kanun vuruşları.
export const maksumSong = makeSong({
  genre: 'maksum', root: 7, bpm: 105, scale: 'g:phrygian:dominant', mode: 'Hicaz',
  arp: {
    name: 'Ney', aliases: ['ney', 'melodi'],
    params: { gain: 0.5, filter: 0.6, delay: 0.3, fm: 0 },
    patterns: { notes: '<4 [3 2] 1 [2 1] 0 ~ [1 2] [3 4]>*2', chords: '0' },
    sound: 'sine', template: T.lead('.attack(.06).release(.3).vib(5).vibmod(.2).room(.5)', 0),
  },
  pad: {
    name: 'Kanun', aliases: ['kanun', 'akor'],
    params: { gain: 0.35, filter: 0.7, detune: 0 },
    patterns: { chords: '<[0,2,4] [0,2,4] [3,5,7] [-1,1,3]>', rhythm: 'x ~ x x ~ x x ~' },
    sound: 'triangle', template: T.stab('.decay(.12).sustain(0)'),
  },
  kick: { name: 'Düm', aliases: ['düm', 'dum'], params: { gain: 0.85, duck: 0.3 }, patterns: { rhythm: 'bd ~ ~ ~ bd ~ ~ ~' } },
  clap: { name: 'Tek', aliases: ['tek', 'darbuka'], params: { gain: 0.6 }, patterns: { rhythm: '~ rim ~ rim ~ ~ rim ~' } },
  hats: { name: 'Ka', aliases: ['ka', 'süsleme'], params: { gain: 0.3 }, patterns: { rhythm: 'hh*16' } },
  noise: subBass('0 ~ ~ ~ 0 ~ ~ ~'),
});
