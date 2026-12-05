import { describe, expect, test, vi } from 'vitest';
import { connectMidi, parseMidiMessage } from './midi';

describe('parseMidiMessage', () => {
  test('note on', () => {
    expect(parseMidiMessage(new Uint8Array([0x90, 60, 100]))).toEqual({ type: 'noteon', channel: 0, number: 60, value: 100 });
  });
  test('note on with velocity 0 is note off', () => {
    expect(parseMidiMessage(new Uint8Array([0x99, 36, 0]))).toEqual({ type: 'noteoff', channel: 9, number: 36, value: 0 });
  });
  test('note off', () => {
    expect(parseMidiMessage(new Uint8Array([0x80, 60, 40]))?.type).toBe('noteoff');
  });
  test('control change', () => {
    expect(parseMidiMessage(new Uint8Array([0xb0, 74, 64]))).toEqual({ type: 'cc', channel: 0, number: 74, value: 64 });
  });
  test('pitch bend is a 14-bit value', () => {
    expect(parseMidiMessage(new Uint8Array([0xe0, 0, 64]))).toEqual({ type: 'pitchbend', channel: 0, number: 0, value: 8192 });
    expect(parseMidiMessage(new Uint8Array([0xe0, 127, 127]))?.value).toBe(16383);
  });
  test('clock and other system messages are ignored', () => {
    expect(parseMidiMessage(new Uint8Array([0xf8]))).toBeNull();
  });
});

type Listener = (e: { data: Uint8Array }) => void;
function fakeInput(name: string) {
  const input = { name, onmidimessage: null as Listener | null };
  return input;
}
function fakeAccess(inputs: ReturnType<typeof fakeInput>[]) {
  const access = {
    inputs: new Map(inputs.map((i, n) => [String(n), i])),
    onstatechange: null as null | (() => void),
  };
  return access;
}

describe('connectMidi', () => {
  test('unsupported browser reports status without throwing', async () => {
    const onStatus = vi.fn();
    await connectMidi({ onMessage: vi.fn(), onStatus, nav: {} as Navigator });
    expect(onStatus).toHaveBeenCalledWith('unsupported');
  });

  test('permission denied', async () => {
    const onStatus = vi.fn();
    const nav = { requestMIDIAccess: () => Promise.reject(new Error('denied')) } as unknown as Navigator;
    await connectMidi({ onMessage: vi.fn(), onStatus, nav });
    expect(onStatus).toHaveBeenCalledWith('denied');
  });

  test('no device, then a device is plugged in', async () => {
    const onStatus = vi.fn();
    const access = fakeAccess([]);
    const nav = { requestMIDIAccess: async () => access } as unknown as Navigator;
    await connectMidi({ onMessage: vi.fn(), onStatus, nav });
    expect(onStatus).toHaveBeenLastCalledWith('no-device');
    access.inputs.set('0', fakeInput('Minilab3 MIDI'));
    access.onstatechange!();
    expect(onStatus).toHaveBeenLastCalledWith('connected', 'Minilab3 MIDI');
  });

  test('messages from a connected input are parsed and forwarded', async () => {
    const onMessage = vi.fn();
    const input = fakeInput('Minilab3 MIDI');
    const nav = { requestMIDIAccess: async () => fakeAccess([input]) } as unknown as Navigator;
    await connectMidi({ onMessage, onStatus: vi.fn(), nav });
    input.onmidimessage!({ data: new Uint8Array([0xb0, 74, 10]) });
    input.onmidimessage!({ data: new Uint8Array([0xf8]) });
    expect(onMessage).toHaveBeenCalledTimes(1);
    expect(onMessage).toHaveBeenCalledWith({ type: 'cc', channel: 0, number: 74, value: 10 }, 'Minilab3 MIDI');
  });

  test('disconnect detaches handlers', async () => {
    const input = fakeInput('X');
    const nav = { requestMIDIAccess: async () => fakeAccess([input]) } as unknown as Navigator;
    const disconnect = await connectMidi({ onMessage: vi.fn(), onStatus: vi.fn(), nav });
    disconnect();
    expect(input.onmidimessage).toBeNull();
  });
});
