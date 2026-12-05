import { execFile } from 'node:child_process';
import { timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import type { IncomingHttpHeaders, IncomingMessage, ServerResponse } from 'node:http';
import { networkInterfaces } from 'node:os';
import type { Duplex } from 'node:stream';
import type { Plugin } from 'vite';
import { WebSocketServer, type WebSocket } from 'ws';
import { HostMessageSchema, parseMessage, RemoteMessageSchema, type ServerToHost, type ServerToRemote } from '../src/remote/protocol';

/** iPad'in anahtarını taşıyan çerez */
export const REMOTE_COOKIE = 'musicai_remote';
export const WS_PATH = '/ws/remote';
/** Dışarıya (yerel ağa) hiçbir zaman açılmayan uçlar: asistan kullanıcının API anahtarıyla çalışır */
const LOOPBACK_ONLY = ['/api/assistant', '/api/remote'];

export function isLoopback(addr: string | undefined): boolean {
  if (!addr) return false;
  return addr === '::1' || addr.startsWith('127.') || addr.startsWith('::ffff:127.');
}

/**
 * İsteğin gerçek kaynağı. Bir vekil (ör. Tailscale Serve) bilgisayarın içinden bağlanır ve 127.0.0.1 görünür;
 * böyle istekler vekil başlıklarına bakılarak dışarıdan sayılır, yoksa kapı onları anahtarsız geçirirdi.
 */
export function clientAddress(req: { socket: { remoteAddress?: string }; headers: IncomingHttpHeaders }): string | undefined {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd !== undefined || req.headers['tailscale-user-login'] !== undefined) {
    const first = (Array.isArray(fwd) ? fwd[0] : fwd)?.split(',')[0].trim();
    return first && !isLoopback(first) ? first : 'vekil';
  }
  return req.socket.remoteAddress;
}

export interface Peer {
  send(data: string): void;
  close(code?: number): void;
}

/** Yeni bir DJ sekmesi host oldu: eski sekme yeniden bağlanmaya çalışmasın (yoksa iki sekme birbirini düşürür) */
export const CLOSE_REPLACED = 4001;

export type Hub = ReturnType<typeof createHub>;

/**
 * Aracının durumu: tek host (bilgisayardaki DJ sayfası), çok sayıda iPad.
 * Host koparsa özellik kapanır ve iPad'ler düşürülür; DJ sayfası açılınca kendi tercihiyle yeniden açar.
 */
export function createHub() {
  let enabled = false;
  let key: string | null = null;
  let host: Peer | null = null;
  const remotes = new Set<Peer>();
  let lastState: string | null = null;

  const toHost = (m: ServerToHost) => host?.send(JSON.stringify(m));
  const toRemotes = (m: ServerToRemote | string) => {
    const data = typeof m === 'string' ? m : JSON.stringify(m);
    remotes.forEach((r) => r.send(data));
  };
  const dropRemotes = () => {
    remotes.forEach((r) => r.close());
    remotes.clear();
    lastState = null;
  };
  const disable = () => {
    enabled = false;
    dropRemotes();
    toHost({ type: 'remotes', count: 0 });
  };

  return {
    enabled: () => enabled,
    checkKey(k: string | undefined): boolean {
      if (!key || !k) return false;
      const a = Buffer.from(k);
      const b = Buffer.from(key);
      return a.length === b.length && timingSafeEqual(a, b);
    },
    hostConnected(p: Peer) {
      if (host && host !== p) host.close(CLOSE_REPLACED);
      host = p;
      toHost({ type: 'remotes', count: remotes.size });
    },
    hostMessage(p: Peer, raw: string) {
      if (p !== host) return;
      const m = parseMessage(HostMessageSchema, raw);
      if (!m) return console.warn('[remote] geçersiz host mesajı');
      switch (m.type) {
        case 'enable':
          // Anahtar değiştiyse eski anahtarla bağlananlar düşer
          if (key !== m.key) dropRemotes();
          key = m.key;
          enabled = true;
          toHost({ type: 'remotes', count: remotes.size });
          return;
        case 'disable':
          return disable();
        case 'state':
          lastState = JSON.stringify({ type: 'state', state: m.state } satisfies ServerToRemote);
          return toRemotes(lastState);
        case 'host':
          return;
      }
    },
    hostClosed(p: Peer) {
      if (p !== host) return;
      host = null;
      disable();
    },
    /** false: kabul edilmedi (özellik kapalı ya da host yok), bağlantı kapatıldı */
    remoteConnected(p: Peer): boolean {
      if (!enabled || !host) {
        p.close();
        return false;
      }
      remotes.add(p);
      p.send(JSON.stringify({ type: 'host', connected: true } satisfies ServerToRemote));
      if (lastState) p.send(lastState);
      toHost({ type: 'remotes', count: remotes.size });
      return true;
    },
    remoteMessage(p: Peer, raw: string) {
      if (!remotes.has(p)) return;
      const m = parseMessage(RemoteMessageSchema, raw);
      if (!m) return console.warn('[remote] geçersiz iPad mesajı');
      toHost({ type: 'action', action: m.action });
    },
    /** Yarım açık bağlantıları iPad'in fark edebilmesi için düzenli yollanır */
    heartbeat() {
      toRemotes({ type: 'ping' });
    },
    remoteClosed(p: Peer) {
      if (!remotes.delete(p)) return;
      toHost({ type: 'remotes', count: remotes.size });
    },
  };
}

function readCookie(header: string | undefined, name: string): string | undefined {
  for (const part of (header ?? '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return undefined;
}

export type GateResult = { ok: true; setCookie?: string } | { ok: false };

/**
 * Her isteğin önündeki kapı. Bilgisayarın kendisi her zaman geçer;
 * yerel ağdan gelen istek yalnızca özellik açıkken ve geçerli anahtarla geçer.
 */
export function gate(req: { remoteAddress?: string; url: string; cookie?: string }, hub: Pick<Hub, 'enabled' | 'checkKey'>): GateResult {
  const url = new URL(req.url, 'http://x');
  if (isLoopback(req.remoteAddress)) return { ok: true };
  if (LOOPBACK_ONLY.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`))) return { ok: false };
  if (!hub.enabled()) return { ok: false };
  const fromQuery = url.searchParams.get('key') ?? undefined;
  if (fromQuery !== undefined && hub.checkKey(fromQuery)) {
    return {
      ok: true,
      setCookie: `${REMOTE_COOKIE}=${fromQuery}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000`,
    };
  }
  return hub.checkKey(readCookie(req.cookie, REMOTE_COOKIE)) ? { ok: true } : { ok: false };
}

/**
 * WebSocket yükseltmesi Vite'ın Host denetiminden geçmez. DNS rebinding'e karşı (başka bir sitenin adını
 * 127.0.0.1'e yönlendirip "yerel" görünmesi) yalnızca yerel adlar ve özel ağ IP'leri kabul edilir.
 */
export function allowedHost(host: string | undefined): boolean {
  if (!host) return false;
  const name = host.startsWith('[') ? host.slice(0, host.indexOf(']') + 1) : host.split(':')[0];
  if (name === 'localhost' || name === '[::1]') return true;
  // Tailscale MagicDNS adı (ör. bilgisayar.tailXXXX.ts.net): yalnızca Tailscale ağında çözülür
  if (/^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$/i.test(name)) return true;
  // 100.64–100.127: Tailscale (CGNAT aralığı)
  return /^(127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d+\.\d+)$/.test(name);
}

/** WebSocket başka bir siteden açılamasın: Origin, isteğin gittiği adresle aynı olmalı */
export function sameOrigin(origin: string | undefined, host: string | undefined): boolean {
  return !!origin && !!host && (origin === `http://${host}` || origin === `https://${host}`);
}

/** Bilgisayarın yerel ağdaki özel IPv4 adresleri ve Tailscale adresi (QR için) */
export function privateAddresses(): string[] {
  const out: string[] = [];
  for (const list of Object.values(networkInterfaces())) {
    for (const a of list ?? []) {
      if (a.family !== 'IPv4' || a.internal) continue;
      if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(a.address)) out.push(a.address);
    }
  }
  // Ev Wi-Fi'ları genelde 192.168.x; 10.x ve 172.x çoğu zaman VPN ya da sanal ağdır; 100.x Tailscale'dir
  const rank = (a: string) => (a.startsWith('192.168.') ? 0 : a.startsWith('100.') ? 1 : a.startsWith('10.') ? 2 : 3);
  return out.sort((a, b) => rank(a) - rank(b));
}

/** Tailscale Serve'ün bu sunucuyu yayınladığı ad ve port (yoksa null); Serve istekleri ada göre eşleştirir */
function tailscaleServe(localPort: number): Promise<{ host: string; port: number } | null> {
  const exe = ['C:\\Program Files\\Tailscale\\tailscale.exe', '/usr/bin/tailscale', '/usr/local/bin/tailscale', '/Applications/Tailscale.app/Contents/MacOS/Tailscale']
    .find((p) => existsSync(p));
  if (!exe) return Promise.resolve(null);
  return new Promise((resolve) => {
    execFile(exe, ['serve', 'status', '--json'], { timeout: 3000, windowsHide: true }, (err, stdout) => {
      if (err) return resolve(null);
      try {
        const st = JSON.parse(stdout) as { Web?: Record<string, { Handlers?: Record<string, { Proxy?: string }> }> };
        for (const [hostPort, web] of Object.entries(st.Web ?? {})) {
          const proxy = web.Handlers?.['/']?.Proxy ?? '';
          if (new RegExp(`(localhost|127\.0\.0\.1):${localPort}/?$`).test(proxy)) {
            const i = hostPort.lastIndexOf(':');
            return resolve({ host: hostPort.slice(0, i), port: Number(hostPort.slice(i + 1)) });
          }
        }
      } catch { /* yoksay */ }
      resolve(null);
    });
  });
}

const deny = (res: ServerResponse) => {
  res.statusCode = 403;
  res.setHeader('content-type', 'text/plain; charset=utf-8');
  res.end('Erişim yok. Bilgisayarda http://localhost:5173 adresini açın; iPad için DJ sayfasındaki 📱 iPad QR kodunu okutun.');
};

const peerOf = (ws: WebSocket): Peer => ({
  send: (d) => { if (ws.readyState === ws.OPEN) ws.send(d); },
  close: (code) => ws.close(code),
});

/** Kalp atışı: yanıt vermeyen bağlantılar kapatılır (iPad uyuyunca kalan ölü bağlantılar) */
const HEARTBEAT_MS = 10_000;

/** iPad kumandası: kapı ara katmanı, /api/remote/info ve /ws/remote aracısı */
export function remotePlugin(): Plugin {
  const hub = createHub();
  return {
    name: 'musicai-remote',
    configureServer(server) {
      server.middlewares.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const from = clientAddress(req);
        const r = gate({ remoteAddress: from, url: req.url ?? '/', cookie: req.headers.cookie }, hub);
        // Ağdan gelen istekleri kısaca yaz (iPad bağlantı sorunlarını teşhis için); anahtar gizlenir
        if (!isLoopback(from)) {
          const path = (req.url ?? '/').replace(/key=[0-9a-f]+/i, 'key=…');
          const why = r.ok ? 'geçti' : !hub.enabled() ? '403 (özellik kapalı)' : '403 (anahtar yok/yanlış)';
          console.log(`[ağ] ${from} ${req.method} ${path} → ${why}${req.headers.cookie?.includes(REMOTE_COOKIE) ? '' : ' (çerez yok)'}`);
        }
        if (!r.ok) return deny(res);
        if (r.setCookie) res.setHeader('set-cookie', r.setCookie);
        next();
      });
      // iPad'deki hatalar terminale yazılır (remote.html'deki hata yakalayıcı yollar). Kapıdan geçmiş istekler: anahtar gerekli.
      server.middlewares.use('/remote-log', (req: IncomingMessage, res: ServerResponse) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
        const chunks: Buffer[] = [];
        let size = 0;
        req.on('data', (c: Buffer) => { size += c.length; if (size <= 4096) chunks.push(c); });
        req.on('end', () => {
          // Kontrol karakterlerini temizle: terminale kaçış dizisi basılamasın
          const text = Buffer.concat(chunks).toString('utf8').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '');
          console.log(`\n[iPad] ${text.split('\n').join('\n[iPad] ')}`);
          res.statusCode = 204;
          res.end();
        });
      });
      server.middlewares.use('/api/remote/info', (req: IncomingMessage, res: ServerResponse) => {
        const addr = server.httpServer?.address();
        const port = (addr && typeof addr === 'object' ? addr.port : server.config.server.port) ?? 5173;
        void tailscaleServe(port).then((serve) => {
          res.setHeader('content-type', 'application/json');
          // Serve varsa Tailscale IP'si yerine onun adı kullanılır (Serve IP ile gelen isteğe 404 verir)
          const addresses = privateAddresses().filter((a) => !(serve && a.startsWith('100.')));
          res.end(JSON.stringify({ port, addresses, serve }));
        });
      });

      // HTTP sunucusu yoksa (vitest, middleware modu) WebSocket aracısı ve kalp atışı kurulmaz
      const httpServer = server.httpServer;
      if (!httpServer) return;
      const wss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024 });
      const alive = new WeakMap<WebSocket, boolean>();
      const beat = setInterval(() => {
        for (const ws of wss.clients) {
          if (!alive.get(ws)) { ws.terminate(); continue; }
          alive.set(ws, false);
          ws.ping();
        }
        hub.heartbeat();
      }, HEARTBEAT_MS);
      beat.unref();
      httpServer.on('close', () => clearInterval(beat));
      httpServer.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
        const url = new URL(req.url ?? '/', 'http://x');
        if (url.pathname !== WS_PATH) return; // Vite'ın HMR bağlantısı vb.
        const from = clientAddress(req);
        const loopback = isLoopback(from);
        const role = url.searchParams.get('role');
        const allowed =
          allowedHost(req.headers.host) &&
          sameOrigin(req.headers.origin, req.headers.host) &&
          (role === 'host'
            ? loopback
            : role === 'remote' && (loopback ? hub.enabled() : gate({ remoteAddress: from, url: req.url ?? '/', cookie: req.headers.cookie }, hub).ok));
        if (!loopback) {
          console.log(`[ağ] ${from} WS ${role} host=${req.headers.host} origin=${req.headers.origin} → ${allowed ? 'geçti' : '403'}`);
        }
        if (!allowed) {
          socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
          socket.destroy();
          return;
        }
        wss.handleUpgrade(req, socket, head, (ws) => {
          const peer = peerOf(ws);
          alive.set(ws, true);
          ws.on('pong', () => alive.set(ws, true));
          if (role === 'host') {
            hub.hostConnected(peer);
            ws.on('message', (d) => hub.hostMessage(peer, d.toString()));
            ws.on('close', () => hub.hostClosed(peer));
          } else {
            if (!hub.remoteConnected(peer)) return;
            ws.on('message', (d) => hub.remoteMessage(peer, d.toString()));
            ws.on('close', () => hub.remoteClosed(peer));
          }
        });
      });
    },
  };
}
