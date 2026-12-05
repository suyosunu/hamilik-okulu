import { makeSong, T } from './build';

// Yavaş / chill ailesi. İlk sürümler.

// Synthwave: 100 BPM, La minör. 80'ler arp'ı, testere pad, LinnDrum, yankılı snare.
export const synthwaveSong = makeSong({
  genre: 'synthwave', root: 9, bpm: 100, scale: 'a:minor', mode: 'minör',
  arp: {
    name: 'Arp', aliases: ['arpej'],
    params: { gain: 0.55, filter: 0.6, delay: 0.4, fm: 0 },
    patterns: { notes: '[0 2 4 7]*4', chords: '<0 -2 -4 -3>' },
    template: T.lead('.decay(.15).sustain(.2)'),
  },
  pad: {
    name: 'Pad', aliases: ['akor'],
    params: { gain: 0.45, filter: 0.5, detune: 0.3 },
    patterns: { chords: '<[0,2,4] [-2,0,2] [-4,-2,0] [-3,-1,1]>' },
    sound: 'sawtooth', template: T.pad('.attack(.2).release(.6).room(.4)'),
  },
  kick: { name: 'Kick', params: { gain: 0.85, duck: 0.4 }, patterns: { rhythm: 'bd*4' }, sound: 'LinnDrum' },
  clap: {
    name: 'Snare', aliases: ['snare', 'trampet'],
    params: { gain: 0.6 }, patterns: { rhythm: '~ sd ~ sd' }, sound: 'LinnDrum',
    template: T.drum('.room(.6).size(.8)'),
  },
  hats: { name: 'Hats', params: { gain: 0.35 }, patterns: { rhythm: 'hh*8' }, sound: 'LinnDrum' },
  noise: {
    name: 'Sweep', aliases: ['sweep', 'gürültü'],
    params: { gain: 0.25, attack: 0.5 },
    patterns: { rhythm: 'x' },
    template: T.noise('.lpf(sine.range(400, 4000).slow(8))'),
  },
});

// Hip-hop: 90 BPM, Re minör. Boom bap davul (MPC), sinüs bas, Rhodes akorlar, plak cızırtısı.
export const hipHopSong = makeSong({
  genre: 'hiphop', root: 2, bpm: 90, scale: 'd:minor', mode: 'minör',
  arp: {
    name: 'Bas', aliases: ['bas', 'bass'],
    params: { gain: 0.75, filter: 0.4, delay: 0, fm: 0 },
    patterns: { notes: '0 ~ ~ [~ 0] ~ ~ 3 ~', chords: '<0 -2>' },
    sound: 'sine', template: T.bass('.decay(.4).sustain(.4)'),
  },
  pad: {
    name: 'Rhodes', aliases: ['rhodes', 'keys', 'akor'],
    params: { gain: 0.45, filter: 0.45, detune: 0.1 },
    patterns: { chords: '<[0,2,4,6] [-2,0,2,4]>' },
    sound: 'triangle', template: T.pad('.room(.3)'),
  },
  kick: {
    name: 'Kick', params: { gain: 0.95, duck: 0.2 },
    patterns: { rhythm: 'bd ~ ~ ~ ~ ~ ~ bd ~ ~ bd ~ ~ ~ ~ ~' }, sound: 'AkaiMPC60',
  },
  clap: { name: 'Snare', aliases: ['snare', 'trampet'], params: { gain: 0.7 }, patterns: { rhythm: '~ sd ~ sd' }, sound: 'AkaiMPC60' },
  hats: {
    name: 'Hats', params: { gain: 0.35 }, patterns: { rhythm: 'hh*8' }, sound: 'AkaiMPC60',
    template: T.drum('.swingBy(1/6, 4)'),
  },
  noise: {
    name: 'Plak', aliases: ['plak', 'vinil', 'cızırtı'],
    params: { gain: 0.15, attack: 0.001 },
    patterns: { rhythm: 'x*16' }, sound: 'brown',
    template: T.noise('.decay(.02).sustain(0).hpf(2000).degradeBy(.6)'),
    muted: false,
  },
  scenes: {
    intro: { noise: { muted: false }, pad: { muted: false }, arp: { muted: true }, kick: { muted: true }, clap: { muted: true }, hats: { muted: true } },
    outro: { noise: { muted: false }, pad: { muted: false }, kick: { muted: true }, clap: { muted: true }, hats: { muted: true }, arp: { muted: true } },
  },
});

// Lo-fi: 80 BPM, Fa majör. Sallanan yumuşak davul, maj7 Rhodes akorlar, tembel melodi, plak cızırtısı.
export const lofiSong = makeSong({
  genre: 'lofi', root: 5, bpm: 80, scale: 'f:major', mode: 'majör',
  arp: {
    name: 'Melodi', aliases: ['melodi'],
    params: { gain: 0.45, filter: 0.5, delay: 0.4, fm: 0 },
    patterns: { notes: '<[4 ~ 2 ~] [~ 0 ~ ~] [2 ~ ~ 4] [~ ~ 1 ~]>', chords: '<0 -3 -1 -4>' },
    sound: 'triangle', template: T.lead('.decay(.4).sustain(.2).room(.4)'),
  },
  pad: {
    name: 'Rhodes', aliases: ['rhodes', 'keys', 'akor'],
    params: { gain: 0.45, filter: 0.35, detune: 0.2 },
    patterns: { chords: '<[0,2,4,6] [-3,-1,1,3] [-1,1,3,5] [-4,-2,0,2]>' },
    sound: 'triangle', template: T.pad('.room(.4).vib(4).vibmod(.05)'),
  },
  kick: {
    name: 'Kick', params: { gain: 0.8, duck: 0.2 },
    patterns: { rhythm: 'bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~' }, sound: 'AkaiMPC60',
    template: T.drum('.lpf(2500)'),
  },
  clap: {
    name: 'Snare', aliases: ['snare', 'trampet'], params: { gain: 0.5 },
    patterns: { rhythm: '~ sd ~ sd' }, sound: 'AkaiMPC60',
    template: T.drum('.lpf(3000)'),
  },
  hats: {
    name: 'Hats', params: { gain: 0.3 }, patterns: { rhythm: '[~ hh]*4, hh*8' }, sound: 'AkaiMPC60',
    template: T.drum('.swingBy(1/6, 4).lpf(5000)'),
  },
  noise: {
    name: 'Plak', aliases: ['plak', 'vinil', 'cızırtı'],
    params: { gain: 0.15, attack: 0.001 },
    patterns: { rhythm: 'x*16' }, sound: 'brown',
    template: T.noise('.decay(.02).sustain(0).hpf(2000).degradeBy(.6)'),
    muted: false,
  },
  scenes: {
    intro: { noise: { muted: false }, pad: { muted: false }, arp: { muted: true }, kick: { muted: true }, clap: { muted: true }, hats: { muted: true } },
    outro: { noise: { muted: false }, pad: { muted: false }, kick: { muted: true }, clap: { muted: true }, hats: { muted: true }, arp: { muted: true } },
  },
});

// Ambient: 70 BPM, Mi majör. Yavaş açılan pad, yankılı kristal notalar, rüzgâr; davullar çoğunlukla sessiz.
export const ambientSong = makeSong({
  genre: 'ambient', root: 4, bpm: 70, scale: 'e:major', mode: 'majör',
  arp: {
    name: 'Kristal', aliases: ['kristal', 'melodi'],
    params: { gain: 0.35, filter: 0.6, delay: 0.7, fm: 0 },
    patterns: { notes: '<0 4 2 7 4 9>*2', chords: '<0 -3>' },
    sound: 'sine', template: T.lead('.decay(.8).sustain(0).room(.9).size(.9)', 0),
  },
  pad: {
    name: 'Pad', aliases: ['akor'],
    params: { gain: 0.5, filter: 0.45, detune: 0.5 },
    patterns: { chords: '<[0,2,4,6] [-3,-1,1,3]>/2' },
    template: T.pad('.attack(1.5).release(3).room(.8).size(.9)'),
  },
  kick: { name: 'Kick', params: { gain: 0.6, duck: 0.3 }, patterns: { rhythm: 'bd ~ ~ ~' }, muted: true, template: T.drum('.lpf(800)') },
  clap: { name: 'Rim', aliases: ['rim'], params: { gain: 0.3 }, patterns: { rhythm: '~ ~ rim ~' }, muted: true, template: T.drum('.room(.8)') },
  hats: { name: 'Hats', params: { gain: 0.2 }, patterns: { rhythm: '[~ hh]*2' }, muted: true },
  noise: {
    name: 'Rüzgâr', aliases: ['rüzgar', 'rüzgâr', 'gürültü'],
    params: { gain: 0.25, attack: 0.8 },
    patterns: { rhythm: 'x' }, sound: 'pink',
    template: T.noise('.lpf(sine.range(300, 1500).slow(16)).room(.6)'),
    muted: false,
  },
  scenes: {
    intro: { pad: { muted: false, params: { filter: 0.3 } }, noise: { muted: false }, arp: { muted: true }, kick: { muted: true }, clap: { muted: true }, hats: { muted: true } },
    breakdown: { pad: { muted: false }, arp: { muted: false, params: { filter: 0.4 } }, kick: { muted: true }, clap: { muted: true }, hats: { muted: true } },
    buildup: { arp: { muted: false, params: { filter: 0.7 } }, pad: { params: { filter: 0.7 } }, clap: { muted: false }, noise: { muted: false } },
    outro: { pad: { muted: false, params: { filter: 0.25 } }, noise: { muted: false }, arp: { muted: true }, kick: { muted: true }, clap: { muted: true }, hats: { muted: true } },
  },
});
