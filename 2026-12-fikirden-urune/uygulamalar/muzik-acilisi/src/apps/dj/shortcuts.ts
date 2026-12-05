import type { AppAction } from '../../midi/mapping';

const CHANNEL_KEYS = ['arp', 'pad', 'kick', 'clap', 'hats', 'noise'];
const SCENE_KEYS: Record<string, string> = { q: 'intro', w: 'breakdown', e: 'buildup', r: 'drop', t: 'outro' };

// Slider, radio, checkbox ve butonlar odaktayken kısayollar çalışmaya devam eder; sadece metin girişleri engeller.
const NON_TEXT_INPUTS = new Set(['range', 'radio', 'checkbox', 'button', 'submit', 'reset', 'color', 'file']);
const isTextEntry = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  ((t instanceof HTMLInputElement && !NON_TEXT_INPUTS.has(t.type)) || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);

export function keyToAction(e: { key: string; target: EventTarget | null; repeat: boolean }): AppAction | null {
  if (e.repeat || isTextEntry(e.target)) return null;
  const key = e.key.toLowerCase();
  const n = Number(key);
  if (Number.isInteger(n) && n >= 1 && n <= CHANNEL_KEYS.length) {
    return { kind: 'song', action: { type: 'toggleChannel', channelId: CHANNEL_KEYS[n - 1] }, when: 'quantized' };
  }
  if (key in SCENE_KEYS) return { kind: 'song', action: { type: 'applyScene', sceneId: SCENE_KEYS[key] }, when: 'quantized' };
  if (key === ' ') return { kind: 'transport', op: 'toggle' };
  if (key === 'm') return { kind: 'keyMode', op: 'toggle' };
  return null;
}
