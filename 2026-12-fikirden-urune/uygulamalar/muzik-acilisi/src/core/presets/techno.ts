import type { SongState } from '../song';
import { DRUM_KITS, NOISES, PAD_WAVES, SYNTH_WAVES } from './trance';

// Techno: 132 BPM, Fa minör. 303 tarzı acid bas, karanlık dub stab, sert 909, 16'lık hat'ler, rumble.
export const technoSong: SongState = {
  genre: 'techno',
  root: 5,
  bpm: 132,
  scale: 'f:minor',
  mode: 'minör',
  transpose: 0,
  master: { gain: 1, filter: 1 },
  fx: [],
  memory: {},
  channels: [
    {
      id: 'arp', name: 'Acid Bas', aliases: ['acid', 'bas', 'bass', '303'],
      kind: 'synth', group: 'synth', ducked: true, orbit: 3, muted: false,
      params: { gain: 0.75, filter: 0.6, delay: 0.15, fm: 0 },
      patterns: { notes: '[0 0 [0 7] 0 2 0 [4 0] 0]*2', chords: '<0 0 -2 1>' },
      sound: 'sawtooth', soundOptions: SYNTH_WAVES,
      template:
        'n("{p_notes}".add("{p_chords}")).scale("f:minor").transpose(-24 + {transpose})' +
        '.s("{sound}").acidenv({filter}).delay({delay}).fm({fm})',
    },
    {
      id: 'pad', name: 'Stab', aliases: ['stab', 'akor', 'dub'],
      kind: 'synth', group: 'synth', ducked: true, orbit: 4, muted: true,
      params: { gain: 0.55, filter: 0.5, detune: 0.3 },
      patterns: { chords: '[0,2,4]', rhythm: '~ ~ x ~ ~ x ~ ~' },
      sound: 'supersaw', soundOptions: PAD_WAVES,
      template:
        'n("{p_chords}").struct("{p_rhythm}").scale("f:minor").transpose(-12 + {transpose})' +
        '.detune(rand.mul({detune})).s("{sound}").acidenv({filter}).decay(.25).sustain(0).room(.6)',
    },
    {
      id: 'kick', name: 'Kick', aliases: [],
      kind: 'drum', group: 'drums', ducked: false, orbit: 1, muted: false,
      params: { gain: 1, duck: 0.7 },
      patterns: { rhythm: 'bd*4' },
      sound: 'RolandTR909', soundOptions: DRUM_KITS,
      template: 's("{p_rhythm}").bank("{sound}")',
    },
    {
      id: 'clap', name: 'Rim/Clap', aliases: ['rim', 'rimshot', 'snare'],
      kind: 'drum', group: 'drums', ducked: false, orbit: 8, muted: false,
      params: { gain: 0.6 },
      patterns: { rhythm: '~ rim ~ [rim cp]' },
      sound: 'RolandTR909', soundOptions: DRUM_KITS,
      template: 's("{p_rhythm}").bank("{sound}")',
    },
    {
      id: 'hats', name: 'Hats', aliases: [],
      kind: 'drum', group: 'drums', ducked: true, orbit: 5, muted: false,
      params: { gain: 0.45 },
      patterns: { rhythm: 'hh*16, [~ oh]*4' },
      sound: 'RolandTR909', soundOptions: DRUM_KITS,
      template: 's("{p_rhythm}").bank("{sound}")',
    },
    {
      id: 'noise', name: 'Rumble', aliases: ['rumble', 'uğultu'],
      kind: 'synth', group: 'synth', ducked: true, orbit: 6, muted: false,
      params: { gain: 0.6, attack: 0.05 },
      patterns: { rhythm: 'x*4' },
      sound: 'brown', soundOptions: NOISES,
      template: 's("{sound}").struct("{p_rhythm}").att({attack}).lpf(180).room(.8).roomsize(6)',
    },
  ],
  scenes: [
    {
      id: 'intro', name: 'Intro',
      channels: {
        kick: { muted: false }, hats: { muted: false }, noise: { muted: false },
        arp: { muted: true }, pad: { muted: true }, clap: { muted: true },
      },
    },
    {
      id: 'breakdown', name: 'Breakdown',
      channels: { kick: { muted: true }, hats: { muted: true }, pad: { muted: false, params: { filter: 0.4 } }, noise: { muted: false } },
    },
    {
      id: 'buildup', name: 'Build-up',
      channels: { clap: { muted: false }, arp: { muted: false, params: { filter: 0.5 } }, pad: { params: { filter: 0.7 } } },
    },
    {
      id: 'drop', name: 'Drop',
      channels: {
        arp: { muted: false, params: { filter: 0.75 } }, pad: { muted: false, params: { filter: 0.6 } },
        kick: { muted: false }, clap: { muted: false }, hats: { muted: false }, noise: { muted: false },
      },
    },
    {
      id: 'outro', name: 'Outro',
      channels: {
        kick: { muted: false }, noise: { muted: false }, arp: { muted: false, params: { filter: 0.25 } },
        pad: { muted: true }, clap: { muted: true }, hats: { muted: true },
      },
    },
  ],
};
