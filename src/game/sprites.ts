// Procedural sprite art: backgrounds, decorations, balloons, towers.
import { BALLOONS, shade } from './balloons';
import { H, PATH_W, THEMES, W, rng, withBoard } from './maps';
import { BalloonDef, MapDef, Obstacle, TowerDef } from './types';
import { CATEGORIES } from './towers';
import { bakeScenery } from './dressing';

type C = CanvasRenderingContext2D;

export function mk(w: number, h: number): [HTMLCanvasElement, C] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return [c, c.getContext('2d')!];
}

// ───────── glow sprites (tinted radial gradients) ─────────
const glowCache = new Map<string, HTMLCanvasElement>();
export function glow(color: string): HTMLCanvasElement {
  let g = glowCache.get(color);
  if (g) return g;
  const [c, x] = mk(64, 64);
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, color);
  gr.addColorStop(0.35, withAlpha(color, 0.55));
  gr.addColorStop(1, withAlpha(color, 0));
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  glowCache.set(color, c);
  return c;
}
const softCache = new Map<string, HTMLCanvasElement>();
export function soft(color: string): HTMLCanvasElement {
  let g = softCache.get(color);
  if (g) return g;
  const [c, x] = mk(64, 64);
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, color);
  gr.addColorStop(0.6, withAlpha(color, 0.5));
  gr.addColorStop(1, withAlpha(color, 0));
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  softCache.set(color, c);
  return c;
}
export function withAlpha(color: string, a: number): string {
  if (color.startsWith('#')) {
    const n = parseInt(color.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  const m = color.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const p = m[1].split(',').map((s) => s.trim());
    const base = p.length > 3 ? parseFloat(p[3]) : 1;
    return `rgba(${p[0]},${p[1]},${p[2]},${base * a})`;
  }
  return color;
}

// ───────── Background ─────────
let BK = 1;   // pixel scale of the background being baked (canvas shadow blur/offset ignore the transform)
export function buildBackground(m: MapDef, k: number): HTMLCanvasElement {
  return withBoard(m.scale ?? 1, () => buildBackgroundIn(m, Math.min(k, 4096 / W)));   // the board size follows the map; very large boards bake at a capped resolution
}
function buildBackgroundIn(m: MapDef, k: number): HTMLCanvasElement {
  BK = k;
  const [c, x] = mk(W * k, H * k);
  x.scale(k, k);
  const th = THEMES[m.theme];
  const R = rng(m.seed + 99);
  // ground
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, th.ground[2]); g.addColorStop(0.5, th.ground[0]); g.addColorStop(1, th.ground[1]);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // large blotches
  for (let i = 0; i < 60; i++) {
    const r = 40 + R() * 120;
    x.globalAlpha = 0.08 + R() * 0.1;
    x.drawImage(soft(R() < 0.5 ? th.ground[1] : th.ground[2]), R() * W - r, R() * H - r, r * 2, r * 2);
  }
  x.globalAlpha = 1;
  groundDetail(x, m.theme, R);
  // water
  for (const w of m.water) drawWater(x, w, m.theme);
  // path
  drawPath(x, m, R);
  // rails for moving platforms
  for (const r of m.rails) drawRail(x, r);
  // decorations
  for (const o of m.obstacles) drawDeco(x, o, m.theme);
  // purely cosmetic ground dressing
  bakeScenery(x, m);
  // key light from the upper left: warm highlights fall off into cool shade at the lower right
  const dk = m.theme >= 6;
  const L = x.createLinearGradient(0, 0, W, H);
  L.addColorStop(0, dk ? 'rgba(180,170,255,0.10)' : 'rgba(255,246,214,0.17)'); L.addColorStop(0.45, 'rgba(255,255,255,0)'); L.addColorStop(1, dk ? 'rgba(0,0,30,0.22)' : 'rgba(10,20,50,0.20)');
  x.fillStyle = L; x.fillRect(0, 0, W, H);
  // vignette
  const v = x.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, m.theme >= 6 ? 'rgba(0,0,10,0.55)' : 'rgba(0,0,0,0.28)');
  x.fillStyle = v; x.fillRect(0, 0, W, H);
  return c;
}

function groundDetail(x: C, theme: number, R: () => number) {
  const th = THEMES[theme];
  if (theme === 0 || theme === 1 || theme === 4) {
    for (let i = 0; i < 900; i++) {
      const px = R() * W, py = R() * H, h = 4 + R() * 6;
      x.strokeStyle = R() < 0.5 ? shade(th.ground[0], -0.18) : shade(th.ground[0], 0.18);
      x.lineWidth = 1.4; x.globalAlpha = 0.6;
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 1, py - h * 0.6, px + (R() - 0.5) * 4, py - h); x.stroke();
    }
    if (theme === 0) for (let i = 0; i < 80; i++) {
      x.globalAlpha = 0.9; x.fillStyle = ['#fff', '#ffe066', '#ff8ad0', '#9fd0ff'][Math.floor(R() * 4)];
      x.beginPath(); x.arc(R() * W, R() * H, 1.8, 0, 6.28); x.fill();
    }
    if (theme === 1) for (let i = 0; i < 160; i++) {
      x.globalAlpha = 0.8; x.fillStyle = ['#ff5a1a', '#ffb02e', '#c83a1a', '#ffd23a'][Math.floor(R() * 4)];
      x.save(); x.translate(R() * W, R() * H); x.rotate(R() * 6); x.beginPath(); x.ellipse(0, 0, 4, 2.2, 0, 0, 6.28); x.fill(); x.restore();
    }
  } else if (theme === 2 || theme === 5) {
    x.strokeStyle = shade(th.ground[0], -0.12); x.lineWidth = 2;
    for (let i = 0; i < 70; i++) {
      const px = R() * W, py = R() * H, w = 30 + R() * 70;
      x.globalAlpha = 0.35; x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + w * 0.3, py - 6, px + w * 0.6, py + 6, px + w, py); x.stroke();
    }
    for (let i = 0; i < 300; i++) { x.globalAlpha = 0.4; x.fillStyle = R() < 0.5 ? '#fff6d0' : shade(th.ground[0], -0.2); x.fillRect(R() * W, R() * H, 1.5, 1.5); }
    if (theme === 5) {
      // ocean along one edge
      const gg = x.createLinearGradient(0, H - 130, 0, H);
      gg.addColorStop(0, 'rgba(26,168,216,0)'); gg.addColorStop(0.35, 'rgba(120,230,240,0.7)'); gg.addColorStop(0.45, '#1aa8d8'); gg.addColorStop(1, '#0a6aa8');
      x.globalAlpha = 1; x.fillStyle = gg; x.fillRect(0, H - 130, W, 130);
      x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 3;
      x.beginPath(); for (let px = 0; px <= W; px += 10) x.lineTo(px, H - 82 + Math.sin(px * 0.03) * 5); x.stroke();
    }
  } else if (theme === 3) {
    for (let i = 0; i < 400; i++) { x.globalAlpha = 0.5 + R() * 0.5; x.fillStyle = R() < 0.3 ? '#bfe0ff' : '#ffffff'; x.beginPath(); x.arc(R() * W, R() * H, R() * 2.2, 0, 6.28); x.fill(); }
    x.strokeStyle = 'rgba(150,190,230,0.35)'; x.lineWidth = 2;
    for (let i = 0; i < 40; i++) { const px = R() * W, py = R() * H; x.globalAlpha = 0.6; x.beginPath(); x.arc(px, py, 30 + R() * 60, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
  } else if (theme === 6 || theme === 7) {
    for (let i = 0; i < 260; i++) {
      x.globalAlpha = 0.25; x.fillStyle = R() < 0.5 ? shade(th.ground[0], 0.12) : shade(th.ground[0], -0.3);
      const px = R() * W, py = R() * H, s = 6 + R() * 18;
      x.beginPath(); x.moveTo(px, py - s); x.lineTo(px + s, py); x.lineTo(px, py + s * 0.6); x.lineTo(px - s * 0.8, py); x.fill();
    }
    if (theme === 7) {
      // glowing cracks
      x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) {
        let px = R() * W, py = R() * H;
        x.strokeStyle = 'rgba(255,90,20,0.55)'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(px, py);
        for (let j = 0; j < 6; j++) { px += (R() - 0.5) * 50; py += (R() - 0.5) * 50; x.lineTo(px, py); }
        x.stroke();
      }
      x.globalCompositeOperation = 'source-over';
    } else {
      x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 120; i++) { x.globalAlpha = 0.5; const s = 4 + R() * 10; x.drawImage(glow(R() < 0.5 ? '#ff7ae8' : '#7a9aff'), R() * W - s, R() * H - s, s * 2, s * 2); }
      x.globalCompositeOperation = 'source-over';
    }
  } else if (theme === 8) {
    x.strokeStyle = 'rgba(80,90,140,0.25)'; x.lineWidth = 1; x.globalAlpha = 1;
    for (let gx = 0; gx < W; gx += 40) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke(); }
    for (let gy = 0; gy < H; gy += 40) { x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke(); }
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 60; i++) { const s = 10 + R() * 30; x.globalAlpha = 0.3; x.drawImage(glow(['#ff3ad8', '#2affff', '#ffd23a'][Math.floor(R() * 3)]), R() * W - s, R() * H - s, s * 2, s * 2); }
    x.globalCompositeOperation = 'source-over';
  } else if (theme === 9) {
    for (let i = 0; i < 500; i++) { x.globalAlpha = R(); x.fillStyle = R() < 0.2 ? '#ffd23a' : R() < 0.4 ? '#9fb0ff' : '#ffffff'; x.beginPath(); x.arc(R() * W, R() * H, R() * 1.6, 0, 6.28); x.fill(); }
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 8; i++) { const s = 120 + R() * 200; x.globalAlpha = 0.18; x.drawImage(soft(['#5a3aff', '#ff3ad8', '#2ab8ff'][i % 3]), R() * W - s, R() * H - s, s * 2, s * 2); }
    x.globalCompositeOperation = 'source-over';
  }
  x.globalAlpha = 1;
}

function drawWater(x: C, w: { x: number; y: number; rx: number; ry: number; rot: number }, theme: number) {
  const th = THEMES[theme];
  x.save(); x.translate(w.x, w.y); x.rotate(w.rot);
  const lava = theme === 7, space = theme === 9;
  // shore
  x.fillStyle = lava ? '#1a0e0a' : space ? 'rgba(90,60,255,0.25)' : theme === 3 ? '#cfe8ff' : shade(th.ground[0], 0.25);
  x.beginPath(); x.ellipse(0, 0, w.rx + 10, w.ry + 10, 0, 0, 6.28); x.fill();
  const g = x.createRadialGradient(-w.rx * 0.3, -w.ry * 0.3, 2, 0, 0, Math.max(w.rx, w.ry));
  g.addColorStop(0, th.water[1]); g.addColorStop(1, th.water[0]);
  x.fillStyle = g;
  x.beginPath(); x.ellipse(0, 0, w.rx, w.ry, 0, 0, 6.28); x.fill();
  x.strokeStyle = lava ? 'rgba(255,220,120,0.7)' : 'rgba(255,255,255,0.45)'; x.lineWidth = 2;
  x.beginPath(); x.ellipse(0, 0, w.rx - 3, w.ry - 3, 0, Math.PI * 1.1, Math.PI * 1.7); x.stroke();
  if (theme === 4 || theme === 0) {
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7, lx = Math.cos(a) * w.rx * 0.5, ly = Math.sin(a) * w.ry * 0.5;
      x.fillStyle = '#4aa040'; x.beginPath(); x.arc(lx, ly, 8, 0.4, 6.0); x.lineTo(lx, ly); x.fill();
      if (i % 2 === 0) { x.fillStyle = '#ff9ad0'; x.beginPath(); x.arc(lx + 2, ly - 2, 3, 0, 6.28); x.fill(); }
    }
  }
  if (lava) {
    x.globalCompositeOperation = 'lighter';
    x.drawImage(glow('#ff6a1a'), -w.rx * 1.4, -w.ry * 1.4, w.rx * 2.8, w.ry * 2.8);
    x.globalCompositeOperation = 'source-over';
  }
  x.restore();
}

function strokePath(x: C, pts: Float32Array) {
  x.beginPath();
  x.moveTo(pts[0], pts[1]);
  for (let i = 4; i < pts.length; i += 4) x.lineTo(pts[i], pts[i + 1]);
  x.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
}

function drawPath(x: C, m: MapDef, R: () => number) {
  const th = THEMES[m.theme];
  x.lineCap = 'round'; x.lineJoin = 'round';
  const drawn = m.paths.filter((p) => p.mode !== 'shortcut');
  for (const p of drawn) {
    // shadow
    // the track sits slightly proud of the ground: a soft, long cast shadow to the lower right...
    x.save(); x.translate(3, 5); strokePath(x, p.pts); x.strokeStyle = 'rgba(0,0,0,0.22)'; x.lineWidth = PATH_W + 14; x.stroke(); x.restore();
    x.save(); x.shadowColor = 'rgba(0,0,0,0.5)'; x.shadowBlur = 20 * BK; x.shadowOffsetX = 5 * BK; x.shadowOffsetY = 9 * BK;
    strokePath(x, p.pts); x.strokeStyle = th.path[0]; x.lineWidth = PATH_W + 10; x.stroke(); x.restore();
    strokePath(x, p.pts);
    x.strokeStyle = th.path[0]; x.lineWidth = PATH_W + 10; x.stroke();
    x.strokeStyle = th.path[1]; x.lineWidth = PATH_W; x.stroke();
    // ...a lit upper-left lip, and darker rims that round the surface off (ambient occlusion)
    x.save(); x.translate(-1.6, -1.6); strokePath(x, p.pts); x.strokeStyle = withAlpha(th.path[2], 0.28); x.lineWidth = PATH_W + 4; x.stroke(); x.restore();
    strokePath(x, p.pts); x.strokeStyle = 'rgba(0,0,0,0.2)'; x.lineWidth = PATH_W; x.stroke();
    strokePath(x, p.pts); x.strokeStyle = th.path[1]; x.lineWidth = PATH_W - 11; x.stroke();
    x.strokeStyle = withAlpha(th.path[2], 0.5); x.lineWidth = PATH_W * 0.45; x.stroke();
  }
  // texture
  for (const p of drawn) {
    const n = p.pts.length / 2;
    for (let i = 0; i < n; i += 3) {
      if (R() > 0.55) continue;
      const px = p.pts[i * 2], py = p.pts[i * 2 + 1];
      const ox = (R() - 0.5) * (PATH_W - 8), oy = (R() - 0.5) * (PATH_W - 8);
      if (m.theme === 8) continue;
      x.fillStyle = R() < 0.5 ? withAlpha(th.path[0], 0.5) : withAlpha(th.path[2], 0.7);
      x.beginPath(); x.ellipse(px + ox, py + oy, 1.5 + R() * 3, 1 + R() * 2, R() * 3, 0, 6.28); x.fill();
    }
    if (m.theme === 5 || m.theme === 1) {
      // boardwalk planks / cobble lines
      x.strokeStyle = withAlpha(th.path[0], 0.55); x.lineWidth = 2;
      for (let i = 0; i < n - 2; i += 7) {
        const ax = p.pts[i * 2], ay = p.pts[i * 2 + 1], bx = p.pts[i * 2 + 2], by = p.pts[i * 2 + 3];
        const a = Math.atan2(by - ay, bx - ax) + Math.PI / 2;
        x.beginPath(); x.moveTo(ax + Math.cos(a) * PATH_W / 2, ay + Math.sin(a) * PATH_W / 2); x.lineTo(ax - Math.cos(a) * PATH_W / 2, ay - Math.sin(a) * PATH_W / 2); x.stroke();
      }
    }
    if (m.theme === 8) {
      x.setLineDash([16, 14]); strokePath(x, p.pts); x.strokeStyle = '#ffd23a'; x.lineWidth = 3; x.stroke(); x.setLineDash([]);
      x.globalCompositeOperation = 'lighter';
      for (const off of [-1, 1]) {
        x.save(); strokePath(x, p.pts); x.strokeStyle = 'rgba(255,58,216,0.35)'; x.lineWidth = PATH_W + 8; x.globalAlpha = 0.25; x.stroke(); x.restore();
        void off;
      }
      x.globalCompositeOperation = 'source-over';
    }
    if (m.theme === 6 || m.theme === 9) {
      x.globalCompositeOperation = 'lighter';
      strokePath(x, p.pts); x.strokeStyle = m.theme === 6 ? 'rgba(255,122,232,0.35)' : 'rgba(140,120,255,0.45)'; x.lineWidth = PATH_W + 12; x.globalAlpha = 0.5; x.stroke();
      strokePath(x, p.pts); x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 4; x.stroke();
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }
    if (m.theme === 7) {
      x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i += 9) {
        const px = p.pts[i * 2], py = p.pts[i * 2 + 1];
        x.strokeStyle = 'rgba(255,110,30,0.8)'; x.lineWidth = 1.5;
        x.beginPath(); x.moveTo(px + (R() - 0.5) * 30, py + (R() - 0.5) * 30); x.lineTo(px + (R() - 0.5) * 30, py + (R() - 0.5) * 30); x.lineTo(px + (R() - 0.5) * 30, py + (R() - 0.5) * 30); x.stroke();
      }
      strokePath(x, p.pts); x.strokeStyle = 'rgba(255,80,20,0.25)'; x.lineWidth = PATH_W + 14; x.stroke();
      x.globalCompositeOperation = 'source-over';
    }
  }
  // entrance markers
  for (const p of m.entries.map((i) => m.paths[i])) {
    let i = 0;
    while (i < p.pts.length - 2 && (p.pts[i] < 0 || p.pts[i + 1] < 0)) i += 2;
    const ex = p.pts[i], ey = p.pts[i + 1];
    const a = Math.atan2(p.pts[i + 21] - ey, p.pts[i + 20] - ex);
    x.save(); x.translate(ex, ey); x.rotate(a);
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(-4, -PATH_W / 2 - 8, 12, PATH_W + 16);
    const gg = x.createLinearGradient(0, -PATH_W / 2, 0, PATH_W / 2);
    gg.addColorStop(0, '#ff5a5a'); gg.addColorStop(0.5, '#ffd23a'); gg.addColorStop(1, '#ff5a5a');
    x.fillStyle = gg; x.fillRect(-6, -PATH_W / 2 - 6, 8, PATH_W + 12);
    x.restore();
    // exit
    let j = p.pts.length - 2;
    while (j > 2 && (p.pts[j] > W || p.pts[j + 1] > H || p.pts[j] < 0 || p.pts[j + 1] < 0)) j -= 2;
    const xx = p.pts[j], xy = p.pts[j + 1];
    const xa = Math.atan2(xy - p.pts[j - 19], xx - p.pts[j - 20]);
    x.save(); x.translate(xx, xy); x.rotate(xa);
    for (const s of [-1, 1]) {
      x.fillStyle = '#5a4a5a'; x.fillRect(-14, s * (PATH_W / 2 + 4) - 9, 18, 18);
      x.fillStyle = '#8a7a8a'; x.fillRect(-12, s * (PATH_W / 2 + 4) - 7, 14, 6);
      x.fillStyle = '#ff3a3a'; x.beginPath(); x.arc(-5, s * (PATH_W / 2 + 4), 3, 0, 6.28); x.fill();
    }
    x.restore();
  }
}

function drawRail(x: C, r: { x0: number; y0: number; x1: number; y1: number }) {
  const a = Math.atan2(r.y1 - r.y0, r.x1 - r.x0), L = Math.hypot(r.x1 - r.x0, r.y1 - r.y0);
  x.save(); x.translate(r.x0, r.y0); x.rotate(a);
  x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(-14, -16, L + 28, 34);
  x.fillStyle = '#5a3a20';
  for (let d = -10; d <= L + 10; d += 14) x.fillRect(d - 3, -14, 6, 28);
  for (const o of [-8, 8]) {
    x.fillStyle = '#9aa0ac'; x.fillRect(-12, o - 2, L + 24, 4);
    x.fillStyle = '#e0e4ec'; x.fillRect(-12, o - 2, L + 24, 1.4);
  }
  for (const e of [-14, L + 10]) { x.fillStyle = '#c83a2a'; x.fillRect(e, -13, 5, 26); x.fillStyle = '#ffd23a'; x.fillRect(e, -13, 5, 5); x.fillRect(e, 8, 5, 5); }
  x.restore();
}

// ───────── Decorations ─────────
function shadow(x: C, ox: number, oy: number, rx: number, ry: number) {
  // light comes from the upper left, so shadows are cast long to the lower right, soft at the far end
  x.save(); x.translate(ox + rx * 0.7, oy + ry * 0.45); x.rotate(0.34); x.scale(1, Math.max(0.3, ry / rx));
  const g = x.createRadialGradient(0, 0, 0, 0, 0, rx * 1.3);
  g.addColorStop(0, 'rgba(0,0,0,0.34)'); g.addColorStop(0.55, 'rgba(0,0,0,0.2)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx * 1.3, 0, 6.28); x.fill(); x.restore();
  // dark contact patch right under the object
  x.fillStyle = 'rgba(0,0,0,0.26)'; x.beginPath(); x.ellipse(ox, oy, rx * 0.5, ry * 0.5, 0, 0, 6.28); x.fill();
}
function blob(x: C, cx: number, cy: number, r: number, c1: string, c2: string) {
  const g = x.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.28); x.fill();
}
function poly(x: C, pts: number[], fill: string) {
  x.fillStyle = fill; x.beginPath(); x.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]);
  x.closePath(); x.fill();
}

export function drawDeco(x: C, o: Obstacle, theme: number) {
  const r = o.r, v = o.v;
  x.save(); x.translate(o.x, o.y);
  switch (o.kind) {
    case 'tree': case 'maple': case 'willow': case 'bush': {
      const cols = o.kind === 'maple' ? [['#ffb02e', '#c8501a'], ['#ff6a2a', '#a0281a'], ['#ffd23a', '#c87a1a']][Math.floor(v * 3)]
        : o.kind === 'willow' ? ['#7aa04a', '#2f4a20'] : o.kind === 'bush' ? ['#7ad84a', '#2f7a20'] : ['#8ae05a', '#2f8a2a'];
      shadow(x, r * 0.3, r * 0.6, r * 1.1, r * 0.55);
      if (o.kind !== 'bush') { x.fillStyle = '#6a4220'; x.fillRect(-r * 0.12, -r * 0.1, r * 0.24, r * 0.7); }
      const parts = o.kind === 'bush' ? 3 : 5;
      for (let i = 0; i < parts; i++) {
        const a = (i / parts) * 6.28 + v * 3;
        blob(x, Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.32 - r * 0.35, r * 0.62, cols[0], cols[1]);
      }
      blob(x, 0, -r * 0.5, r * 0.7, cols[0], cols[1]);
      if (o.kind === 'willow') { x.strokeStyle = '#4a6a2a'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { const a = -2.6 + i * 0.6; x.beginPath(); x.moveTo(Math.cos(a) * r * 0.6, -r * 0.4 + Math.sin(a) * r * 0.4); x.quadraticCurveTo(Math.cos(a) * r * 0.9, 0, Math.cos(a) * r * 0.8, r * 0.5); x.stroke(); } }
      x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.arc(-r * 0.25, -r * 0.75, r * 0.25, 0, 6.28); x.fill();
      if (theme === 0 && o.kind === 'tree' && v > 0.6) { x.fillStyle = '#ff3a3a'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(Math.cos(i * 2 + v) * r * 0.5, -r * 0.5 + Math.sin(i * 2) * r * 0.35, 3, 0, 6.28); x.fill(); } }
      break;
    }
    case 'pine': {
      shadow(x, r * 0.3, r * 0.6, r * 0.9, r * 0.45);
      x.fillStyle = '#5a3a1a'; x.fillRect(-r * 0.1, r * 0.2, r * 0.2, r * 0.4);
      for (let i = 0; i < 3; i++) {
        const y0 = r * 0.35 - i * r * 0.45, w = r * (0.9 - i * 0.22);
        poly(x, [-w, y0, w, y0, 0, y0 - r * 0.8], i % 2 ? '#2a6a4a' : '#1f5a3a');
        if (theme === 3) poly(x, [-w * 0.5, y0 - r * 0.4, w * 0.5, y0 - r * 0.4, 0, y0 - r * 0.8], '#ffffff');
      }
      break;
    }
    case 'rock': case 'iceRock': case 'skullRock': case 'basalt': case 'stalagmite': {
      const c = o.kind === 'iceRock' ? ['#e0f4ff', '#8ab8e0'] : o.kind === 'basalt' ? ['#4a3e3e', '#1a1414'] : o.kind === 'stalagmite' ? ['#8a6aa8', '#3a2a5a'] : theme === 2 ? ['#d8a868', '#8a5a2a'] : ['#b8b8c0', '#5a5a68'];
      shadow(x, r * 0.25, r * 0.4, r * 0.95, r * 0.5);
      if (o.kind === 'basalt') {
        for (let i = 0; i < 4; i++) { const a = i * 1.6 + v; const hx = Math.cos(a) * r * 0.4, hy = Math.sin(a) * r * 0.3; hexagon(x, hx, hy - i * 2, r * 0.38, c[0], c[1]); }
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5; x.drawImage(glow('#ff5a1a'), -r, -r * 0.3, r * 2, r * 1.4); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      } else if (o.kind === 'stalagmite') {
        poly(x, [-r * 0.6, r * 0.3, r * 0.6, r * 0.3, r * 0.1, -r * 1.1], c[1]);
        poly(x, [-r * 0.6, r * 0.3, r * 0.05, r * 0.3, r * 0.1, -r * 1.1], c[0]);
      } else {
        const g = x.createLinearGradient(-r, -r, r, r); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]);
        poly(x, [-r * 0.9, r * 0.2, -r * 0.5, -r * 0.6, r * 0.2, -r * 0.8, r * 0.9, -r * 0.1, r * 0.6, r * 0.5, -r * 0.3, r * 0.55], g as any);
        x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-r * 0.5, -r * 0.5); x.lineTo(r * 0.2, -r * 0.7); x.stroke();
        if (o.kind === 'skullRock') { x.fillStyle = '#1a0e0a'; x.beginPath(); x.arc(-r * 0.25, -r * 0.15, r * 0.14, 0, 6.28); x.arc(r * 0.2, -r * 0.15, r * 0.14, 0, 6.28); x.fill(); }
      }
      break;
    }
    case 'flowers': {
      for (let i = 0; i < 6; i++) {
        const a = i * 1.1 + v * 5, d = r * 0.5;
        x.fillStyle = '#3a8a2a'; x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, 3, 0, 6.28); x.fill();
        x.fillStyle = ['#ff6ab0', '#ffe066', '#ffffff', '#9a7aff'][i % 4];
        for (let p = 0; p < 5; p++) { x.beginPath(); x.arc(Math.cos(a) * d + Math.cos(p * 1.26) * 3, Math.sin(a) * d + Math.sin(p * 1.26) * 3 - 3, 2.2, 0, 6.28); x.fill(); }
      }
      break;
    }
    case 'mushroom': case 'mushroomGlow': {
      const glowy = o.kind === 'mushroomGlow';
      shadow(x, 2, r * 0.5, r * 0.8, r * 0.35);
      x.fillStyle = '#f0e8d8'; x.fillRect(-r * 0.18, -r * 0.1, r * 0.36, r * 0.6);
      blob(x, 0, -r * 0.2, r * 0.7, glowy ? '#a0fff8' : '#ff6a5a', glowy ? '#1a8a9a' : '#a01a1a');
      x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(Math.cos(i * 1.7) * r * 0.4, -r * 0.35 + Math.sin(i * 1.7) * r * 0.2, r * 0.1, 0, 6.28); x.fill(); }
      if (glowy) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.6; x.drawImage(glow('#5affff'), -r * 1.5, -r * 1.7, r * 3, r * 3); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
      break;
    }
    case 'stump': {
      shadow(x, 3, 5, r * 0.75, r * 0.4);
      x.fillStyle = '#5a3a1a'; x.beginPath(); x.ellipse(0, 4, r * 0.6, r * 0.4, 0, 0, 6.28); x.fill();
      x.fillStyle = '#c8945a'; x.beginPath(); x.ellipse(0, 0, r * 0.6, r * 0.4, 0, 0, 6.28); x.fill();
      x.strokeStyle = '#8a5a2a'; x.lineWidth = 1; for (let i = 1; i < 4; i++) { x.beginPath(); x.ellipse(0, 0, r * 0.15 * i, r * 0.1 * i, 0, 0, 6.28); x.stroke(); }
      break;
    }
    case 'cactus': {
      shadow(x, r * 0.3, r * 0.6, r * 0.6, r * 0.3);
      const g = x.createLinearGradient(-r * 0.3, 0, r * 0.3, 0); g.addColorStop(0, '#5ac85a'); g.addColorStop(1, '#2a7a3a');
      x.fillStyle = g;
      roundRect(x, -r * 0.22, -r, r * 0.44, r * 1.5, r * 0.22); x.fill();
      roundRect(x, -r * 0.7, -r * 0.5, r * 0.3, r * 0.6, r * 0.15); x.fill();
      roundRect(x, r * 0.4, -r * 0.7, r * 0.3, r * 0.55, r * 0.15); x.fill();
      x.fillRect(-r * 0.5, -r * 0.05, r * 0.4, r * 0.15); x.fillRect(r * 0.15, -r * 0.25, r * 0.35, r * 0.15);
      if (v > 0.5) { x.fillStyle = '#ff6ab0'; x.beginPath(); x.arc(0, -r, 4, 0, 6.28); x.fill(); }
      break;
    }
    case 'bones': {
      x.strokeStyle = '#f0e8d0'; x.lineWidth = 3; x.lineCap = 'round';
      x.beginPath(); x.moveTo(-r * 0.7, -r * 0.2); x.lineTo(r * 0.7, r * 0.3); x.moveTo(-r * 0.5, r * 0.5); x.lineTo(r * 0.4, -r * 0.5); x.stroke();
      x.fillStyle = '#f0e8d0'; x.beginPath(); x.arc(r * 0.6, -r * 0.6, r * 0.35, 0, 6.28); x.fill();
      x.fillStyle = '#4a3a2a'; x.beginPath(); x.arc(r * 0.5, -r * 0.65, 2, 0, 6.28); x.arc(r * 0.72, -r * 0.65, 2, 0, 6.28); x.fill();
      break;
    }
    case 'palm': {
      shadow(x, r * 0.6, r * 0.5, r * 1.1, r * 0.4);
      x.strokeStyle = '#8a5a2a'; x.lineWidth = r * 0.22; x.lineCap = 'round';
      x.beginPath(); x.moveTo(0, r * 0.5); x.quadraticCurveTo(r * 0.2, 0, -r * 0.1, -r * 0.6); x.stroke();
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.28 + v;
        x.fillStyle = i % 2 ? '#3aa83a' : '#2a8a2a';
        x.save(); x.translate(-r * 0.1, -r * 0.6); x.rotate(a);
        x.beginPath(); x.ellipse(r * 0.55, 0, r * 0.6, r * 0.15, 0, 0, 6.28); x.fill(); x.restore();
      }
      x.fillStyle = '#6a4a2a'; x.beginPath(); x.arc(-r * 0.1, -r * 0.6, r * 0.12, 0, 6.28); x.fill();
      break;
    }
    case 'snowman': {
      shadow(x, 3, r * 0.6, r * 0.6, r * 0.3);
      blob(x, 0, r * 0.2, r * 0.5, '#ffffff', '#c8dcf0');
      blob(x, 0, -r * 0.4, r * 0.35, '#ffffff', '#c8dcf0');
      x.fillStyle = '#ff8a1a'; poly(x, [0, -r * 0.4, r * 0.35, -r * 0.35, 0, -r * 0.3], '#ff8a1a');
      x.fillStyle = '#222'; x.beginPath(); x.arc(-r * 0.12, -r * 0.5, 1.8, 0, 6.28); x.arc(r * 0.1, -r * 0.5, 1.8, 0, 6.28); x.fill();
      x.fillStyle = '#c83a3a'; x.fillRect(-r * 0.35, -r * 0.15, r * 0.7, r * 0.12);
      break;
    }
    case 'iceCrystal': case 'crystal': case 'crystalSmall': case 'starCrystal': case 'pylon': {
      const col = o.kind === 'iceCrystal' ? ['#e0ffff', '#4ab0e0'] : o.kind === 'starCrystal' ? ['#fff4a0', '#d8901a'] : o.kind === 'pylon' ? ['#c8b8ff', '#4a3aa8'] : [['#ffb0f0', '#a03ab8'], ['#b0d0ff', '#3a5ab8'], ['#c8ffe0', '#2a9a7a']][Math.floor(v * 3)];
      shadow(x, 3, r * 0.4, r * 0.8, r * 0.3);
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.45; x.drawImage(glow(col[0]), -r * 1.6, -r * 1.8, r * 3.2, r * 3.2); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      const n = o.kind === 'crystalSmall' ? 2 : o.kind === 'pylon' ? 1 : 4;
      for (let i = 0; i < n; i++) {
        const a = -0.5 + (i - (n - 1) / 2) * 0.45 + v * 0.3, h = r * (1.4 - Math.abs(i - (n - 1) / 2) * 0.25) * (o.kind === 'pylon' ? 1.3 : 1);
        x.save(); x.rotate(a * 0.6);
        poly(x, [-r * 0.22, r * 0.3, r * 0.22, r * 0.3, r * 0.22, -h * 0.6, 0, -h, -r * 0.22, -h * 0.6], col[1]);
        poly(x, [-r * 0.22, r * 0.3, 0, r * 0.3, 0, -h, -r * 0.22, -h * 0.6], col[0]);
        x.restore();
      }
      break;
    }
    case 'reeds': {
      x.strokeStyle = '#5a7a2a'; x.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const ox = (i - 3) * 4; x.beginPath(); x.moveTo(ox, r * 0.5); x.quadraticCurveTo(ox + 3, 0, ox + (i - 3), -r); x.stroke(); x.fillStyle = '#6a3a1a'; x.fillRect(ox + (i - 3) - 2, -r - 2, 4, 9); }
      break;
    }
    case 'shell': {
      x.fillStyle = '#ffd0d8'; x.beginPath(); x.arc(0, 0, r * 0.6, Math.PI, 0); x.lineTo(0, r * 0.4); x.fill();
      x.strokeStyle = '#d88a9a'; x.lineWidth = 1.2; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(0, r * 0.35); x.lineTo(i * r * 0.25, -r * 0.5); x.stroke(); }
      break;
    }
    case 'umbrella': {
      shadow(x, r * 0.4, r * 0.4, r, r * 0.5);
      for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#ff4a6a'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r, (i / 8) * 6.28, ((i + 1) / 8) * 6.28); x.fill(); }
      x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(0, 0, 3, 0, 6.28); x.fill();
      break;
    }
    case 'deadTree': {
      x.strokeStyle = '#1a1210'; x.lineCap = 'round';
      const br = (len: number, a: number, w: number, d: number) => {
        if (d > 3) return;
        x.lineWidth = w; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * len, Math.sin(a) * len); x.stroke();
        x.save(); x.translate(Math.cos(a) * len, Math.sin(a) * len); br(len * 0.65, a - 0.5, w * 0.65, d + 1); br(len * 0.6, a + 0.45, w * 0.6, d + 1); x.restore();
      };
      shadow(x, 4, 6, r * 0.6, r * 0.25);
      br(r * 0.7, -Math.PI / 2 + (v - 0.5) * 0.4, 5, 0);
      break;
    }
    case 'vent': {
      x.fillStyle = '#2a1a16'; x.beginPath(); x.ellipse(0, 0, r, r * 0.65, 0, 0, 6.28); x.fill();
      x.fillStyle = '#ff6a1a'; x.beginPath(); x.ellipse(0, 0, r * 0.55, r * 0.35, 0, 0, 6.28); x.fill();
      x.globalCompositeOperation = 'lighter'; x.drawImage(glow('#ffa03a'), -r * 1.4, -r * 1.4, r * 2.8, r * 2.8); x.globalCompositeOperation = 'source-over';
      break;
    }
    case 'building': {
      const h = 10 + v * 30;
      const cols = [['#3a3f5a', '#22263a'], ['#4a3a5a', '#2a2238'], ['#2a4a5a', '#1a2a38']][Math.floor(v * 3)];
      x.fillStyle = 'rgba(0,0,0,0.4)'; x.fillRect(-r + 8, -r + 10, r * 2, r * 2);
      x.fillStyle = cols[1]; x.fillRect(-r, -r + h * 0.3, r * 2, r * 2);
      x.fillStyle = cols[0]; x.fillRect(-r, -r - h * 0.2, r * 2, r * 1.6);
      x.strokeStyle = 'rgba(255,255,255,0.12)'; x.strokeRect(-r + 0.5, -r - h * 0.2 + 0.5, r * 2 - 1, r * 1.6 - 1);
      const wcol = ['#ffe07a', '#7affff', '#ff7ae8'];
      for (let wy = -r - h * 0.2 + 6; wy < -r - h * 0.2 + r * 1.6 - 6; wy += 9) for (let wx = -r + 6; wx < r - 6; wx += 9) {
        if (((wx * 7 + wy * 13 + v * 100) | 0) % 3 === 0) continue;
        x.fillStyle = wcol[(((wx + wy) | 0) & 3) % 3]; x.globalAlpha = 0.8; x.fillRect(wx, wy, 4, 4);
      }
      x.globalAlpha = 1;
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.3; x.drawImage(glow(wcol[Math.floor(v * 3)]), -r * 1.3, -r * 1.3, r * 2.6, r * 2.6); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      break;
    }
    case 'antenna': {
      x.fillStyle = '#3a3f5a'; x.fillRect(-r * 0.4, -r * 0.4, r * 0.8, r * 0.8);
      x.strokeStyle = '#8a8aa0'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -r * 1.3); x.stroke();
      x.globalCompositeOperation = 'lighter'; x.drawImage(glow('#ff3a3a'), -10, -r * 1.3 - 10, 20, 20); x.globalCompositeOperation = 'source-over';
      break;
    }
    case 'billboard': {
      x.fillStyle = '#111'; x.fillRect(-r, -r * 0.5, r * 2, r);
      x.strokeStyle = v > 0.5 ? '#ff3ad8' : '#2affff'; x.lineWidth = 3; x.strokeRect(-r, -r * 0.5, r * 2, r);
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5; x.drawImage(glow(v > 0.5 ? '#ff3ad8' : '#2affff'), -r * 1.5, -r * 1.2, r * 3, r * 2.4); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      break;
    }
    case 'asteroid': {
      shadow(x, 4, 6, r * 0.9, r * 0.6);
      blob(x, 0, 0, r * 0.85, '#8a8098', '#3a3448');
      x.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(Math.cos(i * 2 + v) * r * 0.4, Math.sin(i * 2 + v) * r * 0.4, r * 0.15, 0, 6.28); x.fill(); }
      break;
    }
    case 'planet': {
      blob(x, 0, 0, r * 0.7, v > 0.5 ? '#ffb07a' : '#7ad8ff', v > 0.5 ? '#a03a2a' : '#2a4aa0');
      x.strokeStyle = 'rgba(255,230,180,0.8)'; x.lineWidth = 3; x.beginPath(); x.ellipse(0, 0, r * 1.1, r * 0.3, -0.3, 0, 6.28); x.stroke();
      break;
    }
    default: {
      blob(x, 0, 0, r * 0.7, '#aaa', '#555');
    }
  }
  x.restore();
}
function hexagon(x: C, cx: number, cy: number, r: number, top: string, side: string) {
  x.fillStyle = side; x.beginPath();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; x.lineTo(cx + Math.cos(a) * r, cy + 6 + Math.sin(a) * r * 0.6); }
  x.fill();
  x.fillStyle = top; x.beginPath();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.6); }
  x.fill();
}
export function roundRect(x: C, px: number, py: number, w: number, h: number, r: number) {
  x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath();
}

// ───────── Balloon sprites ─────────
const balloonCache = new Map<string, HTMLCanvasElement>();
export const SPR_K = 2.5;
export function balloonSprite(d: BalloonDef, camo: boolean, regen: boolean, fort: boolean): HTMLCanvasElement {
  const key = d.id + (camo ? 'c' : '') + (regen ? 'r' : '') + (fort ? 'f' : '');
  let s = balloonCache.get(key);
  if (s) return s;
  const size = d.size;
  const box = size * 3.2;
  const [c, x] = mk(box * SPR_K, box * SPR_K);
  x.scale(SPR_K, SPR_K);
  x.translate(box / 2, box / 2 - size * 0.12);
  const rx = size * 0.86, ry = size;
  // knot
  poly(x, [-3, ry - 1, 3, ry - 1, 0, ry + 4], shade(d.color, -0.3));
  // body
  const bodyPath = () => { x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 6.28); };
  const grad = x.createRadialGradient(-rx * 0.35, -ry * 0.4, size * 0.1, 0, 0, size * 1.1);
  if (d.visual === 'rainbow') {
    bodyPath(); x.save(); x.clip();
    const cols = ['#ff3b3b', '#ff9a2e', '#ffe02e', '#3be05a', '#2f8fff', '#9b3dff'];
    cols.forEach((col, i) => { x.fillStyle = col; x.fillRect(-rx, -ry + (i * 2 * ry) / cols.length, rx * 2, (2 * ry) / cols.length + 1); });
    const sh = x.createRadialGradient(-rx * 0.35, -ry * 0.4, 1, 0, 0, size * 1.1);
    sh.addColorStop(0, 'rgba(255,255,255,0.35)'); sh.addColorStop(0.6, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.35)');
    x.fillStyle = sh; x.fillRect(-rx, -ry, rx * 2, ry * 2);
    x.restore();
  } else {
    const base = d.visual === 'glass' ? 'rgba(170,240,255,0.45)' : d.visual === 'ghost' ? 'rgba(220,230,255,0.55)' : d.visual === 'echo' ? 'rgba(127,240,255,0.55)' : d.visual === 'jelly' ? 'rgba(255,95,208,0.82)' : d.visual === 'mirror' ? '#c4cfe4' : d.color;
    grad.addColorStop(0, d.visual === 'lead' ? '#ffffff' : shade(d.color, 0.45));
    grad.addColorStop(0.45, base);
    grad.addColorStop(1, d.visual === 'glass' ? 'rgba(80,180,220,0.6)' : shade(d.color, -0.45));
    x.fillStyle = grad; bodyPath(); x.fill();
  }
  // variant details
  x.save(); bodyPath(); x.clip();
  switch (d.visual) {
    case 'zebra':
      x.fillStyle = '#1d1d24';
      for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(-rx, i * 7 - 3); x.quadraticCurveTo(0, i * 7 + 4, rx, i * 7 - 3); x.lineTo(rx, i * 7); x.quadraticCurveTo(0, i * 7 + 7, -rx, i * 7); x.fill(); }
      break;
    case 'lead':
      x.strokeStyle = 'rgba(40,44,54,0.5)'; x.lineWidth = 1.2;
      for (let i = -2; i <= 2; i++) { x.beginPath(); x.ellipse(0, 0, rx * (1 - Math.abs(i) * 0.25), ry, 0, 0, 6.28); x.stroke(); }
      x.fillStyle = 'rgba(40,44,54,0.5)'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(Math.cos(i) * rx * 0.6, Math.sin(i * 1.7) * ry * 0.6, 1.3, 0, 6.28); x.fill(); }
      break;
    case 'ceramic':
      x.strokeStyle = '#ffd8a0'; x.lineWidth = 2.5;
      x.beginPath(); x.ellipse(0, 0, rx * 0.98, ry * 0.3, 0, 0, 6.28); x.stroke();
      x.strokeStyle = shade(d.color, -0.5); x.lineWidth = 1.2;
      for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; x.beginPath(); x.moveTo(Math.cos(a) * rx * 0.5, -ry * 0.6); x.lineTo(Math.cos(a) * rx * 0.5, -ry * 0.4); x.stroke(); }
      break;
    case 'glass':
      x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 1;
      x.beginPath(); x.moveTo(-rx * 0.6, -ry * 0.2); x.lineTo(-rx * 0.1, ry * 0.1); x.lineTo(rx * 0.4, -ry * 0.4); x.moveTo(-rx * 0.1, ry * 0.1); x.lineTo(0, ry * 0.7); x.stroke();
      break;
    case 'ghost':
      x.fillStyle = 'rgba(80,90,200,0.6)'; x.beginPath(); x.ellipse(-rx * 0.32, -ry * 0.15, 2.6, 4, 0, 0, 6.28); x.ellipse(rx * 0.32, -ry * 0.15, 2.6, 4, 0, 0, 6.28); x.fill();
      x.beginPath(); x.ellipse(0, ry * 0.3, 3, 2, 0, 0, 6.28); x.fill();
      break;
    case 'regen':
      x.fillStyle = '#ffffff'; heart(x, 0, 0, size * 0.55);
      break;
    case 'armored':
      x.fillStyle = '#3a4250'; x.fillRect(-rx, -ry * 0.25, rx * 2, ry * 0.5);
      x.fillStyle = d.color2;
      for (let i = -2; i <= 2; i++) { x.beginPath(); x.arc(i * rx * 0.4, 0, 2, 0, 6.28); x.fill(); }
      x.strokeStyle = '#2a2f3a'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -ry); x.lineTo(0, ry); x.stroke();
      break;
    case 'splitter':
      x.strokeStyle = shade(d.color, -0.5); x.lineWidth = 2;
      x.beginPath(); x.moveTo(-rx, 0); x.lineTo(rx, 0); x.moveTo(0, -ry); x.lineTo(0, ry); x.stroke();
      x.fillStyle = 'rgba(255,255,255,0.5)'; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.beginPath(); x.arc(a * rx * 0.45, b * ry * 0.45, 3, 0, 6.28); x.fill(); }
      break;
    case 'speed':
      x.fillStyle = d.color2;
      poly(x, [-rx * 0.2, -ry * 0.8, rx * 0.35, -ry * 0.1, 0, -ry * 0.05, rx * 0.25, ry * 0.8, -rx * 0.35, ry * 0.05, 0, 0], d.color2);
      break;
    case 'shield':
      x.strokeStyle = '#bff4ff'; x.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) hexOutline(x, (i - 1) * 8 + (j % 2) * 4, (j - 1) * 7, 4);
      break;
    case 'healer':
      x.fillStyle = '#ffffff'; x.fillRect(-2.5, -8, 5, 16); x.fillRect(-8, -2.5, 16, 5);
      break;
    case 'magnet': {
      // horseshoe magnet: grey U with red / white tips
      x.lineCap = 'butt'; x.lineWidth = size * 0.3; x.strokeStyle = '#d8dce8';
      x.beginPath(); x.arc(0, size * 0.05, rx * 0.46, 0, Math.PI); x.moveTo(-rx * 0.46, size * 0.05); x.lineTo(-rx * 0.46, -ry * 0.5); x.moveTo(rx * 0.46, size * 0.05); x.lineTo(rx * 0.46, -ry * 0.5); x.stroke();
      x.fillStyle = '#ff3a3a'; x.fillRect(-rx * 0.46 - size * 0.15, -ry * 0.5, size * 0.3, size * 0.24);
      x.fillStyle = '#ffffff'; x.fillRect(rx * 0.46 - size * 0.15, -ry * 0.5, size * 0.3, size * 0.24);
      break;
    }
    case 'seeker': {
      const g = size * 0.4;
      x.strokeStyle = '#ffffff'; x.fillStyle = '#ffffff'; x.lineWidth = 2; x.lineCap = 'round'; x.lineJoin = 'round';
      switch (d.seek) {
        case 'ranged': x.beginPath(); x.arc(0, 0, g * 0.8, 0, 6.28); x.stroke(); x.beginPath(); x.moveTo(-g * 1.2, 0); x.lineTo(g * 1.2, 0); x.moveTo(0, -g * 1.2); x.lineTo(0, g * 1.2); x.stroke(); break;
        case 'siege': x.beginPath(); x.arc(0, g * 0.2, g * 0.85, 0, 6.28); x.fill(); x.beginPath(); x.moveTo(g * 0.4, -g * 0.5); x.quadraticCurveTo(g * 0.9, -g * 1.1, g * 1.2, -g * 0.9); x.stroke(); break;
        case 'arcane': x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? g * 0.45 : g * 1.1; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); break;
        case 'tech': x.beginPath(); x.moveTo(g * 0.3, -g * 1.2); x.lineTo(-g * 0.7, g * 0.1); x.lineTo(-g * 0.05, g * 0.1); x.lineTo(-g * 0.3, g * 1.2); x.lineTo(g * 0.7, -g * 0.15); x.lineTo(g * 0.05, -g * 0.15); x.closePath(); x.fill(); break;
        case 'area': for (const k of [-0.7, 0, 0.7]) { x.beginPath(); x.moveTo(g * k - g * 0.35, g * 0.9); x.lineTo(g * k, -g * 0.9); x.lineTo(g * k + g * 0.35, g * 0.9); x.closePath(); x.fill(); } break;
        default: x.lineWidth = g * 0.5; x.beginPath(); x.moveTo(-g, 0); x.lineTo(g, 0); x.moveTo(0, -g); x.lineTo(0, g); x.stroke();
      }
      x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, -ry * 0.9); x.lineTo(0, -ry * 1.25); x.stroke(); x.beginPath(); x.arc(0, -ry * 1.3, 2, 0, 6.28); x.fill();
      break;
    }
    case 'chain': {
      x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(rx * 0.25, -ry * 0.8); x.lineTo(-rx * 0.45, ry * 0.12); x.lineTo(-rx * 0.02, ry * 0.12); x.lineTo(-rx * 0.25, ry * 0.85); x.lineTo(rx * 0.5, -ry * 0.1); x.lineTo(rx * 0.04, -ry * 0.1); x.closePath(); x.fill();
      x.strokeStyle = d.color2; x.lineWidth = 1.2; x.stroke();
      break;
    }
    case 'ember':
      x.fillStyle = '#fff3c0'; x.beginPath(); x.moveTo(0, -ry * 0.85); x.quadraticCurveTo(rx * 0.7, -ry * 0.1, rx * 0.35, ry * 0.5); x.quadraticCurveTo(0, ry * 0.9, -rx * 0.35, ry * 0.5); x.quadraticCurveTo(-rx * 0.7, -ry * 0.1, -rx * 0.12, -ry * 0.45); x.quadraticCurveTo(0, -ry * 0.2, 0, -ry * 0.85); x.closePath(); x.fill();
      x.strokeStyle = d.color2; x.lineWidth = 1.2; x.stroke(); break;
    case 'spark':
      x.strokeStyle = '#ffffff'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, rx * 0.72, 0, 6.28); x.stroke();
      x.fillStyle = '#ffffff'; for (const k of [-1, 1]) { x.beginPath(); x.moveTo(k * rx * 0.28, -ry * 0.6); x.lineTo(-k * rx * 0.12, ry * 0.02); x.lineTo(k * rx * 0.1, ry * 0.02); x.lineTo(-k * rx * 0.3, ry * 0.62); x.lineTo(k * rx * 0.05, -ry * 0.12); x.lineTo(-k * rx * 0.06, -ry * 0.12); x.closePath(); x.fill(); }
      break;
    case 'glacier':
      x.strokeStyle = '#ffffff'; x.lineWidth = 1.6; x.lineCap = 'round';
      for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; x.beginPath(); x.moveTo(Math.cos(a) * rx * 0.7, Math.sin(a) * ry * 0.7); x.lineTo(-Math.cos(a) * rx * 0.7, -Math.sin(a) * ry * 0.7); x.stroke(); x.beginPath(); x.moveTo(Math.cos(a) * rx * 0.45 - Math.sin(a) * 3, Math.sin(a) * ry * 0.45 + Math.cos(a) * 3); x.lineTo(Math.cos(a) * rx * 0.45 + Math.sin(a) * 3, Math.sin(a) * ry * 0.45 - Math.cos(a) * 3); x.stroke(); }
      break;
    case 'bulwark':
      x.fillStyle = d.color2; x.strokeStyle = '#3a2e18'; x.lineWidth = 1.4; x.beginPath(); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + k * Math.PI / 3; x.lineTo(Math.cos(a) * rx * 0.62, Math.sin(a) * ry * 0.62); } x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#3a2e18'; for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + k * Math.PI / 3; x.beginPath(); x.arc(Math.cos(a) * rx * 0.45, Math.sin(a) * ry * 0.45, 1.3, 0, 6.28); x.fill(); }
      x.fillRect(-1, -ry * 0.28, 2, ry * 0.56); break;
    case 'wraith':
      x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(-rx * 0.3, -ry * 0.12, 3, 4.2, 0, 0, 6.28); x.ellipse(rx * 0.3, -ry * 0.12, 3, 4.2, 0, 0, 6.28); x.fill();
      x.fillStyle = '#2a1060'; x.beginPath(); x.ellipse(-rx * 0.3, -ry * 0.1, 1.5, 2.6, 0, 0, 6.28); x.ellipse(rx * 0.3, -ry * 0.1, 1.5, 2.6, 0, 0, 6.28); x.fill();
      x.strokeStyle = '#ffffff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-rx * 0.4, ry * 0.4); for (let i = 1; i <= 6; i++) x.lineTo(-rx * 0.4 + i * rx * 0.133, ry * (i % 2 ? 0.62 : 0.34)); x.stroke(); break;
    case 'pilferer':
      x.fillStyle = '#111'; x.fillRect(-rx * 0.62, -ry * 0.28, rx * 1.24, ry * 0.34); x.fillStyle = '#ffb347'; x.beginPath(); x.arc(-rx * 0.28, -ry * 0.12, 2.2, 0, 6.28); x.arc(rx * 0.28, -ry * 0.12, 2.2, 0, 6.28); x.fill();
      x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(0, ry * 0.52, rx * 0.26, 0, 6.28); x.fill(); x.strokeStyle = '#7a5200'; x.lineWidth = 1; x.stroke(); break;
    case 'pair':
      x.strokeStyle = '#ffffff'; x.lineWidth = 1.6; x.lineCap = 'round';
      x.beginPath(); x.arc(0, -ry * 0.1, rx * 0.5, Math.PI * 0.15, Math.PI * 0.85); x.stroke();
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(-rx * 0.45, ry * 0.35, 2.2, 0, 6.28); x.arc(rx * 0.45, ry * 0.35, 2.2, 0, 6.28); x.fill();
      break;
    case 'mimic':
      x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(-rx * 0.34, -ry * 0.15, 3, 3.6, 0, 0, 6.28); x.ellipse(rx * 0.34, -ry * 0.15, 3, 3.6, 0, 0, 6.28); x.fill();
      x.fillStyle = '#2a1060'; x.beginPath(); x.arc(-rx * 0.34, -ry * 0.12, 1.5, 0, 6.28); x.arc(rx * 0.34, -ry * 0.12, 1.5, 0, 6.28); x.fill();
      x.strokeStyle = '#ffffff'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-rx * 0.5, ry * 0.35); for (let i = 1; i <= 4; i++) x.lineTo(-rx * 0.5 + i * rx * 0.25, ry * (i % 2 ? 0.55 : 0.3)); x.stroke();
      break;
    case 'slip':
      x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 1.6; x.lineCap = 'round';
      for (const k of [-0.35, 0, 0.35]) { x.beginPath(); x.moveTo(-rx * 0.6, ry * k); x.quadraticCurveTo(0, ry * (k - 0.3), rx * 0.6, ry * k); x.stroke(); }
      break;
    case 'sapper':
      x.fillStyle = '#2a2000'; x.beginPath(); x.moveTo(rx * 0.12, -ry * 0.75); x.lineTo(-rx * 0.4, ry * 0.1); x.lineTo(-rx * 0.02, ry * 0.1); x.lineTo(-rx * 0.15, ry * 0.8); x.lineTo(rx * 0.42, -ry * 0.1); x.lineTo(rx * 0.04, -ry * 0.1); x.closePath(); x.fill();
      break;
    case 'burrow':
      x.fillStyle = '#4a3418'; x.beginPath(); x.moveTo(-rx * 0.5, ry * 0.5); x.lineTo(-rx * 0.15, ry * 0.05); x.lineTo(rx * 0.15, ry * 0.05); x.lineTo(rx * 0.5, ry * 0.5); x.closePath(); x.fill();
      x.fillStyle = '#e8c890'; for (const k of [-0.32, 0, 0.32]) { x.beginPath(); x.moveTo(rx * k - 2, ry * 0.05); x.lineTo(rx * k, -ry * 0.4); x.lineTo(rx * k + 2, ry * 0.05); x.fill(); }
      break;
    case 'parasite':
      x.fillStyle = '#1d4a0c'; x.beginPath(); x.arc(-rx * 0.3, -ry * 0.1, 2.2, 0, 6.28); x.arc(rx * 0.3, -ry * 0.1, 2.2, 0, 6.28); x.fill();
      x.strokeStyle = '#1d4a0c'; x.lineWidth = 1.4; for (const k of [-1, 1]) { x.beginPath(); x.moveTo(k * rx * 0.3, -ry * 0.5); x.lineTo(k * rx * 0.7, -ry * 0.95); x.stroke(); }
      break;
    case 'mirage':
      x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 1.4; x.setLineDash([3, 3]);
      x.beginPath(); x.ellipse(0, 0, rx * 0.7, ry * 0.7, 0, 0, 6.28); x.stroke(); x.setLineDash([]);
      x.fillStyle = 'rgba(255,255,255,0.7)'; x.font = `800 ${Math.round(size * 0.9)}px Nunito, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('~', 0, 0);
      break;
    case 'decoy':
      x.fillStyle = '#ffffff'; x.font = `800 ${Math.round(size * 1.25)}px Nunito, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('?', 0, size * 0.08);
      x.strokeStyle = 'rgba(40,50,80,0.5)'; x.lineWidth = 1; x.strokeText('?', 0, size * 0.08);
      break;
    case 'mirror': {
      const sh = x.createLinearGradient(-rx, -ry, rx, ry);
      sh.addColorStop(0, 'rgba(255,255,255,0.0)'); sh.addColorStop(0.3, 'rgba(255,255,255,0.85)'); sh.addColorStop(0.42, 'rgba(255,255,255,0.0)');
      sh.addColorStop(0.62, 'rgba(255,255,255,0.55)'); sh.addColorStop(0.7, 'rgba(255,255,255,0.0)');
      x.fillStyle = sh; x.fillRect(-rx, -ry, rx * 2, ry * 2);
      x.strokeStyle = 'rgba(70,90,130,0.6)'; x.lineWidth = 2; x.beginPath(); x.ellipse(0, 0, rx * 0.78, ry * 0.78, 0, 0, 6.28); x.stroke();
      break;
    }
    case 'bomber':
      x.fillStyle = '#1a1010'; x.beginPath(); x.ellipse(0, size * 0.1, rx * 0.8, ry * 0.8, 0, 0, 6.28); x.fill();
      x.fillStyle = '#ffd23a'; x.fillRect(-1.6, -size * 0.45, 3.2, size * 0.5); x.beginPath(); x.arc(0, size * 0.32, 2, 0, 6.28); x.fill();
      break;
    case 'echo':
      x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 1.6;
      for (const k of [0.3, 0.55, 0.8]) { x.beginPath(); x.ellipse(0, 0, rx * k, ry * k, 0, 0, 6.28); x.stroke(); }
      break;
    case 'jelly':
      x.fillStyle = 'rgba(255,255,255,0.35)';
      for (const [a, b, r] of [[-0.35, 0.25, 0.2], [0.3, 0.1, 0.14], [0.05, 0.55, 0.12], [0.38, 0.5, 0.09]]) { x.beginPath(); x.arc(a * rx, b * ry, r * size, 0, 6.28); x.fill(); }
      x.strokeStyle = 'rgba(160,28,138,0.55)'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(0, 0, rx * 0.7, ry * 0.7, 0, 0.3, 2.4); x.stroke();
      break;
    case 'thief':
      x.fillStyle = '#12131d'; x.fillRect(-rx, -ry * 0.34, rx * 2, ry * 0.42);
      x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(-rx * 0.38, -ry * 0.14, rx * 0.22, ry * 0.14, -0.2, 0, 6.28); x.ellipse(rx * 0.38, -ry * 0.14, rx * 0.22, ry * 0.14, 0.2, 0, 6.28); x.fill();
      x.fillStyle = '#12131d'; x.beginPath(); x.arc(-rx * 0.34, -ry * 0.14, 1.8, 0, 6.28); x.arc(rx * 0.42, -ry * 0.14, 1.8, 0, 6.28); x.fill();
      x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(0, ry * 0.5, size * 0.2, 0, 6.28); x.fill();
      x.fillStyle = '#8a5a00'; x.font = `800 ${Math.round(size * 0.32)}px Nunito, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', 0, ry * 0.52);
      break;
    case 'gilded': {
      const gg = x.createLinearGradient(-rx, -ry, rx, ry);
      gg.addColorStop(0, '#fff7b0'); gg.addColorStop(0.5, '#ffd23a'); gg.addColorStop(1, '#c8901a');
      x.fillStyle = gg; x.fillRect(-rx, -ry, rx * 2, ry * 2);
      x.fillStyle = '#7a5200'; x.font = `800 ${Math.round(size * 1.1)}px Nunito, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', 0, size * 0.1);
      x.fillStyle = '#ffffff'; for (const [a, b] of [[-0.5, -0.5], [0.55, -0.1], [-0.2, 0.6]]) { x.beginPath(); x.moveTo(a * rx, b * ry - 3); x.lineTo(a * rx + 1.2, b * ry); x.lineTo(a * rx, b * ry + 3); x.lineTo(a * rx - 1.2, b * ry); x.fill(); }
      break;
    }
  }
  if (camo) {
    const R = rng(d.size * 13);
    for (let i = 0; i < 9; i++) { x.fillStyle = ['rgba(60,90,40,0.75)', 'rgba(110,90,50,0.7)', 'rgba(30,50,25,0.7)'][i % 3]; x.beginPath(); x.ellipse((R() - 0.5) * rx * 2, (R() - 0.5) * ry * 2, 3 + R() * 5, 2 + R() * 4, R() * 3, 0, 6.28); x.fill(); }
  }
  x.restore();
  // highlight
  x.fillStyle = 'rgba(255,255,255,0.75)';
  x.beginPath(); x.ellipse(-rx * 0.38, -ry * 0.45, rx * 0.22, ry * 0.3, -0.5, 0, 6.28); x.fill();
  x.fillStyle = 'rgba(255,255,255,0.4)';
  x.beginPath(); x.arc(-rx * 0.1, -ry * 0.72, size * 0.08, 0, 6.28); x.fill();
  // outline
  x.strokeStyle = d.id === 'white' ? '#9aa' : 'rgba(0,0,0,0.35)'; x.lineWidth = 1.2; bodyPath(); x.stroke();
  if (d.visual === 'bomber') { x.strokeStyle = '#6a4a2a'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -ry); x.quadraticCurveTo(5, -ry - 5, 2, -ry - 10); x.stroke(); }
  if (regen) { x.fillStyle = '#ff5a8a'; heart(x, rx * 0.65, -ry * 0.75, 6); x.fillStyle = '#fff'; heart(x, rx * 0.65, -ry * 0.75, 3.5); }
  if (fort) {
    x.strokeStyle = '#c8ccd8'; x.lineWidth = 3; bodyPath(); x.stroke();
    x.fillStyle = '#e0e4ee'; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; x.beginPath(); x.arc(Math.cos(a) * rx, Math.sin(a) * ry, 2.2, 0, 6.28); x.fill(); }
  }
  balloonCache.set(key, c);
  return c;
}
function heart(x: C, cx: number, cy: number, s: number) {
  x.beginPath(); x.moveTo(cx, cy + s * 0.35);
  x.bezierCurveTo(cx - s * 0.9, cy - s * 0.3, cx - s * 0.35, cy - s * 0.95, cx, cy - s * 0.4);
  x.bezierCurveTo(cx + s * 0.35, cy - s * 0.95, cx + s * 0.9, cy - s * 0.3, cx, cy + s * 0.35); x.fill();
}
export function drawHeart(x: C, cx: number, cy: number, s: number) { heart(x, cx, cy, s); }
function hexOutline(x: C, cx: number, cy: number, r: number) {
  x.beginPath(); for (let i = 0; i <= 6; i++) { const a = (i / 6) * 6.28; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.stroke();
}

// ───────── Blimps ─────────
export function drawBlimp(x: C, d: BalloonDef, px: number, py: number, ang: number, hpFrac: number, t: number, camo: boolean, fort: boolean) {
  if (d.visual === 'storm') { drawStormCloud(x, d, px, py, hpFrac, t, camo); return; }
  const L = d.size * 1.25, Wd = d.size * 0.62;
  x.save(); x.translate(px, py);
  // shadow
  x.save(); x.translate(10, 18); x.rotate(ang); x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.ellipse(0, 0, L, Wd * 0.9, 0, 0, 6.28); x.fill(); x.restore();
  x.rotate(ang);
  const phantom = d.id === 'phantom';
  if (phantom || camo) x.globalAlpha = 0.85;
  // fins
  const finC = shade(d.color, -0.35);
  poly(x, [-L * 0.7, -Wd * 0.3, -L * 1.12, -Wd * 1.05, -L * 1.02, -Wd * 0.2], finC);
  poly(x, [-L * 0.7, Wd * 0.3, -L * 1.12, Wd * 1.05, -L * 1.02, Wd * 0.2], finC);
  poly(x, [-L * 0.75, -3, -L * 1.15, -2, -L * 1.15, 2, -L * 0.75, 3], shade(d.color, -0.5));
  // body
  const g = x.createLinearGradient(0, -Wd, 0, Wd);
  g.addColorStop(0, shade(d.color, 0.5)); g.addColorStop(0.35, d.color); g.addColorStop(1, shade(d.color, -0.5));
  x.fillStyle = g;
  x.beginPath(); x.ellipse(0, 0, L, Wd, 0, 0, 6.28); x.fill();
  // panels
  x.save(); x.beginPath(); x.ellipse(0, 0, L, Wd, 0, 0, 6.28); x.clip();
  x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 1.5;
  for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * L * 0.28, -Wd); x.quadraticCurveTo(i * L * 0.3 + 4, 0, i * L * 0.28, Wd); x.stroke(); }
  x.fillStyle = d.color2; x.fillRect(-L, -Wd * 0.12, L * 2, Wd * 0.24);
  if (d.id === 'dreadnought' || d.id === 'behemoth') { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(-L, -Wd, L * 2, Wd * 0.35); x.fillRect(-L, Wd * 0.65, L * 2, Wd * 0.35); }
  if (d.visual === 'queen') { x.fillStyle = 'rgba(30,18,0,0.78)'; for (let i = -3; i <= 3; i++) x.fillRect(i * L * 0.3 - L * 0.07, -Wd, L * 0.14, Wd * 2); }
  if (d.visual === 'hoarder') { x.strokeStyle = 'rgba(80,50,0,0.7)'; x.lineWidth = 3; for (let i = -4; i <= 4; i++) { x.beginPath(); x.moveTo(i * L * 0.22, -Wd); x.lineTo(i * L * 0.22, Wd); x.stroke(); } }
  // rivets
  x.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = -5; i <= 5; i++) { x.beginPath(); x.arc(i * L * 0.16, -Wd * 0.22, 1.4, 0, 6.28); x.arc(i * L * 0.16, Wd * 0.22, 1.4, 0, 6.28); x.fill(); }
  // damage cracks
  if (hpFrac < 0.75) {
    x.strokeStyle = 'rgba(20,10,10,0.75)'; x.lineWidth = 2;
    const R = rng(d.size * 7);
    const n = Math.floor((1 - hpFrac) * 10);
    for (let i = 0; i < n; i++) { let cx = (R() - 0.5) * L * 1.6, cy = (R() - 0.5) * Wd * 1.4; x.beginPath(); x.moveTo(cx, cy); for (let j = 0; j < 3; j++) { cx += (R() - 0.5) * 14; cy += (R() - 0.5) * 14; x.lineTo(cx, cy); } x.stroke(); }
  }
  if (camo) { const R = rng(9); for (let i = 0; i < 14; i++) { x.fillStyle = ['rgba(60,90,40,0.6)', 'rgba(110,90,50,0.6)'][i % 2]; x.beginPath(); x.ellipse((R() - 0.5) * L * 2, (R() - 0.5) * Wd * 2, 6 + R() * 8, 4 + R() * 5, R() * 3, 0, 6.28); x.fill(); } }
  x.restore();
  // highlight
  x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.ellipse(L * 0.1, -Wd * 0.55, L * 0.6, Wd * 0.18, 0, 0, 6.28); x.fill();
  if (d.visual === 'queen') {
    poly(x, [-L * 0.12, -Wd * 0.9, -L * 0.08, -Wd * 1.4, L * 0.04, -Wd * 1.05, L * 0.16, -Wd * 1.5, L * 0.28, -Wd * 1.05, L * 0.4, -Wd * 1.4, L * 0.42, -Wd * 0.9], '#ffe066');
    x.fillStyle = '#ff4a6a'; for (const cx of [-L * 0.08, L * 0.16, L * 0.4]) { x.beginPath(); x.arc(cx, -Wd * 1.42, 2.4, 0, 6.28); x.fill(); }
  }
  if (d.visual === 'warden') {
    x.strokeStyle = '#2affc8'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-L * 0.1, -Wd * 0.95); x.lineTo(-L * 0.1, -Wd * 1.6); x.stroke();
    x.beginPath(); x.arc(-L * 0.1, -Wd * 1.65, 4, 0, 6.28); x.fillStyle = '#2affc8'; x.fill();
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5 + Math.sin(t * 5) * 0.35;
    x.drawImage(glow('#2affc8'), -L * 0.1 - 16, -Wd * 1.65 - 16, 32, 32); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    poly(x, [-L * 0.34, -Wd * 0.2, -L * 0.2, -Wd * 0.2, -L * 0.28, Wd * 0.02, -L * 0.18, Wd * 0.02, -L * 0.38, Wd * 0.5, -L * 0.32, Wd * 0.1, -L * 0.42, Wd * 0.1], '#ffffff');
  }
  if (d.visual === 'hoarder') {
    x.fillStyle = '#6a4a00'; x.font = `800 ${Math.round(Wd * 1.1)}px Nunito, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', -L * 0.2, 0);
    for (let i = 0; i < 3; i++) { x.fillStyle = '#ffe680'; x.beginPath(); x.ellipse(L * (0.05 + i * 0.13), -Wd * 1.0 - i * 2, 7, 3.5, 0, 0, 6.28); x.fill(); x.strokeStyle = '#a07000'; x.lineWidth = 1; x.stroke(); }
  }
  // eye/cockpit
  x.fillStyle = '#111'; x.beginPath(); x.ellipse(L * 0.7, 0, Wd * 0.3, Wd * 0.38, 0, 0, 6.28); x.fill();
  x.fillStyle = phantom ? '#00ffd0' : d.id === 'behemoth' ? '#ff3aff' : '#ff3a3a';
  x.beginPath(); x.ellipse(L * 0.74, 0, Wd * 0.14, Wd * 0.2, 0, 0, 6.28); x.fill();
  x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.6 + Math.sin(t * 6) * 0.3;
  x.drawImage(glow(phantom ? '#00ffd0' : '#ff3a3a'), L * 0.74 - Wd * 0.5, -Wd * 0.5, Wd, Wd);
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  // propeller
  x.save(); x.translate(-L * 1.12, 0);
  x.fillStyle = '#333'; x.beginPath(); x.arc(0, 0, 3, 0, 6.28); x.fill();
  x.fillStyle = 'rgba(220,220,220,0.75)';
  const pa = t * 30;
  x.save(); x.scale(0.35, 1); x.rotate(pa); x.fillRect(-2, -Wd * 0.7, 4, Wd * 1.4); x.rotate(Math.PI / 2); x.fillRect(-2, -Wd * 0.7, 4, Wd * 1.4); x.restore();
  x.restore();
  if (fort) { x.strokeStyle = '#d8dce8'; x.lineWidth = 3; x.beginPath(); x.ellipse(0, 0, L + 1, Wd + 1, 0, 0, 6.28); x.stroke(); }
  x.restore();
}

function drawStormCloud(x: C, d: BalloonDef, px: number, py: number, hpFrac: number, t: number, camo: boolean) {
  const R = d.size;
  x.save(); x.translate(px, py);
  if (camo) x.globalAlpha = 0.85;
  x.fillStyle = 'rgba(0,0,0,0.22)'; x.beginPath(); x.ellipse(14, R * 0.85, R * 1.15, R * 0.34, 0, 0, 6.28); x.fill();
  const puffs: [number, number, number][] = [[-0.9, 0.12, 0.52], [-0.5, -0.34, 0.62], [0.05, -0.55, 0.7], [0.62, -0.28, 0.6], [0.95, 0.12, 0.48], [0.25, 0.2, 0.74], [-0.38, 0.26, 0.58]];
  puffs.forEach(([ox, oy, r], i) => {
    const cx = ox * R + Math.sin(t * 1.3 + i) * 2.5, cy = oy * R + Math.cos(t * 1.1 + i * 2) * 2, rr = r * R;
    const g = x.createRadialGradient(cx - rr * 0.3, cy - rr * 0.4, rr * 0.1, cx, cy, rr);
    g.addColorStop(0, '#9aa8c8'); g.addColorStop(0.6, '#55658a'); g.addColorStop(1, '#2a3350');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rr, 0, 6.28); x.fill();
  });
  // rain
  x.strokeStyle = 'rgba(170,200,255,0.55)'; x.lineWidth = 1.4;
  for (let i = 0; i < 9; i++) {
    const rx = (-0.8 + i * 0.2) * R, off = (t * 160 + i * 37) % (R * 0.9);
    x.beginPath(); x.moveTo(rx - off * 0.15, R * 0.35 + off * 0.5); x.lineTo(rx - off * 0.15 - 2, R * 0.35 + off * 0.5 + 9); x.stroke();
  }
  // lightning flicker
  if (Math.sin(t * 3.1) + Math.sin(t * 7.3) > 1.3) {
    x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = '#fffbd0'; x.lineWidth = 3; x.shadowColor = '#ffe96b'; x.shadowBlur = 12;
    x.beginPath(); x.moveTo(R * 0.1, R * 0.1); x.lineTo(-R * 0.05, R * 0.4); x.lineTo(R * 0.1, R * 0.45); x.lineTo(-R * 0.08, R * 0.85); x.stroke(); x.restore();
  }
  // angry eyes
  x.fillStyle = '#fff3a0'; x.beginPath(); x.ellipse(-R * 0.18, -R * 0.12, 5, 2.6, 0.35, 0, 6.28); x.ellipse(R * 0.3, -R * 0.12, 5, 2.6, -0.35, 0, 6.28); x.fill();
  void hpFrac;
  x.restore();
}

// ───────── Towers ─────────
const BASE_STYLE: Record<string, [string, string, string]> = {
  ranged: ['#8a6a4a', '#5a4030', '#c8a070'],
  siege: ['#5a5a66', '#33333c', '#9090a0'],
  arcane: ['#5a4a7a', '#2a2040', '#a088d0'],
  tech: ['#3a4a5a', '#1a2430', '#7aa0c0'],
  area: ['#6a6a3a', '#3a3a20', '#b0b070'],
  support: ['#7a6a3a', '#40381a', '#e0c870'],
};

/** Tower finishes (unlocked with mastery stars): recolour towers while keeping their shading. */
const FINISHES: Record<string, { h: number; s: number; l?: number }> = { ember: { h: 18, s: 0.8 }, frost: { h: 197, s: 0.65, l: 0.04 }, jade: { h: 148, s: 0.55 }, royal: { h: 45, s: 0.85, l: 0.06 }, shadow: { h: 268, s: 0.22, l: -0.08 } };
const finCache = new Map<string, string>();
function fin(hex: string): string {
  const f = (window as any).__progress?.get().cos.towers as string | undefined;
  const F = f ? FINISHES[f] : undefined; if (!F || hex[0] !== '#') return hex;
  const key = f + hex, hit = finCache.get(key); if (hit) return hit;
  const n = parseInt(hex.slice(1), 16), r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), L = Math.max(0.04, Math.min(0.95, (mx + mn) / 2 + (F.l ?? 0)));
  const S = F.s * (1 - Math.abs(2 * L - 1)), C2 = (1 - Math.abs(2 * L - 1)) * F.s, h6 = F.h / 60, X = C2 * (1 - Math.abs((h6 % 2) - 1)), m = L - C2 / 2;
  const [r1, g1, b1] = h6 < 1 ? [C2, X, 0] : h6 < 2 ? [X, C2, 0] : h6 < 3 ? [0, C2, X] : h6 < 4 ? [0, X, C2] : h6 < 5 ? [X, 0, C2] : [C2, 0, X];
  void S;
  const out = '#' + ((1 << 24) | (Math.round((r1 + m) * 255) << 16) | (Math.round((g1 + m) * 255) << 8) | Math.round((b1 + m) * 255)).toString(16).slice(1);
  finCache.set(key, out); return out;
}

export function drawTowerBase(x: C, def: TowerDef, size: number, t: number, tiers: number[]) {
  const [c0, c1, c2] = BASE_STYLE[def.cat].map(fin) as [string, string, string];
  const r = size;
  // cast shadow: soft and long towards the lower right, with a dark contact ring
  x.save(); x.translate(r * 0.42, r * 0.62); x.rotate(0.3); x.scale(1.25, 0.9);
  const sg = x.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.25); sg.addColorStop(0, 'rgba(0,0,0,0.38)'); sg.addColorStop(0.65, 'rgba(0,0,0,0.2)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = sg; x.beginPath(); x.arc(0, 0, r * 1.25, 0, 6.28); x.fill(); x.restore();
  x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.ellipse(1.5, 4, r * 1.05, r * 0.9, 0, 0, 6.28); x.fill();
  const cat = def.cat;
  // plinth thickness: a few darker copies stacked below the top face so the base reads as a solid block
  {
    const poly = cat === 'tech' || cat === 'area', n = cat === 'tech' ? 6 : 8, off = cat === 'area' ? Math.PI / 8 : 0;
    x.fillStyle = shade(c1, -0.35);
    for (let dy = 4.5; dy > 0; dy -= 1.5) {
      x.beginPath();
      if (poly) { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + off; x.lineTo(Math.cos(a) * r, Math.sin(a) * r + dy); } x.closePath(); } else x.arc(0, dy, r, 0, 6.28);
      x.fill();
    }
  }
  const g = x.createLinearGradient(0, -r, 0, r); g.addColorStop(0, c2); g.addColorStop(0.5, c0); g.addColorStop(1, c1);
  x.fillStyle = g;
  if (cat === 'tech' || cat === 'area') {
    x.beginPath(); for (let i = 0; i < (cat === 'tech' ? 6 : 8); i++) { const n = cat === 'tech' ? 6 : 8; const a = (i / n) * 6.28 + (cat === 'area' ? Math.PI / 8 : 0); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill();
  } else { x.beginPath(); x.arc(0, 0, r, 0, 6.28); x.fill(); }
  x.strokeStyle = c1; x.lineWidth = 2; x.stroke();
  // inner plate
  x.fillStyle = c1; x.beginPath(); x.arc(0, 0, r * 0.72, 0, 6.28); x.fill();
  x.fillStyle = c0; x.beginPath(); x.arc(0, -1, r * 0.66, 0, 6.28); x.fill();
  // category ornaments
  if (cat === 'siege' || cat === 'tech') {
    x.fillStyle = c2; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28 + 0.5; x.beginPath(); x.arc(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, 1.8, 0, 6.28); x.fill(); }
  }
  if (cat === 'arcane') {
    x.save(); x.rotate(t * 0.6); x.strokeStyle = withAlpha(def.look.glow, 0.7); x.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; x.save(); x.rotate(a); x.beginPath(); x.moveTo(r * 0.78, -3); x.lineTo(r * 0.9, 0); x.lineTo(r * 0.78, 3); x.stroke(); x.restore(); }
    x.restore();
  }
  if (cat === 'area') {
    x.save(); x.beginPath(); x.arc(0, 0, r, 0, 6.28); x.arc(0, 0, r * 0.75, 0, 6.28, true); x.clip();
    for (let i = -6; i < 6; i++) { x.fillStyle = i % 2 ? '#ffd23a' : '#222'; x.beginPath(); x.moveTo(i * 8, -r); x.lineTo(i * 8 + 8, -r); x.lineTo(i * 8 + 8 - 2 * r, r); x.lineTo(i * 8 - 2 * r, r); x.fill(); }
    x.restore();
  }
  if (cat === 'support') { x.strokeStyle = def.look.accent; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, r * 0.86, 0, 6.28); x.stroke(); }
  if (cat === 'ranged') { x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 1; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; x.beginPath(); x.moveTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); x.stroke(); } }
  // tier aura
  const maxT = Math.max(...tiers);
  if (maxT >= 3) {
    const path = tiers.indexOf(maxT);
    const col = ['#ffd23a', '#5affc8', '#ff6aff'][path];
    x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = maxT === 4 ? 0.55 + Math.sin(t * 4) * 0.2 : 0.35;
    x.drawImage(glow(col), -r * 1.6, -r * 1.6, r * 3.2, r * 3.2);
    x.restore();
    if (maxT === 4) {
      x.save(); x.rotate(-t); x.strokeStyle = col; x.lineWidth = 2; x.setLineDash([5, 6]); x.beginPath(); x.arc(0, 0, r + 4, 0, 6.28); x.stroke(); x.setLineDash([]); x.restore();
    }
  }
}

/** Draws the rotating head. Coordinates: facing +x. */
export function drawTowerHead(x: C, def: TowerDef, size: number, t: number, recoil: number, tiers: number[], count: number, flash: number) {
  const { accent, glow: gl } = def.look;
  const body = fin(def.look.body);
  const r = size * 0.62;
  const rc = -recoil * 4;
  const dark = shade(body, -0.4), light = shade(body, 0.35);
  const tierSum = tiers[0] + tiers[1] + tiers[2];
  const metal = (x0: number, y0: number, w: number, h: number, c = '#8a8f9a') => {
    const g = x.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, shade(c, 0.4)); g.addColorStop(0.5, c); g.addColorStop(1, shade(c, -0.45));
    x.fillStyle = g; x.fillRect(x0, y0, w, h);
  };
  const hub = (rr: number, c1 = light, c2 = dark) => blob(x, 0, 0, rr, c1, c2);
  const addGlow = (gx: number, gy: number, s: number, col: string, a = 0.8) => {
    x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; x.drawImage(glow(col), gx - s, gy - s, s * 2, s * 2); x.restore();
  };
  switch (def.look.head) {
    case 'needle': {
      const n = Math.min(count, 3);
      for (let i = 0; i < n; i++) metal(rc + 2, (i - (n - 1) / 2) * 6 - 2, r * 1.5, 4, tiers[2] >= 4 ? '#c080ff' : '#b0b4c0');
      hub(r * 0.8);
      poly(x, [r * 0.2, -r * 0.5, r * 0.75, 0, r * 0.2, r * 0.5], accent);
      x.fillStyle = dark; x.beginPath(); x.arc(-r * 0.2, 0, r * 0.25, 0, 6.28); x.fill();
      break;
    }
    case 'ballista': {
      x.strokeStyle = '#5a3a1a'; x.lineWidth = 4; x.lineCap = 'round';
      x.beginPath(); x.moveTo(r * 0.3, -r * 1.2); x.quadraticCurveTo(r * 0.9, 0, r * 0.3, r * 1.2); x.stroke();
      x.strokeStyle = '#ddd'; x.lineWidth = 1; x.beginPath(); x.moveTo(r * 0.3, -r * 1.2); x.lineTo(rc - r * 0.2, 0); x.lineTo(r * 0.3, r * 1.2); x.stroke();
      metal(-r * 0.8, -3, r * 1.9, 6, '#8a5a2b');
      const n = Math.min(count, 3);
      for (let i = 0; i < n; i++) { const oy = (i - (n - 1) / 2) * 5; metal(rc - r * 0.2, oy - 1, r * 1.6, 2.5, '#d9d0c0'); poly(x, [rc + r * 1.4, oy - 3, rc + r * 1.8, oy, rc + r * 1.4, oy + 3], tiers[2] >= 2 ? '#ff7a2a' : '#c0c8d0'); }
      break;
    }
    case 'gatling': {
      const n = count >= 2 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const oy = n > 1 ? (k - 0.5) * 10 : 0;
        const spin = t * (flash > 0 ? 40 : 4);
        for (let i = 0; i < 4; i++) { const yy = oy + Math.sin(spin + (i * Math.PI) / 2) * 3.5; metal(rc + r * 0.2, yy - 1.5, r * 1.6, 3, '#6a6f7a'); }
        metal(rc + r * 0.9, oy - 5, 4, 10, '#444');
      }
      hub(r * 0.85, '#7a8596', '#2a3040');
      x.fillStyle = accent; x.fillRect(-r * 0.5, -r * 0.9, r * 0.6, r * 0.3);
      break;
    }
    case 'sniper': {
      metal(rc - r * 0.5, -2.5, r * 2.4, 5, '#3a4a2a');
      metal(rc + r * 1.6, -3.5, 5, 7, '#222');
      metal(-r * 0.2, -6, r * 0.9, 3.5, '#111');
      x.fillStyle = '#8ad0ff'; x.beginPath(); x.arc(r * 0.7, -4.3, 1.8, 0, 6.28); x.fill();
      hub(r * 0.65, '#6a8a4a', '#2a3a1a');
      break;
    }
    case 'glaive': {
      hub(r * 0.75);
      x.save(); x.translate(r * 0.6 + rc, 0); x.rotate(t * 2);
      for (let i = 0; i < 3; i++) { x.rotate((Math.PI * 2) / 3); poly(x, [0, -2, r * 0.9, -4, r * 0.6, 3], '#d8f4ff'); }
      x.fillStyle = gl; x.beginPath(); x.arc(0, 0, 3, 0, 6.28); x.fill();
      x.restore();
      break;
    }
    case 'cannon': {
      metal(rc - r * 0.2, -r * 0.45, r * 1.6, r * 0.9, '#3a3a44');
      metal(rc + r * 1.2, -r * 0.55, r * 0.3, r * 1.1, '#222');
      hub(r * 0.9, '#6a6a7a', '#22222a');
      x.fillStyle = accent; x.beginPath(); x.arc(-r * 0.3, 0, r * 0.2, 0, 6.28); x.fill();
      if (tiers[0] >= 3) { x.fillStyle = '#ffd23a'; x.fillRect(-r * 0.1, -r * 0.6, r * 0.3, r * 0.15); }
      break;
    }
    case 'mortar': {
      blob(x, 0, 0, r * 0.95, '#7a8a5a', '#2a3a1a');
      x.fillStyle = '#111'; x.beginPath(); x.arc(r * 0.2 + rc * 0.3, 0, r * 0.55, 0, 6.28); x.fill();
      x.strokeStyle = '#a0a080'; x.lineWidth = 3; x.beginPath(); x.arc(r * 0.2 + rc * 0.3, 0, r * 0.6, 0, 6.28); x.stroke();
      if (count > 1) { x.fillStyle = '#111'; x.beginPath(); x.arc(-r * 0.55, r * 0.5, r * 0.3, 0, 6.28); x.fill(); }
      break;
    }
    case 'rocket': {
      const n = count >= 8 ? 3 : count >= 4 ? 2 : 1;
      metal(-r * 0.8, -r * 0.9, r * 1.8, r * 1.8, '#5c2a2a');
      for (let i = 0; i < n * 2; i++) for (let j = 0; j < 2; j++) {
        const yy = -r * 0.6 + (i / Math.max(1, n * 2 - 1)) * r * 1.2, xx = r * 0.6 + rc;
        x.fillStyle = '#222'; x.beginPath(); x.arc(xx, yy, 3.2, 0, 6.28); x.fill();
        x.fillStyle = '#ff5a36'; x.beginPath(); x.arc(xx, yy, 1.8, 0, 6.28); x.fill();
        void j;
      }
      x.fillStyle = '#ffd23a'; x.fillRect(-r * 0.7, -r * 0.2, r * 0.25, r * 0.4);
      break;
    }
    case 'minelayer': {
      blob(x, 0, 0, r * 0.95, '#6a6a3a', '#2a2a10');
      x.fillStyle = '#222'; x.beginPath(); x.arc(0, 0, r * 0.5, 0, 6.28); x.fill();
      x.fillStyle = (Math.sin(t * 6) > 0) ? '#ff3a3a' : '#601010'; x.beginPath(); x.arc(0, 0, r * 0.2, 0, 6.28); x.fill();
      if (Math.sin(t * 6) > 0) addGlow(0, 0, r * 0.6, '#ff3a3a', 0.6);
      break;
    }
    case 'drum': {
      const pulse = 1 + recoil * 0.12;
      x.save(); x.scale(pulse, pulse);
      blob(x, 0, 0, r * 1.1, '#a8502a', '#4a1a0a');
      blob(x, 0, 0, r * 0.85, '#f8e8c8', '#c8a878');
      x.fillStyle = '#ffd08a'; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; x.beginPath(); x.arc(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98, 2, 0, 6.28); x.fill(); }
      x.strokeStyle = 'rgba(120,60,20,0.4)'; x.lineWidth = 1; x.beginPath(); x.arc(0, 0, r * 0.4, 0, 6.28); x.stroke();
      x.restore();
      break;
    }
    case 'spire': {
      x.save(); x.rotate(-t * 0.5);
      poly(x, [0, -r, r * 0.87, -r * 0.5, r * 0.87, r * 0.5, 0, r, -r * 0.87, r * 0.5, -r * 0.87, -r * 0.5], '#4a2a7a');
      x.restore();
      const by = Math.sin(t * 3) * 2;
      addGlow(0, by, r * (1.4 + flash * 0.6), gl, 0.8);
      blob(x, 0, by, r * 0.45, '#ffffff', gl);
      if (tierSum >= 4) { x.save(); x.rotate(t * 2); for (let i = 0; i < 3; i++) { x.rotate(2.09); x.fillStyle = accent; x.beginPath(); x.arc(r * 0.8, 0, 2.5, 0, 6.28); x.fill(); } x.restore(); }
      break;
    }
    case 'obelisk': {
      poly(x, [0, -r * 1.1, r * 0.6, 0, 0, r * 1.1, -r * 0.6, 0], '#5ab0e8');
      poly(x, [0, -r * 1.1, r * 0.6, 0, 0, 0], '#bff4ff');
      poly(x, [0, r * 1.1, -r * 0.6, 0, 0, 0], '#2a6aa8');
      addGlow(0, 0, r * (1.3 + flash), '#9fe8ff', 0.6 + Math.sin(t * 3) * 0.15);
      break;
    }
    case 'totem': {
      metal(-r * 0.5, -r * 0.5, r, r, '#7a2a1a');
      x.fillStyle = '#ffb03a'; x.fillRect(-r * 0.35, -r * 0.2, r * 0.2, r * 0.15); x.fillRect(r * 0.15, -r * 0.2, r * 0.2, r * 0.15);
      const fl = 0.8 + Math.sin(t * 14) * 0.15 + flash * 0.4;
      addGlow(r * 0.3, 0, r * 1.4 * fl, '#ff8a2a', 0.9);
      blob(x, r * 0.3, 0, r * 0.35 * fl, '#fff4a0', '#ff5a1a');
      for (let i = 0; i < Math.min(count, 2); i++) metal(r * 0.4 + rc, (i - (Math.min(count, 2) - 1) / 2) * 7 - 2, r * 0.8, 4, '#5a2a1a');
      break;
    }
    case 'coil': {
      for (let i = 3; i >= 1; i--) { x.strokeStyle = i % 2 ? '#c88a3a' : '#8a5a2a'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, r * 0.3 * i, 0, 6.28); x.stroke(); }
      blob(x, 0, 0, r * 0.4, '#e0ffff', '#3a8ad8');
      addGlow(0, 0, r * (1.2 + flash * 0.8), '#7ad8ff', 0.7 + Math.random() * 0.2);
      if (Math.random() < 0.3) {
        x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = '#bfffff'; x.lineWidth = 1.2; x.beginPath();
        const a = Math.random() * 6.28; x.moveTo(0, 0); x.lineTo(Math.cos(a) * r * 0.6 + (Math.random() - 0.5) * 6, Math.sin(a) * r * 0.6); x.lineTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1); x.stroke(); x.restore();
      }
      break;
    }
    case 'void': {
      x.save(); x.rotate(t * 1.2);
      x.strokeStyle = '#c03cff'; x.lineWidth = 2; x.setLineDash([4, 4]); x.beginPath(); x.arc(0, 0, r * 1.05, 0, 6.28); x.stroke(); x.setLineDash([]);
      x.restore();
      addGlow(0, 0, r * 1.5, '#a040ff', 0.7);
      x.save(); x.rotate(-t * 0.7);
      poly(x, [0, -r * 0.9, r * 0.5, 0, 0, r * 0.9, -r * 0.5, 0], '#1a1030');
      poly(x, [0, -r * 0.9, r * 0.5, 0, 0, 0], '#5a2a9a');
      x.restore();
      x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, r * 0.18, 0, 6.28); x.fill();
      break;
    }
    case 'prism': {
      metal(rc, -3, r * 1.3, 6, '#2a3a4a');
      const n = Math.min(count, 3);
      for (let i = 0; i < n; i++) { x.fillStyle = gl; x.fillRect(rc + r * 1.2, (i - (n - 1) / 2) * 5 - 1.5, 4, 3); }
      poly(x, [-r * 0.6, -r * 0.7, r * 0.7, 0, -r * 0.6, r * 0.7], '#ff6a9a');
      poly(x, [-r * 0.6, -r * 0.7, r * 0.7, 0, -r * 0.1, 0], '#ffc0d8');
      addGlow(r * 0.1, 0, r * (0.9 + flash), gl, 0.7);
      break;
    }
    case 'plasma': {
      metal(rc, -r * 0.35, r * 1.5, r * 0.7, '#203a3a');
      for (let i = 0; i < 3; i++) { x.fillStyle = '#3affc8'; x.fillRect(rc + r * 0.3 + i * r * 0.35, -r * 0.4, 3, r * 0.8); }
      if (count > 1) metal(rc, r * 0.4, r * 1.2, r * 0.35, '#203a3a');
      blob(x, -r * 0.1, 0, r * 0.7, '#7affe0', '#0a4a3a');
      addGlow(-r * 0.1, 0, r * (1.1 + flash), '#5affd8', 0.6 + Math.sin(t * 5) * 0.2);
      break;
    }
    case 'hangar': {
      x.rotate(-x.getTransform().a ? 0 : 0);
      metal(-r, -r * 0.8, r * 2, r * 1.6, '#4a5260');
      x.fillStyle = '#222'; x.fillRect(r * 0.2, -r * 0.5, r * 0.8, r);
      x.fillStyle = (Math.sin(t * 5) > 0) ? '#7affa0' : '#2a5a3a'; x.beginPath(); x.arc(-r * 0.6, -r * 0.5, 2.5, 0, 6.28); x.arc(-r * 0.6, r * 0.5, 2.5, 0, 6.28); x.fill();
      x.strokeStyle = '#ffd23a'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-r * 0.4, 0); x.lineTo(r * 0.1, 0); x.stroke();
      break;
    }
    case 'dish': {
      x.save(); x.scale(0.55 + Math.abs(Math.cos(t * 0.3)) * 0.1, 1);
      blob(x, 0, 0, r * 1.05, '#e8e8f0', '#6a6a7a');
      x.strokeStyle = '#8a8a9a'; x.lineWidth = 1; for (let i = 1; i < 4; i++) { x.beginPath(); x.arc(0, 0, r * 0.28 * i, 0, 6.28); x.stroke(); }
      x.restore();
      x.strokeStyle = '#555'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(r * 0.9, 0); x.stroke();
      x.fillStyle = '#ffe24a'; x.beginPath(); x.arc(r * 0.9, 0, 3.5, 0, 6.28); x.fill();
      addGlow(r * 0.9, 0, r * (0.7 + flash * 1.5), '#fff07a', 0.8);
      break;
    }
    case 'rail': {
      metal(rc - r * 0.3, -r * 0.42, r * 2.2, r * 0.22, '#5a6070');
      metal(rc - r * 0.3, r * 0.2, r * 2.2, r * 0.22, '#5a6070');
      if (count > 1) { metal(rc - r * 0.2, -r * 0.08, r * 1.9, r * 0.16, '#3a4050'); }
      x.save(); x.globalCompositeOperation = 'lighter';
      x.fillStyle = withAlpha('#5ab0ff', 0.4 + flash * 0.6 + Math.sin(t * 8) * 0.1); x.fillRect(rc, -r * 0.2, r * 1.8, r * 0.4);
      x.restore();
      metal(-r * 0.8, -r * 0.6, r * 0.9, r * 1.2, '#2a2f3a');
      for (let i = 0; i < 3; i++) { x.fillStyle = '#5ab0ff'; x.fillRect(-r * 0.7 + i * r * 0.28, -r * 0.5, r * 0.15, r); }
      break;
    }
    case 'spikefactory': {
      metal(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8, '#6a5a3a');
      x.save(); x.rotate(t * 2); x.fillStyle = '#9a9a9a';
      for (let i = 0; i < 8; i++) { x.rotate(Math.PI / 4); x.fillRect(-2, -r * 0.6, 4, r * 0.2); }
      x.beginPath(); x.arc(0, 0, r * 0.45, 0, 6.28); x.fill(); x.fillStyle = '#444'; x.beginPath(); x.arc(0, 0, r * 0.18, 0, 6.28); x.fill();
      x.restore();
      break;
    }
    case 'tack': {
      const n = Math.min(16, count);
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.28; x.save(); x.rotate(a); metal(r * 0.5, -2, r * 0.55 - rc * 0.3, 4, '#c0c4cc'); x.restore(); }
      hub(r * 0.75, '#ff7aa0', '#7a1a3a');
      x.fillStyle = accent; x.beginPath(); x.arc(0, 0, r * 0.25, 0, 6.28); x.fill();
      break;
    }
    case 'saw': {
      hub(r * 0.8, '#9a9a9a', '#3a3a3a');
      x.save(); x.rotate(t * 3);
      x.fillStyle = '#555'; for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.fillRect(0, -2, r * 0.75, 4); }
      x.restore();
      x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(0, 0, r * 0.22, 0, 6.28); x.fill();
      break;
    }
    case 'glue': {
      blob(x, -r * 0.2, 0, r * 0.8, '#7ae07a', '#1a5a1a');
      x.fillStyle = 'rgba(200,255,90,0.85)'; x.beginPath(); x.arc(-r * 0.3, -r * 0.2, r * 0.35, 0, 6.28); x.fill();
      metal(r * 0.3 + rc, -3, r * 1.0, 6, '#2a5a2a');
      x.fillStyle = '#c8ff5a'; x.beginPath(); x.arc(r * 1.3 + rc, 0, 3 + flash * 3, 0, 6.28); x.fill();
      break;
    }
    case 'vane': {
      x.save(); x.rotate(t * (2 + flash * 10));
      for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); poly(x, [0, 0, r * 1.15, -r * 0.3, r * 1.1, r * 0.15], i % 2 ? '#d8f8ff' : '#9ac8e0'); }
      x.restore();
      hub(r * 0.3, '#ffffff', '#4a6a7a');
      break;
    }
    case 'beacon': {
      blob(x, 0, 0, r * 0.8, '#5a5a8a', '#1a1a3a');
      const p = (t * 0.8) % 1;
      x.strokeStyle = withAlpha('#ffe66b', 1 - p); x.lineWidth = 2; x.beginPath(); x.arc(0, 0, r * (0.5 + p * 1.2), 0, 6.28); x.stroke();
      blob(x, 0, 0, r * 0.35, '#ffffff', '#ffd23a');
      metal(r * 0.15, -r * 0.35, r * 0.75, r * 0.7, '#b0b4c0');
      x.fillStyle = '#fff7c0'; x.beginPath(); x.ellipse(r * 0.9, 0, r * 0.12, r * 0.38, 0, 0, 6.28); x.fill();
      addGlow(r * 0.95, 0, r * 0.9, '#ffe66b', 0.8);
      addGlow(0, 0, r * 1.3, '#ffe66b', 0.4 + Math.sin(t * 4) * 0.2);
      break;
    }
    case 'watch': {
      metal(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8, '#6a4a2a');
      x.strokeStyle = '#4a2a10'; x.lineWidth = 2; x.strokeRect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8);
      poly(x, [-r, -r, r, -r, 0, -r * 0.2], '#a83a2a'); poly(x, [-r, r, r, r, 0, r * 0.2], '#8a2a1a');
      x.fillStyle = '#e8c8a0'; x.beginPath(); x.arc(r * 0.1, 0, r * 0.3, 0, 6.28); x.fill();
      x.strokeStyle = '#5a3a1a'; x.lineWidth = 2; x.beginPath(); x.arc(r * 0.45 + rc, 0, r * 0.45, -1.2, 1.2); x.stroke();
      x.fillStyle = '#9fe8ff'; x.beginPath(); x.arc(r * 0.1, -r * 0.05, 2, 0, 6.28); x.fill();
      break;
    }
    case 'goldmine': {
      x.fillStyle = '#2a1a0a'; x.beginPath(); x.arc(0, 0, r * 0.95, 0, 6.28); x.fill();
      x.strokeStyle = '#8a5a2a'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, r * 0.95, Math.PI, 0); x.stroke();
      for (let i = 0; i < 6; i++) { const a = i * 1.1 + 0.3; blob(x, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.4 + r * 0.1, r * 0.22, '#fff4a0', '#c8901a'); }
      const sp = (t * 1.5) % 1;
      addGlow(Math.cos(t) * r * 0.4, Math.sin(t * 1.3) * r * 0.3, r * 0.5 * (1 - sp), '#ffffff', 0.9);
      break;
    }
    case 'orchard': {
      blob(x, 0, 0, r * 0.95, '#6a8a30', '#2a3a10');
      x.fillStyle = '#6a4a22'; x.fillRect(-r * 0.12, -r * 0.1, r * 0.24, r * 0.7);
      blob(x, 0, -r * 0.3, r * 0.62, '#4aa83a', '#1a5a1a');
      for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4; blob(x, Math.cos(a) * r * 0.38, -r * 0.3 + Math.sin(a) * r * 0.3, r * 0.14, '#ffc060', '#e0701a'); }
      addGlow(Math.cos(t) * r * 0.3, -r * 0.3, r * 0.35 * (0.6 + 0.4 * Math.sin(t * 2)), '#ffe0a0', 0.5);
      break;
    }
    case 'forge': {
      metal(-r * 0.8, -r * 0.4, r * 1.6, r * 0.8, '#4a4a52');
      poly(x, [-r * 0.8, -r * 0.4, r * 0.9, -r * 0.4, r * 1.1, -r * 0.1, -r * 0.8, -r * 0.1], '#6a6a76');
      const f = 0.8 + Math.sin(t * 9) * 0.2;
      addGlow(-r * 0.3, r * 0.5, r * 1.1 * f, '#ff7a2a', 0.9);
      blob(x, -r * 0.3, r * 0.55, r * 0.3 * f, '#fff0a0', '#ff4a1a');
      break;
    }
    case 'chrono': {
      blob(x, 0, 0, r * 0.95, '#2a5a6a', '#0a1a24');
      x.strokeStyle = '#5affff'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, r * 0.8, 0, 6.28); x.stroke();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; x.fillStyle = '#5affff'; x.fillRect(Math.cos(a) * r * 0.68 - 1, Math.sin(a) * r * 0.68 - 1, 2, 2); }
      x.strokeStyle = '#ffffff'; x.lineWidth = 2; x.lineCap = 'round';
      x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(t * 2) * r * 0.6, Math.sin(t * 2) * r * 0.6); x.stroke();
      x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(t * 0.3) * r * 0.4, Math.sin(t * 0.3) * r * 0.4); x.stroke();
      addGlow(0, 0, r * 1.2, '#5affff', 0.35);
      break;
    }
    case 'hive': {
      blob(x, 0, 0, r * 0.95, '#e8b030', '#8a5a10');
      x.strokeStyle = 'rgba(80,40,0,0.7)'; x.lineWidth = 2;
      for (let i = -2; i <= 2; i++) { x.beginPath(); x.ellipse(0, i * r * 0.32, r * (0.86 - Math.abs(i) * 0.1), r * 0.12, 0, 0, 6.28); x.stroke(); }
      x.fillStyle = '#2a1500'; x.beginPath(); x.ellipse(r * 0.1, r * 0.18, r * 0.2, r * 0.26, 0, 0, 6.28); x.fill();
      for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; x.fillStyle = '#ffe14a'; x.beginPath(); x.arc(Math.cos(a) * r * 1.15, Math.sin(a * 1.3) * r * 1.0, 2.2, 0, 6.28); x.fill(); }
      break;
    }
    case 'xbow': {
      x.strokeStyle = '#5a3a1a'; x.lineWidth = 4.5; x.lineCap = 'round';
      x.beginPath(); x.moveTo(r * 0.1, -r * 1.35); x.quadraticCurveTo(r * 1.05, 0, r * 0.1, r * 1.35); x.stroke();
      x.strokeStyle = '#eee'; x.lineWidth = 1; x.beginPath(); x.moveTo(r * 0.1, -r * 1.35); x.lineTo(rc - r * 0.35, 0); x.lineTo(r * 0.1, r * 1.35); x.stroke();
      metal(-r * 0.8, -r * 0.5, r * 1.6, r, '#8a5a2b');
      for (let i = -2; i <= 2; i++) metal(rc - r * 0.2, i * r * 0.22 - 1, r * 1.3, 2.4, '#d9d0c0');
      break;
    }
    case 'bell': {
      blob(x, 0, 0, r * 0.95, '#6a4aa8', '#20103a');
      const sw = Math.sin(t * 3) * 0.1 + recoil * 0.3;
      x.save(); x.rotate(sw);
      x.fillStyle = '#d8b2ff'; x.beginPath(); x.moveTo(-r * 0.6, r * 0.5); x.quadraticCurveTo(-r * 0.6, -r * 0.7, 0, -r * 0.7); x.quadraticCurveTo(r * 0.6, -r * 0.7, r * 0.6, r * 0.5); x.closePath(); x.fill();
      x.fillStyle = '#fff'; x.globalAlpha = 0.5; x.beginPath(); x.ellipse(-r * 0.2, -r * 0.2, r * 0.12, r * 0.3, 0.3, 0, 6.28); x.fill(); x.globalAlpha = 1;
      x.fillStyle = '#7a5ab8'; x.beginPath(); x.arc(0, r * 0.62, r * 0.18, 0, 6.28); x.fill();
      x.restore();
      addGlow(0, 0, r * 1.3, '#d9a8ff', 0.25 + recoil * 0.4);
      break;
    }
    case 'well': {
      blob(x, 0, 0, r * 0.95, '#2a1a4a', '#0a0418');
      x.save(); x.rotate(t * 1.6);
      for (let k = 0; k < 3; k++) { x.strokeStyle = `rgba(176,122,255,${0.8 - k * 0.2})`; x.lineWidth = 2; x.beginPath(); for (let a = 0; a < 5.5; a += 0.2) { const rr = r * (0.2 + (a + k * 2.09) % 5.5 * 0.13); x.lineTo(Math.cos(a + k * 2.09) * rr, Math.sin(a + k * 2.09) * rr); } x.stroke(); }
      x.restore();
      x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, r * 0.2, 0, 6.28); x.fill();
      addGlow(0, 0, r * 1.2, '#9a5aff', 0.4);
      break;
    }
    case 'hexmirror': {
      blob(x, 0, 0, r * 0.95, '#4a2a6a', '#150a28');
      x.save(); x.rotate(t * 0.5);
      x.fillStyle = '#e8d0ff'; x.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; x.lineTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); } x.closePath(); x.fill();
      const gm = x.createLinearGradient(-r * 0.7, -r * 0.7, r * 0.7, r * 0.7); gm.addColorStop(0, 'rgba(255,255,255,0.9)'); gm.addColorStop(0.5, 'rgba(208,90,255,0.2)'); gm.addColorStop(1, 'rgba(60,20,90,0.6)');
      x.fillStyle = gm; x.fill();
      x.strokeStyle = '#d05aff'; x.lineWidth = 2; x.stroke(); x.restore();
      addGlow(0, 0, r * 1.2, '#d05aff', 0.3 + flash * 0.4);
      break;
    }
    case 'degausser': {
      blob(x, 0, 0, r * 0.95, '#2a6a64', '#0a2422');
      x.strokeStyle = '#7affea'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, r * 0.62, 0, 6.28); x.stroke();
      x.strokeStyle = '#d8fff8'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, r * 0.32, 0, 6.28); x.stroke();
      for (let i = 0; i < 4; i++) { const a = i * 1.571 + t * 1.2; x.fillStyle = '#7affea'; x.fillRect(Math.cos(a) * r * 0.62 - 2, Math.sin(a) * r * 0.62 - 2, 4, 4); }
      x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, r * 0.12, 0, 6.28); x.fill();
      addGlow(0, 0, r * 1.2, '#7affea', 0.3 + flash * 0.5);
      break;
    }
    case 'teslanet': {
      blob(x, 0, 0, r * 0.9, '#3a5a7a', '#0a1a2a');
      x.strokeStyle = '#7affff'; x.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const a = i * 2.09 + t * 0.4; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); x.stroke(); x.fillStyle = '#d8ffff'; x.beginPath(); x.arc(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, 3, 0, 6.28); x.fill(); }
      x.fillStyle = '#b0e8ff'; x.beginPath(); x.arc(0, 0, r * 0.25, 0, 6.28); x.fill();
      addGlow(0, 0, r * 1.3, '#7affff', 0.3 + flash * 0.5);
      break;
    }
    case 'dummy': {
      blob(x, 0, 0, r * 0.95, '#c8a060', '#6a4a20');
      x.strokeStyle = '#6a4a20'; x.lineWidth = 3; x.beginPath(); x.moveTo(-r * 0.7, 0); x.lineTo(r * 0.7, 0); x.moveTo(0, -r * 0.7); x.lineTo(0, r * 0.7); x.stroke();
      x.fillStyle = '#e04a3a'; x.beginPath(); x.arc(0, 0, r * 0.5, 0, 6.28); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, r * 0.34, 0, 6.28); x.fill(); x.fillStyle = '#e04a3a'; x.beginPath(); x.arc(0, 0, r * 0.18, 0, 6.28); x.fill();
      break;
    }
    case 'slick': {
      blob(x, 0, 0, r * 0.95, '#3a3a3a', '#0a0a0a');
      x.fillStyle = '#111'; x.beginPath(); x.ellipse(0, 0, r * 0.75, r * 0.6, 0.3, 0, 6.28); x.fill();
      x.fillStyle = 'rgba(120,160,255,0.35)'; x.beginPath(); x.ellipse(-r * 0.2, -r * 0.18, r * 0.3, r * 0.14, 0.3, 0, 6.28); x.fill();
      x.fillStyle = '#ff8a2a'; const fl = 1 + Math.sin(t * 9) * 0.2; x.beginPath(); x.moveTo(r * 0.3, r * 0.2); x.quadraticCurveTo(r * 0.1, -r * 0.1, r * 0.3, -r * 0.5 * fl); x.quadraticCurveTo(r * 0.55, -r * 0.1, r * 0.3, r * 0.2); x.fill();
      addGlow(r * 0.3, -r * 0.1, r * 0.6, '#ff8a2a', 0.5);
      break;
    }
    case 'rod': {
      blob(x, 0, 0, r * 0.85, '#6a6a7a', '#22222c');
      metal(-2, -r * 1.1, 4, r * 1.6, '#c8c8d8');
      poly(x, [0, -r * 1.35, -4, -r * 1.0, 4, -r * 1.0], '#ffe96b');
      x.strokeStyle = '#ffe96b'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, r * 0.55, 0, 6.28); x.stroke();
      addGlow(0, -r * 1.2, r * 0.8, '#ffe96b', 0.35 + Math.max(0, Math.sin(t * 5)) * 0.3);
      break;
    }
    case 'vault': {
      blob(x, 0, 0, r * 0.95, '#7a7a68', '#2a2a22');
      x.fillStyle = '#9a9a88'; x.fillRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2);
      x.strokeStyle = '#ffd23a'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, r * 0.38, 0, 6.28); x.stroke();
      x.save(); x.rotate(t * 0.5); x.fillStyle = '#ffd23a'; for (let i = 0; i < 4; i++) { x.rotate(1.571); x.fillRect(-1.5, -r * 0.34, 3, r * 0.34); } x.restore();
      x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(0, 0, 3.5, 0, 6.28); x.fill();
      break;
    }
    case 'chime': {
      blob(x, 0, 0, r * 0.85, '#5a7a8a', '#1a2a34');
      x.strokeStyle = '#d8f4ff'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, r * 0.75, Math.PI * 1.1, Math.PI * 1.9); x.stroke();
      for (let i = -2; i <= 2; i++) { const sw = Math.sin(t * 3 + i) * 0.12 + recoil * 0.25 * (i % 2 ? 1 : -1), L = r * (0.75 - Math.abs(i) * 0.1);
        x.save(); x.translate(i * r * 0.26, -r * 0.55); x.rotate(sw); x.fillStyle = '#e8fbff'; x.fillRect(-1.6, 0, 3.2, L); x.restore(); }
      addGlow(0, 0, r * 1.2, '#bff8ff', 0.2 + flash * 0.5);
      break;
    }
    case 'tether': {
      blob(x, 0, 0, r * 0.8, '#5a6a8a', '#1a2234');
      x.strokeStyle = '#9fd0ff'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(-r * 0.6, r * 0.2); x.quadraticCurveTo(0, -r * 0.5 + Math.sin(t * 3) * 3, r * 0.6, r * 0.2); x.stroke();
      x.fillStyle = '#e8f4ff'; for (const k of [-1, 1]) { x.beginPath(); x.arc(k * r * 0.6, r * 0.2, 3.2, 0, 6.28); x.fill(); }
      addGlow(0, 0, r * 1.1, '#9fd0ff', 0.15 + flash * 0.5);
      break;
    }
    case 'skycrane': {
      blob(x, 0, 0, r * 0.82, '#5a6a7a', '#1a222c');
      const sw = Math.sin(t * 1.6) * 2;
      x.strokeStyle = '#ffd27a'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(-r * 0.7, -r * 0.1); x.lineTo(r * 0.7, -r * 0.1); x.stroke();
      x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, -r * 0.1); x.lineTo(sw, r * 0.5); x.stroke();
      x.fillStyle = '#ffe9b0'; x.beginPath(); x.arc(sw, r * 0.55, 3.4, 0, 6.28); x.fill();
      x.strokeStyle = '#ffe9b0'; x.lineWidth = 2; x.beginPath(); x.arc(sw, r * 0.55, 6, 0.3, Math.PI - 0.3); x.stroke();
      for (const k of [-1, 1]) { x.save(); x.translate(k * r * 0.7, -r * 0.1); x.rotate(t * 14 * k); x.fillStyle = '#d8e8f4'; x.fillRect(-r * 0.32, -1.2, r * 0.64, 2.4); x.restore(); }
      addGlow(0, 0, r * 1.15, '#ffd27a', 0.15 + flash * 0.5);
      break;
    }
    case 'relay': {
      blob(x, 0, 0, r * 0.82, '#4a5a7a', '#141c2c');
      x.strokeStyle = '#8fe8ff'; x.lineWidth = 2.2; x.beginPath(); x.arc(0, 0, r * 0.52, 0, 6.28); x.stroke();
      x.save(); x.rotate(t * 2.2); x.fillStyle = '#e8fbff'; x.fillRect(-1.3, -r * 0.48, 2.6, r * 0.5); x.restore();
      x.save(); x.rotate(t * 0.4); x.fillRect(-1.1, -r * 0.3, 2.2, r * 0.32); x.restore();
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; x.fillStyle = '#8fe8ff'; x.fillRect(Math.cos(a) * r * 0.66 - 1.5, Math.sin(a) * r * 0.66 - 1.5, 3, 3); }
      addGlow(0, 0, r * 1.15, '#8fe8ff', 0.15 + flash * 0.45);
      break;
    }
    case 'lifeline': {
      blob(x, 0, 0, r * 0.82, '#6a4a5a', '#2a1a22');
      const pulse = 1 + Math.sin(t * 4) * 0.08;
      x.save(); x.scale(pulse, pulse); x.fillStyle = '#ff7a9a'; x.beginPath();
      x.moveTo(0, r * 0.45); x.bezierCurveTo(-r * 0.75, -r * 0.05, -r * 0.4, -r * 0.6, 0, -r * 0.2); x.bezierCurveTo(r * 0.4, -r * 0.6, r * 0.75, -r * 0.05, 0, r * 0.45); x.fill(); x.restore();
      x.strokeStyle = 'rgba(255,230,238,0.8)'; x.lineWidth = 1; for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(-r * 0.6, i * r * 0.28); x.lineTo(r * 0.6, i * r * 0.28); x.stroke(); }
      addGlow(0, 0, r * 1.15, '#ff7a9a', 0.15 + flash * 0.45);
      break;
    }
    case 'decoy': {
      blob(x, 0, 0, r * 0.8, '#7a4a3a', '#2a1810');
      x.strokeStyle = '#ffe0c0'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(-r * 0.35, r * 0.55); x.lineTo(-r * 0.35, -r * 0.6); x.stroke();
      const w = Math.sin(t * 3) * 3;
      x.fillStyle = '#ff8a5a'; x.beginPath(); x.moveTo(-r * 0.35, -r * 0.6); x.quadraticCurveTo(r * 0.1, -r * 0.7 + w, r * 0.6, -r * 0.4 + w); x.quadraticCurveTo(r * 0.1, -r * 0.2 + w, -r * 0.35, -r * 0.15); x.closePath(); x.fill();
      x.fillStyle = '#fff2d8'; x.beginPath(); x.arc(r * 0.1, -r * 0.4 + w * 0.6, 3, 0, 6.28); x.fill();
      addGlow(0, 0, r * 1.1, '#ff8a5a', 0.14 + flash * 0.45);
      break;
    }
    case 'forecaster': {
      blob(x, 0, 0, r * 0.82, '#4a4a7a', '#14142c');
      x.fillStyle = 'rgba(200,168,255,0.55)'; x.beginPath(); x.arc(0, -r * 0.08, r * 0.5, 0, 6.28); x.fill();
      x.strokeStyle = '#e8d8ff'; x.lineWidth = 1.6; x.stroke();
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, -r * 0.08, r * 0.28, r * 0.14, 0, 0, 6.28); x.fill();
      x.fillStyle = '#5a3a9a'; x.beginPath(); x.arc(Math.sin(t * 1.3) * r * 0.1, -r * 0.08, r * 0.09, 0, 6.28); x.fill();
      x.fillStyle = '#6a5a9a'; x.fillRect(-r * 0.35, r * 0.4, r * 0.7, r * 0.14);
      addGlow(0, 0, r * 1.15, '#c8a8ff', 0.15 + flash * 0.45);
      break;
    }
    case 'yard': {
      blob(x, 0, 0, r * 0.82, '#6a5a3a', '#241c10');
      x.fillStyle = '#8a7a5a'; x.fillRect(-r * 0.55, -r * 0.1, r * 0.5, r * 0.45); x.fillRect(r * 0.05, -r * 0.35, r * 0.5, r * 0.7);
      x.strokeStyle = '#ffcf70'; x.lineWidth = 1.4; x.strokeRect(-r * 0.55, -r * 0.1, r * 0.5, r * 0.45); x.strokeRect(r * 0.05, -r * 0.35, r * 0.5, r * 0.7);
      x.save(); x.translate(0, -r * 0.5); x.rotate(t * 0.8); x.fillStyle = '#ffcf70';
      for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.fillRect(-1.2, -r * 0.2, 2.4, r * 0.12); }
      x.beginPath(); x.arc(0, 0, r * 0.13, 0, 6.28); x.fill(); x.restore();
      addGlow(0, 0, r * 1.1, '#ffcf70', 0.14 + flash * 0.45);
      break;
    }
    case 'prismrot': {
      blob(x, 0, 0, r * 0.8, '#3a3a6a', '#12122a');
      x.save(); x.rotate(t * 0.6); poly(x, [0, -r * 0.6, r * 0.55, r * 0.4, -r * 0.55, r * 0.4], '#f0d8ff');
      x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 1.5; x.stroke(); x.restore();
      x.fillStyle = '#ff6a9a'; x.fillRect(r * 0.5, -3, r * 0.4, 2); x.fillStyle = '#ffe96b'; x.fillRect(r * 0.5, -0.5, r * 0.4, 2); x.fillStyle = '#6affc8'; x.fillRect(r * 0.5, 2, r * 0.4, 2);
      addGlow(0, 0, r * 1.1, '#e8a8ff', 0.15 + flash * 0.4);
      break;
    }
    case 'cloudnet': {
      blob(x, 0, 0, r * 0.8, '#6a7a90', '#1a2230');
      x.fillStyle = '#f4faff'; for (const [a, b, c] of [[-0.35, 0.05, 0.35], [0, -0.2, 0.42], [0.35, 0.05, 0.33]]) { x.beginPath(); x.arc(a * r, b * r, c * r, 0, 6.28); x.fill(); }
      addGlow(0, 0, r * 1.1, '#dff0ff', 0.12 + flash * 0.5);
      break;
    }
    case 'pylon': {
      blob(x, 0, 0, r * 0.8, '#3a5a90', '#10203a');
      x.fillStyle = '#9fe8ff'; poly(x, [0, -r * 0.7, r * 0.4, -r * 0.1, 0, r * 0.6, -r * 0.4, -r * 0.1], '#9fe8ff');
      x.strokeStyle = 'rgba(255,255,255,0.6)'; x.lineWidth = 1.4; x.beginPath(); x.arc(0, 0, r * (0.95 + Math.sin(t * 2) * 0.04), 0, 6.28); x.stroke();
      addGlow(0, 0, r * 1.2, '#7ad0ff', 0.15 + flash * 0.4);
      break;
    }
    case 'quake': {
      blob(x, 0, 0, r * 0.85, '#7a5a3a', '#2a1c10');
      x.strokeStyle = '#ffcf8a'; x.lineWidth = 2.2;
      for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(0, 0, r * (0.3 + i * 0.22 + recoil * 0.12), 0, 6.28); x.globalAlpha = 0.9 - i * 0.25; x.stroke(); }
      x.globalAlpha = 1; x.fillStyle = '#4a3418'; x.beginPath(); x.arc(0, 0, r * 0.18, 0, 6.28); x.fill();
      addGlow(0, 0, r * 1.1, '#ffb060', 0.12 + flash * 0.5);
      break;
    }
    case 'mist': {
      blob(x, 0, 0, r * 0.8, '#3a7a5a', '#10301f');
      x.fillStyle = 'rgba(200,255,216,0.8)'; for (let i = 0; i < 5; i++) { const a = t * 0.8 + i * 1.256; x.beginPath(); x.arc(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, r * 0.2, 0, 6.28); x.fill(); }
      x.fillStyle = '#ffffff'; x.fillRect(-1.6, -r * 0.3, 3.2, r * 0.6); x.fillRect(-r * 0.3, -1.6, r * 0.6, 3.2);
      addGlow(0, 0, r * 1.1, '#9affc0', 0.12 + flash * 0.5);
      break;
    }
    case 'lens': {
      blob(x, 0, 0, r * 0.8, '#6a6a40', '#222210');
      x.fillStyle = '#fff8c8'; x.beginPath(); x.ellipse(0, 0, r * 0.6, r * 0.38, 0, 0, 6.28); x.fill();
      x.fillStyle = '#3a3a10'; x.beginPath(); x.arc(Math.sin(t) * r * 0.1, 0, r * 0.22, 0, 6.28); x.fill();
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(-r * 0.08, -r * 0.08, r * 0.07, 0, 6.28); x.fill();
      addGlow(0, 0, r * 1.2, '#ffe96b', 0.15 + flash * 0.4);
      break;
    }
    case 'repel': {
      blob(x, 0, 0, r * 0.85, '#3a5a8a', '#101e34');
      x.strokeStyle = '#8affff'; x.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) { const k = ((t * 0.9 + i / 3) % 1); x.globalAlpha = 1 - k; x.beginPath(); x.arc(0, 0, r * (0.2 + k * 0.75), 0, 6.28); x.stroke(); }
      x.globalAlpha = 1; x.fillStyle = '#e8ffff'; x.beginPath(); x.arc(0, 0, r * 0.18, 0, 6.28); x.fill();
      addGlow(0, 0, r * 1.2, '#6ad8ff', 0.12 + flash * 0.6);
      break;
    }
    case 'paint': {
      blob(x, 0, 0, r * 0.8, '#8a4a5a', '#341820');
      x.strokeStyle = '#ffb0c8'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, r * 0.5, 0, 6.28); x.stroke();
      x.beginPath(); x.moveTo(-r * 0.75, 0); x.lineTo(-r * 0.3, 0); x.moveTo(r * 0.3, 0); x.lineTo(r * 0.75, 0); x.moveTo(0, -r * 0.75); x.lineTo(0, -r * 0.3); x.moveTo(0, r * 0.3); x.lineTo(0, r * 0.75); x.stroke();
      x.fillStyle = '#ff6a9a'; x.beginPath(); x.arc(0, 0, r * 0.14, 0, 6.28); x.fill();
      addGlow(0, 0, r * 1.1, '#ff6a9a', 0.12 + flash * 0.5);
      break;
    }
    case 'scatter': {
      blob(x, 0, 0, r * 0.82, '#6a4a3a', '#2a1a12');
      x.fillStyle = '#3a2a22'; for (const k of [-1, 1]) { x.beginPath(); x.moveTo(k * r * 0.12, -r * 0.2 - recoil * 3); x.lineTo(k * r * 0.5, -r * 1.1 - recoil * 3); x.lineTo(k * r * 0.22, -r * 1.12 - recoil * 3); x.lineTo(k * r * 0.02, -r * 0.2 - recoil * 3); x.closePath(); x.fill(); }
      x.fillStyle = '#ffd070'; x.fillRect(-r * 0.5, -r * 0.62, r, 2.4);
      x.strokeStyle = '#ffd070'; x.lineWidth = 1.6; x.beginPath(); x.arc(0, r * 0.12, r * 0.38, 0, 6.28); x.stroke();
      addGlow(0, -r * 1.1, r * 0.55, '#ffe090', 0.2 + flash * 0.6);
      break;
    }
    case 'keg': {
      x.fillStyle = '#7a4a2a'; x.beginPath(); x.ellipse(0, 0, r * 0.7, r * 0.82, 0, 0, 6.28); x.fill();
      x.strokeStyle = '#3a2010'; x.lineWidth = 2.4; for (const k of [-0.4, 0.4]) { x.beginPath(); x.ellipse(0, k * r, r * 0.68, r * 0.14, 0, 0, 6.28); x.stroke(); }
      x.strokeStyle = '#d8b070'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, -r * 0.8); x.quadraticCurveTo(r * 0.3, -r * 1.05, r * 0.45, -r * 0.9); x.stroke();
      x.fillStyle = Math.sin(t * 14) > 0 ? '#ffe96b' : '#ff8a2a'; x.beginPath(); x.arc(r * 0.45, -r * 0.92, 2.6, 0, 6.28); x.fill();
      addGlow(r * 0.45, -r * 0.92, r * 0.5, '#ff8a2a', 0.35 + flash * 0.5);
      break;
    }
    case 'breaker': {
      blob(x, 0, 0, r * 0.88, '#5a4a4a', '#201818');
      x.fillStyle = '#2a2020'; x.fillRect(-r * 0.2, -r * 1.05 - recoil * 3, r * 0.4, r * 0.9);
      x.fillStyle = '#ffb090'; x.fillRect(-r * 0.2, -r * 1.05 - recoil * 3, r * 0.4, 3);
      x.strokeStyle = '#ffb090'; x.lineWidth = 2; x.beginPath(); x.arc(0, r * 0.1, r * 0.45, 0, 6.28); x.stroke();
      x.fillStyle = '#ff7a4a'; x.beginPath(); x.arc(0, r * 0.1, r * 0.18, 0, 6.28); x.fill();
      addGlow(0, 0, r * 1.2, '#ff7a4a', 0.12 + flash * 0.6);
      break;
    }
    default: hub(r);
  }
}

export const NO_ROTATE = new Set(['skycrane', 'relay', 'lifeline', 'decoy', 'forecaster', 'yard', 'prismrot', 'drum', 'obelisk', 'coil', 'void', 'spikefactory', 'tack', 'saw', 'vane', 'goldmine', 'forge', 'chrono', 'minelayer', 'spire', 'hangar', 'hive', 'bell', 'well', 'hexmirror', 'degausser', 'teslanet', 'dummy', 'slick', 'rod', 'vault', 'chime', 'tether', 'prism', 'cloudnet', 'pylon', 'quake', 'mist', 'lens', 'repel', 'paint', 'keg', 'breaker']);

const iconCache = new Map<string, string>();
export function towerIcon(def: TowerDef, px = 72): string {
  const key = def.id + px;
  const c = iconCache.get(key);
  if (c) return c;
  const [cv, x] = mk(px, px);
  const k = px / 60;
  x.scale(k, k); x.translate(30, 31);
  const size = (def.base.size ?? 22) / 1.2;   // icons keep their original framing
  drawTowerBase(x, def, size, 0.5, [0, 0, 0]);
  x.save(); if (!NO_ROTATE.has(def.look.head)) x.rotate(-Math.PI / 4);
  drawTowerHead(x, def, size, 0.5, 0, [0, 0, 0], def.base.count ?? 1, 0);
  x.restore();
  // the cast shadow overshoots the icon canvas: feather it into a round fade instead of a hard square edge
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalCompositeOperation = 'destination-in';
  const mg = x.createRadialGradient(px / 2, px / 2, px * 0.36, px / 2, px / 2, px * 0.5);
  mg.addColorStop(0, 'rgba(0,0,0,1)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = mg; x.fillRect(0, 0, px, px);
  x.globalCompositeOperation = 'source-over';
  const url = cv.toDataURL();
  iconCache.set(key, url);
  return url;
}

const balloonIconCache = new Map<string, string>();
export function balloonIcon(id: string, px = 56): string {
  const key = id + px;
  const c = balloonIconCache.get(key);
  if (c) return c;
  const d = BALLOONS[id];
  const [cv, x] = mk(px, px);
  if (d.blimp) {
    const k = px / (d.size * 3);
    x.scale(k, k);
    drawBlimp(x, d, d.size * 1.45, d.size * 1.4, 0, 1, 0, false, false);
  } else {
    const spr = balloonSprite(d, false, false, false);
    const s = Math.min(px / (spr.width / SPR_K), 1.4) * (spr.width / SPR_K) * 0.95;
    x.drawImage(spr, (px - s) / 2, (px - s) / 2, s, s);
  }
  const url = cv.toDataURL();
  balloonIconCache.set(key, url);
  return url;
}

export function categoryColor(cat: string) { return CATEGORIES.find((c) => c.id === cat)?.color ?? '#fff'; }
