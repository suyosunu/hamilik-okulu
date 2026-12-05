import { useCallback, useEffect, useRef, useState } from 'react';
import { LEAD_PRESETS } from '../../core/lead/presets';
import { buildRemoteState, parseMessage, RemoteActionSchema, toCommand, type HostMessage } from '../../remote/protocol';
import { z } from 'zod';
import type { DjController } from './useDjController';

const ENABLED_KEY = 'musicai.remote.enabled';
const SECRET_KEY = 'musicai.remote.key';
/** Durum en fazla saniyede 20 kez yollanır */
const STATE_INTERVAL_MS = 50;
const RETRY_MS = 2000;
/** Aracı bu kodla kapatırsa başka bir DJ sekmesi host olmuştur (server/remote.ts CLOSE_REPLACED) */
const CLOSE_REPLACED = 4001;

const load = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* gizli pencere vb. */ } };

export function newRemoteKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

const FromServer = z.union([
  z.object({ type: z.literal('remotes'), count: z.number() }),
  z.object({ type: z.literal('action'), action: z.unknown() }),
]);

export interface RemoteHost {
  enabled: boolean;
  setEnabled(on: boolean): void;
  /** Bağlı iPad sayısı */
  remotes: number;
  /** DJ sayfası aracıya bağlı mı */
  connected: boolean;
  /** Başka bir DJ sekmesi kumandayı devraldı; bu sekme yeniden bağlanmaz (anahtarı kapatıp açınca geri alır) */
  replaced: boolean;
  key: string;
  regenerateKey(): void;
}

/** DJ sayfasını iPad aracısına host olarak bağlar: durumu yayınlar, iPad komutlarını uygular */
export function useRemoteHost(dj: DjController): RemoteHost {
  const [enabled, setEnabledState] = useState(() => load(ENABLED_KEY) === '1');
  const [key, setKey] = useState(() => {
    const k = load(SECRET_KEY);
    if (k && /^[0-9a-f]{64}$/.test(k)) return k;
    const fresh = newRemoteKey();
    save(SECRET_KEY, fresh);
    return fresh;
  });
  const [remotes, setRemotes] = useState(0);
  const [connected, setConnected] = useState(false);
  const [replaced, setReplaced] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const djRef = useRef(dj);
  djRef.current = dj;

  const setEnabled = useCallback((on: boolean) => {
    save(ENABLED_KEY, on ? '1' : '0');
    setEnabledState(on);
    setReplaced(false);
  }, []);
  const regenerateKey = useCallback(() => {
    const fresh = newRemoteKey();
    save(SECRET_KEY, fresh);
    setKey(fresh);
  }, []);

  const handleAction = useCallback((raw: unknown) => {
    // Aracı zaten doğruladı; DJ sayfası yine de kendisi doğrular
    const parsed = RemoteActionSchema.safeParse(raw);
    if (!parsed.success) return;
    const d = djRef.current;
    const cmd = toCommand(parsed.data, d.getSong(), LEAD_PRESETS.map((p) => p.id));
    if (!cmd) return;
    if (cmd.kind === 'dispatch') d.dispatch(cmd.action);
    else if (cmd.kind === 'quantize') d.setQuantize(cmd.value);
    else d.setLeadPreset(cmd.id);
  }, []);

  useEffect(() => {
    if (!enabled || replaced) return;
    let disposed = false;
    let retry: ReturnType<typeof setTimeout> | null = null;
    const send = (ws: WebSocket, m: HostMessage) => ws.send(JSON.stringify(m));
    const connect = () => {
      const proto = location.protocol === 'https:' ? 'wss' : 'ws';
      const ws = new WebSocket(`${proto}://${location.host}/ws/remote?role=host`);
      wsRef.current = ws;
      ws.onopen = () => {
        send(ws, { type: 'host' });
        send(ws, { type: 'enable', key });
        setConnected(true);
        lastSent.current = ''; // bağlanınca durumu hemen yolla
        pushState.current();
      };
      ws.onmessage = (e) => {
        const m = parseMessage(FromServer, String(e.data));
        if (!m) return;
        if (m.type === 'remotes') setRemotes(m.count);
        else handleAction(m.action);
      };
      ws.onclose = (e) => {
        if (wsRef.current === ws) wsRef.current = null;
        setConnected(false);
        setRemotes(0);
        if (e.code === CLOSE_REPLACED) return setReplaced(true);
        if (!disposed) retry = setTimeout(connect, RETRY_MS);
      };
    };
    connect();
    return () => {
      disposed = true;
      if (retry) clearTimeout(retry);
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws?.readyState === WebSocket.OPEN) send(ws, { type: 'disable' });
      ws?.close();
      setConnected(false);
      setRemotes(0);
    };
  }, [enabled, key, handleAction, replaced]);

  // Durum yayını: değişince, en fazla STATE_INTERVAL_MS'de bir; aynı durum tekrar yollanmaz
  const lastSent = useRef('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pushState = useRef(() => {});
  pushState.current = () => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    const d = djRef.current;
    const state = buildRemoteState({
      song: d.state, live: d.live, playing: d.playing, tempo: d.tempo, quantize: d.quantize, leadPresetId: d.leadPreset.id,
    });
    const data = JSON.stringify({ type: 'state', state } satisfies HostMessage);
    if (data === lastSent.current) return;
    lastSent.current = data;
    ws.send(data);
  };
  const lastPushAt = useRef(0);
  useEffect(() => {
    if (!connected || timer.current) return;
    const push = () => {
      timer.current = null;
      lastPushAt.current = performance.now();
      pushState.current();
    };
    // Seyrek değişiklikler hemen gider (arka plandaki sekmede zamanlayıcılar yavaşlar); sık olanlar birleştirilir
    const wait = STATE_INTERVAL_MS - (performance.now() - lastPushAt.current);
    if (wait <= 0) push();
    else timer.current = setTimeout(push, wait);
  }, [connected, dj.state, dj.live, dj.playing, dj.tempo, dj.quantize, dj.leadPreset]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return { enabled, setEnabled, remotes, connected, replaced, key, regenerateKey };
}
