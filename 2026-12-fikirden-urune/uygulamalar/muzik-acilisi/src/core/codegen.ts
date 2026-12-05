import { fxChain } from './fx';
import type { Channel, SongState } from './song';

// Switch Angel'ın acidenv yardımcısı. Videoda ilk satırları görünmüyor; bu tanım görünen kısma dayanan bir tahmin.
export const ACIDENV_PRELUDE = "register('acidenv', (x, pat) => pat.lpf(100).lpenv(x * 9).lps(.2).lpd(.12))";

/** 3 ondalığa yuvarla, sondaki sıfırları at */
const num = (v: number) => String(Number(v.toFixed(3)));

function fill(ch: Channel, transpose: number): string {
  return (ch.customTemplate ?? ch.template).replace(/\{([a-z_]+)\}/gi, (_, key: string) => {
    if (key === 'transpose') return String(transpose);
    if (key === 'sound') return ch.sound;
    if (key.startsWith('p_') && key.slice(2) in ch.patterns) return ch.patterns[key.slice(2)];
    if (!(key in ch.params)) throw new Error(`codegen: ${ch.id} şablonunda bilinmeyen parametre {${key}}`);
    return num(ch.params[key]);
  });
}

function channelBlock(ch: Channel, state: SongState): string {
  let code = fill(ch, state.transpose);
  if (ch.id === 'kick') {
    const targets = state.channels.filter((c) => c.ducked && !c.muted).map((c) => c.orbit);
    if (targets.length) {
      code += `\n  .duck("${targets.join(':')}").duckdepth(${num(ch.params.duck ?? 0.8)}).duckattack(0.16)`;
    }
  }
  const fx = fxChain(ch, state.fx ?? [], state.bpm);
  if (fx) code += `\n  ${fx}`;
  code += `\n  .gain(${num(ch.params.gain * state.master.gain)}).o(${ch.orbit})`;
  return `${ch.muted ? '_$: ' : '$: '}${code}`;
}

export function generate(state: SongState): string {
  const lines = [ACIDENV_PRELUDE, `setcpm(${num(state.bpm / 4)})`, ''];
  lines.push(state.channels.map((c) => channelBlock(c, state)).join('\n\n'));
  // Master filtre: kanal/efekt filtrelerinden bağımsız DJ filtresi (her orbit'in çıkışında).
  // 0.5 nötr, altı low-pass. Hep yazılır: bir kez açılan djf düğümü, değer gönderilmezse eski değerde kalır.
  lines.push('', `all(x => x.djf(${num(0.5 * state.master.filter)}))`);
  return lines.join('\n') + '\n';
}
