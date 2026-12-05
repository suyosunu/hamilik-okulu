import type { SongState } from './song';

/** Canlı davul pad'leri: ses, ilgili kanalın seçili davul setinden çalınır (kick kanalı TR-808 ise kick pad'i de 808) */
export const DRUM_PADS: Array<{ id: string; label: string; sample: string; channel: string }> = [
  { id: 'kick', label: 'Kick', sample: 'bd', channel: 'kick' },
  { id: 'clap', label: 'Clap', sample: 'cp', channel: 'clap' },
  { id: 'snare', label: 'Snare', sample: 'sd', channel: 'clap' },
  { id: 'hh', label: 'Kapalı hat', sample: 'hh', channel: 'hats' },
  { id: 'oh', label: 'Açık hat', sample: 'oh', channel: 'hats' },
  { id: 'rim', label: 'Rim', sample: 'rim', channel: 'clap' },
];

/** Pad'in çalacağı Strudel ses adı, ör. 'RolandTR909_bd' (bank("X") + s("bd") = s("X_bd")) */
export function drumSample(padId: string, song: SongState): string | undefined {
  const pad = DRUM_PADS.find((p) => p.id === padId);
  const kit = pad && song.channels.find((c) => c.id === pad.channel)?.sound;
  return pad && kit ? `${kit}_${pad.sample}` : undefined;
}
