import { describe, it, expect } from 'vitest';
import { tusEylemi, yenilemeTusu } from './tuslar';

const t = (key: string, ctrlKey = false, metaKey = false, altKey = false) => ({ key, ctrlKey, metaKey, altKey });

describe('tusEylemi', () => {
  it('ileri tuşları', () => {
    for (const k of ['ArrowRight', 'PageDown', ' ']) expect(tusEylemi(t(k), false)).toBe('ileri');
  });

  it('geri tuşları', () => {
    for (const k of ['ArrowLeft', 'PageUp']) expect(tusEylemi(t(k), false)).toBe('geri');
  });

  it('Escape susturur, f tam ekran', () => {
    expect(tusEylemi(t('Escape'), false)).toBe('sustur');
    expect(tusEylemi(t('f'), false)).toBe('tamEkran');
  });

  it('Ctrl+Enter ve Meta+Enter çalar', () => {
    expect(tusEylemi(t('Enter', true), false)).toBe('cal');
    expect(tusEylemi(t('Enter', false, true), false)).toBe('cal');
  });

  it('düz Enter bir şey yapmaz', () => {
    expect(tusEylemi(t('Enter'), false)).toBeNull();
  });

  it('düzenleyicide gezinme tuşları yok sayılır', () => {
    for (const k of ['ArrowRight', 'ArrowLeft', ' ', 'PageDown', 'PageUp', 'f']) {
      expect(tusEylemi(t(k), true)).toBeNull();
    }
    expect(tusEylemi(t('Escape'), true)).toBe('sustur');
    expect(tusEylemi(t('Enter', true), true)).toBe('cal');
  });

  it('bilinmeyen tuş null', () => {
    expect(tusEylemi(t('x'), false)).toBeNull();
    expect(tusEylemi(t('Tab'), false)).toBeNull();
  });

  it('Ctrl ile birlikte gezinme tuşları tetiklenmez', () => {
    expect(tusEylemi(t('ArrowRight', true), false)).toBeNull();
    expect(tusEylemi(t('f', true), false)).toBeNull();
  });

  it('Alt ile birlikte hiçbir tuş tetiklenmez', () => {
    expect(tusEylemi(t('ArrowLeft', false, false, true), false)).toBeNull();
    expect(tusEylemi(t('ArrowRight', false, false, true), false)).toBeNull();
    expect(tusEylemi(t('Escape', false, false, true), false)).toBeNull();
  });
});

describe('yenilemeTusu', () => {
  const y = (key: string, ctrlKey = false, metaKey = false, shiftKey = false) => ({ key, ctrlKey, metaKey, shiftKey });
  it('F5 (Shift/Ctrl ile de) ve Ctrl/Cmd+R yenileme tuşudur', () => {
    for (const e of [y('F5'), y('F5', false, false, true), y('F5', true), y('r', true), y('R', true, false, true), y('r', false, true)]) {
      expect(yenilemeTusu(e)).toBe(true);
    }
  });
  it('düz r ve diğer tuşlar değildir', () => {
    for (const e of [y('r'), y('R', false, false, true), y('F4'), y('Enter', true)]) expect(yenilemeTusu(e)).toBe(false);
  });
});
