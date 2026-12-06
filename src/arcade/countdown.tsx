import React, { useEffect, useState } from 'react';
import { audio } from '../game/audio';

/** The one start-of-game countdown every arcade game uses (full games and between-round bonus games). */
export const COUNT_FROM = 3;
export const COUNT_STEP = 0.84;   // seconds per number (3, 2, 1): 20% faster than the original 1.05
/** The "Get Ready!" phase before the numbers: n === COUNT_READY, held this long, then 3, 2, 1. */
export const COUNT_READY = COUNT_FROM + 1;
export const READY_HOLD = 1.7;
/** How long GO! stays up before the game actually starts. */
export const GO_HOLD = 1.1;

/** Timing and sound. Call update(dt) every frame while the game is not paused; read `started` before letting the player act. */
export class StartCountdown {
  n = COUNT_READY;
  started = false;
  private t = 0;
  constructor() { audio.play('tick'); }
  update(dt: number, onStep: (n: number) => void) {
    if (this.started) return;
    this.t += dt;
    if (this.n > 0) {
      if (this.t < (this.n === COUNT_READY ? READY_HOLD : COUNT_STEP)) return;
      this.t = 0; this.n--;
      audio.play(this.n > 0 ? 'tick' : 'go');
      onStep(this.n);
    } else if (this.t >= GO_HOLD) this.started = true;   // GO! has been on screen for GO_HOLD
  }
}

/** The countdown toast: game name, a ring that drains with each number, and a short hint. Shows GO! briefly at zero, then removes itself. */
export function CountdownToast({ n, name, sub, hint, hold }: { n: number; name: string; sub?: string; hint?: string; hold?: boolean }) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (n > 0) { setGone(false); return; }
    const id = window.setTimeout(() => setGone(true), GO_HOLD * 1000);
    return () => window.clearTimeout(id);
  }, [n]);
  if (gone) return null;
  const go = n <= 0, ready = n >= COUNT_READY;
  return (
    <div className="cd-wrap" role="status" aria-live="polite">
      <div className={'cd-toast' + (go ? ' go' : '') + (hold ? ' hold' : '')}>
        <div className="cd-title">{name}{sub ? <small>{sub}</small> : null}</div>
        <div className="cd-dial" key={n + (hold ? 'h' : '')}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle className="cd-track" cx="50" cy="50" r="44" />
            {!go && <circle className="cd-ring" cx="50" cy="50" r="44" style={{ animationDuration: (ready ? READY_HOLD : COUNT_STEP) + 's' }} />}
          </svg>
          <b className={ready ? 'rdy' : undefined}>{go ? 'GO!' : ready ? 'Get Ready!' : n}</b>
        </div>
        <div className="cd-label">{go ? 'Good luck' : ready ? 'Here we go' : 'Get ready'}</div>
        {hint ? <div className="cd-hint" style={go ? { visibility: 'hidden' } : undefined}>{hint.split(' · ').map((seg, i, a) => <span key={i} className={seg.length > 34 ? "cd-seg long" : "cd-seg"}>{seg}{i < a.length - 1 ? ' ·' : ''}{i < a.length - 1 ? ' ' : ''}</span>)}</div> : null}
      </div>
    </div>
  );
}
