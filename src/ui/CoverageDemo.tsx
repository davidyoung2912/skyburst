import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getMap, H, PATH_W, W } from '../game/maps';

/** Interactive heat-map: how much road can a tower reach from each spot on a real Skyburst map? */
export function CoverageDemo() {
  const [idx, setIdx] = useState(7);
  const [range, setRange] = useState(150);
  const cv = useRef<HTMLCanvasElement>(null);
  const info = useMemo(() => {
    const m = getMap(idx);
    const main = m.paths[m.entries[0] ?? 0];
    const sx: number[] = [], sy: number[] = [];
    for (const p of m.paths) for (let i = 0; i < p.pts.length; i += 20) { sx.push(p.pts[i]); sy.push(p.pts[i + 1]); }
    const STEP = 20, clear = PATH_W / 2 + 18, R2 = range * range;
    const cells: { x: number; y: number; c: number }[] = [];
    let best = { x: 0, y: 0, c: 0 }, sum = 0, n = 0;
    for (let x = STEP; x < W - STEP; x += STEP) for (let y = STEP; y < H - STEP; y += STEP) {
      let near = false, c = 0;
      for (let i = 0; i < sx.length; i++) {
        const dx = sx[i] - x, dy = sy[i] - y, d = dx * dx + dy * dy;
        if (d < clear * clear) { near = true; break; }
        if (d < R2) c++;
      }
      if (near || m.water.some((w) => Math.hypot(w.x - x, w.y - y) < Math.max(w.rx, w.ry))) continue;
      const cover = c * 20; cells.push({ x, y, c: cover }); sum += cover; n++;
      if (cover > best.c) best = { x, y, c: cover };
    }
    return { m, main, cells, best, avg: n ? sum / n : 0, len: main.len };
  }, [idx, range]);
  useEffect(() => {
    const c = cv.current; if (!c) return; const g = c.getContext('2d'); if (!g) return;
    g.clearRect(0, 0, W, H); g.fillStyle = '#17306a'; g.fillRect(0, 0, W, H);
    const top = Math.max(1, info.best.c);
    for (const q of info.cells) { const t = q.c / top; g.fillStyle = `hsla(${55 - 55 * t},95%,${35 + 25 * t}%,${0.12 + 0.7 * t})`; g.fillRect(q.x - 10, q.y - 10, 20, 20); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const p of info.m.paths) { g.beginPath(); for (let i = 0; i < p.pts.length; i += 2) i ? g.lineTo(p.pts[i], p.pts[i + 1]) : g.moveTo(p.pts[i], p.pts[i + 1]); g.strokeStyle = '#e8d29a'; g.lineWidth = PATH_W; g.stroke(); }
    g.beginPath(); g.arc(info.best.x, info.best.y, range, 0, Math.PI * 2); g.strokeStyle = '#fff'; g.lineWidth = 4; g.setLineDash([14, 10]); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.arc(info.best.x, info.best.y, 14, 0, Math.PI * 2); g.fillStyle = '#ff3b3b'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke();
  }, [info, range]);
  const share = Math.round((info.best.c / Math.max(1, info.len)) * 100), avgShare = Math.round((info.avg / Math.max(1, info.len)) * 100);
  return (
    <div className="guide-sec">
      <h4>Try it: where is the power spot? <small>{info.m.name} · {info.m.difficultyLabel}</small></h4>
      <p>Warmer colours mark places where a tower reaches more road. The red dot is the best spot on this map, and the dashed ring is its range.</p>
      <canvas ref={cv} width={W} height={H} className="cov-cv" />
      <div className="cov-ctl">
        <label>Map {idx + 1}<input type="range" min={0} max={49} value={idx} onChange={(e) => setIdx(+e.target.value)} /></label>
        <label>Range {range}px<input type="range" min={90} max={240} step={10} value={range} onChange={(e) => setRange(+e.target.value)} /></label>
      </div>
      <ul>
        <li>Best spot reaches <b>{Math.round(info.best.c)} px</b> of road: <b>{share}%</b> of the {Math.round(info.len)} px track.</li>
        <li>An average buildable spot reaches only about <b>{avgShare}%</b>. Finding the best one is the first puzzle of every map.</li>
        <li>Try a longer range: the map flattens, because a big circle reaches almost everywhere. Short range makes power spots matter most.</li>
      </ul>
    </div>
  );
}
