// Shared pieces for the arcade mini games: effects, balloon drawing, sky backdrop.
import { audio } from '../game/audio';
import { BALLOONS } from '../game/balloons';
import { balloonSprite, drawBlimp, glow, SPR_K } from '../game/sprites';
import { BalloonDef } from '../game/types';
import { GameId } from '../ui/progress';

type C = CanvasRenderingContext2D;

interface Part { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; s: number; k: number; rot: number; g: number }

export class Fx {
  ps: Part[] = [];
  rings: { x: number; y: number; r: number; v: number; life: number; max: number; c: string; w: number }[] = [];
  texts: { x: number; y: number; s: string; c: string; size: number; life: number; max: number }[] = [];
  bolts: { pts: number[]; life: number; c: string; w: number }[] = [];
  beams: { x1: number; y1: number; x2: number; y2: number; life: number; max: number; c: string; w: number }[] = [];
  shake = 0;

  burst(x: number, y: number, d: BalloonDef, n = 12) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, sp = 70 + Math.random() * 220;
      const c = d.visual === 'rainbow' ? ['#ff4a4a', '#ffd23a', '#4aff6a', '#4ab0ff', '#c04aff'][i % 5] : i % 3 === 0 ? d.color2 : d.color;
      this.ps.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.7, max: 0.7, c, s: 3 + Math.random() * 3, k: 0, rot: a, g: 260 });
    }
    this.ring(x, y, d.size * 0.5, '#ffffff', 220, 0.25, 3);
  }
  sparks(x: number, y: number, c: string, n = 10, sp = 220) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (0.4 + Math.random()); this.ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5, max: 0.5, c, s: 3, k: 1, rot: 0, g: 0 }); }
  }
  explode(x: number, y: number, r: number, big = false) {
    for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28, v = 60 + Math.random() * r * 3; this.ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6, max: 0.6, c: ['#fff4a0', '#ffd23a', '#ff8a2a', '#ff4a1a'][i % 4], s: 6 + Math.random() * 9, k: 1, rot: 0, g: 0 }); }
    for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, v = 30 + Math.random() * r; this.ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 1.2, max: 1.2, c: 'rgba(80,70,70,0.5)', s: 12 + Math.random() * 14, k: 2, rot: 0, g: -30 }); }
    this.ring(x, y, r * 0.3, '#ffd23a', r * 3, 0.4, big ? 7 : 4);
    this.shake = Math.max(this.shake, big ? 14 : 6);
  }
  coins(x: number, y: number, n = 8) {
    for (let i = 0; i < n; i++) this.ps.push({ x, y, vx: (Math.random() - 0.5) * 200, vy: -100 - Math.random() * 200, life: 1, max: 1, c: '#ffd23a', s: 6, k: 3, rot: Math.random() * 6, g: 420 });
  }
  firework(x: number, y: number) {
    const cols = ['#ff4a6a', '#ffd23a', '#5aff8a', '#5ab8ff', '#d07aff', '#ffffff'];
    const c = cols[Math.floor(Math.random() * cols.length)], c2 = cols[Math.floor(Math.random() * cols.length)];
    for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.28, v = 160 + Math.random() * 120; this.ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.4, max: 1.4, c: i % 2 ? c : c2, s: 3, k: 4, rot: 0, g: 80 }); }
    this.ring(x, y, 4, c, 300, 0.5, 3);
  }
  ring(x: number, y: number, r: number, c: string, v = 160, life = 0.35, w = 3) { this.rings.push({ x, y, r, v, life, max: life, c, w }); }
  text(x: number, y: number, s: string, c = '#ffffff', size = 20) { this.texts.push({ x, y, s, c, size, life: 1.1, max: 1.1 }); }
  bolt(x1: number, y1: number, x2: number, y2: number, c = '#8affff', w = 3) {
    const pts = [x1, y1];
    const d = Math.hypot(x2 - x1, y2 - y1) || 1, n = Math.max(3, Math.floor(d / 16));
    const nx = -(y2 - y1) / d, ny = (x2 - x1) / d;
    for (let i = 1; i < n; i++) { const k = i / n, o = (Math.random() - 0.5) * 26; pts.push(x1 + (x2 - x1) * k + nx * o, y1 + (y2 - y1) * k + ny * o); }
    pts.push(x2, y2);
    this.bolts.push({ pts, life: 0.25, c, w });
  }
  beam(x1: number, y1: number, x2: number, y2: number, c: string, w = 8, life = 0.3) { this.beams.push({ x1, y1, x2, y2, life, max: life, c, w }); }

  update(dt: number) {
    for (const p of this.ps) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 8; if (p.k === 4) { p.vx *= 1 - dt; p.vy *= 1 - dt; } }
    this.ps = this.ps.filter((p) => p.life > 0);
    if (this.ps.length > 1600) this.ps.splice(0, this.ps.length - 1600);
    for (const r of this.rings) { r.life -= dt; r.r += r.v * dt; }
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const t of this.texts) { t.life -= dt; t.y -= 34 * dt; }
    this.texts = this.texts.filter((t) => t.life > 0);
    for (const b of this.bolts) b.life -= dt;
    this.bolts = this.bolts.filter((b) => b.life > 0);
    for (const b of this.beams) b.life -= dt;
    this.beams = this.beams.filter((b) => b.life > 0);
    this.shake = Math.max(0, this.shake - dt * 30);
  }

  draw(x: C) {
    x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    for (const b of this.beams) {
      const k = b.life / b.max;
      x.globalAlpha = k;
      x.strokeStyle = b.c; x.lineWidth = b.w * 2.4 * k; x.globalAlpha = k * 0.35; x.beginPath(); x.moveTo(b.x1, b.y1); x.lineTo(b.x2, b.y2); x.stroke();
      x.globalAlpha = k; x.lineWidth = b.w * k; x.stroke();
      x.strokeStyle = '#fff'; x.lineWidth = b.w * 0.35 * k; x.stroke();
    }
    for (const b of this.bolts) {
      x.globalAlpha = Math.max(0, b.life * 4);
      for (const [w, c] of [[b.w * 3, 'rgba(140,255,255,0.3)'], [b.w, b.c], [b.w * 0.4, '#fff']] as [number, string][]) {
        x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(b.pts[0], b.pts[1]);
        for (let i = 2; i < b.pts.length; i += 2) x.lineTo(b.pts[i], b.pts[i + 1]);
        x.stroke();
      }
    }
    x.restore();
    for (const p of this.ps) {
      x.globalAlpha = Math.max(0, p.life / p.max);
      if (p.k === 1 || p.k === 4) { x.globalCompositeOperation = 'lighter'; const s = p.k === 4 ? 6 : p.s; x.drawImage(glow(p.c), p.x - s, p.y - s, s * 2, s * 2); x.globalCompositeOperation = 'source-over'; }
      else if (p.k === 2) { x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.s * (1.6 - p.life / p.max), 0, 6.28); x.fill(); }
      else if (p.k === 3) { const h = p.s * Math.abs(Math.cos(p.rot)) + 1; x.fillStyle = '#c8901a'; x.beginPath(); x.ellipse(p.x, p.y, p.s, h, 0, 0, 6.28); x.fill(); x.fillStyle = '#ffe07a'; x.beginPath(); x.ellipse(p.x, p.y, p.s * 0.6, h * 0.6, 0, 0, 6.28); x.fill(); }
      else { x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.c; x.fillRect(-p.s, -p.s / 2, p.s * 2, p.s); x.restore(); }
    }
    x.globalAlpha = 1;
    for (const r of this.rings) { x.globalAlpha = Math.max(0, r.life / r.max); x.strokeStyle = r.c; x.lineWidth = r.w; x.beginPath(); x.arc(r.x, r.y, r.r, 0, 6.28); x.stroke(); }
    x.globalAlpha = 1;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const t of this.texts) {
      const k = t.life / t.max;
      x.globalAlpha = Math.min(1, k * 2);
      x.font = `${Math.round(t.size * (1 + (1 - k) * 0.15))}px "Lilita One", system-ui, sans-serif`;
      x.lineWidth = 5; x.strokeStyle = 'rgba(0,0,0,.6)'; x.strokeText(t.s, t.x, t.y);
      x.fillStyle = t.c; x.fillText(t.s, t.x, t.y);
    }
    x.globalAlpha = 1;
  }
}

export function drawBalloon(x: C, d: BalloonDef, px: number, py: number, s: number, ph: number, opts: { gold?: boolean; alpha?: number; string?: boolean; lit?: number } = {}) {
  if (d.blimp) { drawBlimp(x, d, px, py, 0, 1, ph, false, false); return; }
  const spr = balloonSprite(d, !!d.camo, false, false);
  const sw = (spr.width / SPR_K) * s;
  // lively idle: bob, sway from the knot, breathing squash & stretch, a wavy string and a drifting glint
  const sway = Math.sin(ph * 1.7) * 0.09 + Math.sin(ph * 3.1) * 0.035, br = Math.sin(ph * 2.3) * 0.045;
  const bob = Math.sin(ph * 1.4) * 1.8; py += bob;
  const kx = px, ky = py + d.size * s * 0.9;
  if (opts.string !== false) {
    x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 1.2;
    x.beginPath(); x.moveTo(kx, ky); x.bezierCurveTo(kx + Math.sin(ph * 1.3) * 7 + sway * 26, ky + 8, kx - Math.sin(ph * 1.9 + 1) * 7 - sway * 14, ky + 15, kx + Math.sin(ph + 1) * 5 - sway * 20, ky + 24); x.stroke();
  }
  x.globalAlpha = opts.alpha ?? (d.visual === 'ghost' ? 0.7 : 1);
  x.save(); x.translate(kx, ky); x.rotate(sway); x.scale(1 + br, 1 - br * 0.85);
  x.drawImage(spr, -sw / 2, -d.size * s * 0.9 - sw / 2, sw, sw);
  x.globalAlpha = (opts.alpha ?? 1) * (0.12 + 0.1 * Math.sin(ph * 2.1)); x.fillStyle = '#fff';
  x.beginPath(); x.ellipse(-sw * 0.16 + Math.sin(ph * 1.2) * sw * 0.03, -d.size * s * 0.9 - sw * 0.2, sw * 0.09, sw * 0.16, -0.5, 0, 6.28); x.fill();
  x.restore();
  x.globalAlpha = 1;
  if (opts.gold || opts.lit) {
    x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = opts.lit ?? 0.6;
    x.drawImage(glow(opts.gold ? '#ffd23a' : '#ffffff'), px - sw / 2, py - sw / 2, sw, sw); x.restore();
  }
}

export const B = BALLOONS;
export const BASIC = ['red', 'blue', 'green', 'yellow', 'pink', 'purple', 'white', 'black', 'zebra', 'rainbow', 'ceramic', 'lead', 'glass', 'regen', 'speedster'];

const TAU = Math.PI * 2;
let puffSpr: HTMLCanvasElement | null = null;
function puff(): HTMLCanvasElement {
  if (puffSpr) return puffSpr;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,0.95)'); r.addColorStop(0.55, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return (puffSpr = c);
}

/** Shared arcade backdrop: layered sky with sun or moon, parallax clouds, twinkling stars, distant balloons and the odd bird or shooting star. */
export function sky(x: C, W: number, H: number, t: number, mood: 'day' | 'dusk' | 'night' | 'arcade' = 'day') {
  const g = x.createLinearGradient(0, 0, 0, H);
  const pal = { day: ['#1b2a6b', '#3f6fd8', '#8fd3ff'], dusk: ['#2a1a5a', '#c84a7a', '#ffb06a'], night: ['#05061a', '#141a48', '#2a3a7a'], arcade: ['#140a2a', '#2a1a5a', '#4a2a8a'] }[mood];
  g.addColorStop(0, pal[0]); g.addColorStop(0.6, pal[1]); g.addColorStop(1, pal[2]);
  x.fillStyle = g; x.fillRect(-30, -30, W + 60, H + 60);
  // sun / moon / glow
  const lx = mood === 'day' ? W * 0.82 : mood === 'dusk' ? W * 0.74 : W * 0.2, ly = mood === 'dusk' ? H * 0.62 : H * 0.2;
  x.save(); x.globalCompositeOperation = 'lighter';
  const gc = mood === 'day' ? '255,246,200' : mood === 'dusk' ? '255,160,90' : mood === 'night' ? '190,205,255' : '190,110,255';
  const gr = x.createRadialGradient(lx, ly, 0, lx, ly, H * (mood === 'arcade' ? 0.8 : 0.6));
  gr.addColorStop(0, `rgba(${gc},${0.38 + Math.sin(t * 0.6) * 0.03})`); gr.addColorStop(1, `rgba(${gc},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, W, H); x.restore();
  if (mood === 'day' || mood === 'dusk') { x.fillStyle = mood === 'day' ? 'rgba(255,252,225,0.95)' : 'rgba(255,214,150,0.95)'; x.beginPath(); x.arc(lx, ly, mood === 'day' ? 26 : 34, 0, TAU); x.fill(); }
  else if (mood === 'night') { x.fillStyle = 'rgba(236,240,255,0.92)'; x.beginPath(); x.arc(lx, ly, 20, 0, TAU); x.fill(); x.fillStyle = 'rgba(40,52,110,0.35)'; x.beginPath(); x.arc(lx + 7, ly - 3, 18, 0, TAU); x.fill(); }
  // stars with varied size and a slow twinkle, plus a shooting star now and then
  if (mood === 'night' || mood === 'arcade') {
    for (let i = 0; i < 90; i++) {
      const sx = (i * 197) % W, sy = (i * 113) % (H * 0.72), sz = 1 + (i % 4 === 0 ? 1.6 : i % 3 === 0 ? 0.8 : 0);
      x.globalAlpha = 0.3 + (Math.sin(t * (1.2 + (i % 5) * 0.4) + i) * 0.5 + 0.5) * 0.6; x.fillStyle = i % 11 === 0 ? '#ffe9a8' : '#fff'; x.fillRect(sx, sy, sz, sz);
    }
    x.globalAlpha = 1;
    const ph = (t % 11) / 1.1;
    if (ph < 1) {
      const sx = W * 0.15 + ph * W * 0.5, sy = H * 0.08 + ph * H * 0.3;
      const tg = x.createLinearGradient(sx, sy, sx - 80, sy - 30); tg.addColorStop(0, 'rgba(255,255,255,0.9)'); tg.addColorStop(1, 'rgba(255,255,255,0)');
      x.strokeStyle = tg; x.lineWidth = 2; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx - 80, sy - 30); x.stroke();
    }
  }
  // far layer: hazy balloons drifting up and across
  const hazy = mood === 'day' ? 0.16 : 0.1, cols = ['#ff6a8a', '#ffd23a', '#6ac8ff', '#9a7aff'];
  for (let i = 0; i < 5; i++) {
    const cyc = 38 + i * 7, u = ((t + i * 13) % cyc) / cyc;
    const bx = (W * (0.1 + i * 0.2) + Math.sin(t * 0.3 + i * 2) * 26) % W, by = H * 0.95 - u * H * 1.1;
    x.globalAlpha = hazy * Math.min(1, u * 8, (1 - u) * 6); x.fillStyle = cols[i % 4];
    x.beginPath(); x.ellipse(bx, by, 9, 11, 0, 0, TAU); x.fill();
    x.strokeStyle = x.fillStyle as string; x.lineWidth = 1; x.beginPath(); x.moveTo(bx, by + 11); x.quadraticCurveTo(bx + Math.sin(t * 2 + i) * 4, by + 20, bx, by + 28); x.stroke();
  }
  x.globalAlpha = 1;
  // clouds: two parallax layers of soft puffs
  const P = puff(), day = mood === 'day';
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < 4; i++) {
      const sp = layer === 0 ? 5 + i * 1.6 : 11 + i * 2.2, sz = layer === 0 ? 70 : 110;
      const cx = ((i * 330 + t * sp) % (W + 500)) - 250, cy = (layer === 0 ? 40 : 90) + (i % 3) * H * 0.13 + Math.sin(t * 0.2 + i) * 6;
      x.globalAlpha = (day ? 0.5 : 0.2) * (layer === 0 ? 0.6 : 1);
      for (let k = 0; k < 4; k++) { const r = sz * (0.8 + (k % 2) * 0.25); x.drawImage(P, cx + k * sz * 0.55 - r / 2, cy + Math.sin(k * 1.7) * sz * 0.12 - r * 0.3, r, r * 0.7); }
    }
  }
  x.globalAlpha = 1;
  // cosmetic extras: slow god-rays by day/dusk, aurora ribbons and a nebula haze at night
  x.save(); x.globalCompositeOperation = 'lighter';
  if (day || mood === 'dusk') {
    for (let i = 0; i < 5; i++) {
      const a0 = 1.9 + i * 0.22 + Math.sin(t * 0.15 + i * 1.7) * 0.05, len = H * 1.3;
      x.globalAlpha = (day ? 0.05 : 0.07) * (0.6 + 0.4 * Math.sin(t * 0.4 + i * 2));
      x.fillStyle = day ? '#fff6c8' : '#ffb070';
      x.beginPath(); x.moveTo(lx, ly); x.lineTo(lx + Math.cos(a0) * len, ly + Math.sin(a0) * len); x.lineTo(lx + Math.cos(a0 + 0.07) * len, ly + Math.sin(a0 + 0.07) * len); x.closePath(); x.fill();
    }
  } else {
    for (let r = 0; r < 3; r++) {
      const col = mood === 'night' ? ['80,255,190', '90,170,255', '170,120',][r] : ['255,90,200', '120,90,255', '70,200,255'][r];
      const base = H * (0.16 + r * 0.07);
      x.beginPath(); x.moveTo(0, base + 60);
      for (let px = 0; px <= W; px += 24) x.lineTo(px, base + Math.sin(px * 0.011 + t * 0.25 + r * 2) * 22 + Math.sin(px * 0.027 - t * 0.18) * 9);
      x.lineTo(W, base + 90); x.closePath();
      const ag = x.createLinearGradient(0, base - 30, 0, base + 90);
      const c3 = col.split(',').length < 3 ? '200,120,255' : col;
      ag.addColorStop(0, `rgba(${c3},0)`); ag.addColorStop(0.45, `rgba(${c3},${mood === 'night' ? 0.1 : 0.08})`); ag.addColorStop(1, `rgba(${c3},0)`);
      x.globalAlpha = 0.7 + 0.3 * Math.sin(t * 0.3 + r); x.fillStyle = ag; x.fill();
    }
  }
  x.restore();
  // a flock crosses the sky every so often
  if (day || mood === 'dusk') {
    const f = ((t + 7) % 24) / 24;
    if (f < 0.55) for (let i = 0; i < 4; i++) {
      const bx = -40 + (f / 0.55) * (W + 120) - i * 18, by = H * 0.25 + Math.sin(f * 14 + i) * 8 + i * 9, fl = Math.sin(t * 10 + i) * 3;
      x.strokeStyle = day ? 'rgba(30,40,70,0.55)' : 'rgba(40,20,50,0.6)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(bx - 5, by - 2 - fl); x.quadraticCurveTo(bx - 2, by + 1, bx, by); x.quadraticCurveTo(bx + 2, by + 1, bx + 5, by - 2 - fl); x.stroke();
    }
  }
}

export function hills(x: C, W: number, H: number, scale = 1, t = performance.now() / 1000) {
  const ridge = (yy: number, amp: number, sp: number) => (px: number) => H - yy - Math.sin(px * 0.006 + sp) * amp - Math.sin(px * 0.017 + sp * 2) * amp * 0.4;
  const layer = (fn: (px: number) => number, top: string, bot: string, rim: string) => {
    const gr = x.createLinearGradient(0, H * 0.7, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot);
    x.fillStyle = gr; x.beginPath(); x.moveTo(0, H);
    for (let px = 0; px <= W; px += 20) x.lineTo(px, fn(px));
    x.lineTo(W, H); x.fill();
    x.strokeStyle = rim; x.lineWidth = 2; x.beginPath();
    for (let px = 0; px <= W; px += 20) px === 0 ? x.moveTo(px, fn(px)) : x.lineTo(px, fn(px));
    x.stroke();
  };
  const far = ridge(H * 0.2 * scale, 26, 0.4), mid = ridge(H * 0.12 * scale, 22, 1), near = ridge(H * 0.06 * scale, 14, 2.4);
  layer(far, '#5a9a8a', '#3a7a6a', 'rgba(200,255,230,0.25)');
  // a little windmill on the far ridge
  const wx = W * 0.72, wy = far(wx);
  x.fillStyle = '#e8dcc8'; x.beginPath(); x.moveTo(wx - 6, wy + 2); x.lineTo(wx - 3.5, wy - 20); x.lineTo(wx + 3.5, wy - 20); x.lineTo(wx + 6, wy + 2); x.fill();
  x.save(); x.translate(wx, wy - 20); x.rotate(t * 0.8); x.strokeStyle = '#f4ece0'; x.lineWidth = 2.2;
  for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -17); x.stroke(); x.fillStyle = 'rgba(255,255,255,0.7)'; x.fillRect(1, -17, 5, 8); }
  x.restore();
  layer(mid, '#2f8f5a', '#1f6a42', 'rgba(190,255,200,0.3)');
  layer(near, '#3fb46a', '#2a8a4e', 'rgba(220,255,200,0.4)');
  // grass tufts swaying in the wind along the front ridge
  x.strokeStyle = '#7ad87a'; x.lineWidth = 1.6; x.lineCap = 'round';
  for (let px = 8; px < W; px += 26) {
    const by = near(px) + 2, sw = Math.sin(t * 2 + px * 0.05) * 3;
    x.beginPath(); x.moveTo(px, by); x.quadraticCurveTo(px + sw * 0.4, by - 5, px + sw, by - 9); x.moveTo(px + 4, by); x.quadraticCurveTo(px + 4 + sw * 0.5, by - 4, px + 5 + sw, by - 7); x.stroke();
  }
  // soft shadow where the foreground meets the screen edge
  const sh = x.createLinearGradient(0, H - 30, 0, H); sh.addColorStop(0, 'rgba(0,20,10,0)'); sh.addColorStop(1, 'rgba(0,20,10,0.35)');
  x.fillStyle = sh; x.fillRect(0, H - 30, W, 30);
}

/** Drawn over every arcade game: depth vignette, a slow light sweep and drifting motes tinted to the game's difficulty colour. */
export function arcadeOverlay(x: C, W: number, H: number, t: number, color: string) {
  const v = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,2,20,0.42)');
  x.fillStyle = v; x.fillRect(0, 0, W, H);
  const sw = ((t * 0.07) % 1.6) - 0.3, cx = sw * (W + 300) - 150;
  x.save(); x.translate(cx, H / 2); x.rotate(-0.45);
  const lg = x.createLinearGradient(-90, 0, 90, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,0.045)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = lg; x.fillRect(-90, -H, 180, H * 2); x.restore();
  const P = puff();
  x.save(); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 22; i++) {
    const sp = 6 + (i % 5) * 3, px = ((i * 211 + t * sp * 0.6) % (W + 40)) - 20, py = H - ((i * 97 + t * sp) % (H + 40)) + 20, s = 2 + (i % 4);
    x.globalAlpha = 0.16 * (0.5 + 0.5 * Math.sin(t * 1.5 + i * 2.3));
    x.fillStyle = color; x.beginPath(); x.arc(px, py, s * 0.5, 0, TAU); x.fill();
    x.globalAlpha *= 0.5; x.drawImage(P, px - s * 3, py - s * 3, s * 6, s * 6);
  }
  x.restore();
}

/** Pop sound that plays a rising melody with combos. */
export function popNote(combo: number, big = false) {
  audio.noteStep(Math.min(combo, 20));
  audio.play(big ? 'popBig' : 'pop', 0.6);
}

export interface ArcadeCtx { W: number; H: number; fx: Fx; popped: (n?: number) => void; }
export interface Hud { left: string; right?: string; center?: string; bar?: number; /** Seconds left on a play-time countdown. The screen turns it into a top progress bar from the largest value seen (the starting allocation). */ time?: number; /** Tries left from a limited supply (darts, shots, attempts). Shown as a top meter, measured against the largest value seen. */ res?: number; }
export interface ArcadeGame {
  id: string;
  score: number;
  over: boolean;
  init(c: ArcadeCtx): void;
  resize?(W: number, H: number): void;
  update(dt: number, t: number): void;
  draw(x: C, t: number): void;
  down?(x: number, y: number): void;
  move?(x: number, y: number, down: boolean): void;
  up?(x: number, y: number): void;
  hud(): Hud;
  /** Optional overlay buttons (e.g. power-ups). */
  hint?: string;
}

export function segHit(ax: number, ay: number, bx: number, by: number, px: number, py: number, r: number) {
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
  const k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
  return Math.hypot(px - (ax + dx * k), py - (ay + dy * k)) < r;
}
