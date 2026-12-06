/** Scrollbars are hidden everywhere, so on desktop a sideways row needs another way to move: drag it with the mouse, or use the wheel over a chip/tab row. Touch already scrolls natively. */
const hScroller = (from: EventTarget | null): HTMLElement | null => {
  let el = from instanceof HTMLElement ? from : null;
  while (el && el !== document.body) {
    if (el.scrollWidth > el.clientWidth + 2) { const o = getComputedStyle(el).overflowX; if (o === 'auto' || o === 'scroll') return el; }
    el = el.parentElement;
  }
  return null;
};

const WHEEL_ROWS = '.jump-chips, .alm-tabs, .theme-tabs, .gal-tabs, .set-tabs';

export function installDragScroll() {
  let el: HTMLElement | null = null, x0 = 0, left0 = 0, moved = false, snap = '';
  const down = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    el = hScroller(e.target); if (!el) return;
    x0 = e.clientX; left0 = el.scrollLeft; moved = false;
  };
  const move = (e: PointerEvent) => {
    if (!el) return;
    const dx = e.clientX - x0;
    if (!moved && Math.abs(dx) < 6) return;
    if (!moved) { moved = true; snap = el.style.scrollSnapType; el.style.scrollSnapType = 'none'; el.style.cursor = 'grabbing'; }
    el.scrollLeft = left0 - dx; e.preventDefault();
  };
  const up = () => {
    if (!el) return;
    if (moved) {
      const t = el; t.style.scrollSnapType = snap; t.style.cursor = '';
      const eat = (ev: Event) => { ev.stopPropagation(); ev.preventDefault(); };   // a drag must not click the card it ended on
      window.addEventListener('click', eat, { capture: true, once: true });
      window.setTimeout(() => window.removeEventListener('click', eat, true), 60);
    }
    el = null; moved = false;
  };
  const wheel = (e: WheelEvent) => {
    if (e.deltaX !== 0 || e.ctrlKey) return;
    const row = (e.target as HTMLElement | null)?.closest?.(WHEEL_ROWS) as HTMLElement | null;
    if (!row || row.scrollWidth <= row.clientWidth + 2) return;
    row.scrollLeft += e.deltaY; e.preventDefault();
  };
  document.addEventListener('pointerdown', down);
  document.addEventListener('pointermove', move, { passive: false });
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  document.addEventListener('wheel', wheel, { passive: false });
  document.documentElement.classList.add('has-drag-scroll');
}
