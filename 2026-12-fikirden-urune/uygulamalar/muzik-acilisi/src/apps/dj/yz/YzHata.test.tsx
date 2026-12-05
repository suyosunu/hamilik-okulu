// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, test } from 'vitest';
import type { YzDurum, YzDurumAdi } from './oynatici';
import { YzHata } from './YzHata';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const durum = (d: YzDurumAdi, ek: Partial<YzDurum> = {}): YzDurum => ({
  durum: d, adim: 0, bolum: 1, bolumAdi: 'Giriş', kalanSn: 120, kod: '', hata: null, ...ek,
});

let kap: HTMLDivElement;
let kok: Root;
beforeEach(() => {
  kap = document.createElement('div');
  document.body.appendChild(kap);
  kok = createRoot(kap);
});
afterEach(() => {
  act(() => kok.unmount());
  kap.remove();
});

const ciz = (d: YzDurum) => act(() => kok.render(<YzHata durum={d} />));

test("'bos' ve hata varken kısa Türkçe satırı gösterir", () => {
  ciz(durum('bos', { hata: 'Ses başlatılamadı' }));
  expect(kap.querySelector('.yz-hata-satir')?.textContent).toBe('Ses başlatılamadı');
});

test('hata yoksa ya da yeni başlatma sürerken hiçbir şey göstermez', () => {
  ciz(durum('bos'));
  expect(kap.innerHTML).toBe('');
  ciz(durum('basliyor', { hata: null }));
  expect(kap.innerHTML).toBe('');
});
