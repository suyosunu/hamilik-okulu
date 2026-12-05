import type { MidiMsg } from './midi';

/** Monitör kaydına ekler; aynı sürekli kontrolden (CC, pitch bend) gelen ardışık mesajlar tek satırı günceller. */
export function appendLog(log: MidiMsg[], msg: MidiMsg, size: number): MidiMsg[] {
  const top = log[0];
  const continuous = msg.type === 'cc' || msg.type === 'pitchbend';
  if (continuous && top && top.type === msg.type && top.channel === msg.channel && top.number === msg.number) {
    return [msg, ...log.slice(1)];
  }
  return [msg, ...log].slice(0, size);
}
