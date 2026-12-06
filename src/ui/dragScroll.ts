import { useEffect, useRef } from 'react';

/** Mouse drag-to-scroll for a scrolling panel (scrollbars are hidden, and a mouse has no swipe). Touch scrolls natively. Returns the ref to put on the scroller. */
export function useDragScroll<T extends HTMLElement>(on = true) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current; if (!el || !on) return;
    let sx = 0, sy = 0, l0 = 0, t0 = 0, down = false, moved = false;
    const skip = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest('input, textarea, select, [role="slider"], .no-drag');
    const pd = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || skip(e.target)) return;
      if (el.scrollHeight <= el.clientHeight + 2 && el.scrollWidth <= el.clientWidth + 2) return;
      down = true; moved = false; sx = e.clientX; sy = e.clientY; l0 = el.scrollLeft; t0 = el.scrollTop;
    };
    const pm = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 6) return;
      if (!moved) { moved = true; el.style.cursor = 'grabbing'; }
      el.scrollLeft = l0 - dx; el.scrollTop = t0 - dy; e.preventDefault();
    };
    const pu = () => {
      if (!down) return;
      down = false; el.style.cursor = '';
      if (moved) {   // a drag must not click whatever it ended on
        const eat = (ev: Event) => { ev.stopPropagation(); ev.preventDefault(); };
        window.addEventListener('click', eat, { capture: true, once: true });
        window.setTimeout(() => window.removeEventListener('click', eat, true), 60);
      }
      moved = false;
    };
    el.addEventListener('pointerdown', pd);
    window.addEventListener('pointermove', pm, { passive: false });
    window.addEventListener('pointerup', pu);
    window.addEventListener('pointercancel', pu);
    return () => { el.removeEventListener('pointerdown', pd); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); window.removeEventListener('pointercancel', pu); el.style.cursor = ''; };
  }, [on]);
  return ref;
}
