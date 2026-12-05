import type { SongState } from '../song';
import { DRUM_KITS, NOISES, PAD_WAVES, SYNTH_WAVES } from './trance';

// Klasik house: 124 BPM, La minör. Ofbit bas, kısa piyano/org akor stab'ları, 909 davullar, shaker.
export const houseSong: SongState = {
  genre: 'house',
  root: 9,
  bpm: 124,
  scale: 'a:minor',
  mode: 'minör',
  transpose: 0,
  master: { gain: 1, filter: 1 },
  fx: [],
  memory: {},
  channels: [
    {
      id: 'arp', name: 'Bas', aliases: ['bas', 'bass', 'basline'],
      kind: 'synth', group: 'synth', ducked: true, orbit: 3, muted: false,
      params: { gain: 0.65, filter: 0.5, delay: 0.1, fm: 0 },
      patterns: { notes: '[~ 0 ~ [0 7]]*2', chords: '<0 0 3 5>' },
      sound: 'sawtooth', soundOptions: SYNTH_WAVES,
      template:
        'n("{p_notes}".add("{p_chords}")).scale("a:minor").transpose(-24 + {transpose})' +
        '.s("{sound}").acidenv({filter}).delay({delay}).fm({fm})',
    },
    {
      id: 'pad', name: 'Piyano', aliases: ['piyano', 'piano', 'akor', 'org', 'stab'],
      kind: 'synth', group: 'synth', ducked: true, orbit: 4, muted: false,
      params: { gain: 0.5, filter: 0.8, detune: 0.2 },
      patterns: { chords: '<[0,2,4] [-2,0,2] [-3,-1,1] [-4,-1,1]>', rhythm: '[~ x] ~ [~ x] [~ ~ x ~]' },
      sound: 'square', soundOptions: PAD_WAVES,
      template:
        'n("{p_chords}").struct("{p_rhythm}").scale("a:minor")' +
        '.transpose(0 + {transpose}).detune(rand.mul({detune})).s("{sound}").acidenv({filter}).decay(.3).sustain(.15)',
    },
    {
      id: 'kick', name: 'Kick', aliases: [],
      kind: 'drum', group: 'drums', ducked: false, orbit: 1, muted: false,
      params: { gain: 0.9, duck: 0.6 },
      patterns: { rhythm: 'bd*4' },
      sound: 'RolandTR909', soundOptions: DRUM_KITS,
      template: 's("{p_rhythm}").bank("{sound}")',
    },
    {
      id: 'clap', name: 'Clap', aliases: [],
      kind: 'drum', group: 'drums', ducked: false, orbit: 8, muted: false,
      params: { gain: 0.7 },
      patterns: { rhythm: '~ cp ~ cp' },
      sound: 'RolandTR909', soundOptions: DRUM_KITS,
      template: 's("{p_rhythm}").bank("{sound}")',
    },
    {
      id: 'hats', name: 'Hats', aliases: [],
      kind: 'drum', group: 'drums', ducked: true, orbit: 5, muted: false,
      params: { gain: 0.45 },
      patterns: { rhythm: '[~ oh]*4, hh*8' },
      sound: 'RolandTR909', soundOptions: DRUM_KITS,
      template: 's("{p_rhythm}").bank("{sound}")',
    },
    {
      id: 'noise', name: 'Shaker', aliases: ['shaker', 'perküsyon', 'perkusyon'],
      kind: 'synth', group: 'synth', ducked: true, orbit: 6, muted: false,
      params: { gain: 0.25, attack: 0.002 },
      patterns: { rhythm: 'x*16' },
      sound: 'white', soundOptions: NOISES,
      template: 's("{sound}").struct("{p_rhythm}").att({attack}).decay(.05).sustain(0).hpf(7000)',
    },
  ],
  scenes: [
    {
      id: 'intro', name: 'Intro',
      channels: {
        kick: { muted: false }, hats: { muted: false }, noise: { muted: false },
        arp: { muted: false, params: { filter: 0.35 } }, pad: { muted: true }, clap: { muted: true },
      },
    },
    {
      id: 'breakdown', name: 'Breakdown',
      channels: { kick: { muted: true }, clap: { muted: true }, hats: { muted: true }, pad: { muted: false, params: { filter: 0.6 } } },
    },
    {
      id: 'buildup', name: 'Build-up',
      channels: { clap: { muted: false }, noise: { muted: false }, arp: { params: { filter: 0.7 } }, pad: { params: { filter: 0.9 } } },
    },
    {
      id: 'drop', name: 'Drop',
      channels: {
        arp: { muted: false, params: { filter: 0.8 } }, pad: { muted: false, params: { filter: 1 } },
        kick: { muted: false }, clap: { muted: false }, hats: { muted: false }, noise: { muted: false },
      },
    },
    {
      id: 'outro', name: 'Outro',
      channels: {
        kick: { muted: false }, hats: { muted: false }, arp: { muted: false, params: { filter: 0.3 } },
        pad: { muted: true }, clap: { muted: true }, noise: { muted: true },
      },
    },
  ],
};
