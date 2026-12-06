import React, { useEffect, useState } from 'react';
import { audio } from '../game/audio';

export interface Jump { id: string; label: string; meta?: string; }

/** One shared row of section chips: tap to jump, the active one follows the scroll position. */
export function JumpChips({ items, on, onPick, cls = '' }: { items: Jump[]; on: number; onPick: (i: number) => void; cls?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  useEffect(() => { // keep the active chip in view when scrolling moves it
    const b = ref.current?.children[on] as HTMLElement | undefined; const p = ref.current;
    if (b && p) p.scrollTo({ left: b.offsetLeft - p.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth' });
  }, [on]);
  return (
    <div className={'jump-chips ' + cls} role="tablist" ref={ref}>
      {items.map((x, i) => <button key={x.id} role="tab" aria-selected={on === i} className={on === i ? 'on' : ''} onClick={() => { audio.play('click'); onPick(i); }}><b>{x.label}</b>{x.meta && <small>{x.meta}</small>}</button>)}
    </div>
  );
}

/** Top edge of an element along the app's own vertical axis. In portrait the whole app is rotated 90deg, so screen-space rects must be read sideways. */
const edge = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return matchMedia('(orientation: portrait)').matches ? -r.right : r.top; };

/** Builds chips from the <h3> headings inside the nearest `.alm-body` of `host` (Almanac tabs) and tracks scroll. Hides itself under 3 headings. */
export function AutoJump({ host, deps, group, min = 3 }: { host: React.RefObject<HTMLElement>; deps: unknown[]; group?: (label: string) => string; min?: number }) {
  const [items, setItems] = useState<Jump[]>([]);
  const [on, setOn] = useState(0);
  const lock = React.useRef(0);
  const body = () => host.current?.querySelector<HTMLElement>('.alm-body') ?? null;
  const heads = () => Array.from(body()?.querySelectorAll<HTMLElement>('h3') ?? []).filter((h) => h.offsetParent !== null || h.getClientRects().length > 0);   // only sections on the page being shown
  useEffect(() => {
    let el: HTMLElement | null = null, t = 0, mo: MutationObserver | null = null;
    const unlock = () => { lock.current = 0; };
    const onScroll = () => {
      if (performance.now() < lock.current) return;   // a chip tap is scrolling: keep the tapped chip lit instead of flickering through the others
      const top = edge(el!); let cur = 0;
      heads().forEach((h, i) => { if (edge(h) - top <= 60) cur = i; });
      if (el!.scrollTop >= el!.scrollHeight - el!.clientHeight - 2) cur = heads().length - 1;   // at the very bottom the last section is the one in view
      setOn(cur);
    };
    const collect = () => {
      const next = body();
      if (next !== el) {
        for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) el?.removeEventListener(ev, unlock);
        el?.removeEventListener('scroll', onScroll); el = next; el?.addEventListener('scroll', onScroll, { passive: true });
        for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) el?.addEventListener(ev, unlock, { passive: true });
      }
      const hs = heads();
      const labels = hs.length >= min ? hs.map((h) => { const c = h.cloneNode(true) as HTMLElement; c.querySelectorAll('small').forEach((s) => s.remove()); return (c.textContent ?? '').replace(/\s+/g, ' ').trim(); }) : [];
      setItems((old) => (old.length === labels.length && old.every((o, i) => o.label === labels[i]) ? old : labels.map((l, i) => ({ id: String(i), label: l }))));
    };
    const later = () => { clearTimeout(t); t = window.setTimeout(collect, 80); };
    setOn(0); later();
    if (host.current) { mo = new MutationObserver(later); mo.observe(host.current, { childList: true, subtree: true }); }
    return () => { clearTimeout(t); mo?.disconnect(); el?.removeEventListener('scroll', onScroll); for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) el?.removeEventListener(ev, unlock); };
  }, deps); // eslint-disable-line
  if (!items.length) return null;
  const go = (i: number) => {
    const el = body(), h = heads()[i]; if (!el || !h) return;
    setOn(i); lock.current = performance.now() + 1000;
    el.scrollTo({ top: edge(h) - edge(el) + el.scrollTop - 8, behavior: 'smooth' });
  };
  if (group) {
    const gs = Array.from(new Set(items.map((x) => group(x.label))));
    const cur = group(items[Math.min(on, items.length - 1)].label);
    const sub = items.map((x, i) => ({ x, i })).filter((o) => group(o.x.label) === cur);
    return (
      <>
        <JumpChips cls="meta" items={gs.map((g) => ({ id: g, label: g }))} on={gs.indexOf(cur)} onPick={(k) => go(items.findIndex((x) => group(x.label) === gs[k]))} />
        {sub.length > 1 && <JumpChips cls="sub" items={sub.map((o) => ({ ...o.x, label: o.x.label.replace(/^(Balloons|Towers):\s*/, '') }))} on={sub.findIndex((o) => o.i === on)} onPick={(k) => go(sub[k].i)} />}
      </>
    );
  }
  return <JumpChips items={items.map((x) => ({ ...x, label: x.label.replace(/^(Balloons|Towers):\s*/, '') }))} on={on} onPick={go} />;
}
