import { describe, expect, test } from 'vitest';
import { generate } from './codegen';
import { tranceSong } from './presets/trance';
import type { SongState } from './song';

const withChannels = (patch: Record<string, boolean>, s: SongState = tranceSong): SongState => ({
  ...s,
  channels: s.channels.map((c) => (c.id in patch ? { ...c, muted: patch[c.id] } : c)),
});

/** Kanalın kod bloğu: "$: " ya da "_$: " ile başlayan satırdan bir sonraki bloğa kadar */
function block(code: string, marker: string): string {
  const parts = code.split(/\n(?=_?\$: )/);
  const found = parts.find((p) => p.includes(marker));
  if (!found) throw new Error(`block not found: ${marker}`);
  return found;
}

describe('generate', () => {
  test('sets tempo as cycles per minute (1 cycle = 1 bar)', () => {
    expect(generate(tranceSong)).toContain('setcpm(34.5)');
  });

  test('includes the acidenv prelude', () => {
    expect(generate(tranceSong)).toContain("register('acidenv'");
  });

  test('unmuted channel starts with "$: ", muted with "_$: "', () => {
    const code = generate(withChannels({ arp: false, clap: true }));
    expect(block(code, 'sawtooth').startsWith('$: ')).toBe(true);
    expect(block(code, '~ cp ~ cp').startsWith('_$: ')).toBe(true);
  });

  test('fills every placeholder and formats numbers', () => {
    const code = generate(tranceSong);
    expect(code).not.toMatch(/\{[a-z]+\}/);
    expect(block(code, 'sawtooth')).toContain('.acidenv(0.87)');
  });

  test('applies transpose', () => {
    expect(block(generate({ ...tranceSong, transpose: 3 }), 'sawtooth')).toContain('.transpose(-12 + 3)');
  });

  test('every block ends with gain (times master) and orbit', () => {
    const code = generate({ ...tranceSong, master: { gain: 0.5, filter: 1 } });
    expect(block(code, 'sawtooth')).toMatch(/\.gain\(0\.4\)\.o\(3\)\s*$/);
  });

  test('kick ducks only unmuted ducked channels', () => {
    const code = generate(withChannels({ arp: false, pad: false, hats: true, noise: true }));
    const kick = block(code, 's("bd!4")');
    expect(kick).toContain('.duck("3:4")');
    expect(kick).toContain('.duckdepth(0.8)');
    expect(kick).toContain('.duckattack(0.16)');
  });

  test('kick has no duck when every ducked channel is muted', () => {
    const code = generate(withChannels({ arp: true, pad: true, hats: true, noise: true }));
    expect(block(code, 's("bd!4")')).not.toContain('.duck(');
  });

  test('master filter uses the separate DJ filter (neutral 0.5) so it never overrides channel or fx filters', () => {
    expect(generate(tranceSong)).toContain('all(x => x.djf(0.5))');
    expect(generate({ ...tranceSong, master: { gain: 1, filter: 0.5 } })).toContain('all(x => x.djf(0.25))');
    const code = generate({ ...tranceSong, master: { gain: 1, filter: 0.3 }, fx: [{ id: 'lowpass' }] });
    expect(code).not.toMatch(/all\(x => x\.lpf/);
    expect(code).toContain('.lpf(400).lpenv(0)');
  });

  test('never emits strudel.cc editor-only widgets', () => {
    const code = generate(tranceSong);
    for (const bad of ['slider(', '_pianoroll', '_scope']) expect(code).not.toContain(bad);
  });
});

describe('generate: sounds', () => {
  const withSound = (id: string, sound: string): SongState => ({
    ...tranceSong,
    channels: tranceSong.channels.map((c) => (c.id === id ? { ...c, sound, muted: false } : c)),
  });
  test('default sounds match the original track', () => {
    const code = generate(tranceSong);
    expect(block(code, '<0 4 0 9 7>')).toContain('.s("sawtooth")');
    expect(block(code, 's("bd!4")')).toContain('.bank("RolandTR909")');
  });
  test('synth, drum kit and noise sounds are filled in', () => {
    expect(block(generate(withSound('arp', 'square')), '<0 4 0 9 7>')).toContain('.s("square")');
    expect(block(generate(withSound('kick', 'RolandTR808')), 's("bd!4")')).toContain('.bank("RolandTR808")');
    expect(generate(withSound('noise', 'pink'))).toContain('s("pink").struct("x*4")');
  });
});

describe('generate: fx', () => {
  test('no fx → no fx calls', () => {
    const code = generate(tranceSong);
    for (const bad of ['ribbon(', 'hpf(', 'mask(']) expect(code).not.toContain(bad);
  });
  test('fx go before gain on every channel except the kick', () => {
    const code = generate({ ...tranceSong, fx: [{ id: 'highpass' }] });
    expect(block(code, '<0 4 0 9 7>')).toMatch(/\.hpf\(1500\)\s*\.gain\(/);
    expect(block(code, 's("bd!4")')).not.toContain('hpf');
  });
});
