import { makeSong, T } from './build';

// Techno / Trance ailesi (Techno ve Trance'ın kendileri ayrı dosyalarda). İlk sürümler.

// Minimal: 128 BPM, Fa# minör. Seyrek sinüs bas, yankılı blip'ler, rim, klik gürültüsü.
export const minimalSong = makeSong({
  genre: 'minimal', root: 6, bpm: 128, scale: 'f#:minor', mode: 'minör',
  arp: {
    name: 'Blip Bas', aliases: ['bas', 'bass', 'blip'],
    params: { gain: 0.75, filter: 0.4, delay: 0.1, fm: 0 },
    patterns: { notes: '[0 ~ ~ 0] [~ ~ 0 ~] [~ 0 ~ ~] [0 ~ ~ ~]', chords: '<0 0 0 1>' },
    sound: 'sine', template: T.bass('.decay(.2).sustain(.3)'),
  },
  pad: {
    name: 'Blip', aliases: ['stab', 'akor'],
    params: { gain: 0.35, filter: 0.6, detune: 0 },
    patterns: { chords: '[0,4]', rhythm: '~ x ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~' },
    sound: 'square', template: T.stab('.decay(.08).sustain(0).delay(.5).delaytime(.375)', 0),
  },
  kick: { name: 'Kick', params: { gain: 0.95, duck: 0.4 }, patterns: { rhythm: 'bd*4' } },
  clap: { name: 'Rim', aliases: ['rim', 'rimshot'], params: { gain: 0.5 }, patterns: { rhythm: '~ rim ~ [~ rim], ~ ~ ~ cp' } },
  hats: { name: 'Hats', params: { gain: 0.35 }, patterns: { rhythm: '[~ hh]*8' } },
  noise: {
    name: 'Klik', aliases: ['klik', 'click'],
    params: { gain: 0.2, attack: 0.001 },
    patterns: { rhythm: 'x*16' },
    template: T.noise('.decay(.015).sustain(0).hpf(9000).gain(rand.range(.3, 1))'),
    muted: false,
  },
});

// Psytrance: 142 BPM, Mi frigyen. Yuvarlanan 16'lık bas (kick'in arasına), acid lead, sert hat'ler.
export const psytranceSong = makeSong({
  genre: 'psytrance', root: 4, bpm: 142, scale: 'e:phrygian', mode: 'frigyen',
  arp: {
    name: 'Psy Bas', aliases: ['bas', 'bass', 'rolling'],
    params: { gain: 0.7, filter: 0.45, delay: 0, fm: 0.2 },
    patterns: { notes: '[~ 0 0 0]*4', chords: '<0 0 0 1>' },
    template: T.bass('.decay(.1).sustain(0)'),
  },
  pad: {
    name: 'Acid Lead', aliases: ['lead', 'acid'],
    params: { gain: 0.4, filter: 0.7, detune: 0.2 },
    patterns: { chords: '<0 1 4 3 7 4 1 0>*8', rhythm: 'x*8' },
    sound: 'sawtooth', template: T.stab('.decay(.12).sustain(0).delay(.4).pan(sine.fast(2))', 0),
  },
  kick: { name: 'Kick', params: { gain: 1, duck: 0.9 }, patterns: { rhythm: 'bd*4' } },
  clap: { name: 'Clap', params: { gain: 0.55 }, patterns: { rhythm: '~ cp ~ cp' } },
  hats: { name: 'Hats', params: { gain: 0.4 }, patterns: { rhythm: '[~ oh]*4, hh*16' } },
  noise: {
    name: 'Zap', aliases: ['zap', 'gürültü'],
    params: { gain: 0.3, attack: 0.3 },
    patterns: { rhythm: 'x*2' },
    template: T.noise('.bpf(sine.range(300, 5000).fast(2))'),
  },
});

// Hardstyle: 150 BPM, Si minör. Distorsiyonlu kick, ofbit "reverse" bas, supersaw lead.
export const hardstyleSong = makeSong({
  genre: 'hardstyle', root: 11, bpm: 150, scale: 'b:minor', mode: 'minör',
  arp: {
    name: 'Reverse Bas', aliases: ['bas', 'bass', 'reverse'],
    params: { gain: 0.6, filter: 0.55, delay: 0, fm: 0.3 },
    patterns: { notes: '[~ 0]*4', chords: '<0 0 -2 -3>' },
    template: T.bass('.attack(.08).decay(.12).sustain(0).distort(1)'),
  },
  pad: {
    name: 'Supersaw Lead', aliases: ['lead', 'supersaw'],
    params: { gain: 0.5, filter: 0.8, detune: 0.7 },
    patterns: { chords: '<[0,2,4] [-2,0,2] [-3,-1,1] [-4,-2,0]>' },
    template: T.pad('.release(.3)', 0),
  },
  kick: {
    name: 'Hard Kick', aliases: ['hardkick'],
    params: { gain: 0.8, duck: 0.9 }, patterns: { rhythm: 'bd*4' },
    template: T.drum('.distort(2).lpf(4000)'),
  },
  clap: { name: 'Clap', params: { gain: 0.6 }, patterns: { rhythm: '~ cp ~ cp' } },
  hats: { name: 'Hats', params: { gain: 0.4 }, patterns: { rhythm: '[~ oh]*4' } },
  noise: {
    name: 'Riser', aliases: ['riser', 'gürültü'],
    params: { gain: 0.35, attack: 0.6 },
    patterns: { rhythm: 'x' },
    template: T.noise('.hpf(saw.range(300, 8000).slow(4))'),
  },
});

// Electro: 128 BPM, Do# minör. 808 kırık kick, robotik kare bas, kısa stab, 16'lık hat'ler.
export const electroSong = makeSong({
  genre: 'electro', root: 1, bpm: 128, scale: 'c#:minor', mode: 'minör',
  arp: {
    name: 'Electro Bas', aliases: ['bas', 'bass'],
    params: { gain: 0.7, filter: 0.55, delay: 0.1, fm: 0.4 },
    patterns: { notes: '[0 ~ 0 7] [~ 0 ~ 3] [0 ~ 0 ~] [5 ~ 3 ~]', chords: '<0 0 -2 1>' },
    sound: 'square', template: T.bass(),
  },
  pad: {
    name: 'Stab', aliases: ['stab', 'akor'],
    params: { gain: 0.4, filter: 0.6, detune: 0.1 },
    patterns: { chords: '<[0,2,4] [-2,0,2]>', rhythm: '~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~' },
    sound: 'square', template: T.stab('.decay(.12).sustain(0).delay(.3)'),
  },
  kick: {
    name: 'Kick', params: { gain: 0.95, duck: 0.4 },
    patterns: { rhythm: 'bd ~ ~ ~ ~ ~ bd ~ ~ ~ bd ~ ~ ~ ~ ~' }, sound: 'RolandTR808',
  },
  clap: { name: 'Snare', aliases: ['snare', 'trampet'], params: { gain: 0.6 }, patterns: { rhythm: '~ sd ~ [sd cp]' }, sound: 'RolandTR808' },
  hats: { name: 'Hats', params: { gain: 0.4 }, patterns: { rhythm: 'hh*16' }, sound: 'RolandTR808' },
  noise: {
    name: 'Zap', aliases: ['zap', 'gürültü'],
    params: { gain: 0.25, attack: 0.005 },
    patterns: { rhythm: '~ ~ ~ x' },
    template: T.noise('.decay(.2).sustain(0).bpf(sine.range(400, 4000).fast(4))'),
  },
});
