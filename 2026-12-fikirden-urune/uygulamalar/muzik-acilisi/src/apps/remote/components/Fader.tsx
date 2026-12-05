import { useEffect, useRef, useState } from 'react';
import { createFaderState, isPalm } from '../gestures';

/** Gönderim en fazla saniyede 30 kez */
const SEND_INTERVAL_MS = 33;

/** Dikey, göreli fader: dokunmak değeri değiştirmez, parmak kaydıkça değişir */
export function Fader({ value, label, onChange }: { value: number; label: string; onChange(v: number): void }) {
  const fader = useRef(createFaderState());
  const track = useRef<HTMLDivElement>(null);
  const [, redraw] = useState(0);
  const lastSent = useRef({ at: 0, value });
  const trailing = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const sendNow = (v: number) => {
    if (trailing.current) { clearTimeout(trailing.current); trailing.current = null; }
    if (v === lastSent.current.value) return;
    lastSent.current = { at: performance.now(), value: v };
    onChangeRef.current(v);
  };
  const sendThrottled = (v: number) => {
    const wait = SEND_INTERVAL_MS - (performance.now() - lastSent.current.at);
    if (wait <= 0) return sendNow(v);
    if (trailing.current) clearTimeout(trailing.current);
    trailing.current = setTimeout(() => sendNow(v), wait);
  };
  useEffect(() => () => { if (trailing.current) clearTimeout(trailing.current); }, []);

  const shown = fader.current.shown(value);
  return (
    <div className="fader">
      <div
        ref={track}
        className={`fader-track ${fader.current.dragging() ? 'dragging' : ''}`}
        onPointerDown={(e) => {
          if (isPalm(e)) return;
          // Parmak fader'dan taşsa da sürükleme sürsün
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* etkin olmayan pointer */ }
          lastSent.current = { at: 0, value };
          fader.current.begin(value, e.clientY, track.current?.clientHeight ?? 1);
          redraw((n) => n + 1);
        }}
        onPointerMove={(e) => {
          const v = fader.current.move(e.clientY);
          if (v === null) return;
          sendThrottled(v);
          redraw((n) => n + 1);
        }}
        onPointerUp={() => {
          if (!fader.current.dragging()) return;
          sendNow(fader.current.shown(value));
          fader.current.end();
          redraw((n) => n + 1);
        }}
        onPointerCancel={() => {
          if (!fader.current.dragging()) return;
          sendNow(fader.current.shown(value));
          fader.current.end();
          redraw((n) => n + 1);
        }}
      >
        <div className="fader-fill" style={{ height: `${shown * 100}%` }} />
        <span className="fader-value">{Math.round(shown * 100)}</span>
      </div>
      <span className="fader-label">{label}</span>
    </div>
  );
}
