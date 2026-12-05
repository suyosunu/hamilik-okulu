import { describe, expect, test, vi } from 'vitest';
import { drumMapUrl, LOCAL_DRUM_MAP, REMOTE_DRUM_MAP } from './sampleSource';

const yanit = (ok: boolean, contentType: string) =>
  ({ ok, headers: new Headers({ 'content-type': contentType }) }) as unknown as Response;

describe('davul haritası kaynağı', () => {
  test('yerel JSON varsa yerel adres', async () => {
    const fetchFn = vi.fn(async () => yanit(true, 'application/json')) as unknown as typeof fetch;
    expect(await drumMapUrl(fetchFn)).toBe(LOCAL_DRUM_MAP);
  });

  test('404 ise uzak adres', async () => {
    const fetchFn = vi.fn(async () => yanit(false, 'text/plain')) as unknown as typeof fetch;
    expect(await drumMapUrl(fetchFn)).toBe(REMOTE_DRUM_MAP);
  });

  test('HTML dönerse uzak adres (SPA yedek sayfası)', async () => {
    const fetchFn = vi.fn(async () => yanit(true, 'text/html; charset=utf-8')) as unknown as typeof fetch;
    expect(await drumMapUrl(fetchFn)).toBe(REMOTE_DRUM_MAP);
  });

  test('fetch hata atarsa uzak adres', async () => {
    const fetchFn = vi.fn(async () => { throw new Error('ağ yok'); }) as unknown as typeof fetch;
    expect(await drumMapUrl(fetchFn)).toBe(REMOTE_DRUM_MAP);
  });

  test('HEAD isteği atar', async () => {
    const fetchFn = vi.fn(async () => yanit(true, 'application/json'));
    await drumMapUrl(fetchFn as unknown as typeof fetch);
    expect(fetchFn).toHaveBeenCalledWith(LOCAL_DRUM_MAP, { method: 'HEAD' });
  });
});
