import { useCallback, useEffect, useRef, useState } from 'react';
import type { RemoteAction, RemoteState, ServerToRemote } from '../../remote/protocol';

export type LinkStatus = 'connecting' | 'open' | 'closed';

const MIN_RETRY_MS = 500;
const MAX_RETRY_MS = 5000;
/** Aracı 10 sn'de bir ping yollar; bu kadar süre hiçbir şey gelmezse bağlantı ölü sayılır */
const SILENCE_MS = 25_000;

/** iPad'i aracıya bağlar; koparsa artan aralıklarla (en fazla 5 sn) yeniden dener */
export function useRemoteLink() {
  const [state, setState] = useState<RemoteState | null>(null);
  const [status, setStatus] = useState<LinkStatus>('connecting');
  const ws = useRef<WebSocket | null>(null);
  const reconnectNow = useRef<() => void>(() => {});
  const lastHeard = useRef(0);

  useEffect(() => {
    let disposed = false;
    let delay = MIN_RETRY_MS;
    let retry: ReturnType<typeof setTimeout> | null = null;
    // Anahtar çerezle de gider; adresteki anahtar varsa ayrıca iletilir (çerez engelliyse)
    const key = new URLSearchParams(location.search).get('key');
    const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/remote?role=remote${key ? `&key=${encodeURIComponent(key)}` : ''}`;

    const connect = () => {
      if (disposed) return;
      if (retry) { clearTimeout(retry); retry = null; }
      setStatus('connecting');
      const sock = new WebSocket(url);
      ws.current = sock;
      sock.onopen = () => {
        delay = MIN_RETRY_MS;
        lastHeard.current = Date.now();
        setStatus('open');
      };
      sock.onmessage = (e) => {
        lastHeard.current = Date.now();
        let m: ServerToRemote;
        try { m = JSON.parse(String(e.data)) as ServerToRemote; } catch { return; }
        if (m.type === 'state') setState(m.state);
      };
      sock.onclose = () => {
        if (ws.current === sock) ws.current = null;
        if (disposed) return;
        setStatus('closed');
        retry = setTimeout(connect, delay);
        delay = Math.min(MAX_RETRY_MS, delay * 2);
      };
    };
    // Yarım açık bağlantı (iPad uyudu, Wi-Fi koptu): OPEN görünür ama hiçbir şey gelmez → kapat, yeniden bağlan
    const dropIfSilent = (limit: number) => {
      const sock = ws.current;
      if (sock?.readyState === WebSocket.OPEN && Date.now() - lastHeard.current > limit) {
        ws.current = null;
        sock.onclose = null;
        sock.close();
        delay = MIN_RETRY_MS;
        connect();
      }
    };
    const watchdog = setInterval(() => dropIfSilent(SILENCE_MS), 5000);
    reconnectNow.current = () => {
      if (ws.current) return dropIfSilent(12_000);
      delay = MIN_RETRY_MS;
      connect();
    };
    connect();
    return () => {
      disposed = true;
      clearInterval(watchdog);
      if (retry) clearTimeout(retry);
      ws.current?.close();
      ws.current = null;
    };
  }, []);

  // iPad uykudan dönünce beklemeden bağlan
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') reconnectNow.current(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const send = useCallback((action: RemoteAction) => {
    const sock = ws.current;
    if (sock?.readyState === WebSocket.OPEN) sock.send(JSON.stringify({ type: 'action', action }));
  }, []);

  return { state, status, send };
}
