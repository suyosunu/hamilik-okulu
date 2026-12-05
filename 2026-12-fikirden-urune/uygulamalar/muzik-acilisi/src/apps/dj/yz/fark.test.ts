import { describe, expect, test } from 'vitest';
import { degisenSatirlar } from './fark';

describe('degisenSatirlar', () => {
  test('yeni eklenen satırın indeksi döner', () => {
    expect(degisenSatirlar('a\nb', 'a\nb\nc')).toEqual([2]);
  });

  test('değişen satırın indeksi döner', () => {
    expect(degisenSatirlar('a\nb\nc', 'a\nB\nc')).toEqual([1]);
  });

  test('aynı kod → boş', () => {
    expect(degisenSatirlar('a\nb', 'a\nb')).toEqual([]);
  });

  test('önceki yoksa (null) → boş', () => {
    expect(degisenSatirlar(null, 'a\nb')).toEqual([]);
  });

  test('yeri değişen ama içeriği aynı satır vurgulanmaz', () => {
    expect(degisenSatirlar('a\nb\nc', 'a\nx\nb\nc')).toEqual([1]);
  });
});
