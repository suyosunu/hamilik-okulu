import { describe, expect, test } from 'vitest';
import { genreById } from '../presets/genres';
import { tranceSong } from '../presets/trance';
import { parseCommand } from './parser';

// Kod incelemesinde bulunan, yanlış değişiklik üreten girdiler. Söz: yanlış yapmaktansa "anlaşılmadı".
const p = (text: string) => parseCommand(text, tranceSong);
const song = (text: string) => p(text).actions.map((a) => (a.kind === 'song' ? a.action : a));
const nothing = (text: string) => {
  const r = p(text);
  expect(r.actions, text).toEqual([]);
  expect(r.unknown.length, text).toBeGreaterThan(0);
};

describe('Turkish decimal comma', () => {
  test('"0,8" is a number, not two commands', () => {
    expect(song('master ses 0,8')).toEqual([{ type: 'setMaster', key: 'gain', value: 0.8 }]);
    expect(song('arp filtre 0,5')).toEqual([{ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 0.5 }]);
  });
  test('a comma between words still separates commands', () => {
    expect(song('drop, tempo 140')).toHaveLength(2);
  });
});

describe('relative amounts', () => {
  test('a number with arttır/azalt is a change, not a new value', () => {
    expect(song('arp filtresini %10 arttır')).toEqual([{ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 0.97 }]);
    expect(song('arp filtresini 20 azalt')).toEqual([{ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 0.67 }]);
  });
  test('"kıs" and "biraz" are gentle, not all the way', () => {
    expect(song('hats sesini biraz kıs')).toEqual([{ type: 'setParam', channelIds: ['hats'], param: 'gain', value: 0.4 }]);
    expect(song('arp delay kıs')).toEqual([{ type: 'setParam', channelIds: ['arp'], param: 'delay', value: 0.4 }]);
    expect(song('pad filtre biraz aç')).toEqual([{ type: 'setParam', channelIds: ['pad'], param: 'filter', value: 1 }]);
    expect(song('arp delay tamamen kıs')).toEqual([{ type: 'setParam', channelIds: ['arp'], param: 'delay', value: 0 }]);
  });
  test('bare numbers between 1 and 10 are ambiguous', () => {
    nothing('arp ses 5');
    nothing('arp filtre 1.5');
    expect(song('hats ses 50')).toEqual([{ type: 'setParam', channelIds: ['hats'], param: 'gain', value: 0.5 }]);
  });
});

describe('exclusions, negations and mixed verbs are not guessed', () => {
  test.each([
    'davul hariç her şeyi kapat',
    'kick hariç davulları kapat',
    'kick kapat clap aç',
    "kick'i kapatıp clap'i aç",
    'sadece arp kalsın',
    'arp dışında hepsini kapat',
  ])('%s', (text) => nothing(text));

  test('"ama" separates commands', () => {
    expect(song('davulları aç ama clap kapat')).toEqual([
      { type: 'setMuted', channelId: 'kick', muted: false },
      { type: 'setMuted', channelId: 'clap', muted: false },
      { type: 'setMuted', channelId: 'hats', muted: false },
      { type: 'setMuted', channelId: 'clap', muted: true },
    ]);
  });
});

describe('words that only look like commands', () => {
  test('"mi" as a question particle is not the note Mi', () => {
    nothing('tonu yükselt mi');
  });
  test('"genel" as an adverb does not redirect to the master', () => {
    expect(song('genel olarak arp filtresini aç')).toEqual([{ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 1 }]);
  });
  test('short channel names do not match longer unrelated words', () => {
    nothing('hatayı kapat');
    nothing('padişahı kapat');
  });
  test('known suffixed forms still work', () => {
    expect(song("hats'ı kapat")).toEqual([{ type: 'setMuted', channelId: 'hats', muted: true }]);
    expect(song('arpej kapat')).toEqual([{ type: 'setMuted', channelId: 'arp', muted: true }]);
    expect(song('pad sesini %50 yap')).toEqual([{ type: 'setParam', channelIds: ['pad'], param: 'gain', value: 0.5 }]);
  });
});

describe('channel lists share the verb that follows', () => {
  test('"kick, clap ve hats kapat" and "arp ve pad\'i kapat"', () => {
    expect(song('kick, clap ve hats kapat')).toEqual(
      ['kick', 'clap', 'hats'].map((channelId) => ({ type: 'setMuted', channelId, muted: true })),
    );
    expect(song("arp ve pad'i kapat")).toEqual(
      ['arp', 'pad'].map((channelId) => ({ type: 'setMuted', channelId, muted: true })),
    );
    expect(song('arp ve pad supersaw')).toEqual(
      ['arp', 'pad'].map((channelId) => ({ type: 'setSound', channelId, sound: 'supersaw' })),
    );
  });
  test('a list with no verb after it is not understood', () => {
    expect(p('arp ve pad').unknown).toEqual(['arp, pad']);
    expect(p('arp ve pad').actions).toEqual([]);
  });
});

describe('genres in commands', () => {
  const house = genreById('house')!.song;
  const hp = (text: string) => parseCommand(text, house).actions.map((a) => (a.kind === 'song' ? a.action : a));
  test('genre switching words', () => {
    expect(song('house')).toEqual([{ type: 'setGenre', genreId: 'house' }]);
    expect(song("techno'ya geç")).toEqual([{ type: 'setGenre', genreId: 'techno' }]);
    expect(song('trance')).toEqual([{ type: 'setGenre', genreId: 'trance' }]);
  });
  test('genre-specific slot names', () => {
    expect(hp('piyanoyu kapat')).toEqual([{ type: 'setMuted', channelId: 'pad', muted: true }]);
    expect(hp('bas filtre %40')).toEqual([{ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 0.4 }]);
    expect(hp('shaker aç')).toEqual([{ type: 'setMuted', channelId: 'noise', muted: false }]);
  });
  test('general slot names still work in every genre', () => {
    expect(hp('pad kapat')).toEqual([{ type: 'setMuted', channelId: 'pad', muted: true }]);
  });
  test('"ton" follows the genre root', () => {
    expect(hp('ton la')).toEqual([{ type: 'setTranspose', semitones: 0 }]);
    expect(hp('ton do')).toEqual([{ type: 'setTranspose', semitones: 3 }]);
  });
  test('slot names of another genre are not understood', () => {
    expect(parseCommand('piyanoyu kapat', tranceSong).unknown).toEqual(['piyanoyu kapat']);
  });
});

describe('genre words (review)', () => {
  test('common Turkish spellings', () => {
    expect(song('tekno')).toEqual([{ type: 'setGenre', genreId: 'techno' }]);
    expect(song("trans'a geç")).toEqual([{ type: 'setGenre', genreId: 'trance' }]);
  });
  test('a genre word mixed with another intent in one part is not guessed', () => {
    nothing('house drop');
    nothing('techno başlat');
  });
  test('parts after a genre switch use the new genre names', () => {
    expect(song('house ve piyano kapat')).toEqual([
      { type: 'setGenre', genreId: 'house' },
      { type: 'setMuted', channelId: 'pad', muted: true },
    ]);
  });
});

describe('pattern commands', () => {
  test('channel + field + pattern', () => {
    expect(song('arp akor <5 _ _ 3>*2')).toEqual([{ type: 'setPattern', channelId: 'arp', name: 'chords', value: '<5 _ _ 3>*2' }]);
    expect(song('kick ritim bd*4 ~ bd')).toEqual([{ type: 'setPattern', channelId: 'kick', name: 'rhythm', value: 'bd*4 ~ bd' }]);
    expect(song('arp notalar 0 2 4 7')).toEqual([{ type: 'setPattern', channelId: 'arp', name: 'notes', value: '0 2 4 7' }]);
  });
  test('quotes keep commas and "ve" inside the pattern', () => {
    expect(song('hats ritim "[~ hh]*4, oh ve" ve drop')).toEqual([
      { type: 'setPattern', channelId: 'hats', name: 'rhythm', value: '[~ hh]*4, oh ve' },
      { type: 'applyScene', sceneId: 'drop' },
    ]);
  });
  test('invalid pattern or a field the channel does not have is not understood', () => {
    nothing('arp akor <5 _ _');
    nothing('kick akor 0 2');
    nothing('pad ritim x');
  });
  test('pattern changes are quantized', () => {
    expect(p('arp akor <0 3>').actions[0]).toMatchObject({ when: 'quantized' });
  });
});

describe('pattern commands do not hijack normal commands (review)', () => {
  const house = genreById('house')!.song;
  const hp = (text: string) => parseCommand(text, house).actions.map((a) => (a.kind === 'song' ? a.action : a));
  test('"bas akor kapat" mutes bass and piano', () => {
    expect(hp('bas akor kapat')).toEqual([
      { type: 'setMuted', channelId: 'arp', muted: true },
      { type: 'setMuted', channelId: 'pad', muted: true },
    ]);
  });
  test('"kick ritmini kapat" mutes the kick', () => {
    expect(hp('kick ritmini kapat')).toEqual([{ type: 'setMuted', channelId: 'kick', muted: true }]);
  });
  test('"kick akor kapat" in house mutes kick and piano', () => {
    expect(hp('kick akor kapat')).toEqual([
      { type: 'setMuted', channelId: 'kick', muted: true },
      { type: 'setMuted', channelId: 'pad', muted: true },
    ]);
  });
  test('pattern commands still work in house', () => {
    expect(hp('bas akor <0 3 5>')).toEqual([{ type: 'setPattern', channelId: 'arp', name: 'chords', value: '<0 3 5>' }]);
  });
  test('an unquoted pattern cut by a comma or "ve" is not applied half-way', () => {
    const r = parseCommand('hats ritim [~ oh]*4, hh*8', house);
    expect(r.actions).toEqual([]);
    expect(r.unknown.join(' ')).toContain('hh*8');
    expect(parseCommand('bas notalar 0 ve 3', house).actions).toEqual([]);
  });
  test('a pattern command followed by a real command still applies both', () => {
    expect(song('arp akor <0 3>*2 ve drop')).toEqual([
      { type: 'setPattern', channelId: 'arp', name: 'chords', value: '<0 3>*2' },
      { type: 'applyScene', sceneId: 'drop' },
    ]);
  });
});

describe('tempo glide commands', () => {
  const acts = (text: string) => p(text).actions;
  test('target tempo over N bars', () => {
    expect(acts("tempo 145'e 8 ölçüde çık")).toEqual([{ kind: 'tempoGlide', target: 145, bars: 8 }]);
    expect(acts("tempoyu 16 ölçüde 128'e indir")).toEqual([{ kind: 'tempoGlide', target: 128, bars: 16 }]);
  });
  test('without a bar count the glide takes 8 bars', () => {
    expect(acts("tempoyu 140'a yavaşça çıkar")).toEqual([{ kind: 'tempoGlide', target: 140, bars: 8 }]);
  });
  test('relative change', () => {
    expect(acts('tempo +4 8 ölçüde')).toEqual([{ kind: 'tempoGlide', delta: 4, bars: 8 }]);
    expect(acts('tempo -6 4 ölçüde')).toEqual([{ kind: 'tempoGlide', delta: -6, bars: 4 }]);
  });
  test('a plain tempo is still immediate', () => {
    expect(song('tempo 140')).toEqual([{ type: 'setBpm', bpm: 140 }]);
  });
  test('unreasonable glides are not understood', () => {
    nothing("tempo 145'e 0 ölçüde çık");
    nothing("tempo 145'e 500 ölçüde çık");
  });
});
