/** pitchbend: number her zaman 0, value 0..16383 (orta 8192) */
export type MidiMsg = { type: 'noteon' | 'noteoff' | 'cc' | 'pitchbend'; channel: number; number: number; value: number };
export type MidiStatus = 'unsupported' | 'denied' | 'no-device' | 'connected';

export function parseMidiMessage(data: Uint8Array): MidiMsg | null {
  if (data.length < 3) return null;
  const kind = data[0] & 0xf0;
  const channel = data[0] & 0x0f;
  const [, number, value] = data;
  if (kind === 0x90) return { type: value === 0 ? 'noteoff' : 'noteon', channel, number, value };
  if (kind === 0x80) return { type: 'noteoff', channel, number, value };
  if (kind === 0xb0) return { type: 'cc', channel, number, value };
  if (kind === 0xe0) return { type: 'pitchbend', channel, number: 0, value: (value << 7) | number };
  return null;
}

type Input = { name?: string | null; onmidimessage: ((e: { data: Uint8Array }) => void) | null };
type Access = { inputs: { values(): IterableIterator<Input> }; onstatechange: (() => void) | null };

/** MIDI girişlerine bağlanır; bağlantıyı kesen fonksiyonu döndürür. Hiçbir durumda reddetmez. */
export async function connectMidi(opts: {
  onMessage: (m: MidiMsg, deviceName: string) => void;
  onStatus: (s: MidiStatus, deviceName?: string) => void;
  nav?: Navigator;
}): Promise<() => void> {
  const nav = (opts.nav ?? navigator) as Navigator & { requestMIDIAccess?: () => Promise<unknown> };
  if (typeof nav.requestMIDIAccess !== 'function') {
    opts.onStatus('unsupported');
    return () => {};
  }
  let access: Access;
  try {
    access = (await nav.requestMIDIAccess()) as unknown as Access;
  } catch {
    opts.onStatus('denied');
    return () => {};
  }

  const attach = () => {
    const inputs = [...access.inputs.values()];
    for (const input of inputs) {
      const name = input.name ?? 'MIDI';
      input.onmidimessage = (e) => {
        const m = parseMidiMessage(e.data);
        if (m) opts.onMessage(m, name);
      };
    }
    if (inputs.length) opts.onStatus('connected', inputs[0].name ?? 'MIDI');
    else opts.onStatus('no-device');
  };

  attach();
  access.onstatechange = attach;
  return () => {
    access.onstatechange = null;
    for (const input of access.inputs.values()) input.onmidimessage = null;
  };
}
