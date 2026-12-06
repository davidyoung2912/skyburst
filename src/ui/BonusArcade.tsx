import React, { useEffect, useRef, useState } from 'react';
import { audio } from '../game/audio';
import { ArcadeGame, arcadeOverlay, Fx, Hud } from '../arcade/engine';
import { ARCADE_GAMES } from '../arcade/registry';
import { Ai } from './AnimIcons';
import { COUNT_READY, CountdownToast, StartCountdown } from '../arcade/countdown';

/** Short arcade games that make good between-round bonuses (all under ~30 seconds). */
export const BONUS_PICKS: { id: string; mode: string }[] = [
  { id: 'rush', mode: 'blitz' }, { id: 'slicer', mode: 'timed' }, { id: 'towerpop', mode: 'sniper' }, { id: 'siege', mode: 'relaxed' },
  { id: 'match', mode: 'timed' }, { id: 'darts', mode: 'sprint' }, { id: 'pump', mode: 'classic' }, { id: 'memory', mode: 'classic' },
  { id: 'breakout', mode: 'practice' }, { id: 'dash', mode: 'cruise' }, { id: 'orbit', mode: 'bunker' }, { id: 'serpent', mode: 'classic' },
  { id: 'beat', mode: 'easy' }, { id: 'chain', mode: 'forgiving' }, { id: 'whack', mode: 'frenzy' }, { id: 'emp', mode: 'classic' },
  { id: 'mirage', mode: 'blur' }, { id: 'raid', mode: 'heist' }, { id: 'sorter', mode: 'calm' },
];
const recent: number[] = [];
/** Random bonus game, never one of the last few played (kept across rounds and maps). */
export function pickBonus(): number {
  const ok = BONUS_PICKS.map((_, i) => i).filter((i) => !recent.includes(i));
  const n = ok[Math.floor(Math.random() * ok.length)];
  recent.push(n); if (recent.length > 4) recent.shift();
  return n;
}

/** A skippable bonus round played in a full-screen layer over the paused map. Reports score and pops when it ends. */
export function BonusArcade({ pickIdx, onDone }: { pickIdx: number; onDone: (r: { score: number; pops: number; name: string }) => void }) {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [hud, setHud] = useState<Hud>({ left: '' });
  const [count, setCount] = useState(COUNT_READY);
  const [hintTxt, setHintTxt] = useState('');
  const [ended, setEnded] = useState<{ score: number; pops: number } | null>(null);
  const pick = BONUS_PICKS[pickIdx % BONUS_PICKS.length];
  const meta = ARCADE_GAMES.find((g) => g.id === pick.id)!;
  const doneRef = useRef(false);
  useEffect(() => {
    const cv = cvRef.current!; const x = cv.getContext('2d')!;
    const fx = new Fx(); const game: ArcadeGame = meta.make(pick.mode);
    let W = 0, H = 0, dpr = 1, pops = 0;
    const resize = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; game.resize?.(W, H); };
    resize(); game.init({ W, H, fx, popped: (n = 1) => { pops += n; } }); setHintTxt(game.hint ?? '');
    const ro = new ResizeObserver(resize); ro.observe(cv);
    const toLocal = (e: PointerEvent): [number, number] => {
      if (matchMedia('(orientation: portrait)').matches) return [e.clientY, window.innerWidth - e.clientX];
      const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top];
    };
    let started = false, down = false, finished = false;
    const cdown = new StartCountdown();
    const pd = (e: PointerEvent) => { if (!started || finished) return; down = true; const [a, b] = toLocal(e); lp = [a, b]; game.down?.(a, b); };
    let lp: [number, number] = [0, 0];
    const pm = (e: PointerEvent) => { if (!started || finished) return; const [a, b] = toLocal(e); lp = [a, b]; game.move?.(a, b, down); };
    const pc = () => { if (!down) return; down = false; if (!started || finished) return; game.up?.(lp[0], lp[1]); };   // the browser took the touch: treat it as a release
    const pu = (e: PointerEvent) => { if (!down) return; down = false; if (!started || finished) return; const [a, b] = toLocal(e); game.up?.(a, b); };
    cv.addEventListener('pointerdown', pd); window.addEventListener('pointermove', pm); window.addEventListener('pointerup', pu); window.addEventListener('pointercancel', pc);
    let raf = 0, last = performance.now(), t = 0, hudT = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      if (!started) { cdown.update(dt, setCount); started = cdown.started; }
      else if (!finished) { game.update(dt, t); if (t > 40 && !game.over) game.over = true; if (game.over) { finished = true; window.setTimeout(() => setEnded({ score: game.score, pops }), 700); } }
      fx.update(dt);
      x.setTransform(dpr, 0, 0, dpr, 0, 0); game.draw(x, t); arcadeOverlay(x, W, H, t, '#ffd23a'); fx.draw(x);
      hudT += dt; if (hudT > 0.1) { hudT = 0; setHud(game.hud()); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); cv.removeEventListener('pointerdown', pd); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); window.removeEventListener('pointercancel', pc); };
  }, []); // eslint-disable-line
  useEffect(() => { if (ended && !doneRef.current) { doneRef.current = true; } }, [ended]);
  return (
    <div className="bonus-play">
      <canvas ref={cvRef} />
      <div className="ap-hud"><span className="ap-l">{hud.left}</span><span className="ap-c"><b>Bonus: {meta.name}</b></span><span className="ap-r">{hud.right}</span>
        <button className="btn btn-ghost bonus-quit" onClick={() => onDone({ score: ended?.score ?? 0, pops: ended?.pops ?? 0, name: meta.name })}>{ended ? <><Ai k="gift" />Collect</> : <><Ai k="exit" />Quit</>}</button>
        {hud.bar !== undefined && <i className="ap-bar"><b style={{ width: `${Math.max(0, Math.min(1, hud.bar)) * 100}%` }} /></i>}
      </div>
      <CountdownToast n={count} name={meta.name} sub="Bonus round" hint={hintTxt} />
      {ended && <div className="bonus-end"><h2 className="ttl"><Ai k="alarm" size={40} />Time!</h2><p>{ended.pops} pops · {ended.score.toLocaleString()} pts</p><button className="btn btn-play" onClick={() => onDone({ score: ended.score, pops: ended.pops, name: meta.name })}><Ai k="gift" />Collect Reward</button></div>}
    </div>
  );
}
