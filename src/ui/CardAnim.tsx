import React, { useEffect, useRef } from 'react';
import { BALLOONS } from '../game/balloons';
import { balloonIcon, drawTowerBase, drawTowerHead, NO_ROTATE } from '../game/sprites';
import { drawUpgradeArt } from '../game/upgradeArt';
import type { TowerDef } from '../game/types';

/* One shared requestAnimationFrame for every animated card icon. A card only ticks while it is on screen. */
const subs = new Set<(dt: number) => void>();
let raf = 0, last = 0;
function tick(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  subs.forEach((f) => f(dt));
  raf = subs.size ? requestAnimationFrame(tick) : 0;
}
function subscribe(f: (dt: number) => void) {
  subs.add(f);
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  return () => { subs.delete(f); };
}

interface Env { x: CanvasRenderingContext2D; W: number; H: number; dpr: number; }
type Step = (dt: number) => void;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function useAnimCanvas(make: (env: Env) => Step, deps: unknown[]) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!; const env: Env = { x: cv.getContext('2d')!, W: 0, H: 0, dpr: 1 };
    const step = make(env);
    const still = reduced();
    const size = () => {
      env.dpr = Math.min(2, devicePixelRatio || 1); env.W = cv.clientWidth; env.H = cv.clientHeight;
      cv.width = Math.max(1, Math.round(env.W * env.dpr)); cv.height = Math.max(1, Math.round(env.H * env.dpr));
      if (still && env.W > 1) step(0.9);
    };
    size();
    const ro = new ResizeObserver(size); ro.observe(cv);
    let off: (() => void) | null = null;
    const io = new IntersectionObserver((es) => {
      const vis = es[es.length - 1].isIntersecting;
      if (still) return;
      if (vis && !off) off = subscribe((dt) => { if (env.W > 1 && env.H > 1) step(dt); });
      else if (!vis && off) { off(); off = null; }
    });
    io.observe(cv);
    return () => { ro.disconnect(); io.disconnect(); off?.(); };
  }, deps); // eslint-disable-line
  return ref;
}

interface P { x: number; y: number; vx: number; vy: number; life: number; max: number; s: number; col: string; rot: number; vr: number; shape: number; }
const confetti = (out: P[], x: number, y: number, col: string, n: number, spread: number) => {
  const cols = [col, col, '#ffffff', '#ffd23a'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, v = spread * (0.35 + Math.random() * 0.65);
    out.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - spread * 0.35, life: 0, max: 0.7 + Math.random() * 0.5, s: 2 + Math.random() * 2.6, col: cols[(Math.random() * cols.length) | 0], rot: Math.random() * 6.283, vr: (Math.random() - 0.5) * 14, shape: Math.random() < 0.5 ? 0 : 1 });
  }
};
function stepParts(x: CanvasRenderingContext2D, ps: P[], dt: number, g: number) {
  for (let i = ps.length - 1; i >= 0; i--) {
    const p = ps[i]; p.life += dt;
    if (p.life >= p.max) { ps.splice(i, 1); continue; }
    p.vy += g * dt; p.vx *= 1 - dt * 1.4; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    x.save(); x.globalAlpha = Math.min(1, (1 - p.life / p.max) * 1.6); x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.col;
    if (p.shape) { x.beginPath(); x.arc(0, 0, p.s * 0.55, 0, 6.283); x.fill(); } else x.fillRect(-p.s / 2, -p.s * 0.28, p.s, p.s * 0.56);
    x.restore();
  }
}

const TARGETS = ['red', 'blue', 'green', 'yellow'];
const imgCache = new Map<string, HTMLImageElement>();
function iconImg(id: string) {
  let im = imgCache.get(id);
  if (!im) { im = new Image(); im.src = balloonIcon(id, 96); imgCache.set(id, im); }
  return im;
}

/** A tower that aims and fires at a little balloon on its own card, over and over. The animation stays in the icon area on the left of the card. */
export function TowerFx({ def, className, tiers, count, uid }: { def: TowerDef; className?: string; tiers?: number[]; count?: number; uid?: number }) {
  // live view of a placed tower: its current upgrades are read each frame, so a purchase shows up (with a little hop) straight away
  const live = useRef({ tiers: tiers ?? [0, 0, 0], count: count ?? def.base.count ?? 1, uid: uid ?? 0 });
  live.current = { tiers: tiers ?? [0, 0, 0], count: count ?? def.base.count ?? 1, uid: uid ?? 0 };
  const ref = useAnimCanvas((env) => {
    let prevSum = live.current.tiers.reduce((a, c) => a + c, 0), hop = 0;
    const tc = document.createElement('canvas'); const tx = tc.getContext('2d')!;
    const rot = !NO_ROTATE.has(def.look.head);
    let t = Math.random() * 10, st: 'gap' | 'aim' | 'shot2' = 'gap', timer = Math.random() * 0.9, fired = 0, recoil = 0, flash = 0, ang = 0, ti = 0, hit = 0, grow = 0, bob = Math.random() * 6;
    let alive = false; const shots: { k: number; kill: boolean }[] = []; const parts: P[] = []; const rings: { x: number; y: number; k: number; col: string }[] = [];
    const glowCol = def.look.glow || '#fff';
    return (dt) => {
      const { x, W, H, dpr } = env; t += dt; bob += dt;
      const L = live.current, sum = L.tiers.reduce((a, c) => a + c, 0);
      if (sum > prevSum) hop = 1; prevSum = sum; hop = Math.max(0, hop - dt / 0.7);
      const hk = 1 - hop, hy = hop > 0 ? -Math.abs(Math.sin(hk * Math.PI * 2)) * 0.14 * hop : 0, hs = hop > 0 ? 1 + Math.sin(hk * Math.PI * 4) * 0.06 * hop : 1;
      const tcx = H * 0.5, tcy = H * 31 / 60, bx = W - H * 0.3, by = H * 0.42 + Math.sin(bob * 2) * H * 0.04;
      timer -= dt;
      if (st === 'gap' && timer <= 0) { alive = true; grow = 0; ti = (ti + 1) % TARGETS.length; st = 'aim'; timer = 0.55; fired = 0; }
      else if (st === 'aim' && timer <= 0) {
        fired++; recoil = 1; flash = 1; shots.push({ k: 0, kill: fired >= 2 }); timer = 0.5;
        if (fired >= 2) st = 'shot2';
      }
      const want = rot && alive ? Math.atan2(by - tcy, bx - tcx) : 0;
      ang += (want - ang) * Math.min(1, dt * 10);
      recoil = Math.max(0, recoil - dt * 6); flash = Math.max(0, flash - dt * 7); hit = Math.max(0, hit - dt * 5); grow = Math.min(1, grow + dt * 4);
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
      // the tower is drawn offscreen so its long cast shadow can be feathered like the static icon
      const px = Math.round(H * dpr); if (tc.width !== px) { tc.width = px; tc.height = px; }
      tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, px, px);
      const k = px / 60; tx.setTransform(k, 0, 0, k, 0, 0); tx.translate(30, 31 + hy * 60); tx.scale(hs, hs);
      const size = (def.base.size ?? 22) / 1.2;
      drawTowerBase(tx, def, size, t, L.tiers);
      tx.save(); tx.rotate(rot ? ang : 0);
      drawTowerHead(tx, def, size, t, recoil, L.tiers, L.count, flash);
      drawUpgradeArt(tx, def, size, t, L.tiers, L.uid);
      tx.restore();
      tx.setTransform(1, 0, 0, 1, 0, 0); tx.globalCompositeOperation = 'destination-in';
      const mg = tx.createRadialGradient(px / 2, px / 2, px * 0.36, px / 2, px / 2, px * 0.5); mg.addColorStop(0, 'rgba(0,0,0,1)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
      tx.fillStyle = mg; tx.fillRect(0, 0, px, px); tx.globalCompositeOperation = 'source-over';
      x.drawImage(tc, 0, 0, H, H);
      // target balloon
      if (alive) {
        const im = iconImg(TARGETS[ti]); const s = H * 0.5 * (0.4 + 0.6 * Math.min(1, grow * 1.2)) * (1 + hit * 0.12);
        if (im.complete && im.naturalWidth) { x.save(); x.translate(bx, by); x.rotate(Math.sin(bob * 1.6) * 0.08 + hit * 0.2); x.drawImage(im, -s / 2, -s / 2, s, s); x.restore(); }
      }
      // shots: a streak for aimed towers, a pulse ring for the rest
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i]; s.k += dt / 0.17;
        if (s.k >= 1) {
          shots.splice(i, 1); hit = 1; rings.push({ x: bx, y: by, k: 0, col: glowCol }); confetti(parts, bx, by, '#ffffff', 3, H * 1.1);
          if (s.kill) { alive = false; confetti(parts, bx, by, BALLOONS[TARGETS[ti]]?.color ?? '#ff3b3b', 16, H * 1.7); st = 'gap'; timer = 0.9 + Math.random() * 0.5; }
          continue;
        }
        if (rot) {
          const sx = tcx + Math.cos(ang) * H * 0.3, sy = tcy + Math.sin(ang) * H * 0.3, e = s.k, b = Math.max(0, e - 0.35);
          x.save(); x.strokeStyle = glowCol; x.lineCap = 'round'; x.lineWidth = Math.max(1.6, H * 0.04); x.globalAlpha = 0.95;
          x.beginPath(); x.moveTo(sx + (bx - sx) * b, sy + (by - sy) * b); x.lineTo(sx + (bx - sx) * e, sy + (by - sy) * e); x.stroke(); x.restore();
        } else {
          x.save(); x.strokeStyle = glowCol; x.globalAlpha = 0.7 * (1 - s.k); x.lineWidth = 2; x.beginPath(); x.arc(tcx, tcy, H * (0.3 + s.k * 0.4), 0, 6.283); x.stroke(); x.restore();
        }
      }
      for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.k += dt / 0.3; if (r.k >= 1) { rings.splice(i, 1); continue; } x.save(); x.strokeStyle = r.col; x.globalAlpha = 1 - r.k; x.lineWidth = 2; x.beginPath(); x.arc(r.x, r.y, H * (0.1 + r.k * 0.22), 0, 6.283); x.stroke(); x.restore(); }
      stepParts(x, parts, dt, H * 5);
    };
  }, [def.id]);
  return <canvas ref={ref} className={'cfx ' + (className ?? '')} aria-hidden />;
}

/** A balloon that floats up and down the card (20% to 80% of its height), bursts into confetti after three passes, waits half a second, then a fresh one starts. */
export function BalloonLane({ id, className, fit, string = true, maxS, crop }: { id: string; className?: string; /** use the whole height: the balloon (and its string) travels from the very top to the very bottom */ fit?: boolean; /** draw a swaying string under the balloon (default on) */ string?: boolean; maxS?: number; /** let the string run off the bottom edge (cropped) so the balloon can use the whole height */ crop?: boolean }) {
  const ref = useAnimCanvas((env) => {
    const def = BALLOONS[id]; const col = def?.color ?? '#ff3b3b';
    // phase 0..1 within the current pass; pass 0,1,2 are the three traversals, pass 3 continues until a random moment, then it bursts
    let pass = 0, ph = Math.random() * 0.9, dur = 2, burstAt = 0.2 + Math.random() * 0.75, wait = 0, t = Math.random() * 9, grow = 1;
    const parts: P[] = []; let alive = true, lastY = 0, lastX = 0;
    return (dt) => {
      const { x, W, H, dpr } = env; t += dt;
      const sz = Math.min(string ? W - 14 : W, maxS ?? 78), sl = string && !crop ? sz * 0.4 : 0;
      const top = fit ? sz * 0.5 + 1 : H * 0.2, bot = fit ? H - sz * 0.5 - sl - (crop ? 3 : 1) : Math.max(top + 12, Math.min(H * 0.8, H - sz * 0.5 - sl - 1)), range = Math.max(10, bot - top);
      dur = Math.max(1.3, Math.min(3.2, range / 62));
      if (fit) { alive = true; grow = 1; } else if (alive) {
        ph += dt / dur; grow = Math.min(1, grow + dt * 3);
        if (ph >= 1) { ph -= 1; pass++; }
        if (pass >= 3 && ph >= burstAt) { alive = false; wait = 0.5; confetti(parts, lastX, lastY, col, 26, Math.min(W * 1.9, 120)); }
      } else { wait -= dt; if (wait <= 0) { alive = true; pass = 0; ph = 0; grow = 0; burstAt = 0.2 + Math.random() * 0.75; } }
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
      if (alive) {
        // pass 0 rises from the bottom, 1 sinks, 2 rises again...
        const e = (1 - Math.cos(ph * Math.PI)) / 2, up = pass % 2 === 0;
        // fit mode: one continuous, smooth sine float over the whole height (no bursts, no restarts)
        const y = fit ? (top + bot) / 2 - Math.sin(t * 2 * Math.PI / 3.4) * range / 2 : up ? bot - e * range : top + e * range;
        const s = sz * (0.4 + 0.6 * grow), cx = W / 2 + Math.sin(t * 1.7) * Math.min(string ? 5 : 3, W * 0.08);
        lastX = cx; lastY = y;
        const im = iconImg(id);
        if (string) {
          // a little curl of string that trails and sways under the balloon
          const sx = cx + Math.sin(t * 1.3) * s * 0.06, sy = y + s * 0.2, ln = s * 0.4 * (0.4 + 0.6 * grow), w1 = Math.sin(t * 3.1) * s * 0.16, w2 = Math.sin(t * 3.1 + 1.6) * s * 0.12;
          x.save(); x.strokeStyle = 'rgba(255,255,255,.78)'; x.lineWidth = Math.max(1, s * 0.035); x.lineCap = 'round';
          x.beginPath(); x.moveTo(sx, sy); x.bezierCurveTo(sx + w1, sy + ln * 0.35, sx + w2, sy + ln * 0.7, sx + w1 * 0.6, sy + ln); x.stroke(); x.restore();
        }
        if (im.complete && im.naturalWidth) { x.save(); x.translate(cx, y); x.rotate(Math.sin(t * 1.3) * 0.07); x.scale(1 + Math.sin(t * 3) * 0.012, 1 - Math.sin(t * 3) * 0.012); x.drawImage(im, -s / 2, -s / 2, s, s); x.restore(); }
      }
      stepParts(x, parts, dt, 260);
    };
  }, [id, fit, string, maxS, crop]);
  return <canvas ref={ref} className={'blane ' + (className ?? '')} aria-hidden />;
}
