import { revealEl } from './infoPaging';
import React, { useCallback, useEffect, useState } from 'react';

/** Bookmarks, "did you know" cards and read-next chips, shared by the History and Tower Defense pages. */
const KEY = 'skyburst-bookmarks';
const read = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
export function useBookmarks() {
  const [ids, setIds] = useState<string[]>(read);
  const toggle = useCallback((id: string) => {
    setIds((cur) => { const n = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* ignore */ } return n; });
  }, []);
  return { ids, toggle };
}
export const slug = (s: string) => 'bm-' + s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export const jump = (id: string) => { const el = document.getElementById(id); revealEl(el); el?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

export function Star({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return <button className={'bm-star' + (on ? ' on' : '')} onClick={onClick} aria-pressed={on} aria-label={(on ? 'Remove bookmark: ' : 'Bookmark: ') + label}>{on ? '★' : '☆'}</button>;
}
/** Chips for everything the player has starred on this page; each scrolls to its card. */
export function SavedStrip({ names, ids }: { names: string[]; ids: string[] }) {
  const mine = names.filter((n) => ids.includes(n));
  if (!mine.length) return <p className="muted bm-hint">Tap ☆ on a card to save it here.</p>;
  return <div className="bm-strip"><b>★ Saved</b>{mine.map((n) => <button key={n} className="chip" onClick={() => jump(slug(n))}>{n}</button>)}</div>;
}
export function ReadNext({ items }: { items: [string, string][] }) {
  return null;   // the "Read next" strip was removed from the cards
  // eslint-disable-next-line no-unreachable
  if (!items.length) return null;
  return <div className="read-next"><b>Read next</b>{items.map(([label, id]) => <button key={id} className="chip" onClick={() => jump(id)}>{label} →</button>)}</div>;
}
export function DidYouKnow({ facts, start = 0 }: { facts: string[]; start?: number }) {
  const [i, setI] = useState(start % facts.length);
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [i]);
  return (
    <div className="dyk">
      <b>Did you know?</b>
      {open ? <p>{facts[i]}</p> : <p className="muted">Tap to reveal a fact.</p>}
      <div><button className="chip" onClick={() => setOpen(true)} disabled={open}>Reveal</button><button className="chip" onClick={() => setI((i + 1) % facts.length)}>Another</button></div>
    </div>
  );
}
