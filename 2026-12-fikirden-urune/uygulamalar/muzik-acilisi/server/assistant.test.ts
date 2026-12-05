import { describe, expect, test, vi } from 'vitest';
import { tranceSong } from '../src/core/presets/trance';
import { checkRequest, handleAssistant } from './assistant';

describe('handleAssistant', () => {
  test('without an API key it answers 503 no-key and never calls Claude', async () => {
    const call = vi.fn();
    const res = await handleAssistant({ text: 'daha karanlık', song: tranceSong }, { apiKey: undefined, call });
    expect(res).toEqual({ status: 503, body: { error: 'no-key' } });
    expect(call).not.toHaveBeenCalled();
  });

  test('passes the text and a song summary to Claude and returns validated actions', async () => {
    const call = vi.fn(async () => ({
      reply: 'Filtreyi kıstım.',
      actions: [{ type: 'setParam', channelIds: ['arp'], param: 'filter', value: 0.2 }],
    }));
    const res = await handleAssistant({ text: 'daha karanlık', song: tranceSong }, { apiKey: 'k', call });
    expect(call).toHaveBeenCalledOnce();
    const [system, user] = call.mock.calls[0] as unknown as [string, string];
    // Sistem istemi sabit (önbelleğe alınabilir); parça özeti kullanıcı mesajında
    expect(system).toContain('setParam');
    expect(user).toContain('arp');
    expect(user).toContain('daha karanlık');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ reply: 'Filtreyi kıstım.', actions: [{ type: 'setParam' }] });
  });

  test('bad requests and Claude failures become clear errors', async () => {
    const ok = vi.fn();
    expect((await handleAssistant({ text: '' }, { apiKey: 'k', call: ok })).status).toBe(400);
    const failing = vi.fn(async () => { throw new Error('rate limited'); });
    const res = await handleAssistant({ text: 'x', song: tranceSong }, { apiKey: 'k', call: failing });
    expect(res).toMatchObject({ status: 502, body: { error: 'assistant-failed' } });
  });
});

describe('handleAssistant: context and limits', () => {
  test('sends the whole sentence and what the rules already did', async () => {
    const call = vi.fn(async () => ({ reply: 'ok', actions: [] }));
    await handleAssistant(
      { text: "arp'ı kare yap ve filtresini aç", applied: ['arp → kare'], song: tranceSong },
      { apiKey: 'k', call },
    );
    const [, user] = call.mock.calls[0] as unknown as [string, string];
    expect(user).toContain("arp'ı kare yap ve filtresini aç");
    expect(user).toContain('arp → kare');
  });
  test('rejects very long text', async () => {
    const call = vi.fn();
    const res = await handleAssistant({ text: 'x'.repeat(501), song: tranceSong }, { apiKey: 'k', call });
    expect(res.status).toBe(400);
    expect(call).not.toHaveBeenCalled();
  });
  test('broken actions are dropped, the rest survive', async () => {
    const call = vi.fn(async () => ({ reply: 'ok', actions: [{ type: 'setBpm', bpm: 130 }, { type: 'nope' }] }));
    const res = await handleAssistant({ text: 'x', song: tranceSong }, { apiKey: 'k', call });
    expect(res).toMatchObject({ status: 200, body: { actions: [{ type: 'setBpm', bpm: 130 }], dropped: 1 } });
  });
});

describe('checkRequest (no cross-site use of the API key)', () => {
  const good = { method: 'POST', contentType: 'application/json', origin: 'http://localhost:5173', host: 'localhost:5173', secFetchSite: 'same-origin' };
  test('same-origin JSON POST is allowed', () => {
    expect(checkRequest(good)).toBeNull();
  });
  test('cross-site or non-JSON requests are refused', () => {
    expect(checkRequest({ ...good, secFetchSite: 'cross-site' })).toBe(403);
    expect(checkRequest({ ...good, origin: 'https://evil.example' })).toBe(403);
    expect(checkRequest({ ...good, contentType: 'text/plain' })).toBe(415);
  });
});
