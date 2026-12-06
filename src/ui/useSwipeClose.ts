import React, { useRef, useState } from 'react';

/** Swipe a docked drawer toward the edge it sits on to dismiss it, so the whole map can be seen. The drawer follows the finger. */
export function useSwipeClose(side: 'left' | 'right', onClose: () => void) {
  const [dx, setDx] = useState(0);
  const [drag, setDrag] = useState(false);
  const st = useRef<{ id: number; sx: number; sy: number; t0: number; on: boolean } | null>(null);
  const moved = useRef(false);
  // the app is rotated on portrait phones: a screen-vertical drag is the app's horizontal axis
  const axis = (x: number, y: number) => (matchMedia('(orientation: portrait)').matches ? { h: y, v: -x } : { h: x, v: y });
  const dir = side === 'left' ? -1 : 1;
  const props = {
    style: drag || dx ? { translate: `${dx}px 0`, transition: drag ? 'none' : 'translate .18s ease-out' } as React.CSSProperties : undefined,
    onPointerDown: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') return; st.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, t0: e.timeStamp, on: false }; moved.current = false; },
    onPointerMove: (e: React.PointerEvent) => {
      const s = st.current; if (!s || s.id !== e.pointerId) return;
      const a = axis(e.clientX - s.sx, e.clientY - s.sy);
      if (!s.on) {
        if (Math.abs(a.h) > 12 && Math.abs(a.h) > Math.abs(a.v) * 1.4 && a.h * dir > 0) { s.on = true; setDrag(true); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* */ } }
        else return;
      }
      moved.current = true;
      setDx(Math.max(0, a.h * dir) * dir);
    },
    onPointerUp: (e: React.PointerEvent) => {
      const s = st.current; st.current = null; if (!s || !s.on) return;
      const a = axis(e.clientX - s.sx, e.clientY - s.sy), dist = a.h * dir, v = dist / Math.max(1, e.timeStamp - s.t0);
      setDrag(false);
      if (dist > 70 || (dist > 30 && v > 0.5)) { setDx(dir * 600); window.setTimeout(() => { onClose(); setDx(0); }, 120); } else setDx(0);
    },
    onPointerCancel: () => { st.current = null; setDrag(false); setDx(0); },
    onClickCapture: (e: React.MouseEvent) => { if (moved.current) { e.stopPropagation(); e.preventDefault(); moved.current = false; } },
  };
  return props;
}
