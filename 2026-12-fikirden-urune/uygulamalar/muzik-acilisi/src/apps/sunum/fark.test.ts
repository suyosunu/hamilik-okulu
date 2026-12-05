import { describe, expect, test } from 'vitest';
import { degisenSatirlar } from './fark';

describe('değişen satırlar', () => {
  test('yeni eklenen satır → onun indeksi', () => {
    expect(degisenSatirlar('a\nb', 'a\nb\nc')).toEqual([2]);
    expect(degisenSatirlar('a\nc', 'a\nb\nc')).toEqual([1]);
  });

  test('değişen satır → onun indeksi', () => {
    expect(degisenSatirlar('setcpm(30)\nx.lpf(600)', 'setcpm(30)\nx.lpf(2000)')).toEqual([1]);
  });

  test('aynı kod → boş', () => {
    expect(degisenSatirlar('a\nb', 'a\nb')).toEqual([]);
  });

  test('null → boş', () => {
    expect(degisenSatirlar(null, 'a\nb')).toEqual([]);
  });
});
