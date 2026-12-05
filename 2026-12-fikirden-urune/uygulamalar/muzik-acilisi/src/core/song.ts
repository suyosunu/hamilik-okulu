export type ChannelKind = 'synth' | 'drum';

import type { ActiveFx } from './fx';

export interface SoundOption {
  id: string;
  label: string;
}

export interface Channel {
  id: string;
  name: string;
  kind: ChannelKind;
  group: 'synth' | 'drums';
  /** Kick sidechain'i bu kanalın orbit'ini ducklasın mı */
  ducked: boolean;
  /** Strudel şablonu; {param} ve {transpose} yer tutucuları codegen'de doldurulur */
  template: string;
  /** 0..1 normalize değerler */
  params: Record<string, number>;
  muted: boolean;
  orbit: number;
  /** Türe özel komut adları (ör. House'ta pad yuvası için "piyano") */
  aliases: string[];
  /** Adlandırılmış desenler (şablonda {p_<ad>}), ör. { notes: '<0 4 0 9 7>*16', chords: '<7 _ _ 6>*2' } */
  patterns: Record<string, string>;
  /** Kod düzenleyiciden gelen şablon; varsa `template` yerine kullanılır */
  customTemplate?: string;
  /** Seçili ses (şablondaki {sound}); soundOptions içinden biri */
  sound: string;
  soundOptions: SoundOption[];
}

export interface Scene {
  id: string;
  name: string;
  channels: Record<string, { muted?: boolean; params?: Record<string, number> }>;
}

export interface SongState {
  /** Tür kimliği (bkz. presets/genres.ts) */
  genre: string;
  /** Tonun perde sınıfı: 0 = Do ... 7 = Sol ... 9 = La */
  root: number;
  bpm: number;
  scale: string;
  /** Üst çubukta görünen ton adı: "minör", "majör", "Hicaz"... */
  mode: string;
  /** yarım ton, -12..+12 */
  transpose: number;
  channels: Channel[];
  scenes: Scene[];
  /** En son uygulanan sahne (tür değişince yok) */
  scene?: string;
  master: { gain: number; filter: number };
  /** Klavye efekt modunda basılı tutulan efektler (kick hariç tüm kanallara) */
  fx: ActiveFx[];
  /** Tür başına hatırlanan desen/kod düzenlemeleri: memory[türId][kanalId] */
  memory: Record<string, Record<string, ChannelEdits>>;
}

export interface ChannelEdits {
  patterns: Record<string, string>;
  customTemplate?: string;
}
