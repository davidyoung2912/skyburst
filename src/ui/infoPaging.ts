import { useCallback, useEffect, useRef, useState } from 'react';

/** Splits a long reading page (How to Play, Tower Defense) into one page per top-level tab, without restructuring its content: every direct child of `.alm-body` belongs to the group of the nearest <h3> at or before it, and only the chosen group is shown. */
const labelOf = (h: Element) => (h.childNodes[0]?.textContent ?? '').trim();

export function applyPage(body: HTMLElement, groupOf: (label: string) => string, first: string, page: string) {
  let cur = first;
  for (const c of Array.from(body.children) as HTMLElement[]) {
    const h = c.matches('section') ? c.querySelector('h3') : c.matches('h3') ? c : null;
    if (h) cur = groupOf(labelOf(h));
    c.dataset.pg = cur;
    c.hidden = cur !== page;
  }
}

let reveal: ((el: HTMLElement) => void) | null = null;
/** Make sure the page holding `el` is showing (used before scrolling to something on a hidden page). */
export const revealEl = (el: HTMLElement | null) => { if (el) reveal?.(el); };

export function usePager(host: React.RefObject<HTMLElement>, groupOf: ((label: string) => string) | null, order: string[], deps: unknown[] = []) {
  const [page, setPageState] = useState(order[0]);
  const pageRef = useRef(page); pageRef.current = page;
  const body = () => host.current?.querySelector<HTMLElement>('.alm-body') ?? null;
  const run = useCallback((p: string) => { const b = body(); if (b && groupOf) applyPage(b, groupOf, order[0], p); }, [groupOf]);   // eslint-disable-line
  const setPage = useCallback((p: string) => {
    pageRef.current = p; setPageState(p); run(p);
    const b = body(); if (b) b.scrollTop = 0;
  }, [run]);
  useEffect(() => {
    if (!groupOf) return;
    run(pageRef.current);
    const b = body(); if (!b) return;
    const mo = new MutationObserver(() => run(pageRef.current)); mo.observe(b, { childList: true });
    reveal = (el) => {
      let c: HTMLElement | null = el; while (c && c.parentElement !== b) c = c.parentElement;
      const g = c?.dataset.pg; if (g && g !== pageRef.current) { pageRef.current = g; setPageState(g); run(g); }
    };
    return () => { mo.disconnect(); reveal = null; };
  }, [groupOf, ...deps]);   // eslint-disable-line
  return { page, setPage };
}

/** The How to Play sections, grouped into six top-level tabs (used by the How to Play page and the Encyclopedia's Guide tab). */
const GUIDE_GROUPS: Record<string, string> = { 'The basics': 'Basics', 'Your first game': 'Basics', 'Find your starting setup': 'Basics', 'Problem solver': 'Strategy', 'Tower builder': 'Strategy', 'Power-ups and progress': 'Basics', 'Reading a map': 'Maps', 'Map features': 'Maps', 'Build order and scaling': 'Strategy', 'Openings by difficulty': 'Strategy', 'The numbers': 'Strategy', 'Common mistakes': 'Strategy' };
export const guideGroup = (l: string) => l === 'Glossary' ? 'Glossary' : l.startsWith('Balloons:') ? 'Balloons' : l.startsWith('Towers:') ? 'Towers' : GUIDE_GROUPS[l] ?? 'Help';
export const GUIDE_ORDER = ['Basics', 'Maps', 'Balloons', 'Towers', 'Strategy', 'Glossary', 'Help'];
