import { useRowSnap } from '../ui/MapSelect';
import { COUNT_READY, CountdownToast, StartCountdown } from './countdown';
import { gstats, fmtDur, fmtClock } from '../ui/gamestats';
import { IntelPanel } from '../ui/IntelPanel';
import { arcadeIntel } from './intel';
import { Finale } from '../ui/Celebrate';
import { RunStatsModal, RunData } from '../ui/RunStatsModal';
import { Chart } from '../ui/icons';
import { CardStats } from '../ui/CardStats';
import { InstStatsModal, StatScope } from '../ui/InstStatsModal';
import { ArcadeStatsModal } from '../ui/ArcadeStatsModal';
import { AmbientBg } from '../ui/AmbientBg';
import { tips } from '../ui/tips';
import { useScreenTips, useTipWhen } from '../ui/useTips';
import { Ai } from '../ui/AnimIcons';
import { JumpChips } from '../ui/JumpChips';
import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { audio } from '../game/audio';
import { BalloonLane } from '../ui/CardAnim';
import { Back, Clock, Close, Help, Pause, Play, Star } from '../ui/icons';
import { progress } from '../ui/progress';
import { ArcadeGame, arcadeOverlay, Fx, Hud } from './engine';
import { ARCADE_GAMES, bestKey, LEVELS } from './registry';

export function ArcadeScreen({ onBack }: { onBack: () => void }) {
  const [playing, setPlaying] = useState<{ id: string; mode: string } | null>(null);
  const [picker, setPicker] = useState<string | null>(null);
  const [runKey, setRunKey] = useState(0);
  const [statScope, setStatScope] = useState<StatScope | null>(null);
  const [arcStats, setArcStats] = useState(false);
  const [, force] = useState(0);
  useEffect(() => progress.on(() => force((n) => n + 1)), []);
  const best = progress.get().best;
  useScreenTips(() => ['a:intro'], { delay: 1000 });
  useTipWhen(!!picker, 'a:modes');
  const topBest = (id: string) => { const v = Object.entries(best).filter(([k]) => k === id || k.startsWith(id + ':')).map(([, v]) => v); return v.length ? Math.max(...v) : undefined; };

  const bodyRef = useRef<HTMLDivElement>(null);
  // snap to whole rows of cards (a section's first row snaps to its heading)
  useRowSnap(bodyRef, playing ? 'play' : 'list', (el) => {
    const out: number[] = [];
    el.querySelectorAll<HTMLElement>('.arcade-sec').forEach((sec) => {
      const h = sec.querySelector<HTMLElement>('h3'); if (h) out.push(h.offsetTop - 6);
      const tops = Array.from(sec.querySelectorAll<HTMLElement>('.arcade-card')).map((c) => c.offsetTop - 8);
      const uniq = Array.from(new Set(tops)).sort((a, b) => a - b);
      out.push(...uniq.slice(1));
    });
    return out;
  });
  const [sect, setSect] = useState(0);
  const lockUntil = useRef(0);
  const [showTop, setShowTop] = useState(false);
  const onBodyScroll = () => {
    const el = bodyRef.current; if (!el) return;
    setShowTop(el.scrollTop > 500);
    if (performance.now() < lockUntil.current) return;
    const secs = Array.from(el.querySelectorAll<HTMLElement>('.arcade-sec')); let cur = 0;
    secs.forEach((s, i) => { if (s.offsetTop - el.scrollTop <= el.clientHeight * 0.3) cur = i; });
    if (el.scrollTop >= el.scrollHeight - el.clientHeight - 2) cur = secs.length - 1;
    setSect(cur);
  };
  const jump = (i: number) => {
    const el = bodyRef.current; const s = el?.querySelectorAll<HTMLElement>('.arcade-sec')[i]; if (!el || !s) return;
    setSect(i); lockUntil.current = performance.now() + 1000;
    el.scrollTo({ top: s.offsetTop, behavior: 'smooth' });
  };
  if (playing) return <ArcadePlay key={runKey} id={playing.id} mode={playing.mode} onQuit={() => { audio.play('click'); setPlaying(null); }} onAgain={() => setRunKey((k) => k + 1)} />;
  const pg = picker ? ARCADE_GAMES.find((g) => g.id === picker)! : null;

  return (
    <div className="arcade amb-host">
      <AmbientBg kind="arcade" />
      <header className="maps-head">
        <button className="icon-btn" onClick={onBack} aria-label="Back"><Back /></button>
        <Ai k="tArcade" size={44} />
        <div><h1>Arcade</h1><div className="arc-subrow"><p>{ARCADE_GAMES.length} games · every pop counts toward your trophies</p><button className="btn btn-ghost arc-stats-btn" onClick={() => { audio.play('click'); setArcStats(true); }}><Ai k="chart" size={18} />Stats</button></div></div>
      </header>
      <JumpChips on={sect} onPick={jump} items={LEVELS.map((L) => ({ id: L.id, label: L.name, meta: `${ARCADE_GAMES.filter((g) => g.level === L.id).length} games` }))} />
      {showTop && <button className="to-top" aria-label="Back to top" onClick={() => bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}>↑ Top</button>}
      <div className="arcade-body" ref={bodyRef} onScroll={onBodyScroll}>
        {LEVELS.map((L) => (
          <section key={L.id} className="arcade-sec">
            <h3 style={{ color: L.color }}>{L.name} <small>{L.blurb}</small></h3>
            <div className="arcade-grid">
        {ARCADE_GAMES.filter((g) => g.level === L.id).map((g, i) => {
          const tb = topBest(g.id);
          return (
            <button key={g.id} className="arcade-card" style={{ ['--i' as any]: i }} onClick={() => {
              audio.init(); audio.play('click');
              if (g.modes.length > 1) setPicker(g.id); else { audio.play('go'); setPlaying({ id: g.id, mode: g.modes[0].id }); }
            }}>
              <BalloonLane id={g.icon} className="ac-lane" fit string />
              <span className="ac-text">
                <b>{g.name}</b>
                <small>{g.desc}</small>
                <CardStats scope={{ kind: 'arcade', id: g.id }} onOpen={setStatScope} />
                <span className="ac-tags"><i>{g.tag}</i>{g.modes.length > 1 && <i className="modes">{g.modes.length} modes</i>}</span>
              </span>
              {tb !== undefined && <span className="ac-best"><Star size={14} /> {tb}</span>}
            </button>
          );
        })}
            </div>
          </section>
        ))}
      </div>
      {arcStats && <ArcadeStatsModal onClose={() => setArcStats(false)} />}
      {pg && (
        <div className="modal-back" onClick={() => setPicker(null)}>
          <div className="modal mode-modal" onClick={(e) => e.stopPropagation()}>
            <button className="icon-btn modal-x" onClick={() => setPicker(null)} aria-label="Back to arcade"><Back size={18} /></button>
            <div className="mm-head"><BalloonLane id={pg.icon} className="mm-lane" fit string /><div><h2>{pg.name}</h2><p className="muted">{pg.desc}</p></div></div>
            <button className="btn btn-ghost mm-stats-btn" onClick={() => { audio.play('click'); setStatScope({ kind: 'arcade', id: pg.id }); }}><Ai k="chart" size={18} />Game Stats</button>
            <div className="mm-list">
              {pg.modes.map((m) => {
                const bv = best[bestKey(pg.id, m.id)];
                return (
                  <button key={m.id} className="mm-opt" onClick={() => { audio.play('go'); setPicker(null); setPlaying({ id: pg.id, mode: m.id }); }}>
                    <span><b>{m.name}</b><small>{m.desc}</small></span>
                    <span className="ac-best">{bv !== undefined ? <><Star size={13} /> {bv}</> : <em>New</em>}</span>
                    <Play size={18} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {statScope && <div className="dm-stats-layer"><InstStatsModal scope={statScope} onClose={() => setStatScope(null)} /></div>}
    </div>
  );
}

function ArcadePlay({ id, mode, onQuit, onAgain }: { id: string; mode: string; onQuit: () => void; onAgain: () => void }) {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<ArcadeGame | null>(null);
  const [hud, setHud] = useState<Hud>({ left: '' });
  const [count, setCount] = useState(COUNT_READY);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const [intel, setIntel] = useState(false);
  const [intelPrev, setIntelPrev] = useState(false);
  const [end, setEnd] = useState<{ score: number; best: boolean; prev: number; ms: number; pops: number; series: number[] } | null>(null);
  const [runStats, setRunStats] = useState<RunData | null>(null);
  const meta = ARCADE_GAMES.find((g) => g.id === id)!;
  const [rulesFirst] = useState(() => tips.unseen(['r:a:' + id]).length > 0);
  useScreenTips(() => ['r:a:' + id], { delay: 150, modal: true, replace: true });
  pausedRef.current = paused;
  const [playSec, setPlaySec] = useState(0);
  const endedRef = useRef(false); endedRef.current = !!end;
  const countRef = useRef(COUNT_READY); countRef.current = count;
  /** The first-time rules card is up (or about to be): the Get Ready countdown waits, visibly and in logic, until it is dismissed. */
  const rulesWaiting = () => tips.blocking() || tips.unseen(['r:a:' + id]).length > 0;
  const timeMax = useRef(0), resMax = useRef(0);
  useEffect(() => { timeMax.current = 0; resMax.current = 0; }, [id]);
  const [cdHold, setCdHold] = useState(true);
  const holdRef = useRef(true);
  useEffect(() => {
    const tick = () => { const h = rulesWaiting(); holdRef.current = h; setCdHold((v) => (v === h ? v : h)); };
    tick(); const iv = window.setInterval(tick, 80); return () => window.clearInterval(iv);
  }, []);   // eslint-disable-line
  useEffect(() => {
    let last = performance.now(), acc = 0;
    const idt = window.setInterval(() => {
      const n = performance.now(), dt = n - last; last = n;
      if (countRef.current <= 0 && !pausedRef.current && !endedRef.current && !tips.blocking()) acc += dt;
      setPlaySec(Math.floor(acc / 1000));
    }, 200);
    return () => window.clearInterval(idt);
  }, []);

  useEffect(() => {
    const cv = cvRef.current!;
    const x = cv.getContext('2d')!;
    const fx = new Fx();
    const lvlColor = LEVELS.find((l) => l.id === meta.level)?.color ?? '#ffffff';
    const game = meta.make(mode);
    const runT0 = performance.now();
    gameRef.current = game;
    (window as any).__arcade = game;
    let W = 0, H = 0, dpr = 1;
    let pending = 0, runPops = 0;
    // The playfield sits below the HUD (title row and any progress bars), so nothing is drawn under them.
    const hudEl = hudRef.current;
    const fit = () => {
      const h = hudEl ? hudEl.offsetHeight : 0;
      cv.style.top = h + 'px'; cv.style.height = `calc(100% - ${h}px)`;
    };
    flushSync(() => setHud(game.hud()));
    fit();
    const hro = new ResizeObserver(fit); if (hudEl) hro.observe(hudEl);
    const series: number[] = []; let nextSample = 1;
    const resize = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      game.resize?.(W, H);
    };
    resize();
    game.init({ W, H, fx, popped: (n = 1) => { pending += n; runPops += n; } });
    const ro = new ResizeObserver(resize); ro.observe(cv);
    let started = false, finished = false, startedAt = performance.now();
    gstats.arcadeBegin(id, mode);   // on the books from the moment the game opens; counted as abandoned unless it ends
    const cdown = new StartCountdown();
    const toLocal = (e: PointerEvent): [number, number] => {
      if (matchMedia('(orientation: portrait)').matches) return [e.clientY, window.innerWidth - e.clientX - (hudEl ? hudEl.offsetHeight : 0)];
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    let down = false;
    const pd = (e: PointerEvent) => { if (!started || pausedRef.current || finished) return; down = true; audio.init(); const [a, b] = toLocal(e); lp = [a, b]; game.down?.(a, b); };
    let lp: [number, number] = [0, 0];
    const pm = (e: PointerEvent) => { if (!started || pausedRef.current || finished) return; const [a, b] = toLocal(e); lp = [a, b]; game.move?.(a, b, down); };
    const pc = () => { if (!down) return; down = false; if (!started || finished) return; game.up?.(lp[0], lp[1]); };
    const pu = (e: PointerEvent) => { if (!down) return; down = false; if (!started || finished) return; const [a, b] = toLocal(e); game.up?.(a, b); };
    cv.addEventListener('pointerdown', pd);
    window.addEventListener('pointermove', pm);
    window.addEventListener('pointerup', pu); window.addEventListener('pointercancel', pc);
    let raf = 0, last = performance.now(), t = 0, hudT = 0, flushT = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!pausedRef.current && !tips.blocking()) {
        t += dt;
        if (started && !finished && t >= nextSample) { series.push(game.score); nextSample += 1; }
        if (!started) {
          if (!holdRef.current) { cdown.update(dt, setCount); started = cdown.started; if (started) startedAt = performance.now(); }
        } else if (!finished) {
          game.update(dt, t);
          if (game.over) {
            finished = true;
            const key = bestKey(id, mode);
            const prev = progress.get().best[key] ?? 0;
            const nb = progress.score(key, game.score);
            progress.played(id, mode);
            gstats.arcadeEnd(id, mode, game.score, Math.round(performance.now() - runT0), runPops);
            if (nb && game.score > 0) window.setTimeout(() => audio.play('fanfare'), 400);
            const ms = Math.round(performance.now() - runT0); series.push(game.score);
            window.setTimeout(() => setEnd({ score: game.score, best: nb && game.score > 0, prev, ms, pops: runPops, series }), 700);
          }
        }
        fx.update(dt);
      }
      flushT += dt;
      if (flushT > 1 && pending) { progress.track('pops', pending); pending = 0; flushT = 0; }
      const sh = fx.shake;
      x.setTransform(dpr, 0, 0, dpr, (Math.random() - 0.5) * sh * dpr, (Math.random() - 0.5) * sh * dpr);
      game.draw(x, t);
      arcadeOverlay(x, W, H, t, lvlColor);
      fx.draw(x);
      hudT += dt;
      if (hudT > 0.08) { hudT = 0; setHud(game.hud()); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); hro.disconnect();
      if (!finished) gstats.arcadeAbandon(id, mode, started ? Math.round(performance.now() - startedAt) : 0, runPops);
      if (pending) progress.track('pops', pending);
      cv.removeEventListener('pointerdown', pd);
      window.removeEventListener('pointermove', pm);
      window.removeEventListener('pointerup', pu); window.removeEventListener('pointercancel', pc);
    };
  }, [id]);

  /** Time or tries left as a fraction of the start, with a green / yellow / red phase (red below 25%, flashing). */
  const meter = (() => {
    if (hud.time === undefined && hud.res === undefined) return null;
    const isT = hud.time !== undefined, v = (isT ? hud.time : hud.res) as number;
    const ref = isT ? timeMax : resMax; ref.current = Math.max(ref.current, v);
    const f = Math.max(0, Math.min(1, v / (ref.current || 1)));
    return { isT, f, ph: f > 0.6 ? 'g' : f > 0.25 ? 'y' : 'r' };
  })();

  return (
    <div className="arcade-play">
      <canvas ref={cvRef} />
      <div className="ap-hud" ref={hudRef}>
        <span className="ap-l">{hud.left}</span>
        <span className="ap-c"><BalloonLane id={meta.icon} className="ap-lane" fit string crop maxS={38} /><b>{meta.name}</b>{hud.center && hud.center !== meta.name && <small>{hud.center}</small>}</span>
        <span className={'ap-r' + (meter ? ' ph-' + meter.ph : '')}>{hud.right}</span>
        <div className="ap-tools">
          <div className="hud-stat run-timer" title="Time in this game"><Clock size={16} />{fmtClock(playSec)}</div>
          <button className="icon-btn help-btn" onClick={() => { audio.play('click'); tips.replay('r:a:' + id, true); }} aria-label="Rules" title="Rules"><Help size={20} /></button>
          <button className="icon-btn" onClick={() => { audio.play('click'); setPaused(true); }} aria-label="Pause"><Pause size={18} /></button>
        </div>
        {meter && <div className={'ap-meter ph-' + meter.ph} role="progressbar" aria-label={meter.isT ? 'Time remaining' : 'Tries remaining'} aria-valuenow={Math.round(meter.f * 100)} aria-valuemin={0} aria-valuemax={100}><b style={{ width: `${meter.f * 100}%` }} /></div>}
        {hud.bar !== undefined && <i className="ap-bar"><b style={{ width: `${Math.max(0, Math.min(1, hud.bar)) * 100}%` }} /></i>}
      </div>
      <CountdownToast hold={cdHold} n={count} name={meta.name} sub={meta.modes.find((m) => m.id === mode)?.name} hint={gameRef.current?.hint} />
      {intel && <IntelPanel data={arcadeIntel(id, mode)} onClose={() => { setIntel(false); if (!intelPrev) setPaused(false); audio.play('click'); }} />}
      {paused && !end && !intel && (
        <div className="modal-back">
          <div className="modal pause">
            <div className="end-l"><h2 className="ttl"><Ai k="zzz" size={40} />Paused</h2><p className="muted">{meta.name}{meta.modes.length > 1 ? ' · ' + meta.modes.find((m) => m.id === mode)!.name : ''}</p></div>
            <div className="menu-col">
              <button className="btn btn-play" onClick={() => setPaused(false)}><Play size={20} /> Resume</button>
              <button className="btn btn-ghost" onClick={onAgain}><Ai k="retry" />Restart</button>
              <button className="btn btn-ghost" onClick={onQuit}><Ai k="exit" />Back to Arcade</button>
            </div>
          </div>
        </div>
      )}
      {end && end.score > 0 && <Finale kind="arcade" best={end.best} sub={meta.name} />}
      {runStats && <RunStatsModal d={runStats} onClose={() => setRunStats(null)} />}
      {end && (
        <div className="modal-back">
          <div className="modal end win">
            <button className="icon-btn modal-x" onClick={onQuit} aria-label="Close"><Close size={16} /></button>
            <div className="end-l">
              {end.best ? <div className="end-stars"><Star size={40} /><Star size={56} /><Star size={40} /></div> : null}
              <h2 className="ttl"><Ai k={end.best ? 'crown' : 'ouch'} size={44} />{end.best ? 'New Best!' : 'Game Over'}</h2>
              <p className="muted">{meta.name}{meta.modes.length > 1 ? ' · ' + meta.modes.find((m) => m.id === mode)!.name : ''}</p>
              <div className="ap-score">{end.score}</div>
              <p className="muted">{end.best ? (end.prev ? `Previous best ${end.prev}` : 'First score on the board!') : `Best ${Math.max(end.prev, end.score)}`}</p>
              <div className="end-sum"><i><b>{fmtDur(end.ms)}</b> played</i><i><b>{end.pops}</b> pops</i><i><b>{end.ms > 9000 ? Math.round(end.pops / (end.ms / 60000)) : '–'}</b> pops/min</i></div>
              <button className="btn btn-ghost end-viewstats" onClick={() => {
                audio.play('click');
                const r = gstats.inst('a:' + id), past = (r?.scores ?? []).slice(0, -1);
                setRunStats({ kind: 'arcade', title: meta.name, sub: `${meta.modes.find((m) => m.id === mode)?.name ?? ''} · this game only`, ms: end.ms, pops: end.pops, score: end.score, best: end.best, prev: end.prev, mode: meta.modes.find((m) => m.id === mode)?.name, series: end.series, avg: r ? r.scoreSum / Math.max(1, r.plays) : undefined, plays: r?.plays, beat: past.length ? past.filter((s) => s.s < end.score).length / past.length : undefined });
              }}><Ai k="chart" />View Stats</button>
            </div>
            <div className="menu-col">
              <button className="btn btn-play" onClick={onAgain}><Ai k="retry" />Play Again</button>
              <button className="btn btn-ghost" onClick={onQuit}><Ai k="exit" />Back to Arcade</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
