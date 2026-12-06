/** Global "wiggle and stretch" for every button: a squash-and-stretch wobble on press,
 *  run through the Web Animations API on the individual scale/rotate properties so it layers
 *  on top of each button's own CSS transforms and idle animations without replacing them. */
const SEL = 'button, .tm-item, [role="button"], .chip, label.unlock';
const SKIP = '.map-card, .diff-btn, .arcade-card, .chal-card, .alm-tower-head, .tg-head, .trophy-card, canvas';
const busy = new WeakMap<Element, Animation>();

export function boing(el: Element, strength = 1, duration = 1050) {
  if (!(el as HTMLElement).animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = el.getBoundingClientRect();
  // wide buttons wobble less in rotation so their ends don't swing far
  const rot = Math.max(0.6, Math.min(4, 120 / Math.max(40, r.width) * 2.4)) * strength;
  const s = 0.24 * strength;
  busy.get(el)?.cancel();
  const a = (el as HTMLElement).animate([
    { scale: '1 1', rotate: '0deg' },
    { scale: `${1 + s} ${1 - s}`, rotate: `${-rot}deg`, offset: 0.18 },
    { scale: `${1 - s * 0.75} ${1 + s * 0.9}`, rotate: `${rot * 0.85}deg`, offset: 0.4 },
    { scale: `${1 + s * 0.4} ${1 - s * 0.35}`, rotate: `${-rot * 0.45}deg`, offset: 0.62 },
    { scale: `${1 - s * 0.15} ${1 + s * 0.12}`, rotate: `${rot * 0.15}deg`, offset: 0.82 },
    { scale: '1 1', rotate: '0deg' },
  ], { duration, easing: 'cubic-bezier(.25,.9,.4,1.1)', composite: 'add' as CompositeOperation });
  busy.set(el, a);
  a.onfinish = () => busy.delete(el);
}

const PRESS = 'button:not(.alm-tower-head), .tm-item, [role="button"], .chip, label.unlock, .map-card, .arcade-card, .diff-btn, .chal-card';

/** Visible "pressed in" state while a pointer is down on a control. Dropped the moment the pointer leaves the
 *  control (even if the button is still held), restored if it comes back, and the normal click (and its
 *  animation) only fires if the pointer is released while still over it. */
function installPress() {
  let el: HTMLElement | null = null, id = -1;
  const inside = (e: PointerEvent) => { if (!el) return false; const r = el.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
  const clear = () => { el?.classList.remove('is-pressed'); el = null; id = -1; };
  document.addEventListener('pointerdown', (e) => {
    clear();
    const t = (e.target as Element)?.closest?.(PRESS) as HTMLElement | null;
    if (!t || (t as HTMLButtonElement).disabled || t.getAttribute('aria-disabled') === 'true') return;
    el = t; id = e.pointerId; t.classList.add('is-pressed');
  }, { capture: true, passive: true });
  document.addEventListener('pointermove', (e) => {
    if (!el || e.pointerId !== id) return;
    el.classList.toggle('is-pressed', inside(e));
  }, { capture: true, passive: true });
  for (const ev of ['pointerup', 'pointercancel', 'dragstart', 'blur']) window.addEventListener(ev, clear, { capture: true, passive: true });
}

/** Every dialog in the app is a `.modal-back` holding a `.modal`. One watcher gives them all the same feel: a small wiggle-and-squish when
 *  one opens, and a different, shorter squash-and-fade when it closes (the removed dialog is cloned and played out, so no screen needs its own code). */
function installModalFx() {
  if (!document.body.animate) return;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MB = '.modal-back';
  const card = (el: Element) => el.querySelector<HTMLElement>(':scope > .modal') ?? (el.firstElementChild as HTMLElement | null);
  new MutationObserver((muts) => {
    if (calm() || document.hidden) return;
    for (const m of muts) {
      m.addedNodes.forEach((n) => {
        if (!(n instanceof HTMLElement) || !n.matches(MB) || n.dataset.ghost || n.classList.contains('dm-back')) return;
        const c = card(n); if (!c) return;
        c.style.willChange = 'transform, opacity';                               // own compositor layer for the whole open, so it is rasterised once instead of every frame
        n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });   // the dim backdrop fades in instead of snapping on
        window.setTimeout(() => { boing(c, 0.26, 900); window.setTimeout(() => { c.style.willChange = ''; }, 950); }, 300);   // a small wiggle once the dialog has fully settled (never while it is still popping in)
      });
      m.removedNodes.forEach((n) => {
        if (!(n instanceof HTMLElement) || !n.matches(MB) || n.dataset.ghost || n.classList.contains('dm-back') || !m.target.isConnected) return;
        const g = n.cloneNode(true) as HTMLElement;
        g.dataset.ghost = '1'; g.style.pointerEvents = 'none'; g.style.animation = 'none'; g.querySelectorAll<HTMLElement>('.modal').forEach((e) => { e.style.animation = 'none'; }); g.querySelectorAll('canvas,video').forEach((e) => e.remove());
        const ref = m.nextSibling && m.nextSibling.parentNode === m.target ? m.nextSibling : null;
        m.target.insertBefore(g, ref);
        const c = card(g);
        const done = () => g.remove();
        g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-in-out', fill: 'forwards' }).onfinish = done;
        if (c) c.style.willChange = 'transform, opacity';
        c?.animate([
          { scale: '1 1', translate: '0 0', opacity: 1 },
          { scale: '.94 .94', translate: '0 6px', opacity: 0 },
        ], { duration: 300, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards' });
      });
    }
  }).observe(document.body, { childList: true, subtree: true });
}

export function installBoing() {
  installPress();
  installModalFx();
  // Runs on click, not pointerdown: squashing a button while the finger is still down moves its hit area,
  // which made quick taps near an edge miss the button entirely.
  document.addEventListener('click', (e) => {
    const t = (e.target as Element)?.closest?.(SEL);
    if (!t || t.closest(SKIP) || (t as HTMLButtonElement).disabled) return;
    boing(t, (t as HTMLElement).getAttribute('aria-disabled') === 'true' ? 0.6 : 1);
  }, { capture: true, passive: true });
}

/** Let the press animation be seen before a screen change. */
export const afterBoing = (fn: () => void, ms = 420) => () => { window.setTimeout(fn, ms); };
