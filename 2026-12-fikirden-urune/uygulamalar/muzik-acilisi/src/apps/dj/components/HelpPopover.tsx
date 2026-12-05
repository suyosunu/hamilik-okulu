import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const WIDTH = 340;
const MARGIN = 8;

/**
 * Bir butona bağlı yüzen kutu: sayfanın üstünde açılır, düzeni itmez.
 * Dışarı tıklayınca ya da Esc ile kapanır; içindeki butonlara art arda tıklanabilir.
 */
export function HelpPopover({ anchor, onClose, children, width = WIDTH, className = '' }: {
  anchor: HTMLElement;
  onClose(): void;
  children: ReactNode;
  width?: number;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: -9999, top: -9999 });

  useLayoutEffect(() => {
    const place = () => {
      const a = anchor.getBoundingClientRect();
      const h = box.current?.offsetHeight ?? 0;
      const w = Math.min(width, window.innerWidth - 2 * MARGIN);
      const left = Math.min(Math.max(MARGIN, a.left - w / 2 + a.width / 2), window.innerWidth - w - MARGIN);
      const below = a.bottom + 6;
      const top = below + h > window.innerHeight - MARGIN && a.top - h - 6 > MARGIN ? a.top - h - 6 : below;
      setPos({ left, top });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [anchor, width]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!box.current?.contains(t) && !anchor.contains(t)) onClose();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [anchor, onClose]);

  return createPortal(
    <div
      ref={box}
      className={`help-popover ${className}`}
      style={{ left: pos.left, top: pos.top, width: width, maxWidth: `calc(100vw - ${2 * MARGIN}px)` }}
      role="dialog"
    >
      <button className="help-close" onClick={onClose} title="Kapat (Esc)">×</button>
      {children}
    </div>,
    document.body,
  );
}
