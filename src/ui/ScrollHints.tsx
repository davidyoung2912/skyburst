import { useEffect, useRef, useState } from 'react';

/**
 * Small animated yellow arrows at the top / bottom centre of whatever page or modal the player is looking at,
 * shown only while that surface has more content to scroll to in that direction.
 * It finds the scroller by probing what is under the middle of the screen, so it works for every page and modal
 * without each one opting in, and it converts to the app's own coordinates so it also works when the app is
 * rotated on a portrait phone.
 */
type Hint = { up: boolean; down: boolean; cx: number; top: number; bottom: number };
const OFF: Hint = { up: false, down: false, cx: 0, top: 0, bottom: 0 };
const EDGE = 10;

function scrollerAt(x: number, y: number): HTMLElement | null {
  let el = document.elementFromPoint(x, y) as HTMLElement | null;
  while (el && el !== document.body) {
    if (el.tagName !== 'TEXTAREA' && el.tagName !== 'SELECT' && el.scrollHeight > el.clientHeight + 12) {
      const oy = getComputedStyle(el).overflowY;
      if (oy === 'auto' || oy === 'scroll') return el;
    }
    el = el.parentElement;
  }
  return null;
}

export function ScrollHints() {
  const [h, setH] = useState<Hint>(OFF);
  const last = useRef<Hint>(OFF);
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const app = document.querySelector('.app') as HTMLElement | null;
      if (!app) return;
      const vw = window.innerWidth, vh = window.innerHeight;
      let sc: HTMLElement | null = null;
      for (const [fx, fy] of [[0.5, 0.5], [0.5, 0.3], [0.5, 0.7], [0.3, 0.5], [0.7, 0.5]]) { sc = scrollerAt(vw * fx, vh * fy); if (sc) break; }
      let next = OFF;
      if (sc) {
        const r = sc.getBoundingClientRect();
        const tf = getComputedStyle(app).transform;
        const inv = tf && tf !== 'none' ? new DOMMatrix(tf).inverse() : new DOMMatrix();
        const pts = [[r.left, r.top], [r.right, r.top], [r.left, r.bottom], [r.right, r.bottom]].map(([px, py]) => { const p = inv.transformPoint(new DOMPoint(px, py)); return [p.x, p.y]; });
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        const L = Math.min(...xs), R = Math.max(...xs), T = Math.max(0, Math.min(...ys)), B = Math.max(...ys);
        const appH = app.clientHeight;
        next = {
          up: sc.scrollTop > 12,
          down: sc.scrollTop + sc.clientHeight < sc.scrollHeight - 12,
          cx: (L + R) / 2, top: T + EDGE, bottom: Math.min(appH, B) - EDGE,
        };
      }
      const o = last.current;
      if (o.up !== next.up || o.down !== next.down || Math.abs(o.cx - next.cx) > 1 || Math.abs(o.top - next.top) > 1 || Math.abs(o.bottom - next.bottom) > 1) { last.current = next; setH(next); }
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(measure); };
    document.addEventListener('scroll', req, true);
    window.addEventListener('resize', req);
    const iv = window.setInterval(req, 300);
    req();
    return () => { document.removeEventListener('scroll', req, true); window.removeEventListener('resize', req); window.clearInterval(iv); if (raf) cancelAnimationFrame(raf); };
  }, []);
  const arrow = (dir: 'up' | 'down') => (
    <svg width="24" height="14.4" viewBox="0 0 30 18" aria-hidden="true"><path d={dir === 'up' ? 'M3 15 L15 4 L27 15' : 'M3 3 L15 14 L27 3'} fill="none" stroke="#ffd84a" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
  );
  return (
    <>
      {h.up && <div className="sh-arrow sh-up" style={{ left: h.cx, top: h.top }}>{arrow('up')}</div>}
      {h.down && <div className="sh-arrow sh-down" style={{ left: h.cx, top: h.bottom }}>{arrow('down')}</div>}
    </>
  );
}
