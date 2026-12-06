import React, { useRef, useState } from 'react';

/** Wraps floating event toasts so the player can drag them out of the way. The position is remembered between events. */
let saved = { x: 0, y: 0 };
export function EvtDrag({ children }: { children: React.ReactNode }) {
  const [off, setOff] = useState(saved);
  const drag = useRef<{ id: number; sx: number; sy: number; ox: number; oy: number } | null>(null);
  // the app is rotated on portrait phones: map screen movement into the app's own axes
  const app = (dx: number, dy: number) => (matchMedia('(orientation: portrait)').matches ? { x: dy, y: -dx } : { x: dx, y: dy });
  return (
    <div className="evt-drag" style={{ transform: `translate(${off.x}px, ${off.y}px)` }}
      onPointerDown={(e) => { drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: off.x, oy: off.y }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* */ } }}
      onPointerMove={(e) => {
        const d = drag.current; if (!d || d.id !== e.pointerId) return;
        const m = app(e.clientX - d.sx, e.clientY - d.sy), par = e.currentTarget.parentElement;
        const w = par?.clientWidth ?? 1000, h = par?.clientHeight ?? 600;
        const nx = Math.max(-40, Math.min(w - 160, d.ox + m.x)), ny = Math.max(-70, Math.min(h - 90, d.oy + m.y));
        saved = { x: nx, y: ny }; setOff(saved);
      }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      {children}
    </div>
  );
}
