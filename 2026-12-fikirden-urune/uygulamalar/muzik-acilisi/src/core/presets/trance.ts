import type { SongState, SoundOption } from '../song';

export const SYNTH_WAVES: SoundOption[] = [
  { id: 'sawtooth', label: 'Testere' },
  { id: 'square', label: 'Kare' },
  { id: 'triangle', label: 'Üçgen' },
  { id: 'sine', label: 'Sinüs' },
  { id: 'supersaw', label: 'Supersaw' },
];
export const PAD_WAVES: SoundOption[] = [
  { id: 'supersaw', label: 'Supersaw' },
  { id: 'sawtooth', label: 'Testere' },
  { id: 'square', label: 'Kare' },
  { id: 'triangle', label: 'Üçgen' },
];
// Yalnızca bd/cp/hh/oh seslerinin hepsi olan setler (bkz. drumKits.fixture.json)
export const DRUM_KITS: SoundOption[] = [
  { id: 'RolandTR909', label: 'TR-909' },
  { id: 'RolandTR808', label: 'TR-808' },
  { id: 'RolandTR707', label: 'TR-707' },
  { id: 'LinnDrum', label: 'LinnDrum' },
  { id: 'AkaiMPC60', label: 'MPC60' },
  { id: 'OberheimDMX', label: 'Oberheim DMX' },
  { id: 'EmuDrumulator', label: 'Drumulator' },
];
export const NOISES: SoundOption[] = [
  { id: 'white', label: 'Beyaz' },
  { id: 'pink', label: 'Pembe' },
  { id: 'brown', label: 'Kahverengi' },
];

// Switch Angel - "Coding Trance Music from Scratch (Again)" parçasının modele çevrilmiş hali.
// Davullar orijinalde özel örnekler (tbd, jcp, top); burada TR909 kullanılıyor.
export const tranceSong: SongState = {
  genre: 'trance',
  root: 7,
  bpm: 138,
  scale: 'g:minor',
  mode: 'minör',
  transpose: 0,
  master: { gain: 1, filter: 1 },
  fx: [],
  memory: {},
  channels: [
    {
      aliases: ['arpej', 'acid'],
      id: 'arp', name: 'Acid Arp', kind: 'synth', group: 'synth', ducked: true, orbit: 3, muted: false,
      params: { gain: 0.8, filter: 0.87, delay: 0.6, fm: 0.8 },
      patterns: { notes: '<0 4 0 9 7>*16', chords: '<7 _ _ 6 5 _ _ 6>*2' },
      sound: 'sawtooth', soundOptions: SYNTH_WAVES,
      template:
        'n("{p_notes}".add("{p_chords}")).scale("g:minor").transpose(-12 + {transpose})' +
        '.s("{sound}").acidenv({filter}).delay({delay}).pan(rand).fm({fm}).fmwave("white")',
    },
    {
      aliases: [],
      id: 'pad', name: 'Supersaw', kind: 'synth', group: 'synth', ducked: true, orbit: 4, muted: false,
      params: { gain: 0.7, filter: 1, detune: 0.5 },
      patterns: { chords: '<7 _ _ 6 5 _ <5 3> <6 4>>*2' },
      sound: 'supersaw', soundOptions: PAD_WAVES,
      template:
        'n("{p_chords}").scale("g:minor").transpose(-24 + {transpose})' +
        '.detune(rand.mul({detune})).s("{sound}").acidenv({filter})',
    },
    {
      aliases: [],
      id: 'kick', name: 'Kick', kind: 'drum', group: 'drums', ducked: false, orbit: 1, muted: false,
      params: { gain: 0.9, duck: 0.8 },
      patterns: { rhythm: 'bd!4' },
      sound: 'RolandTR909', soundOptions: DRUM_KITS,
      template: 's("{p_rhythm}").bank("{sound}")',
    },
    {
      aliases: [],
      id: 'clap', name: 'Clap', kind: 'drum', group: 'drums', ducked: false, orbit: 8, muted: true,
      params: { gain: 0.7 },
      patterns: { rhythm: '~ cp ~ cp' },
      sound: 'RolandTR909', soundOptions: DRUM_KITS,
      template: 's("{p_rhythm}").bank("{sound}")',
    },
    {
      aliases: [],
      id: 'hats', name: 'Hats', kind: 'drum', group: 'drums', ducked: true, orbit: 5, muted: false,
      params: { gain: 0.6 },
      patterns: { rhythm: '[~ hh]*4, ~ oh ~ oh' },
      sound: 'RolandTR909', soundOptions: DRUM_KITS,
      template: 's("{p_rhythm}").bank("{sound}")',
    },
    {
      aliases: ['gürültü'],
      id: 'noise', name: 'Noise', kind: 'synth', group: 'synth', ducked: true, orbit: 6, muted: true,
      params: { gain: 0.5, attack: 0.4 },
      patterns: { rhythm: 'x*4' },
      sound: 'white', soundOptions: NOISES,
      template: 's("{sound}").struct("{p_rhythm}").att({attack})',
    },
  ],
  scenes: [
    {
      id: 'intro', name: 'Intro',
      channels: {
        kick: { muted: false }, hats: { muted: false }, arp: { muted: false, params: { filter: 0.3 } },
        pad: { muted: true }, clap: { muted: true }, noise: { muted: true },
      },
    },
    {
      id: 'breakdown', name: 'Breakdown',
      channels: { kick: { muted: true }, clap: { muted: true }, hats: { muted: true }, pad: { muted: false } },
    },
    {
      id: 'buildup', name: 'Build-up',
      channels: {
        noise: { muted: false }, arp: { params: { filter: 0.7 } }, pad: { params: { filter: 0.7 } },
      },
    },
    {
      id: 'drop', name: 'Drop',
      channels: {
        arp: { muted: false, params: { filter: 1 } }, pad: { muted: false, params: { filter: 1 } },
        kick: { muted: false }, clap: { muted: false }, hats: { muted: false }, noise: { muted: false },
      },
    },
    {
      id: 'outro', name: 'Outro',
      channels: {
        arp: { muted: false, params: { filter: 0.2 } }, kick: { muted: false },
        pad: { muted: true, params: { filter: 0.2 } }, clap: { muted: true }, hats: { muted: true }, noise: { muted: true },
      },
    },
  ],
};
