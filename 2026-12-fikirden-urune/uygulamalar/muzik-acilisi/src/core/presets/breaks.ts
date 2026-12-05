import { makeSong, T } from './build';

// Kırık ritim ailesi: dörtlük kick yerine kırık/yarım tempolu davullar. İlk sürümler.

// Drum & Bass: 174 BPM, Re minör. İki adımlı kick + snare, Reese bas, atmosfer pad.
export const dnbSong = makeSong({
  genre: 'dnb', root: 2, bpm: 174, scale: 'd:minor', mode: 'minör',
  arp: {
    name: 'Reese Bas', aliases: ['bas', 'bass', 'reese'],
    params: { gain: 0.6, filter: 0.4, delay: 0, fm: 0 },
    patterns: { notes: '0@3 [~ 0] ~ ~ 0@2', chords: '<0 0 -2 -4>' },
    sound: 'supersaw',
    template:
      'n("{p_notes}".add("{p_chords}")).scale("@scale").transpose(-24 + {transpose})' +
      '.s("{sound}").detune(.4).lpf(150 + {filter} * 1500).delay({delay}).fm({fm})',
  },
  pad: {
    name: 'Atmosfer', aliases: ['atmosfer', 'akor'],
    params: { gain: 0.35, filter: 0.5, detune: 0.4 },
    patterns: { chords: '<[0,2,4] [-2,0,2] [-4,-2,0] [-3,-1,1]>' },
    template: T.pad('.attack(.5).release(1).room(.6)'),
  },
  kick: { name: 'Kick', params: { gain: 0.9, duck: 0.5 }, patterns: { rhythm: 'bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~' } },
  clap: { name: 'Snare', aliases: ['snare', 'trampet'], params: { gain: 0.7 }, patterns: { rhythm: '~ sd ~ sd' } },
  hats: { name: 'Hats', params: { gain: 0.4 }, patterns: { rhythm: 'hh*8, ~ ~ ~ ~ ~ ~ ~ [~ oh]' } },
  noise: {
    name: 'Rüzgâr', aliases: ['rüzgar', 'rüzgâr', 'gürültü'],
    params: { gain: 0.25, attack: 0.5 },
    patterns: { rhythm: 'x' }, sound: 'pink',
    template: T.noise('.lpf(sine.range(500, 3000).slow(4))'),
  },
});

// Dubstep: 140 BPM, Fa minör. Yarım tempo (snare 3. vuruşta), LFO'lu wobble bas.
export const dubstepSong = makeSong({
  genre: 'dubstep', root: 5, bpm: 140, scale: 'f:minor', mode: 'minör',
  arp: {
    name: 'Wobble Bas', aliases: ['bas', 'bass', 'wobble'],
    params: { gain: 0.6, filter: 0.6, delay: 0, fm: 0.3 },
    patterns: { notes: '0@3 [0 ~]', chords: '<0 0 -2 -4>' },
    template:
      'n("{p_notes}".add("{p_chords}")).scale("@scale").transpose(-24 + {transpose})' +
      '.s("{sound}").lpf(sine.range(150, 200 + {filter} * 3000).fast("<2 4 8 3>")).lpq(8)' +
      '.delay({delay}).fm({fm})',
  },
  pad: {
    name: 'Pad', aliases: ['akor'],
    params: { gain: 0.35, filter: 0.4, detune: 0.4 },
    patterns: { chords: '<[0,2,4] [-2,0,2]>' },
    template: T.pad('.attack(.3).release(.8)'),
  },
  kick: { name: 'Kick', params: { gain: 1, duck: 0.6 }, patterns: { rhythm: 'bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~' } },
  clap: { name: 'Snare', aliases: ['snare', 'trampet'], params: { gain: 0.75 }, patterns: { rhythm: '~ ~ [sd,cp] ~' } },
  hats: { name: 'Hats', params: { gain: 0.35 }, patterns: { rhythm: 'hh*8, ~ ~ ~ [~ oh]' } },
  noise: {
    name: 'Riser', aliases: ['riser', 'gürültü'],
    params: { gain: 0.3, attack: 0.6 },
    patterns: { rhythm: 'x' },
    template: T.noise('.hpf(saw.range(300, 8000).slow(4))'),
  },
});

// Breakbeat: 130 BPM, Do minör. Funky kırık davul, zıplayan bas, stab.
export const breakbeatSong = makeSong({
  genre: 'breakbeat', root: 0, bpm: 130, scale: 'c:minor', mode: 'minör',
  arp: {
    name: 'Bas', aliases: ['bas', 'bass'],
    params: { gain: 0.7, filter: 0.5, delay: 0.1, fm: 0 },
    patterns: { notes: '[0 ~ ~ 0 ~ ~ 3 ~ ~ ~ 0 ~ 5 ~ 3 ~]', chords: '<0 -2>' },
    template: T.bass(),
  },
  pad: {
    name: 'Stab', aliases: ['stab', 'akor'],
    params: { gain: 0.4, filter: 0.6, detune: 0.3 },
    patterns: { chords: '<[0,2,4] [-2,0,2]>', rhythm: '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~' },
    template: T.stab('.decay(.2).sustain(0).room(.3)'),
  },
  kick: { name: 'Kick', params: { gain: 0.9, duck: 0.5 }, patterns: { rhythm: 'bd ~ ~ ~ ~ ~ ~ bd ~ ~ bd ~ ~ ~ ~ ~' } },
  clap: { name: 'Snare', aliases: ['snare', 'trampet'], params: { gain: 0.7 }, patterns: { rhythm: '~ ~ ~ ~ sd ~ ~ [~ sd] ~ ~ ~ ~ sd ~ ~ ~' } },
  hats: { name: 'Hats', params: { gain: 0.4 }, patterns: { rhythm: 'hh*8, ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ oh ~' } },
  noise: {
    name: 'Sweep', aliases: ['sweep', 'gürültü'],
    params: { gain: 0.3, attack: 0.4 },
    patterns: { rhythm: 'x*2' },
    template: T.noise('.hpf(sine.range(800, 6000).slow(4))'),
  },
});

// UK Garage: 132 BPM, Do minör. 2-step kick, sallanan (swing) hat'ler, org bas ve stab'lar.
export const ukGarageSong = makeSong({
  genre: 'ukgarage', root: 0, bpm: 132, scale: 'c:minor', mode: 'minör',
  arp: {
    name: 'Org Bas', aliases: ['bas', 'bass'],
    params: { gain: 0.7, filter: 0.5, delay: 0, fm: 0.2 },
    patterns: { notes: '[0 ~ ~ 0 ~ 0 ~ ~]*2', chords: '<0 -2 -4 -3>' },
    sound: 'square', template: T.bass(),
  },
  pad: {
    name: 'Org Stab', aliases: ['org', 'stab', 'akor'],
    params: { gain: 0.4, filter: 0.6, detune: 0.1 },
    patterns: { chords: '<[0,2,4,6] [-2,0,2,4]>', rhythm: '~ x ~ ~ ~ ~ x ~' },
    sound: 'square', template: T.stab('.decay(.15).sustain(.1)'),
  },
  kick: { name: 'Kick', params: { gain: 0.9, duck: 0.5 }, patterns: { rhythm: 'bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~' } },
  clap: { name: 'Clap', params: { gain: 0.65 }, patterns: { rhythm: '~ [cp,rim] ~ [cp,rim]' } },
  hats: {
    name: 'Hats', params: { gain: 0.4 },
    patterns: { rhythm: 'hh*8, ~ oh ~ oh' },
    template: T.drum('.swingBy(1/6, 4)'),
  },
  noise: {
    name: 'Shaker', aliases: ['shaker'],
    params: { gain: 0.2, attack: 0.002 },
    patterns: { rhythm: 'x*16' },
    template: T.noise('.decay(.04).sustain(0).hpf(7000).swingBy(1/6, 4)'),
    muted: false,
  },
});
