import { describe, expect, test } from 'vitest';
import { renklendir } from './renk';

describe('kod renklendirme', () => {
  test('tırnak içi, fonksiyon adı ve $: / setcpm ayrılır', () => {
    expect(renklendir('$: s("bd*4").bank("RolandTR909")')).toEqual([
      { metin: '$:', tur: 'anahtar' },
      { metin: ' ', tur: 'duz' },
      { metin: 's', tur: 'fonksiyon' },
      { metin: '(', tur: 'duz' },
      { metin: '"bd*4"', tur: 'metin' },
      { metin: ').', tur: 'duz' },
      { metin: 'bank', tur: 'fonksiyon' },
      { metin: '(', tur: 'duz' },
      { metin: '"RolandTR909"', tur: 'metin' },
      { metin: ')', tur: 'duz' },
    ]);
  });

  test('setcpm anahtar rengindedir', () => {
    expect(renklendir('setcpm(30)')).toEqual([
      { metin: 'setcpm', tur: 'anahtar' },
      { metin: '(30)', tur: 'duz' },
    ]);
  });

  test('kapanmamış tırnak satır sonuna kadar metindir; parçalar satırı eksiksiz verir', () => {
    const satir = 'note("c2 eb2';
    const parcalar = renklendir(satir);
    expect(parcalar.at(-1)).toEqual({ metin: '"c2 eb2', tur: 'metin' });
    expect(parcalar.map((p) => p.metin).join('')).toBe(satir);
  });

  test('parantezsiz ad düz kalır', () => {
    expect(renklendir('room .6')).toEqual([{ metin: 'room .6', tur: 'duz' }]);
  });
});
