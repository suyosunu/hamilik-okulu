import { describe, expect, test, vi } from 'vitest';
import { allowedHost, clientAddress, CLOSE_REPLACED, createHub, gate, isLoopback, REMOTE_COOKIE, sameOrigin, type Peer } from './remote';

const KEY = 'ab'.repeat(32);
const LAN = '192.168.1.20';

function peer() {
  const sent: unknown[] = [];
  const p: Peer & { sent: unknown[]; closed: boolean; code?: number } = {
    sent,
    closed: false,
    send: (d: string) => sent.push(JSON.parse(d)),
    close: vi.fn((code?: number) => { p.closed = true; p.code = code; }),
  };
  return p;
}

function enabledHub() {
  const hub = createHub();
  const host = peer();
  hub.hostConnected(host);
  hub.hostMessage(host, JSON.stringify({ type: 'enable', key: KEY }));
  return { hub, host };
}

describe('isLoopback', () => {
  test('recognises local addresses', () => {
    expect(isLoopback('127.0.0.1')).toBe(true);
    expect(isLoopback('::1')).toBe(true);
    expect(isLoopback('::ffff:127.0.0.1')).toBe(true);
    expect(isLoopback(LAN)).toBe(false);
    expect(isLoopback(undefined)).toBe(false);
  });
});

describe('gate', () => {
  test('the computer itself always passes', () => {
    expect(gate({ remoteAddress: '127.0.0.1', url: '/api/assistant' }, createHub())).toEqual({ ok: true });
  });

  test('the network is refused while the feature is off', () => {
    const hub = createHub();
    expect(gate({ remoteAddress: LAN, url: `/remote.html?key=${KEY}` }, hub).ok).toBe(false);
  });

  test('a wrong or missing key is refused', () => {
    const { hub } = enabledHub();
    expect(gate({ remoteAddress: LAN, url: '/remote.html' }, hub).ok).toBe(false);
    expect(gate({ remoteAddress: LAN, url: `/remote.html?key=${'cd'.repeat(32)}` }, hub).ok).toBe(false);
    expect(gate({ remoteAddress: LAN, url: '/remote.html?key=short' }, hub).ok).toBe(false);
  });

  test('the key in the address sets a cookie; later requests pass with the cookie', () => {
    const { hub } = enabledHub();
    const first = gate({ remoteAddress: LAN, url: `/remote.html?key=${KEY}` }, hub);
    expect(first).toMatchObject({ ok: true });
    expect(first.ok && first.setCookie).toContain(`${REMOTE_COOKIE}=${KEY}`);
    expect(first.ok && first.setCookie).toContain('HttpOnly');
    expect(gate({ remoteAddress: LAN, url: '/src/apps/remote/main.tsx', cookie: `x=1; ${REMOTE_COOKIE}=${KEY}` }, hub)).toEqual({ ok: true });
  });

  test('assistant and info endpoints are never reachable from the network', () => {
    const { hub } = enabledHub();
    const cookie = `${REMOTE_COOKIE}=${KEY}`;
    expect(gate({ remoteAddress: LAN, url: '/api/assistant', cookie }, hub).ok).toBe(false);
    expect(gate({ remoteAddress: LAN, url: `/api/assistant?key=${KEY}` }, hub).ok).toBe(false);
    expect(gate({ remoteAddress: LAN, url: '/api/remote/info', cookie }, hub).ok).toBe(false);
  });

  test('turning the feature off closes the door again', () => {
    const { hub, host } = enabledHub();
    hub.hostMessage(host, JSON.stringify({ type: 'disable' }));
    expect(gate({ remoteAddress: LAN, url: '/', cookie: `${REMOTE_COOKIE}=${KEY}` }, hub).ok).toBe(false);
  });
});

describe('sameOrigin', () => {
  test('only the page served from this address may open the socket', () => {
    expect(sameOrigin('http://192.168.1.5:5173', '192.168.1.5:5173')).toBe(true);
    expect(sameOrigin('https://evil.example', '192.168.1.5:5173')).toBe(false);
    expect(sameOrigin(undefined, 'localhost:5173')).toBe(false);
  });
});

describe('clientAddress', () => {
  test('requests through a proxy (Tailscale Serve) count as coming from the network', () => {
    const local = { remoteAddress: '127.0.0.1' };
    expect(clientAddress({ socket: local, headers: {} })).toBe('127.0.0.1');
    expect(clientAddress({ socket: local, headers: { 'x-forwarded-for': '100.89.2.92' } })).toBe('100.89.2.92');
    expect(clientAddress({ socket: local, headers: { 'tailscale-user-login': 'a@b' } })).toBe('vekil');
    // Vekil başlığı yerel adres söylese de yerel sayılmaz
    expect(isLoopback(clientAddress({ socket: local, headers: { 'x-forwarded-for': '127.0.0.1' } }))).toBe(false);
  });

  test('a proxied request without the key is refused, even for the assistant', () => {
    const hub = createHub();
    const from = clientAddress({ socket: { remoteAddress: '127.0.0.1' }, headers: { 'x-forwarded-for': '100.89.2.92' } });
    expect(gate({ remoteAddress: from, url: '/api/assistant' }, hub).ok).toBe(false);
    expect(gate({ remoteAddress: from, url: '/' }, hub).ok).toBe(false);
  });
});

describe('allowedHost', () => {
  test('local names and private addresses only (DNS rebinding)', () => {
    expect(allowedHost('localhost:5173')).toBe(true);
    expect(allowedHost('127.0.0.1:5173')).toBe(true);
    expect(allowedHost('[::1]:5173')).toBe(true);
    expect(allowedHost('192.168.68.116:5173')).toBe(true);
    expect(allowedHost('10.0.0.5:5173')).toBe(true);
    expect(allowedHost('172.20.1.1:5173')).toBe(true);
    expect(allowedHost('evil.com:5173')).toBe(false);
    expect(allowedHost('192.168.1.1.evil.com:5173')).toBe(false);
    expect(allowedHost('8.8.8.8:5173')).toBe(false);
    expect(allowedHost('100.100.100.100:5173')).toBe(true); // Tailscale
    expect(allowedHost('bilgisayar.tail0000.ts.net:8080')).toBe(true); // Tailscale MagicDNS
    expect(allowedHost('ts.net.evil.com:8080')).toBe(false);
    expect(allowedHost('100.20.1.1:5173')).toBe(false); // CGNAT dışı genel adres
    expect(allowedHost(undefined)).toBe(false);
  });
});

describe('hub', () => {
  test('a remote is refused while the feature is off', () => {
    const hub = createHub();
    hub.hostConnected(peer());
    const r = peer();
    expect(hub.remoteConnected(r)).toBe(false);
    expect(r.closed).toBe(true);
  });

  test('a new remote gets the last state immediately; the host learns the count', () => {
    const { hub, host } = enabledHub();
    hub.hostMessage(host, JSON.stringify({ type: 'state', state: { genreId: 'trance' } }));
    const r = peer();
    expect(hub.remoteConnected(r)).toBe(true);
    expect(r.sent).toEqual([{ type: 'host', connected: true }, { type: 'state', state: { genreId: 'trance' } }]);
    expect(host.sent.at(-1)).toEqual({ type: 'remotes', count: 1 });
  });

  test('valid actions reach the host, invalid ones do not', () => {
    const { hub, host } = enabledHub();
    const r = peer();
    hub.remoteConnected(r);
    hub.remoteMessage(r, JSON.stringify({ type: 'action', action: { type: 'applyScene', sceneId: 'drop' } }));
    hub.remoteMessage(r, JSON.stringify({ type: 'action', action: { type: 'transport', op: 'stop' } }));
    hub.remoteMessage(r, 'garbage');
    const actions = host.sent.filter((m) => (m as { type: string }).type === 'action');
    expect(actions).toEqual([{ type: 'action', action: { type: 'applyScene', sceneId: 'drop' } }]);
  });

  test('disable drops every remote', () => {
    const { hub, host } = enabledHub();
    const r = peer();
    hub.remoteConnected(r);
    hub.hostMessage(host, JSON.stringify({ type: 'disable' }));
    expect(r.closed).toBe(true);
    expect(hub.enabled()).toBe(false);
  });

  test('a new key drops remotes that joined with the old one', () => {
    const { hub, host } = enabledHub();
    const r = peer();
    hub.remoteConnected(r);
    hub.hostMessage(host, JSON.stringify({ type: 'enable', key: 'cd'.repeat(32) }));
    expect(r.closed).toBe(true);
    expect(hub.checkKey(KEY)).toBe(false);
  });

  test('a new host replaces the old one; messages from the old host are ignored', () => {
    const { hub, host } = enabledHub();
    const r = peer();
    hub.remoteConnected(r);
    const next = peer();
    hub.hostConnected(next);
    expect(host.closed).toBe(true);
    expect(host.code).toBe(CLOSE_REPLACED); // eski sekme yeniden bağlanmaya çalışmasın
    hub.hostClosed(host); // eski host'un kapanış olayı yeni host'u etkilemez
    expect(hub.enabled()).toBe(true);
    expect(r.closed).toBe(false);
    hub.hostMessage(host, JSON.stringify({ type: 'disable' }));
    expect(hub.enabled()).toBe(true);
    hub.remoteMessage(r, JSON.stringify({ type: 'action', action: { type: 'setBpm', bpm: 128 } }));
    expect(next.sent.at(-1)).toEqual({ type: 'action', action: { type: 'setBpm', bpm: 128 } });
  });

  test('heartbeat pings every remote', () => {
    const { hub } = enabledHub();
    const r = peer();
    hub.remoteConnected(r);
    hub.heartbeat();
    expect(r.sent.at(-1)).toEqual({ type: 'ping' });
  });

  test('when the DJ page goes away the feature turns off', () => {
    const { hub, host } = enabledHub();
    const r = peer();
    hub.remoteConnected(r);
    hub.hostClosed(host);
    expect(hub.enabled()).toBe(false);
    expect(r.closed).toBe(true);
  });
});
