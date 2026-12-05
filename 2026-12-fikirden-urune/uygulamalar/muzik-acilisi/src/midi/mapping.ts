import { fxForKey } from '../core/fx';
import type { SongAction } from '../core/reducer';
import type { MidiMsg } from './midi';

export type Control = { type: 'note' | 'cc' | 'pitchbend'; channel: number; number: number };

export type AppAction =
  | { kind: 'song'; action: SongAction; when: 'quantized' | 'now'; /** transpoze için basılan tuş */ sourceNote?: number }
  | { kind: 'transport'; op: 'toggle' | 'play' | 'stop' }
  | { kind: 'keyMode'; op: 'toggle' }
  | { kind: 'lead'; midi: number; velocity: number }
  | { kind: 'leadOff'; midi: number }
  | { kind: 'tempoGlide'; target?: number; delta?: number; bars: number }
  | { kind: 'drumHit'; pad: string; velocity: number }
  | { kind: 'leadVolume'; value: number }
  | { kind: 'leadBend'; value: number };

export type Target =
  | { t: 'toggleChannel'; channelId: string }
  | { t: 'scene'; sceneId: string }
  | { t: 'param'; channelIds: string[]; param: string }
  | { t: 'master'; key: 'gain' | 'filter' }
  | { t: 'transport' }
  | { t: 'keyMode' }
  | { t: 'leadVolume' }
  | { t: 'leadBend' }
  | { t: 'tempoUp' }
  | { t: 'tempoDown' }
  | { t: 'drum'; pad: string };

export type Mapping = Array<{ control: Control; target: Target }>;
export type KeyMode = 'transpose' | 'lead' | 'fx' | 'scene';

const STORAGE_KEY = 'musicai.midiMapping.v1';
/**
 * Basılan tuşun adı yeni ton olur; en yakın oktav seçilir (-5..+6), böylece parça orijinal yerinden çok uzaklaşmaz.
 * `root`: türün ton perde sınıfı (Trance 7 = Sol, House 9 = La, Techno 5 = Fa).
 */
export function tonicTranspose(note: number, root = 7): number {
  const d = (((note % 12) - root) % 12 + 12) % 12;
  return d > 6 ? d - 12 : d;
}

const sameControl = (a: Control, b: Control) => a.type === b.type && a.channel === b.channel && a.number === b.number;
const sameTarget = (a: Target, b: Target) => JSON.stringify(a) === JSON.stringify(b);

const TRIGGER_TARGETS = new Set<Target['t']>(['toggleChannel', 'scene', 'transport', 'keyMode', 'tempoUp', 'tempoDown', 'drum']);
/** Basışla tetiklenen hedefler; sürekli kontroller (pitch bend) bunlara bağlanamaz */
export const isTriggerTarget = (t: Target) => TRIGGER_TARGETS.has(t.t);

/** Mesaj değerini 0..1'e ölçekler: pitch bend 14 bit, CC/nota 7 bit */
const normalize = (msg: MidiMsg) => (msg.type === 'pitchbend' ? msg.value / 16383 : msg.value / 127);

function targetToAction(target: Target, msg: MidiMsg): AppAction {
  const v = normalize(msg);
  switch (target.t) {
    case 'toggleChannel':
      return { kind: 'song', action: { type: 'toggleChannel', channelId: target.channelId }, when: 'quantized' };
    case 'scene':
      return { kind: 'song', action: { type: 'applyScene', sceneId: target.sceneId }, when: 'quantized' };
    case 'param':
      return { kind: 'song', action: { type: 'setParam', channelIds: target.channelIds, param: target.param, value: v }, when: 'now' };
    case 'master':
      return { kind: 'song', action: { type: 'setMaster', key: target.key, value: v }, when: 'now' };
    case 'transport':
      return { kind: 'transport', op: 'toggle' };
    case 'keyMode':
      return { kind: 'keyMode', op: 'toggle' };
    case 'leadVolume':
      return { kind: 'leadVolume', value: v };
    case 'leadBend':
      // Pitch bend'in tam ortası (8192) sıfır olsun; diğer kontroller 0..1 → -1..+1
      return { kind: 'leadBend', value: msg.type === 'pitchbend' ? (msg.value - 8192) / 8192 : v * 2 - 1 };
    case 'tempoUp':
      return { kind: 'tempoGlide', delta: 4, bars: 8 };
    case 'tempoDown':
      return { kind: 'tempoGlide', delta: -4, bars: 8 };
    case 'drum':
      return { kind: 'drumHit', pad: target.pad, velocity: msg.value };
  }
}

/** Sahne tuş modu: beyaz tuşlar Do3..Sol3 */
export const SCENE_KEYS: Record<number, string> = { 48: 'intro', 50: 'breakdown', 52: 'buildup', 53: 'drop', 55: 'outro' };

/** Bir MIDI mesajının hangi fiziksel kontrolden geldiği */
export function controlOf(msg: MidiMsg): Control {
  const type = msg.type === 'cc' ? 'cc' : msg.type === 'pitchbend' ? 'pitchbend' : 'note';
  return { type, channel: msg.channel, number: msg.number };
}

/**
 * Klavyenin MIDI kanalı cihazda değişirse (ör. MiniLab'da Shift ile kanal 7'ye geçmek) tuşlar susmasın:
 * pad kanalı dışındaki, eşleşmede olmayan her mesaj klavye kanalından gelmiş sayılır.
 */
export function followKeyboardChannel(msg: MidiMsg, mapping: Mapping, padChannel: number, keyboardChannel: number): MidiMsg {
  if (msg.channel === padChannel || msg.channel === keyboardChannel) return msg;
  const control = controlOf(msg);
  if (mapping.some((e) => sameControl(e.control, control))) return msg;
  return { ...msg, channel: keyboardChannel };
}

export function resolveAction(msg: MidiMsg, mapping: Mapping, keyMode: KeyMode, keyboardChannel: number, root = 7): AppAction | null {
  const control = controlOf(msg);
  const entry = mapping.find((e) => sameControl(e.control, control));
  if (entry) {
    // Pad/buton hedefleri yalnızca basışta tetiklenir; CC her değerde.
    if (msg.type === 'noteoff') return null;
    if (msg.type === 'pitchbend' && isTriggerTarget(entry.target)) return null;
    return targetToAction(entry.target, msg);
  }
  if (msg.channel === keyboardChannel && (msg.type === 'noteon' || msg.type === 'noteoff')) {
    if (keyMode === 'lead') {
      return msg.type === 'noteon' ? { kind: 'lead', midi: msg.number, velocity: msg.value } : { kind: 'leadOff', midi: msg.number };
    }
    if (keyMode === 'scene') {
      const sceneId = SCENE_KEYS[msg.number];
      if (!sceneId || msg.type === 'noteoff') return null;
      return { kind: 'song', action: { type: 'applyScene', sceneId }, when: 'quantized' };
    }
    if (keyMode === 'fx') {
      const fx = fxForKey(msg.number);
      if (!fx) return null;
      return { kind: 'song', action: msg.type === 'noteon' ? { type: 'fxOn', id: fx.id } : { type: 'fxOff', id: fx.id }, when: 'now' };
    }
    if (msg.type === 'noteoff') return null;
    return {
      kind: 'song', action: { type: 'setTranspose', semitones: tonicTranspose(msg.number, root) }, when: 'quantized', sourceNote: msg.number,
    };
  }
  return null;
}

export function learn(mapping: Mapping, control: Control, target: Target): Mapping {
  if (control.type === 'pitchbend' && isTriggerTarget(target)) return mapping;
  return [...mapping.filter((e) => !sameControl(e.control, control) && !sameTarget(e.target, target)), { control, target }];
}

/**
 * Kayıtlı eşleşmeyi yükler.
 * - `legacy`: eski sürümlerin varsayılanları. Kayıttaki bir girdi eski varsayılanın aynısıysa (kullanıcı değiştirmemiş)
 *   ve yeni varsayılan o kontrolü başka işe bağlıyorsa, yeni varsayılan geçerli olur.
 * - Sonradan eklenen varsayılanlar, kullanıcının kontrolü ya da hedefiyle çakışmıyorsa eklenir.
 */
export function loadMapping(storage: Storage, fallback: Mapping, legacy: Mapping = []): Mapping {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;
    const outdated = (e: Mapping[number]) =>
      legacy.some((l) => sameControl(l.control, e.control) && sameTarget(l.target, e.target)) &&
      fallback.some((d) => sameControl(d.control, e.control) && !sameTarget(d.target, e.target));
    const saved = (parsed as Mapping).filter((e) => !outdated(e));
    // Sonradan eklenen varsayılanlar (ör. dokunmatik şeritler), kullanıcının kontrolüyle ya da hedefiyle çakışmıyorsa eklenir.
    const added = fallback.filter(
      (d) => !saved.some((e) => sameControl(e.control, d.control) || sameTarget(e.target, d.target)),
    );
    return [...saved, ...added];
  } catch {
    return fallback;
  }
}

export function saveMapping(storage: Storage, mapping: Mapping): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(mapping));
}
