import { useEffect, useState } from 'react';
import { tips } from './tips';

/** Shows up to `max` unseen tips shortly after the screen has settled; clears them when the screen closes. */
export function useScreenTips(getIds: () => string[], o: { delay?: number; modal?: boolean; max?: number; replace?: boolean } = {}) {
  useEffect(() => {
    const t = window.setTimeout(() => { if (o.replace && tips.unseen(getIds()).length) tips.clear(); for (const id of tips.unseen(getIds()).slice(0, o.max ?? 1)) tips.show(id, o.modal); }, o.delay ?? 1200);
    return () => { clearTimeout(t); tips.clear(); };
  }, []); // eslint-disable-line
}

/** Shows one tip when a condition becomes true (a tab opens, a picker appears). */
export function useTipWhen(cond: boolean, id: string, o: { delay?: number; modal?: boolean } = {}) {
  useEffect(() => {
    if (!cond) return;
    const t = window.setTimeout(() => tips.show(id, o.modal), o.delay ?? 500);
    return () => clearTimeout(t);
  }, [cond]); // eslint-disable-line
}

export function useTipState() {
  const [, force] = useState(0);
  useEffect(() => tips.on(() => force((n) => n + 1)), []);
  return tips.current();
}
