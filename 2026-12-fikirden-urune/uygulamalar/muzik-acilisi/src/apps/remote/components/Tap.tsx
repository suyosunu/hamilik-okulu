import { useRef, useState, type ReactNode } from 'react';
import { createTapTracker, isPalm } from '../gestures';

/**
 * Dokunmatik düğme: parmak düğmenin üzerinde kalkınca çalışır, parmak kayarsa iptal olur.
 * Avuç içi temasları yok sayılır.
 */
export function Tap({ onTap, className = '', disabled = false, children, label }: {
  onTap(): void;
  className?: string;
  disabled?: boolean;
  children: ReactNode;
  label?: string;
}) {
  const tracker = useRef(createTapTracker());
  const [pressed, setPressed] = useState(false);
  const release = () => setPressed(false);
  return (
    <button
      type="button"
      aria-label={label}
      className={`tap ${className} ${pressed ? 'pressed' : ''}`}
      disabled={disabled}
      onPointerDown={(e) => {
        if (disabled || isPalm(e)) return;
        // Dokunmada tarayıcı parmağı düğmeye "yakalar"; bırakıyoruz ki parmak kayınca pointerleave gelsin
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
        tracker.current.down(e.pointerId);
        setPressed(true);
      }}
      onPointerLeave={(e) => { tracker.current.leave(e.pointerId); release(); }}
      onPointerCancel={(e) => { tracker.current.cancel(e.pointerId); release(); }}
      onPointerUp={(e) => {
        release();
        // Tarayıcı parmağı düğmeye yakalamış olsa bile: parmak düğmenin dışında kalktıysa tetikleme
        const r = e.currentTarget.getBoundingClientRect();
        const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (tracker.current.up(e.pointerId) && inside && !disabled) onTap();
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}
