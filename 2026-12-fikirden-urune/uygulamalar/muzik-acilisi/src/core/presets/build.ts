import type { Channel, Scene, SongState, SoundOption } from '../song';
import { DRUM_KITS, NOISES, PAD_WAVES, SYNTH_WAVES } from './trance';

// Yeni türler için ortak kurucu: 6 yuvanın sabit bilgileri (orbit, grup, ducking) ve
// varsayılan sahneler burada; tür dosyaları yalnızca türe özel içeriği yazar.

type SlotId = 'arp' | 'pad' | 'kick' | 'clap' | 'hats' | 'noise';
type SceneId = 'intro' | 'breakdown' | 'buildup' | 'drop' | 'outro';
type SceneChannels = Scene['channels'];

export interface SlotSpec {
  name: string;
  aliases?: string[];
  params: Record<string, number>;
  patterns: Record<string, string>;
  /** Strudel şablonu; "@scale" parçanın gamıyla doldurulur. Davullarda varsayılan: T.drum() */
  template?: string;
  sound?: string;
  soundOptions?: SoundOption[];
  muted?: boolean;
}

export interface GenreSpec {
  genre: string;
  root: number;
  bpm: number;
  /** Strudel gam adı, ör. "d:phrygian:dominant" */
  scale: string;
  /** Üst çubukta görünen ton adı, ör. "minör", "Hicaz" */
  mode: string;
  arp: SlotSpec;
  pad: SlotSpec;
  kick: SlotSpec;
  clap: SlotSpec;
  hats: SlotSpec;
  noise: SlotSpec;
  /** Varsayılan sahnelerin üstüne yazılır (kanal kanal) */
  scenes?: Partial<Record<SceneId, SceneChannels>>;
}

const SLOTS: Record<SlotId, Pick<Channel, 'kind' | 'group' | 'ducked' | 'orbit'> & { sound: string; soundOptions: SoundOption[] }> = {
  arp: { kind: 'synth', group: 'synth', ducked: true, orbit: 3, sound: 'sawtooth', soundOptions: SYNTH_WAVES },
  pad: { kind: 'synth', group: 'synth', ducked: true, orbit: 4, sound: 'supersaw', soundOptions: PAD_WAVES },
  kick: { kind: 'drum', group: 'drums', ducked: false, orbit: 1, sound: 'RolandTR909', soundOptions: DRUM_KITS },
  clap: { kind: 'drum', group: 'drums', ducked: false, orbit: 8, sound: 'RolandTR909', soundOptions: DRUM_KITS },
  hats: { kind: 'drum', group: 'drums', ducked: true, orbit: 5, sound: 'RolandTR909', soundOptions: DRUM_KITS },
  noise: { kind: 'synth', group: 'synth', ducked: true, orbit: 6, sound: 'white', soundOptions: NOISES },
};

/** Sık kullanılan şablonlar */
export const T = {
  /** Bas hattı: notalar + akor kaydırması, iki oktav aşağı */
  bass: (extra = '') =>
    'n("{p_notes}".add("{p_chords}")).scale("@scale").transpose(-24 + {transpose})' +
    `.s("{sound}").acidenv({filter}).delay({delay}).fm({fm})${extra}`,
  /** Melodi / arp: bir oktav aşağı */
  lead: (extra = '', octave = -12) =>
    `n("{p_notes}".add("{p_chords}")).scale("@scale").transpose(${octave} + {transpose})` +
    `.s("{sound}").acidenv({filter}).delay({delay}).fm({fm})${extra}`,
  /** Uzun akorlar; filtre düz low-pass (acidenv'in tık sesi olmadan) */
  pad: (extra = '', octave = -12) =>
    `n("{p_chords}").scale("@scale").transpose(${octave} + {transpose})` +
    `.detune(rand.mul({detune})).s("{sound}").lpf(200 + {filter} * 5000)${extra}`,
  /** Ritimli akor vuruşları */
  stab: (extra = '', octave = -12) =>
    `n("{p_chords}").struct("{p_rhythm}").scale("@scale").transpose(${octave} + {transpose})` +
    `.detune(rand.mul({detune})).s("{sound}").acidenv({filter})${extra}`,
  drum: (extra = '') => `s("{p_rhythm}").bank("{sound}")${extra}`,
  noise: (extra = '') => `s("{sound}").struct("{p_rhythm}").att({attack})${extra}`,
  /** Ekstra yuvada bas: sinüs alt bas */
  subBass: (extra = '') =>
    `n("{p_notes}").scale("@scale").transpose(-24 + {transpose}).s("{sound}").att({attack}).lpf(500)${extra}`,
};

function defaultScenes(spec: GenreSpec): Record<SceneId, SceneChannels> {
  return {
    intro: {
      kick: { muted: false }, hats: { muted: false }, arp: { muted: false, params: { filter: 0.35 } },
      pad: { muted: true }, clap: { muted: true }, noise: { muted: true },
    },
    breakdown: {
      kick: { muted: true }, clap: { muted: true }, hats: { muted: true },
      pad: { muted: false, params: { filter: 0.6 } }, arp: { params: { filter: 0.4 } },
    },
    buildup: {
      clap: { muted: false }, noise: { muted: false },
      arp: { params: { filter: 0.7 } }, pad: { params: { filter: 0.9 } },
    },
    drop: {
      arp: { muted: false, params: { filter: spec.arp.params.filter } },
      pad: { muted: false, params: { filter: spec.pad.params.filter } },
      kick: { muted: false }, clap: { muted: false }, hats: { muted: false }, noise: { muted: false },
    },
    outro: {
      kick: { muted: false }, hats: { muted: false }, arp: { muted: false, params: { filter: 0.3 } },
      pad: { muted: true }, clap: { muted: true }, noise: { muted: true },
    },
  };
}

const SCENE_NAMES: Record<SceneId, string> = {
  intro: 'Intro', breakdown: 'Breakdown', buildup: 'Build-up', drop: 'Drop', outro: 'Outro',
};

export function makeSong(spec: GenreSpec): SongState {
  const channels: Channel[] = (Object.keys(SLOTS) as SlotId[]).map((id) => {
    const s = spec[id];
    const meta = SLOTS[id];
    const template = s.template ?? (meta.kind === 'drum' ? T.drum() : undefined);
    if (!template) throw new Error(`${spec.genre}.${id}: şablon yok`);
    return {
      id, name: s.name, aliases: s.aliases ?? [],
      kind: meta.kind, group: meta.group, ducked: meta.ducked, orbit: meta.orbit,
      muted: s.muted ?? id === 'noise',
      params: s.params, patterns: s.patterns,
      sound: s.sound ?? meta.sound, soundOptions: s.soundOptions ?? meta.soundOptions,
      template: template.replaceAll('@scale', spec.scale),
    };
  });
  const base = defaultScenes(spec);
  const scenes: Scene[] = (Object.keys(SCENE_NAMES) as SceneId[]).map((id) => ({
    id, name: SCENE_NAMES[id], channels: { ...base[id], ...spec.scenes?.[id] },
  }));
  return {
    genre: spec.genre, root: spec.root, bpm: spec.bpm, scale: spec.scale, mode: spec.mode,
    transpose: 0, master: { gain: 1, filter: 1 }, fx: [], memory: {}, channels, scenes,
  };
}

export { DRUM_KITS, NOISES, PAD_WAVES, SYNTH_WAVES };
