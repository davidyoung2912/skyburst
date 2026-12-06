/** Little meadow life for the title screen: animals wander and hop along the hills, butterflies flutter about. Purely decorative. */
type C = CanvasRenderingContext2D;
const R = Math.random;
const rnd = (a: number, b: number) => a + R() * (b - a);
// emoji, how it moves, size, speed, which way the emoji art faces (1 = right, -1 = left)
interface Kind { e: string; mv: 'hop' | 'walk' | 'crawl'; s: number; v: number; face: 1 | -1; w: number; }
const KINDS: Kind[] = [
  { e: '🐇', mv: 'hop', s: 30, v: 46, face: 1, w: 5 },
  { e: '🐸', mv: 'hop', s: 22, v: 34, face: 1, w: 3 },
  { e: '🐿️', mv: 'hop', s: 26, v: 52, face: 1, w: 3 },
  { e: '🦔', mv: 'walk', s: 24, v: 22, face: -1, w: 4 },
  { e: '🐥', mv: 'walk', s: 18, v: 28, face: -1, w: 4 },
  { e: '🦆', mv: 'walk', s: 26, v: 26, face: -1, w: 3 },
  { e: '🐢', mv: 'crawl', s: 24, v: 9, face: 1, w: 3 },
  { e: '🐌', mv: 'crawl', s: 18, v: 5, face: 1, w: 3 },
  { e: '🐞', mv: 'crawl', s: 14, v: 12, face: -1, w: 3 },
  { e: '🦊', mv: 'walk', s: 30, v: 40, face: -1, w: 1 },
];
const PICK = KINDS.flatMap((k) => Array(k.w).fill(k) as Kind[]);
interface An { k: Kind; x: number; dir: number; state: 'go' | 'rest'; t: number; hop: number; lane: number; ph: number; sc: number }
interface Bf { x: number; y: number; a: number; v: number; ph: number; col: string; col2: string; turn: number; rest: number; sc: number }
const BF_COL: [string, string][] = [['#ff9ad0', '#ffe0f0'], ['#ffd23a', '#fff3b0'], ['#7ad0ff', '#d6f0ff'], ['#c79aff', '#eadbff'], ['#ff9a3a', '#ffe0b8'], ['#8aff9a', '#e0ffe6']];

/** Heights of the two grassy ridges the title screen paints (kept in step with the hills drawn in Title.tsx). */
const ridge = (lane: number, px: number, H: number) => lane === 0
  ? H - H * 0.05 - Math.sin(px * 0.006 + 4) * 14 - Math.sin(px * 0.017 + 8) * 5.6
  : H - H * 0.13 - Math.sin(px * 0.006 + 2.4) * 22 - Math.sin(px * 0.017 + 4.8) * 8.8;

/** Animals are drawn this many times bigger than their base size. */
const BIG = 1.9;

export class Critters {
  private H = 0;
  private an: An[] = [];
  private bf: Bf[] = [];
  private W = 0;
  constructor(private nAnimals = 6, private nButterflies = 6) {}
  private spawn(W: number, fromEdge: boolean): An {
    const k = PICK[Math.floor(R() * PICK.length)], lane = R() < 0.35 ? 1 : 0;
    const dir = R() < 0.5 ? 1 : -1;
    return { k, x: fromEdge ? (dir > 0 ? -30 : W + 30) : rnd(30, W - 30), dir, state: R() < 0.4 ? 'rest' : 'go', t: rnd(1, 5), hop: 0, lane, ph: R() * 6, sc: lane ? 0.72 : 1 };
  }
  update(dt: number, W: number, H: number) {
    this.W = W; this.H = H;
    if (!this.an.length) for (let i = 0; i < this.nAnimals; i++) this.an.push(this.spawn(W, false));
    if (!this.bf.length) for (let i = 0; i < this.nButterflies; i++) { const c = BF_COL[i % BF_COL.length]; this.bf.push({ x: rnd(0, W), y: rnd(H * 0.5, H * 0.85), a: R() * 6.28, v: rnd(26, 52), ph: R() * 6, col: c[0], col2: c[1], turn: 0, rest: 0, sc: rnd(0.8, 1.3) }); }
    for (let i = 0; i < this.an.length; i++) {
      const a = this.an[i];
      a.t -= dt; a.ph += dt;
      if (a.t <= 0) {
        if (a.state === 'go') { a.state = 'rest'; a.t = rnd(1.2, 4); } else { a.state = 'go'; a.t = rnd(3, 8); if (R() < 0.3) a.dir *= -1; }
      }
      if (a.state === 'go') {
        const sp = a.k.v * a.sc;
        if (a.k.mv === 'hop') { a.hop += dt * (a.k.e === '🐸' ? 2.4 : 3); if (a.hop >= 1) a.hop -= 1; a.x += a.dir * sp * (Math.sin(a.hop * Math.PI) > 0.05 ? 1.6 : 0.2) * dt; }
        else a.x += a.dir * sp * dt;
      }
      if (a.x < -50 || a.x > W + 50) { if (a.x < -50 && a.dir < 0 || a.x > W + 50 && a.dir > 0) this.an[i] = this.spawn(W, true); }
      if (a.x < 10 && a.dir < 0 && a.state === 'go' && R() < 0.02) a.dir = 1;
    }
    for (const b of this.bf) {
      b.ph += dt;
      if (b.rest > 0) { b.rest -= dt; continue; }
      b.turn += (R() - 0.5) * 14 * dt; b.turn *= 1 - 1.4 * dt;
      b.a += b.turn * dt;
      b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt * 0.8 + Math.sin(b.ph * 5) * 12 * dt;
      if (b.x < -20) b.x = W + 20; else if (b.x > W + 20) b.x = -20;
      const lo = H * 0.42, hi = H * 0.88;
      if (b.y < lo) b.a = Math.abs(Math.sin(b.a)) * 0.9 + 0.2; else if (b.y > hi) b.a = -Math.abs(Math.sin(b.a)) * 0.9 - 0.2;
      if (R() < 0.0015) b.rest = rnd(0.6, 1.8);
    }
  }
  /** Pops the animal under a tap (if any): it is replaced by a fresh one from the screen edge and its spot is returned. */
  hit(px: number, py: number): { x: number; y: number; sz: number } | null {
    for (let i = this.an.length - 1; i >= 0; i--) {
      const a = this.an[i], sz = a.k.s * a.sc * BIG, cy = ridge(a.lane, a.x, this.H) + 3 - sz * 0.4;
      if (Math.hypot(px - a.x, py - cy) < sz * 0.65) { this.an[i] = this.spawn(this.W, true); return { x: a.x, y: cy, sz }; }
    }
    return null;
  }
  draw(x: C, t: number, H: number, ground: number, air: number) {
    if (ground > 0.02) {
      x.save(); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.globalAlpha = ground;
      for (const lane of [1, 0]) for (const a of this.an) {
        if (a.lane !== lane) continue;
        const sz = a.k.s * a.sc * BIG, gy = ridge(lane, a.x, H) + 3, hopK = a.k.mv === 'hop' && a.state === 'go' ? Math.sin(a.hop * Math.PI) : 0;
        const bob = a.k.mv === 'walk' && a.state === 'go' ? Math.abs(Math.sin(a.ph * 9)) * 2.4 : 0;
        const slope = Math.atan2(ridge(lane, a.x + 6, H) - ridge(lane, a.x - 6, H), 12);
        x.save(); x.translate(a.x, gy - hopK * sz * 0.9 - bob);
        x.rotate(slope * 0.8 + (hopK ? -a.dir * 0.25 * (hopK - 0.5) : 0));
        x.scale(a.dir * a.k.face > 0 ? 1 : -1, 1);
        x.fillStyle = 'rgba(0,0,0,0.18)'; x.beginPath(); x.ellipse(0, 3 + hopK * sz * 0.9, sz * 0.4 * (1 - hopK * 0.3), sz * 0.08, 0, 0, 6.283); x.fill();
        x.font = `${sz}px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif`;
        x.fillText(a.k.e, 0, 0);
        x.restore();
      }
      x.restore();
    }
    if (air > 0.02) {
      x.save();
      for (const b of this.bf) {
        const flap = b.rest > 0 ? 0.25 + 0.1 * Math.sin(b.ph * 3) : Math.abs(Math.sin(b.ph * 13)), s = 5.5 * b.sc, ang = Math.cos(b.a) < 0 ? Math.PI - 0.0 : 0;
        x.globalAlpha = air * 0.95; x.translate(0, 0);
        x.save(); x.translate(b.x, b.y); x.rotate(b.rest > 0 ? 0 : Math.sin(b.a) * 0.4 * (Math.cos(b.a) < 0 ? -1 : 1) + ang * 0);
        const w = 0.25 + flap * 0.95;
        for (const sg of [-1, 1]) {
          x.save(); x.scale(sg * w, 1);
          x.fillStyle = b.col; x.beginPath(); x.ellipse(s * 0.9, -s * 0.5, s * 1.1, s * 1.4, -0.5, 0, 6.283); x.fill();
          x.fillStyle = b.col2; x.beginPath(); x.ellipse(s * 0.7, s * 0.9, s * 0.7, s * 0.9, 0.5, 0, 6.283); x.fill();
          x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(s * 1.1, -s * 0.7, s * 0.3, 0, 6.283); x.fill();
          x.restore();
        }
        x.fillStyle = '#3a2a40'; x.beginPath(); x.ellipse(0, 0, s * 0.22, s * 1.25, 0, 0, 6.283); x.fill();
        x.strokeStyle = '#3a2a40'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(0, -s); x.lineTo(-s * 0.45, -s * 1.7); x.moveTo(0, -s); x.lineTo(s * 0.45, -s * 1.7); x.stroke();
        x.restore();
      }
      x.restore();
    }
  }
}
