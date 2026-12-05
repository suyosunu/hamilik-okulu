// @vitest-environment jsdom
import { describe, expect, test } from 'vitest';
import { keyToAction } from './shortcuts';

const ev = (key: string, extra: Partial<{ target: EventTarget | null; repeat: boolean }> = {}) => ({
  key, target: document.body, repeat: false, ...extra,
});

describe('keyToAction', () => {
  test('1-6 toggle channels in order', () => {
    expect(keyToAction(ev('1'))).toEqual({ kind: 'song', action: { type: 'toggleChannel', channelId: 'arp' }, when: 'quantized' });
    expect(keyToAction(ev('6'))).toMatchObject({ action: { channelId: 'noise' } });
  });
  test('Q-T apply scenes, case-insensitive', () => {
    expect(keyToAction(ev('q'))).toEqual({ kind: 'song', action: { type: 'applyScene', sceneId: 'intro' }, when: 'quantized' });
    expect(keyToAction(ev('Q'))).toMatchObject({ action: { sceneId: 'intro' } });
    expect(keyToAction(ev('t'))).toMatchObject({ action: { sceneId: 'outro' } });
  });
  test('space toggles transport, m toggles key mode', () => {
    expect(keyToAction(ev(' '))).toEqual({ kind: 'transport', op: 'toggle' });
    expect(keyToAction(ev('m'))).toEqual({ kind: 'keyMode', op: 'toggle' });
  });
  test('key repeat is ignored', () => {
    expect(keyToAction(ev('1', { repeat: true }))).toBeNull();
  });
  test('typing in an input is ignored', () => {
    expect(keyToAction(ev('1', { target: document.createElement('input') }))).toBeNull();
  });
  test('sliders and radio buttons keep shortcuts working', () => {
    const range = document.createElement('input');
    range.type = 'range';
    const radio = document.createElement('input');
    radio.type = 'radio';
    expect(keyToAction(ev('1', { target: range }))).not.toBeNull();
    expect(keyToAction(ev('q', { target: radio }))).not.toBeNull();
  });
  test('number fields (BPM) block shortcuts', () => {
    const num = document.createElement('input');
    num.type = 'number';
    expect(keyToAction(ev('1', { target: num }))).toBeNull();
  });
  test('unmapped key returns null', () => {
    expect(keyToAction(ev('z'))).toBeNull();
  });
});
