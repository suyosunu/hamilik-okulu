import { makeSong, PAD_WAVES, T } from './build';

// House ailesi (House'un kendisi house.ts'te). İlk sürümler: kulakla ayarlanacak.

// Deep House: 122 BPM, Re minör. Yumuşak sinüs bas, sıcak minör 9 akorlar, hafif perküsyon.
export const deepHouseSong = makeSong({
  genre: 'deephouse', root: 2, bpm: 122, scale: 'd:minor', mode: 'minör',
  arp: {
    name: 'Deep Bas', aliases: ['bas', 'bass'],
    params: { gain: 0.7, filter: 0.45, delay: 0.05, fm: 0 },
    patterns: { notes: '[0 ~ ~ 0] [~ ~ 0 ~] [0 ~ ~ ~] [~ 0 ~ 7]', chords: '<0 -2 -4 -3>' },
    sound: 'triangle', template: T.bass(),
  },
  pad: {
    name: 'Rhodes', aliases: ['rhodes', 'keys', 'akor'],
    params: { gain: 0.45, filter: 0.5, detune: 0.1 },
    patterns: { chords: '<[0,2,4,6] [-2,0,2,4] [-4,-2,0,2] [-3,-1,1,3]>', rhythm: '~ [~ x] ~ ~ ~ [~ x] ~ x' },
    sound: 'triangle', template: T.stab('.decay(.5).sustain(.2).room(.4)'),
  },
  kick: { name: 'Kick', params: { gain: 0.85, duck: 0.5 }, patterns: { rhythm: 'bd*4' } },
  clap: { name: 'Rim/Clap', aliases: ['rim', 'rimshot'], params: { gain: 0.5 }, patterns: { rhythm: '~ [~ rim] cp ~' } },
  hats: { name: 'Hats', params: { gain: 0.35 }, patterns: { rhythm: '[~ oh]*4, hh*8' } },
  noise: {
    name: 'Atmosfer', aliases: ['atmosfer', 'hava'],
    params: { gain: 0.15, attack: 0.3 },
    patterns: { rhythm: 'x*2' }, sound: 'pink',
    template: T.noise('.lpf(1200).room(.5)'),
  },
});

// Tech House: 126 BPM, Sol minör. Yuvarlanan kare bas, kısa stab, sıkı 16'lık hat'ler, gürültü perküsyon.
export const techHouseSong = makeSong({
  genre: 'techhouse', root: 7, bpm: 126, scale: 'g:minor', mode: 'minör',
  arp: {
    name: 'Bas', aliases: ['bas', 'bass'],
    params: { gain: 0.7, filter: 0.5, delay: 0, fm: 0.2 },
    patterns: { notes: '[~ 0 ~ 0] [~ 0 [~ 0] 0] [~ 0 ~ 0] [~ 0 3 ~]', chords: '<0 0 0 -2>' },
    sound: 'square', template: T.bass(),
  },
  pad: {
    name: 'Stab', aliases: ['stab', 'akor'],
    params: { gain: 0.45, filter: 0.6, detune: 0.2 },
    patterns: { chords: '[0,2,4]', rhythm: '~ ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~' },
    sound: 'square', template: T.stab('.decay(.15).sustain(0).delay(.3)'),
  },
  kick: { name: 'Kick', params: { gain: 0.95, duck: 0.6 }, patterns: { rhythm: 'bd*4' } },
  clap: { name: 'Clap', params: { gain: 0.65 }, patterns: { rhythm: '~ cp ~ cp' } },
  hats: { name: 'Hats', params: { gain: 0.4 }, patterns: { rhythm: 'hh*16, [~ oh]*4' } },
  noise: {
    name: 'Perküsyon', aliases: ['perküsyon', 'perkusyon', 'perc'],
    params: { gain: 0.3, attack: 0.002 },
    patterns: { rhythm: '~ x ~ ~ x ~ x ~ ~ x ~ ~ ~ x ~ ~' },
    template: T.noise('.decay(.04).sustain(0).hpf(5000)'),
  },
});

// Progressive House: 128 BPM, Mi minör. Pluck arp, geniş supersaw pad, uzun build-up'lar.
export const progHouseSong = makeSong({
  genre: 'proghouse', root: 4, bpm: 128, scale: 'e:minor', mode: 'minör',
  arp: {
    name: 'Pluck', aliases: ['pluck', 'arpej'],
    params: { gain: 0.6, filter: 0.7, delay: 0.5, fm: 0 },
    patterns: { notes: '[0 4 7 4]*4', chords: '<0 -2 -4 -3>' },
    sound: 'triangle', template: T.lead('.decay(.2).sustain(0).pan(sine.slow(4))'),
  },
  pad: {
    name: 'Pad', aliases: [],
    params: { gain: 0.45, filter: 0.6, detune: 0.5 },
    patterns: { chords: '<[0,2,4] [-2,0,2] [-4,-2,0] [-3,-1,1]>' },
    template: T.pad('.attack(.3).release(.6)'),
  },
  kick: { name: 'Kick', params: { gain: 0.9, duck: 0.8 }, patterns: { rhythm: 'bd*4' } },
  clap: { name: 'Clap', params: { gain: 0.6 }, patterns: { rhythm: '~ cp ~ cp' } },
  hats: { name: 'Hats', params: { gain: 0.45 }, patterns: { rhythm: '[~ hh]*4, ~ ~ ~ oh' } },
  noise: {
    name: 'Sweep', aliases: ['sweep', 'gürültü'],
    params: { gain: 0.35, attack: 0.5 },
    patterns: { rhythm: 'x*4' },
    template: T.noise('.hpf(sine.range(500, 6000).slow(8))'),
  },
});

// Afro House: 122 BPM, Do minör. Marimba melodisi, tom/rim perküsyonu, 16'lık shaker hat'ler.
export const afroHouseSong = makeSong({
  genre: 'afrohouse', root: 0, bpm: 122, scale: 'c:minor', mode: 'minör',
  arp: {
    name: 'Marimba', aliases: ['marimba', 'melodi'],
    params: { gain: 0.6, filter: 0.75, delay: 0.25, fm: 0.3 },
    patterns: { notes: '[0 ~ 2 4] [~ 4 2 ~] [0 ~ 7 ~] [4 2 0 ~]', chords: '<0 0 -2 -3>' },
    sound: 'triangle', template: T.lead('.decay(.15).sustain(0)'),
  },
  pad: {
    name: 'Akor', aliases: ['akor'],
    params: { gain: 0.4, filter: 0.5, detune: 0.2 },
    patterns: { chords: '<[0,2,4] [0,2,4] [-2,0,2] [-3,-1,1]>', rhythm: '[~ x] ~ ~ [~ x]' },
    sound: 'sawtooth', template: T.stab('.decay(.4).sustain(.2).room(.3)'),
  },
  kick: { name: 'Kick', params: { gain: 0.9, duck: 0.5 }, patterns: { rhythm: 'bd*4' } },
  clap: {
    name: 'Tom/Rim', aliases: ['tom', 'rim', 'perküsyon', 'perkusyon'],
    params: { gain: 0.55 },
    patterns: { rhythm: '[~ rim ~ rim] [~ ~ rim ~], lt ~ [~ lt] mt ~ lt [~ mt] ~' },
  },
  hats: { name: 'Shaker Hat', aliases: ['shaker'], params: { gain: 0.35 }, patterns: { rhythm: 'hh*16, [~ oh]*2' } },
  noise: {
    name: 'Sweep', aliases: ['sweep', 'gürültü'],
    params: { gain: 0.3, attack: 0.4 },
    patterns: { rhythm: 'x*4' },
    template: T.noise('.lpf(3000)'),
  },
});

// Nu-Disco: 118 BPM, Fa majör. Oktav zıplayan disko bas, yaylı akorlar, açık hat'ler, tambur gürültüsü.
export const nuDiscoSong = makeSong({
  genre: 'nudisco', root: 5, bpm: 118, scale: 'f:major', mode: 'majör',
  arp: {
    name: 'Oktav Bas', aliases: ['bas', 'bass'],
    params: { gain: 0.7, filter: 0.55, delay: 0, fm: 0 },
    patterns: { notes: '[0 7]*4', chords: '<0 -2 -4 -3>' },
    template: T.bass(),
  },
  pad: {
    name: 'Yaylı', aliases: ['yaylı', 'yayli', 'strings', 'akor'],
    params: { gain: 0.45, filter: 0.7, detune: 0.3 },
    patterns: { chords: '<[0,2,4] [-2,0,2] [-4,-2,0] [-3,-1,1]>' },
    sound: 'sawtooth', soundOptions: PAD_WAVES, template: T.pad('.attack(.1).release(.4)'),
  },
  kick: { name: 'Kick', params: { gain: 0.85, duck: 0.5 }, patterns: { rhythm: 'bd*4' } },
  clap: { name: 'Clap', params: { gain: 0.6 }, patterns: { rhythm: '~ cp ~ cp' } },
  hats: { name: 'Hats', params: { gain: 0.45 }, patterns: { rhythm: '[~ oh]*4, hh*8' } },
  noise: {
    name: 'Tambur', aliases: ['tambur', 'tamburin', 'tef'],
    params: { gain: 0.2, attack: 0.002 },
    patterns: { rhythm: '[~ x]*8' },
    template: T.noise('.decay(.05).sustain(0).hpf(8000)'),
    muted: false,
  },
});
