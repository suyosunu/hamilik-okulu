// Arturia MiniLab 3 varsayılan eşleşmesi.
// Değerler kullanıcının cihazından okundu (2026-09-27, MIDI monitör):
// tuşlar kanal 1 nota 48–72; pad'ler kanal 10, bir bank nota 36–43, diğer bank 44–51 (Shift + Pad 2 ile geçilir);
// knob'lar CC 74,71,76,77,93,18,19,16; fader'lar CC 82,83,85,17; Shift CC 9;
// sol şerit pitch bend (bırakınca ortaya döner), sağ şerit CC 1 (değerde kalır).
import type { Mapping } from './mapping';

/** Piyano tuşlarının geldiği MIDI kanalı (0 tabanlı) */
export const MINILAB3_KEYS_CHANNEL = 0;
/** Pad'lerin geldiği MIDI kanalı (0 tabanlı) */
export const MINILAB3_PADS_CHANNEL = 9;
const PADS = MINILAB3_PADS_CHANNEL;

const pad = (number: number) => ({ type: 'note' as const, channel: PADS, number });
const cc = (number: number) => ({ type: 'cc' as const, channel: 0, number });

export const MINILAB3_DEFAULT: Mapping = [
  // Bank 36–43: kanallar + tuş modu + play/stop
  { control: pad(36), target: { t: 'toggleChannel', channelId: 'arp' } },
  { control: pad(37), target: { t: 'toggleChannel', channelId: 'pad' } },
  { control: pad(38), target: { t: 'toggleChannel', channelId: 'kick' } },
  { control: pad(39), target: { t: 'toggleChannel', channelId: 'clap' } },
  { control: pad(40), target: { t: 'toggleChannel', channelId: 'hats' } },
  { control: pad(41), target: { t: 'toggleChannel', channelId: 'noise' } },
  { control: pad(42), target: { t: 'keyMode' } },
  { control: pad(43), target: { t: 'transport' } },
  // Bank 44–51: canlı davul pad'leri (1–6), tempo -4 (7), tempo +4 (8). Sahneler klavyenin "Sahne" modunda.
  { control: pad(44), target: { t: 'drum', pad: 'kick' } },
  { control: pad(45), target: { t: 'drum', pad: 'clap' } },
  { control: pad(46), target: { t: 'drum', pad: 'snare' } },
  { control: pad(47), target: { t: 'drum', pad: 'hh' } },
  { control: pad(48), target: { t: 'drum', pad: 'oh' } },
  { control: pad(49), target: { t: 'drum', pad: 'rim' } },
  // Pad 7 / Pad 8 (sahne bankı): tempoyu 8 ölçüde -4 / +4 BPM kaydır
  { control: pad(50), target: { t: 'tempoDown' } },
  { control: pad(51), target: { t: 'tempoUp' } },
  // Dokunmatik şeritler
  { control: cc(1), target: { t: 'leadVolume' } },
  { control: { type: 'pitchbend', channel: 0, number: 0 }, target: { t: 'leadBend' } },
  // Fader'lar
  { control: cc(82), target: { t: 'param', channelIds: ['arp'], param: 'gain' } },
  { control: cc(83), target: { t: 'param', channelIds: ['pad'], param: 'gain' } },
  { control: cc(85), target: { t: 'param', channelIds: ['kick', 'clap', 'hats'], param: 'gain' } },
  { control: cc(17), target: { t: 'master', key: 'gain' } },
  // Knob'lar
  { control: cc(74), target: { t: 'param', channelIds: ['arp'], param: 'filter' } },
  { control: cc(71), target: { t: 'param', channelIds: ['arp'], param: 'delay' } },
  { control: cc(76), target: { t: 'param', channelIds: ['arp'], param: 'fm' } },
  { control: cc(77), target: { t: 'param', channelIds: ['pad'], param: 'filter' } },
  { control: cc(93), target: { t: 'param', channelIds: ['pad'], param: 'detune' } },
  { control: cc(18), target: { t: 'param', channelIds: ['noise'], param: 'gain' } },
  { control: cc(19), target: { t: 'param', channelIds: ['kick'], param: 'duck' } },
  { control: cc(16), target: { t: 'master', key: 'filter' } },
];

/** Eski sürümlerin varsayılanları (kayıtlı eşleşmeleri yeni düzene taşımak için) */
export const MINILAB3_LEGACY: Mapping = [
  { control: pad(44), target: { t: 'scene', sceneId: 'intro' } },
  { control: pad(45), target: { t: 'scene', sceneId: 'breakdown' } },
  { control: pad(46), target: { t: 'scene', sceneId: 'buildup' } },
  { control: pad(47), target: { t: 'scene', sceneId: 'drop' } },
  { control: pad(48), target: { t: 'scene', sceneId: 'outro' } },
  { control: pad(49), target: { t: 'transport' } },
];
