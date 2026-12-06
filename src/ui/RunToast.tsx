import React, { useEffect, useState } from 'react';
import { DiffIcon } from './AnimIcons';

/** Shows the full name of the map, challenge or arcade game for 1.5 seconds when a run begins. Mount it with a fresh key per run. */
export function RunToast({ name, sub, diff, ms = 2000, dismiss = false }: { name: string; sub?: string; diff?: string; ms?: number; dismiss?: boolean }) {
  const [show, setShow] = useState(true);
  useEffect(() => { const id = window.setTimeout(() => setShow(false), ms); return () => window.clearTimeout(id); }, []);
  if (!show || dismiss) return null;
  return (
    <div className="run-toast" aria-live="polite" onClick={() => setShow(false)} style={{ animationDuration: ms + 'ms' }}><b>{name}</b>{sub && <small className={diff ? 'rt-sub' : undefined}>{diff && <DiffIcon id={diff} size={30} />}<span>{sub}</span></small>}</div>
  );
}
