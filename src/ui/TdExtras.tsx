import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BALLOON_LIST } from '../game/balloons';
import { TOWER_LIST } from '../game/towers';
import { towerIcon, balloonSprite, SPR_K } from '../game/sprites';
import { counterTowers } from '../game/intel';
import { progress } from './progress';
import { COUNTS } from './tdPromo';

const spr = new Map<string, { src: string; w: number }>();
const balloonImg = (id: string) => {
  let s = spr.get(id);
  if (!s) { const d = BALLOON_LIST.find((b) => b.id === id)!; const c = balloonSprite(d, false, false, false); s = { src: c.toDataURL(), w: c.width / SPR_K }; spr.set(id, s); }
  return s;
};

/** Swipe through every tower and balloon with its real in-game art. */
export function Gallery() {
  const [tab, setTab] = useState<'towers' | 'balloons'>('towers');
  const counters = useMemo(() => Object.fromEntries(BALLOON_LIST.map((b) => [b.id, counterTowers(b, 4)])), []);
  return (
    <div className="guide-sec">
      <h4>Gallery <small>Every tower and balloon, with the towers that beat each balloon · swipe sideways</small></h4>
      <div className="gal-tabs"><button className={'chip' + (tab === 'towers' ? ' on' : '')} onClick={() => setTab('towers')}>Towers ({TOWER_LIST.length})</button><button className={'chip' + (tab === 'balloons' ? ' on' : '')} onClick={() => setTab('balloons')}>Balloons ({BALLOON_LIST.length})</button></div>
      <div className="gal-row">
        {tab === 'towers' ? TOWER_LIST.map((t) => <div className="gal-card" key={t.id}><img src={towerIcon(t, 96)} width={64} height={64} alt="" draggable={false} /><b>{t.name}</b><small>{t.cat} · ${t.cost}</small><p>{t.desc}</p></div>)
          : BALLOON_LIST.map((b) => { const im = balloonImg(b.id); return (
            <div className="gal-card bal" key={b.id}>
              <img src={im.src} width={Math.min(56, im.w)} alt="" draggable={false} />
              <b>{b.name}</b>
              <small>{b.hp} hp · speed {b.speed}</small>
              <p>{b.immune.length ? `Immune to ${b.immune.join(', ')}` : 'No immunities'}</p>
              <span className="gal-best">Best counter units</span>
              <div className="gal-towers">{counters[b.id].map((t) => <span key={t.id} title={`${t.name} · $${t.cost}`}><img src={towerIcon(t, 72)} width={34} height={34} alt="" draggable={false} /><i>{t.name}</i><em>${t.cost}</em></span>)}</div>
            </div>); })}
      </div>
    </div>
  );
}

/** Headline counts next to the leading commercial game, as bars. The reference numbers are the ones this page already quotes. */
export function VsChart() {
  const rows: [string, number, number][] = [['Towers', COUNTS.towers, 25], ['Heroes', COUNTS.heroes, 17], ['Maps', 50, 70]];
  return (
    <div className="guide-sec">
      <h4>Skyburst vs. Bloons TD 6 <small>Headline content</small></h4>
      {rows.map(([l, a, b]) => { const m = Math.max(a, b); return (
        <div className="vs-row" key={l}><span>{l}</span>
          <span className="vs-bars"><i style={{ width: `${(a / m) * 100}%`, background: '#ffe066' }}><b>{a}</b></i><i style={{ width: `${(b / m) * 100}%`, background: '#7ad8ff' }}><b>{b}{l === 'Maps' ? '+' : ''}</b></i></span></div>); })}
      <p className="muted"><span style={{ color: '#ffe066' }}>■</span> Skyburst <span style={{ color: '#7ad8ff' }}>■</span> Bloons TD 6 (about 25 towers, 16 or 17 heroes, 70+ maps, from its store listing). A big game wins on volume; Skyburst competes on depth per unit.</p>
    </div>
  );
}

/** A 60-second taste of tower defense: place three towers on a tiny track, then watch the wave. */
const PATH: [number, number][] = [[0, 140], [90, 140], [90, 50], [230, 50], [230, 130], [360, 130]];
const LEN = (() => { let t = 0; for (let i = 1; i < PATH.length; i++) t += Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]); return t; })();
const at = (d: number): [number, number] => {
  for (let i = 1; i < PATH.length; i++) { const l = Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]); if (d <= l) { const k = d / l; return [PATH[i - 1][0] + (PATH[i][0] - PATH[i - 1][0]) * k, PATH[i - 1][1] + (PATH[i][1] - PATH[i - 1][1]) * k]; } d -= l; }
  return PATH[PATH.length - 1];
};
const distSeg = (px: number, py: number) => { let m = 1e9; for (let i = 1; i < PATH.length; i++) { const [ax, ay] = PATH[i - 1], [bx, by] = PATH[i]; const dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(px - ax - dx * t, py - ay - dy * t)); } return m; };

export function BuildChallenge() {
  const cv = useRef<HTMLCanvasElement>(null);
  const st = useRef({ towers: [] as [number, number][], phase: 'place' as 'place' | 'run' | 'done', t: 0, spawn: 0, n: 0, bal: [] as { d: number; hp: number }[], pops: 0, leaks: 0, shots: [] as [number, number, number, number, number][], cd: [0, 0, 0] });
  const [ui, setUi] = useState({ phase: 'place', towers: 0, pops: 0, leaks: 0, best: progress.get().stats['tdBuildBest'] ?? 0 });
  useEffect(() => {
    const c = cv.current!, x = c.getContext('2d')!; c.width = 720; c.height = 320;
    let raf = 0, last = performance.now();
    const draw = () => {
      const s = st.current; x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 360, 160);
      x.fillStyle = '#2f6a35'; x.fillRect(0, 0, 360, 160);
      x.strokeStyle = '#c9b27a'; x.lineWidth = 16; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); PATH.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke();
      for (const [tx, ty] of s.towers) { x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.arc(tx, ty, 55, 0, 6.3); x.fill(); x.fillStyle = '#ffb23a'; x.strokeStyle = '#000'; x.lineWidth = 1.5; x.beginPath(); x.arc(tx, ty, 8, 0, 6.3); x.fill(); x.stroke(); }
      for (const b of s.bal) { const [bx, by] = at(b.d); x.fillStyle = b.hp > 1 ? '#4ea5ff' : '#ff5a5a'; x.strokeStyle = '#0008'; x.beginPath(); x.ellipse(bx, by - 2, 6, 7.5, 0, 0, 6.3); x.fill(); x.stroke(); }
      x.strokeStyle = '#fff'; x.lineWidth = 1.5; for (const sh of s.shots) { x.globalAlpha = sh[4]; x.beginPath(); x.moveTo(sh[0], sh[1]); x.lineTo(sh[2], sh[3]); x.stroke(); } x.globalAlpha = 1;
    };
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; const s = st.current;
      if (s.phase === 'run') {
        s.t += dt; s.spawn -= dt;
        if (s.spawn <= 0 && s.n < 60) { s.spawn = 0.35; s.n++; s.bal.push({ d: 0, hp: s.n % 2 === 0 ? 2 : 1 }); }
        for (const b of s.bal) b.d += 68 * dt;
        s.towers.forEach(([tx, ty], i) => { s.cd[i] -= dt; if (s.cd[i] > 0) return; let best = -1, bd = -1; s.bal.forEach((b, j) => { const [bx, by] = at(b.d); if (Math.hypot(bx - tx, by - ty) <= 55 && b.d > bd) { bd = b.d; best = j; } }); if (best >= 0) { const b = s.bal[best]; const [bx, by] = at(b.d); s.shots.push([tx, ty, bx, by, 1]); b.hp--; s.cd[i] = 0.7; if (b.hp <= 0) { s.bal.splice(best, 1); s.pops++; } } });
        const before = s.bal.length; s.bal = s.bal.filter((b) => b.d < LEN); s.leaks += before - s.bal.length;
        if (s.n >= 60 && !s.bal.length) { s.phase = 'done'; progress.max('tdBuildBest', s.pops); }
        setUi((u) => (u.pops === s.pops && u.leaks === s.leaks && u.phase === s.phase ? u : { ...u, phase: s.phase, pops: s.pops, leaks: s.leaks, best: Math.max(u.best, s.phase === 'done' ? s.pops : 0) }));
      }
      s.shots = s.shots.map((h) => [h[0], h[1], h[2], h[3], h[4] - dt * 5] as [number, number, number, number, number]).filter((h) => h[4] > 0);
      draw(); raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  const tap = (e: React.PointerEvent) => {
    const s = st.current; if (s.phase !== 'place' || s.towers.length >= 3) return;
    const r = cv.current!.getBoundingClientRect(); let lx: number, ly: number;
    if (matchMedia('(orientation: portrait)').matches) { lx = ((e.clientY - r.top) / r.height) * 360; ly = ((r.right - e.clientX) / r.width) * 160; }
    else { lx = ((e.clientX - r.left) / r.width) * 360; ly = ((e.clientY - r.top) / r.height) * 160; }
    if (distSeg(lx, ly) < 20 || s.towers.some((t) => Math.hypot(t[0] - lx, t[1] - ly) < 22)) return;
    s.towers.push([lx, ly]); setUi((u) => ({ ...u, towers: s.towers.length }));
  };
  const start = () => { const s = st.current; if (s.towers.length) { s.phase = 'run'; setUi((u) => ({ ...u, phase: 'run' })); } };
  const reset = () => { const s = st.current; Object.assign(s, { towers: [], phase: 'place', t: 0, spawn: 0, n: 0, bal: [], pops: 0, leaks: 0, shots: [], cd: [0, 0, 0] }); setUi((u) => ({ ...u, phase: 'place', towers: 0, pops: 0, leaks: 0 })); };
  return (
    <div className="guide-sec">
      <h4>60-second challenge <small>Place three towers, then watch the wave</small></h4>
      <canvas ref={cv} className="bc-cv" onPointerDown={tap} aria-label="Mini tower defense" />
      <div className="bc-bar">
        <span>{ui.phase === 'place' ? `Tap beside the road to place towers (${ui.towers}/3)` : ui.phase === 'run' ? 'Wave running…' : 'Wave over!'}</span>
        <b>Pops {ui.pops}</b><b>Leaks {ui.leaks}</b><b>Best {ui.best}</b>
      </div>
      <div className="bc-btns"><button className="btn btn-play" onClick={start} disabled={ui.phase !== 'place' || !ui.towers}>Start wave</button><button className="btn btn-ghost" onClick={reset}>Reset</button></div>
    </div>
  );
}

export const TD_FACTS = () => [
  `Skyburst has ${COUNTS.towers} tower types, ${COUNTS.heroes} heroes and ${COUNTS.balloons} balloon types, and every count on this page is read from the live game data.`,
  'Every balloon in Skyburst has a counter list: open the Encyclopedia and the towers that beat it are shown right on its card.',
  'Round goals appear from round 3: optional handicaps for extra cash, so every wave can carry a small bet.',
  'The whole game is one web page: no download, no account, no store.',
  'Maps are scored, so a good spot for a tower is something the game can show you with a heat-map.',
];
