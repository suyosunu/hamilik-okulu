// iPad kumandası ile bilgisayardaki DJ sayfası arasındaki mesajlar.
// Aracı (server/remote.ts), DJ sayfası (useRemoteHost) ve iPad uygulaması aynı şemaları kullanır.
import { z } from 'zod';
import type { When } from '../core/engine';
import { helpFor } from '../core/patternHelp';
import { PATTERN_LABELS } from '../core/patterns';
import { genreById } from '../core/presets/genres';
import type { SongState, SoundOption } from '../core/song';
import type { AppAction } from '../midi/mapping';
import { tonicName } from '../apps/dj/notes';

const id = z.string().min(1).max(64);
const unit = z.number().min(0).max(1);

export const QUANTIZE_IDS = ['now', 'nextCycle', 'cycles4'] as const;
export type QuantizeId = (typeof QUANTIZE_IDS)[number];

/** iPad'in gönderebileceği her şey (beyaz liste) */
export const RemoteActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('applyScene'), sceneId: id }),
  z.object({ type: z.literal('setGenre'), genreId: id }),
  z.object({ type: z.literal('setSound'), channelId: id, sound: id }),
  z.object({ type: z.literal('setTranspose'), semitones: z.number().int().min(-12).max(12) }),
  z.object({ type: z.literal('setMuted'), channelId: id, muted: z.boolean() }),
  z.object({ type: z.literal('setPattern'), channelId: id, name: id, value: z.string().min(1).max(200) }),
  z.object({ type: z.literal('setParam'), channelId: id, param: id, value: unit }),
  z.object({ type: z.literal('setBpm'), bpm: z.number().int().min(60).max(200) }),
  z.object({ type: z.literal('setQuantize'), value: z.enum(QUANTIZE_IDS) }),
  z.object({ type: z.literal('setLeadPreset'), id }),
]);
export type RemoteAction = z.infer<typeof RemoteActionSchema>;

export interface RemoteChannel {
  id: string;
  name: string;
  /** Hedef durum (bekleyen aç/kapa dahil) */
  muted: boolean;
  /** Şu an duyulan durum */
  heardMuted: boolean;
  /** Hedef ses (bekleyen seçim dahil) */
  sound: string;
  /** Şu an duyulan ses */
  heardSound: string;
  soundOptions: SoundOption[];
  params: Record<string, number>;
  /** Hedef desenler (bekleyen seçim dahil), ör. { rhythm: 'bd*4' } */
  patterns: Record<string, string>;
  /** Şu an duyulan desenler */
  heardPatterns: Record<string, string>;
  /** Türün orijinal desenleri */
  defaultPatterns: Record<string, string>;
}

export interface RemotePending {
  kind: 'scene' | 'genre' | 'sound' | 'transpose' | 'mute' | 'pattern';
  id?: string;
  channelId?: string;
  label: string;
}

export interface RemoteState {
  playing: boolean;
  /** Duyulan (çalan) tür; bekleyen tür `pending` içindedir */
  genreId: string;
  /** Duyulan (çalan) sahne; bekleyen sahne `pending` içindedir */
  sceneId: string | null;
  scenes: Array<{ id: string; name: string }>;
  /** Hedef tempo */
  bpm: number;
  /** Şu an çalan tempo (kayarken hedeften farklı) */
  tempo: number;
  transpose: number;
  keyLabel: string;
  quantize: QuantizeId | null;
  pending: RemotePending[];
  /** Hedef durumdaki kanallar (bekleyen ses seçimleri dahil) */
  channels: RemoteChannel[];
  leadPresetId: string;
}

// RemoteState aracıda yalnızca saklanıp iletilir; ayrıntılı doğrulamayı DJ sayfası üretirken zaten yapar.
const StateSchema = z.custom<RemoteState>((v) => typeof v === 'object' && v !== null && 'genreId' in v);

/** DJ sayfası → aracı */
export const HostMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('host') }),
  z.object({ type: z.literal('enable'), key: z.string().regex(/^[0-9a-f]{64}$/) }),
  z.object({ type: z.literal('disable') }),
  z.object({ type: z.literal('state'), state: StateSchema }),
]);
export type HostMessage = z.infer<typeof HostMessageSchema>;

/** iPad → aracı */
export const RemoteMessageSchema = z.object({ type: z.literal('action'), action: RemoteActionSchema });
export type RemoteMessage = z.infer<typeof RemoteMessageSchema>;

/** Aracı → DJ sayfası */
export type ServerToHost = { type: 'remotes'; count: number } | { type: 'action'; action: RemoteAction };
/** Aracı → iPad */
export type ServerToRemote = { type: 'state'; state: RemoteState } | { type: 'host'; connected: boolean } | { type: 'ping' };

/** JSON metnini şemaya göre çözer; bozuksa null */
export function parseMessage<T>(schema: z.ZodType<T>, raw: string): T | null {
  try {
    const r = schema.safeParse(JSON.parse(raw));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

export function quantizeId(w: When): QuantizeId | null {
  if (w === 'now' || w === 'nextCycle') return w;
  return w.cycles === 4 ? 'cycles4' : null;
}

export function whenOf(q: QuantizeId): When {
  return q === 'cycles4' ? { cycles: 4 } : q;
}

export type RemoteCommand =
  | { kind: 'dispatch'; action: AppAction }
  | { kind: 'quantize'; value: When }
  | { kind: 'leadPreset'; id: string };

/** iPad komutunu DJ sayfası eylemine çevirir; o anki şarkıda olmayan kimlikler reddedilir (null) */
export function toCommand(a: RemoteAction, song: SongState, leadPresetIds: string[]): RemoteCommand | null {
  const song_ = (action: Extract<AppAction, { kind: 'song' }>['action'], when: 'quantized' | 'now'): RemoteCommand => ({
    kind: 'dispatch',
    action: { kind: 'song', action, when },
  });
  const channel = (cid: string) => song.channels.find((c) => c.id === cid);
  switch (a.type) {
    case 'applyScene':
      return song.scenes.some((s) => s.id === a.sceneId) ? song_(a, 'quantized') : null;
    case 'setGenre':
      return genreById(a.genreId) ? song_(a, 'quantized') : null;
    case 'setSound':
      return channel(a.channelId)?.soundOptions.some((o) => o.id === a.sound) ? song_(a, 'quantized') : null;
    case 'setMuted':
      return channel(a.channelId) ? song_(a, 'quantized') : null;
    case 'setTranspose':
      return song_(a, 'quantized');
    case 'setPattern':
      // iPad yalnızca hazır örnekleri ya da türün orijinal desenini seçebilir; serbest kod gönderemez
      return channel(a.channelId) && a.name in channel(a.channelId)!.patterns && patternChoices(song, a.channelId, a.name).includes(a.value)
        ? song_(a, 'quantized')
        : null;
    case 'setParam': {
      const c = channel(a.channelId);
      if (!c || !(a.param in c.params)) return null;
      return song_({ type: 'setParam', channelIds: [a.channelId], param: a.param, value: a.value }, 'now');
    }
    case 'setBpm':
      return song_(a, 'now');
    case 'setQuantize':
      return { kind: 'quantize', value: whenOf(a.value) };
    case 'setLeadPreset':
      return leadPresetIds.includes(a.id) ? { kind: 'leadPreset', id: a.id } : null;
  }
}

const genreName = (gid: string) => genreById(gid)?.name ?? gid;
// Türkçe ek uyumuna takılmamak için "Sırada: Drop" biçimi
const next = (name: string) => `Sırada: ${name}`;

/** Ölçü başını bekleyen değişiklikler: hedef (song) ile duyulan (live) arasındaki fark */
export function pendingOf(song: SongState, live: SongState | null): RemotePending[] {
  if (!live) return [];
  const out: RemotePending[] = [];
  if (song.genre !== live.genre) {
    out.push({ kind: 'genre', id: song.genre, label: next(genreName(song.genre)) });
    return out; // tür değişince her şey değişir; ayrıntı gösterilmez
  }
  if (song.scene && song.scene !== live.scene) {
    const name = song.scenes.find((s) => s.id === song.scene)?.name ?? song.scene;
    out.push({ kind: 'scene', id: song.scene, label: next(name) });
  }
  if (song.transpose !== live.transpose) {
    const sign = song.transpose > 0 ? '+' : '';
    out.push({ kind: 'transpose', label: `Ton ${sign}${song.transpose}` });
  }
  for (const c of song.channels) {
    const was = live.channels.find((l) => l.id === c.id);
    if (was && was.muted !== c.muted) {
      out.push({ kind: 'mute', channelId: c.id, label: `${c.name} ${c.muted ? 'kapanıyor' : 'açılıyor'}` });
    }
    for (const [name, value] of Object.entries(c.patterns)) {
      if (was && was.patterns[name] !== undefined && was.patterns[name] !== value) {
        out.push({ kind: 'pattern', channelId: c.id, id: name, label: `${c.name}: ${PATTERN_LABELS[name] ?? name}` });
      }
    }
    if (was && was.sound !== c.sound) {
      const label = c.soundOptions.find((o) => o.id === c.sound)?.label ?? c.sound;
      out.push({ kind: 'sound', id: c.sound, channelId: c.id, label: `${c.name}: ${label}` });
    }
  }
  return out;
}

export function buildRemoteState(i: {
  song: SongState;
  live: SongState | null;
  playing: boolean;
  tempo: number;
  quantize: When;
  leadPresetId: string;
}): RemoteState {
  const { song, live } = i;
  const heard = live ?? song;
  return {
    playing: i.playing,
    genreId: heard.genre,
    sceneId: heard.genre === song.genre ? (heard.scene ?? null) : null,
    scenes: song.scenes.map((s) => ({ id: s.id, name: s.name })),
    bpm: song.bpm,
    tempo: i.tempo,
    transpose: song.transpose,
    keyLabel: `${tonicName(song.transpose, song.root)} ${song.mode}`,
    quantize: quantizeId(i.quantize),
    pending: pendingOf(song, live),
    channels: song.channels.map((c) => ({
      id: c.id,
      name: c.name,
      muted: c.muted,
      sound: c.sound,
      heardSound: (heard.genre === song.genre ? heard.channels.find((h) => h.id === c.id)?.sound : undefined) ?? c.sound,
      heardMuted: (heard.genre === song.genre ? heard.channels.find((h) => h.id === c.id)?.muted : undefined) ?? c.muted,
      patterns: c.patterns,
      heardPatterns: (heard.genre === song.genre ? heard.channels.find((h) => h.id === c.id)?.patterns : undefined) ?? c.patterns,
      defaultPatterns: genreById(song.genre)?.song.channels.find((d) => d.id === c.id)?.patterns ?? {},
      soundOptions: c.soundOptions,
      params: c.params,
    })),
    leadPresetId: i.leadPresetId,
  };
}

/** Tür seçicideki "Uygula": bir tür seçili ve hedef türden farklı olmalı */
export function canApplyGenre(selected: string | null, target: string): boolean {
  return selected !== null && selected !== target;
}

/** Hedef tür: bekleyen tür varsa o, yoksa duyulan tür */
export function targetGenre(s: Pick<RemoteState, 'genreId' | 'pending'>): string {
  return s.pending.find((p) => p.kind === 'genre')?.id ?? s.genreId;
}

/** Bir desen alanı için iPad'in seçebileceği değerler: ? kutusundaki örnekler + türün orijinal deseni */
export function patternChoices(song: SongState, channelId: string, name: string): string[] {
  const def = genreById(song.genre)?.song.channels.find((c) => c.id === channelId)?.patterns[name];
  const examples = helpFor(channelId, name)?.examples.map((e) => e.value) ?? [];
  return def !== undefined ? [...examples, def] : examples;
}
