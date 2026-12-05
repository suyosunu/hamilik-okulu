// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { tamEkranDegisti, tamEkranDegistir } from './tamEkran';

const mikro = () => new Promise<void>((r) => setTimeout(r, 0));

let tamEkrandaki: Element | null = null;
let klavye: { lock: ReturnType<typeof vi.fn>; unlock: ReturnType<typeof vi.fn> } | undefined;
const iste = vi.fn(async () => {
  tamEkrandaki = document.documentElement;
});
const cik = vi.fn(async () => {
  tamEkrandaki = null;
});

beforeEach(() => {
  tamEkrandaki = null;
  iste.mockClear();
  cik.mockClear();
  klavye = { lock: vi.fn(async (_t: string[]) => {}), unlock: vi.fn() };
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => tamEkrandaki });
  Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: cik });
  Object.defineProperty(document.documentElement, 'requestFullscreen', { configurable: true, value: iste });
  Object.defineProperty(navigator, 'keyboard', { configurable: true, get: () => klavye });
});

afterEach(() => {
  delete (document as { fullscreenElement?: unknown }).fullscreenElement;
  delete (document as { exitFullscreen?: unknown }).exitFullscreen;
  delete (document.documentElement as { requestFullscreen?: unknown }).requestFullscreen;
  delete (navigator as { keyboard?: unknown }).keyboard;
});

describe('tam ekran', () => {
  test('tam ekrana geçince Esc kilitlenir (Esc tam ekrandan çıkarmasın, sustursun)', async () => {
    tamEkranDegistir();
    expect(iste).toHaveBeenCalledTimes(1);
    await mikro();
    expect(klavye!.lock).toHaveBeenCalledWith(['Escape']);
  });

  test('tam ekrandayken tekrar çağrılınca çıkar; çıkış olayında kilit açılır', async () => {
    tamEkrandaki = document.documentElement;
    tamEkranDegistir();
    expect(cik).toHaveBeenCalledTimes(1);
    await mikro();
    tamEkranDegisti();
    expect(klavye!.unlock).toHaveBeenCalledTimes(1);
  });

  test('tam ekrana girişte gelen değişim olayı kilidi açmaz', () => {
    tamEkrandaki = document.documentElement;
    tamEkranDegisti();
    expect(klavye!.unlock).not.toHaveBeenCalled();
  });

  test('tam ekran reddedilirse kilitlenmez', async () => {
    iste.mockRejectedValueOnce(new Error('izin yok'));
    tamEkranDegistir();
    await mikro();
    expect(klavye!.lock).not.toHaveBeenCalled();
  });

  test('Keyboard Lock yoksa ya da hata verirse sessizce geçer', async () => {
    klavye!.lock.mockRejectedValueOnce(new Error('desteklenmiyor'));
    tamEkranDegistir();
    await mikro();
    expect(klavye!.lock).toHaveBeenCalled();
    klavye = undefined;
    tamEkrandaki = null;
    expect(() => tamEkranDegistir()).not.toThrow();
    await mikro();
    expect(() => tamEkranDegisti()).not.toThrow();
  });
});
