import type { Channel } from './song';

export type FxId =
  | 'stutter4' | 'stutter8' | 'stutter16' | 'stutter32'
  | 'lowpass' | 'highpass' | 'reverb' | 'echo'
  | 'gate8' | 'gate16' | 'octaveUp' | 'octaveDown' | 'tapeStop';

export type FxGroup = 'stutter' | 'filter' | 'reverb' | 'echo' | 'gate' | 'pitch';

export interface ActiveFx {
  id: FxId;
  /** Stutter: döngünün başladığı an (döngü cinsinden, ızgaraya yuvarlanmış) */
  offset?: number;
}

export interface FxDef {
  id: FxId;
  /** Ekran klavyesindeki kısa ad */
  label: string;
  group: FxGroup;
  /** MiniLab tuşu (MIDI nota) */
  key: number;
  /** Stutter uzunluğu (döngü) */
  length?: number;
}

// Sıra hem tuş sırası hem de efekt zincirindeki uygulama sırasıdır.
export const FX: FxDef[] = [
  { id: 'stutter4', label: 'Rep 1/4', group: 'stutter', key: 48, length: 1 / 4 },
  { id: 'stutter8', label: 'Rep 1/8', group: 'stutter', key: 50, length: 1 / 8 },
  { id: 'stutter16', label: 'Rep 1/16', group: 'stutter', key: 52, length: 1 / 16 },
  { id: 'stutter32', label: 'Rep 1/32', group: 'stutter', key: 53, length: 1 / 32 },
  { id: 'lowpass', label: 'LP', group: 'filter', key: 55 },
  { id: 'highpass', label: 'HP', group: 'filter', key: 57 },
  { id: 'reverb', label: 'Reverb', group: 'reverb', key: 59 },
  { id: 'echo', label: 'Echo', group: 'echo', key: 60 },
  { id: 'gate8', label: 'Gate 8', group: 'gate', key: 62 },
  { id: 'gate16', label: 'Gate 16', group: 'gate', key: 64 },
  { id: 'octaveUp', label: 'Okt +', group: 'pitch', key: 65 },
  { id: 'octaveDown', label: 'Okt −', group: 'pitch', key: 67 },
  { id: 'tapeStop', label: 'Tape', group: 'pitch', key: 69 },
];

const byId = new Map(FX.map((f) => [f.id, f]));
export const fxDef = (id: FxId) => byId.get(id)!;
export const fxForKey = (midi: number) => FX.find((f) => f.key === midi);

/** Strudel planlayıcısı sesleri bu kadar önceden planlar (cyclist latency); duyulan an bu kadar geridedir */
export const SCHEDULER_LOOKAHEAD_S = 0.1;

/** Stutter ofseti: basış anı, efekt uzunluğunun ızgarasına aşağı yuvarlanır */
export const stutterOffset = (nowCycle: number, length: number) => Math.floor(nowCycle / length) * length;

/** Kanalın notaları synth mi (transpose), örnek mi (speed)? Gürültü perde efektlerinden etkilenmez. */
const pitchKind = (ch: Channel): 'synth' | 'sample' | 'none' =>
  ch.id === 'noise' ? 'none' : ch.kind === 'drum' ? 'sample' : 'synth';

/** Uzun notalı synth'ler segment ile doğranır; davul/gürültü sadece maskelenir (vuruşlar yeniden tetiklenmesin) */
const gate = (ch: Channel, steps: number) =>
  pitchKind(ch) === 'synth' ? `.segment(${steps * 2}).mask("[1 0]*${steps / 2}")` : `.mask("[1 0]*${steps / 2}")`;

function one(ch: Channel, fx: ActiveFx, bpm: number): string {
  const def = fxDef(fx.id);
  const pitch = pitchKind(ch);
  switch (fx.id) {
    case 'stutter4':
    case 'stutter8':
    case 'stutter16':
    case 'stutter32':
      return `.ribbon(${fx.offset ?? 0}, ${def.length})`;
    case 'lowpass':
      // lpenv(0): acidenv'in filtre zarfını düzleştir, yoksa taban frekansı yükselip ses parlaklaşır
      return '.lpf(400).lpenv(0).lpq(6)';
    case 'highpass':
      return '.hpf(1500)';
    case 'reverb':
      // Belirgin ama taşmayan oda; küçük oda daha az işlemci de harcar
      return '.room(0.55).roomsize(4)';
    case 'echo':
      // Noktalı sekizlik: 0.75 vuruş
      return `.delay(0.5).delaytime(${Number(((0.75 * 60) / bpm).toFixed(3))}).delayfeedback(0.55)`;
    case 'gate8':
      return gate(ch, 8);
    case 'gate16':
      return gate(ch, 16);
    case 'octaveUp':
      return pitch === 'synth' ? '.transpose(12)' : pitch === 'sample' ? '.speed(2)' : '';
    case 'octaveDown':
      return pitch === 'synth' ? '.transpose(-12)' : pitch === 'sample' ? '.speed(0.5)' : '';
    case 'tapeStop': {
      // Basış anına sabitlenmiş yavaşlama: parça başka bir yere atlamaz
      const t0 = fx.offset ?? 0;
      const drop = pitch === 'synth' ? '.transpose(-12)' : pitch === 'sample' ? '.speed(0.5)' : '';
      return `.early(${t0}).slow(2).late(${t0})${drop}.lpf(800).lpenv(0)`;
    }
  }
}

/** Kanal için efekt zinciri; kick'e hiçbir efekt uygulanmaz (ritmi tutar). */
export function fxChain(ch: Channel, active: ActiveFx[], bpm: number): string {
  if (ch.id === 'kick' || active.length === 0) return '';
  // Her gruptan yalnızca en son basılan efekt duyulur
  const lastPerGroup = new Map<FxGroup, ActiveFx>();
  for (const fx of active) lastPerGroup.set(fxDef(fx.id).group, fx);
  const order = (id: FxId) => FX.findIndex((f) => f.id === id);
  return [...lastPerGroup.values()].sort((a, b) => order(a.id) - order(b.id)).map((fx) => one(ch, fx, bpm)).join('');
}
