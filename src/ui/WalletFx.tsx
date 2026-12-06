import React, { useEffect, useRef, useState } from 'react';

interface Burst { id: number; kind: 'gain' | 'loss'; amt: number; coins: number }
const fmt = (n: number) => '$' + Math.round(n).toLocaleString();

/**
 * Coin animations for the wallet. Money in: coins fly into the wallet and a green "+$" rises. Money out: coins drop out of it and a red "-$" falls.
 * Changes that arrive close together are added up and played as one burst, and bursts play one after another, so they never pile on top of each other.
 */
export function WalletFx({ cash }: { cash: number }) {
  const prev = useRef(cash);
  const pending = useRef({ gain: 0, loss: 0 });
  const busy = useRef({ gain: false, loss: false });
  const timer = useRef<{ gain: number; loss: number }>({ gain: 0, loss: 0 });
  const seq = useRef(0);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [pulse, setPulse] = useState<{ kind: 'gain' | 'loss'; n: number } | null>(null);

  const flush = (kind: 'gain' | 'loss') => {
    const amt = pending.current[kind];
    if (amt <= 0) return;
    if (busy.current[kind]) return;           // the running burst re-checks when it ends
    pending.current[kind] = 0; busy.current[kind] = true;
    const id = ++seq.current;
    const coins = Math.max(3, Math.min(8, 2 + Math.round(Math.log10(amt + 1) * 2)));
    setBursts((b) => [...b.filter((x) => x.kind !== kind), { id, kind, amt, coins }]);
    setPulse({ kind, n: id });
    timer.current[kind] = window.setTimeout(() => {
      busy.current[kind] = false;
      setBursts((b) => b.filter((x) => x.id !== id));
      if (pending.current[kind] > 0) timer.current[kind] = window.setTimeout(() => flush(kind), 60);
    }, 950);
  };

  useEffect(() => {
    const d = cash - prev.current; prev.current = cash;
    if (d === 0) return;
    const kind = d > 0 ? 'gain' : 'loss';
    pending.current[kind] += Math.abs(d);
    if (!busy.current[kind]) { window.clearTimeout(timer.current[kind]); timer.current[kind] = window.setTimeout(() => flush(kind), 140); }   // wait a moment so rapid changes add up
  }, [cash]);
  useEffect(() => () => { window.clearTimeout(timer.current.gain); window.clearTimeout(timer.current.loss); }, []);

  return (
    <>
      {pulse && <i key={pulse.kind + pulse.n} className={'wfx-glow ' + pulse.kind} aria-hidden="true" />}
      {bursts.map((b) => (
        <span key={b.id} className={'wfx ' + b.kind} aria-hidden="true">
          <b className="wfx-amt">{b.kind === 'gain' ? '+' : '-'}{fmt(b.amt)}</b>
          {Array.from({ length: b.coins }, (_, i) => (
            <i key={i} className="wfx-coin" style={{ ['--i' as any]: i, ['--n' as any]: b.coins, ['--dx' as any]: ((i % 2 ? 1 : -1) * (6 + (i * 7) % 22)) + 'px', animationDelay: i * 55 + 'ms' }} />
          ))}
        </span>
      ))}
    </>
  );
}
