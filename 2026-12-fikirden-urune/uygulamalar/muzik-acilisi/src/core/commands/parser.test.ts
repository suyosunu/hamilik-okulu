import { describe, expect, test } from 'vitest';
import { tranceSong } from '../presets/trance';
import { parseCommand } from './parser';
import { COMMAND_PRESETS } from './presets';

const p = (text: string) => parseCommand(text, tranceSong);
const song = (text: string) => p(text).actions.map((a) => (a.kind === 'song' ? a.action : a));

describe('parseCommand: channels on/off', () => {
  test('mute and unmute with Turkish suffixes', () => {
    expect(song("arp'ı kapat")).toEqual([{ type: 'setMuted', channelId: 'arp', muted: true }]);
    expect(song('noise aç')).toEqual([{ type: 'setMuted', channelId: 'noise', muted: false }]);
    expect(song('gürültüyü aç')).toEqual([{ type: 'setMuted', channelId: 'noise', muted: false }]);
    expect(song("arp'ı sessiz yap")).toEqual([{ type: 'setMuted', channelId: 'arp', muted: true }]);
  });
  test('"davullar" means kick, clap and hats', () => {
    expect(song('davulları kapat')).toEqual([
      { type: 'setMuted', channelId: 'kick', muted: true },
      { type: 'setMuted', channelId: 'clap', muted: true },
      { type: 'setMuted', channelId: 'hats', muted: true },
    ]);
  });
  test('channel changes are quantized', () => {
    expect(p('arp kapat').actions[0]).toMatchObject({ kind: 'song', when: 'quantized' });
  });
});

describe('parseCommand: sounds', () => {
  test('synth waves', () => {
    expect(song('arp kare')).toEqual([{ type: 'setSound', channelId: 'arp', sound: 'square' }]);
    expect(song("arp'ı supersaw yap")).toEqual([{ type: 'setSound', channelId: 'arp', sound: 'supersaw' }]);
    expect(song('pad üçgen olsun')).toEqual([{ type: 'setSound', channelId: 'pad', sound: 'triangle' }]);
  });
  test('drum kits and noise colours', () => {
    expect(song('kick 808')).toEqual([{ type: 'setSound', channelId: 'kick', sound: 'RolandTR808' }]);
    expect(song('davulları 707 yap')).toEqual(
      ['kick', 'clap', 'hats'].map((channelId) => ({ type: 'setSound', channelId, sound: 'RolandTR707' })),
    );
    expect(song('noise pembe')).toEqual([{ type: 'setSound', channelId: 'noise', sound: 'pink' }]);
  });
  test('a sound the channel does not have is not understood', () => {
    const r = p('arp 808');
    expect(r.actions).toEqual([]);
    expect(r.unknown).toEqual(['arp 808']);
  });
});

describe('parseCommand: scenes, tempo, key, transport', () => {
  test('scenes', () => {
    expect(song('drop')).toEqual([{ type: 'applyScene', sceneId: 'drop' }]);
    expect(song("breakdown'a geç")).toEqual([{ type: 'applyScene', sceneId: 'breakdown' }]);
    expect(song('build-up')).toEqual([{ type: 'applyScene', sceneId: 'buildup' }]);
  });
  test('tempo', () => {
    expect(song('tempo 140')).toEqual([{ type: 'setBpm', bpm: 140 }]);
    expect(song('BPM 128')).toEqual([{ type: 'setBpm', bpm: 128 }]);
    expect(p('tempo 140').actions[0]).toMatchObject({ when: 'now' });
  });
  test('key uses the same nearest-octave rule as the keyboard', () => {
    expect(song('ton re')).toEqual([{ type: 'setTranspose', semitones: -5 }]);
    expect(song('la minör')).toEqual([{ type: 'setTranspose', semitones: 2 }]);
    expect(song('tonu fa# yap')).toEqual([{ type: 'setTranspose', semitones: -1 }]);
    expect(song('ton sol')).toEqual([{ type: 'setTranspose', semitones: 0 }]);
  });
  test('transport', () => {
    expect(p('başlat').actions).toEqual([{ kind: 'transport', op: 'play' }]);
    expect(p('durdur').actions).toEqual([{ kind: 'transport', op: 'stop' }]);
  });
});

describe('parseCommand: parameters', () => {
  test('percent, decimal and words', () => {
    expect(song('arp filtresi %50')).toEqual([{ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 0.5 }]);
    expect(song('hats ses 0.3')).toEqual([{ type: 'setParam', channelIds: ['hats'], param: 'gain', value: 0.3 }]);
    expect(song('pad filtre aç')).toEqual([{ type: 'setParam', channelIds: ['pad'], param: 'filter', value: 1 }]);
    expect(song('arp delay kapat')).toEqual([{ type: 'setParam', channelIds: ['arp'], param: 'delay', value: 0 }]);
  });
  test('relative changes use the current value', () => {
    expect(song('arp filtre arttır')).toEqual([{ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 1 }]);
    expect(song('arp filtre azalt')).toEqual([{ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 0.67 }]);
  });
  test('master', () => {
    expect(song('master filtre %30')).toEqual([{ type: 'setMaster', key: 'filter', value: 0.3 }]);
    expect(song('genel ses %80')).toEqual([{ type: 'setMaster', key: 'gain', value: 0.8 }]);
  });
  test('a parameter the channel does not have is not understood', () => {
    expect(p('kick delay %50').unknown).toEqual(['kick delay %50']);
  });
});

describe('parseCommand: sentences', () => {
  test('several commands joined by ve / , / sonra', () => {
    expect(song('kick 808 ve tempo 140, drop')).toEqual([
      { type: 'setSound', channelId: 'kick', sound: 'RolandTR808' },
      { type: 'setBpm', bpm: 140 },
      { type: 'applyScene', sceneId: 'drop' },
    ]);
  });
  test('understood parts run, the rest is reported', () => {
    const r = p('arp kapat ve bana bir kahve yap');
    expect(r.actions).toHaveLength(1);
    expect(r.unknown).toEqual(['bana bir kahve yap']);
  });
  test('empty text', () => {
    expect(p('   ')).toEqual({ actions: [], unknown: [] });
  });
  test('Turkish capitals (İ, I) are normalised', () => {
    expect(song('İNTRO')).toEqual([{ type: 'applyScene', sceneId: 'intro' }]);
  });
});

describe('command presets', () => {
  test('every preset is fully understood', () => {
    for (const preset of COMMAND_PRESETS) {
      const r = p(preset.text);
      expect(r.unknown, preset.text).toEqual([]);
      expect(r.actions.length, preset.text).toBeGreaterThan(0);
    }
  });
});
