// Passive "the world is alive" layer for every map: critters, drifting light and cloud shadow, wind, and subtle motion along the track.
// Purely cosmetic, drawn behind/above the action at low contrast so it never competes with balloons.
import type { Game } from './engine';
import { H, PATH_W, THEMES, W, distToPaths, pathPos } from './maps';
import { glow, soft } from './sprites';

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

type Kind = 'bird' | 'flutter' | 'hop' | 'tumble' | 'ripple' | 'wisp' | 'shoot' | 'drift' | 'fish' | 'devil' | 'walk';
interface Crit {
  kind: Kind; sub: string; x: number; y: number; vx: number; vy: number; ang: number; t: number; life: number; alt: number; size: number; ph: number; c: string;
  st: number; tx: number; ty: number; sx: number; sy: number; h: number; n: number; age: number;
}
interface Mote { x: number; y: number; vx: number; vy: number; life: number; max: number; s: number; c: string; k: 'soft' | 'dust' | 'star' | 'bit' | 'puff' }
interface Spot { x: number; y: number; ph: number; per: number; c: string }
interface Cloud { x: number; y: number; s: number; vx: number; vy: number; a: number; parts: [number, number, number][] }
interface PathInfo { p2: Path2D; len: number; pts: Float32Array }

const BIRD: Record<number, string> = { 0: 'songbird', 1: 'crow', 2: 'vulture', 3: 'owl', 4: 'bat', 5: 'gull', 6: 'bat', 7: 'bat', 8: 'drone' };
const HOPPER: Record<number, string> = { 0: 'rabbit', 1: 'rabbit', 2: 'lizard', 3: 'hare', 4: 'frog', 5: 'crab' };
const HOP_N: Record<number, number> = { 0: 1, 1: 1, 2: 2, 3: 2, 4: 3, 5: 3 };
const FLUT: Record<number, string[]> = { 0: ['butterfly', 'butterfly', 'bee'], 1: ['firefly'], 4: ['moth', 'firefly', 'dragonfly'], 6: ['firefly'], 9: ['firefly'], 5: ['butterfly'] };
const DRIFT: Record<number, string> = { 0: 'petal', 1: 'leaf', 4: 'spore', 6: 'shard', 7: 'ash', 9: 'rune', 3: 'flake' };
const WALK: Record<number, string> = { 0: 'ant', 1: 'beetle', 2: 'scarab', 4: 'beetle' };
const SPARK: Record<number, string> = { 0: '255,255,255', 1: '255,176,112', 2: '255,240,192', 3: '216,240,255', 4: '200,255,154', 5: '190,255,255', 6: '255,154,240', 7: '255,176,58', 8: '42,255,255', 9: '224,216,255' };
const TWINKLE: Record<number, string> = { 2: '#fff2b0', 3: '#ffffff', 5: '#fffbe0', 6: '#ff9af0', 7: '#ffcf70', 8: '#7affff', 9: '#cfd0ff' };

export class MapLife {
  private key = '';
  private paths: PathInfo[] = [];
  private crit: Crit[] = [];
  private motes: Mote[] = [];
  private spots: Spot[] = [];
  private clouds: Cloud[] = [];
  private t = 0;
  private nDrift = 2; private nFish = 5; private nDevil = 14; private nWalk = 1;
  private nBird = 5; private nShoot = 9; private nTumble = 6; private nRipple = 0; private nMote = 0;
  private tmp = new Float32Array(3);

  private sync(g: Game) {
    const key = g.map.idx + ':' + g.map.paths.length;
    if (key === this.key) return;
    this.key = key; this.crit = []; this.motes = [];
    this.nBird = rnd(3, 7); this.nShoot = rnd(5, 10); this.nTumble = rnd(3, 7);
    this.paths = g.map.paths.filter((p) => p.mode !== 'shortcut').map((p) => {
      const p2 = new Path2D(); const pts = p.pts;
      p2.moveTo(pts[0], pts[1]);
      for (let i = 4; i < pts.length; i += 4) p2.lineTo(pts[i], pts[i + 1]);
      p2.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
      return { p2, len: (pts.length / 2 - 1) * 2, pts };
    });
    const th = g.map.theme;
    // twinkle spots (seeded per map so they stay put)
    this.spots = [];
    const col = TWINKLE[th];
    if (col) {
      let s = (g.map.idx + 1) * 7919;
      const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 34; i++) this.spots.push({ x: r() * W, y: r() * H, ph: r(), per: 2.4 + r() * 4, c: col });
    }
    // cloud shadows / drifting light pools
    this.clouds = [];
    const n = th >= 6 ? 4 : 5;
    for (let i = 0; i < n; i++) {
      const s = rnd(110, 210);
      this.clouds.push({ x: rnd(-200, W), y: rnd(0, H), s, vx: rnd(9, 20), vy: rnd(-2, 5), a: rnd(0.07, 0.12),
        parts: [[0, 0, 1], [s * 0.55, s * 0.12, 0.7], [-s * 0.5, s * 0.1, 0.75], [s * 0.15, -s * 0.2, 0.6]] });
    }
  }

  // ───────── simulation ─────────
  update(g: Game, dt: number) {
    this.sync(g);
    dt = Math.min(dt, 0.05);
    this.t += dt;
    const th = g.map.theme;
    // flyers
    this.nBird -= dt;
    if (this.nBird <= 0 && this.crit.filter((c) => c.kind === 'bird').length < 3 && BIRD[th]) {
      this.nBird = rnd(9, 18);
      const sub = BIRD[th];
      const flock = (sub === 'songbird' || sub === 'gull') ? 2 + Math.floor(Math.random() * 2) : 1;
      const side = Math.floor(Math.random() * 4);
      const x0 = side === 0 ? -30 : side === 1 ? W + 30 : rnd(0, W), y0 = side === 2 ? -30 : side === 3 ? H + 30 : rnd(0, H);
      const tx = rnd(W * 0.25, W * 0.75), ty = rnd(H * 0.25, H * 0.75);
      const a = Math.atan2(ty - y0, tx - x0), sp = sub === 'vulture' ? rnd(40, 55) : sub === 'bat' ? rnd(55, 75) : sub === 'drone' ? rnd(45, 60) : rnd(75, 105);
      for (let i = 0; i < flock; i++) {
        const c = this.make('bird', sub, x0 - Math.cos(a) * i * 22 + rnd(-8, 8), y0 - Math.sin(a) * i * 22 + rnd(-10, 10));
        c.ang = a; c.vx = Math.cos(a) * sp; c.vy = Math.sin(a) * sp; c.life = 60; c.alt = sub === 'drone' ? 20 : 28 + Math.random() * 8; c.ph = Math.random() * 6; c.size = sub === 'vulture' ? 1.35 : sub === 'owl' ? 1.1 : 1;
        c.c = sub === 'gull' ? '#f6f6f2' : sub === 'owl' ? '#f4f6fa' : sub === 'vulture' ? '#4a3a30' : sub === 'crow' ? '#1c1e26' : sub === 'bat' ? (th === 7 ? '#3a1612' : '#2a1d3a') : sub === 'drone' ? '#232638' : '#33384a';
      }
    }
    // butterflies, bees, fireflies, dragonflies
    if (FLUT[th]) {
      const want = th === 0 ? 5 : th === 5 ? 2 : 4;
      if (this.crit.filter((c) => c.kind === 'flutter').length < want && Math.random() < dt * 0.6) {
        const sub = pick(FLUT[th]);
        const c = this.make('flutter', sub, rnd(0, W), rnd(0, H));
        c.ang = rnd(0, TAU); c.life = rnd(24, 40); c.alt = sub === 'firefly' ? 14 : 9;
        c.c = sub === 'butterfly' ? pick(['#ff9ad0', '#ffd23a', '#9fd0ff', '#ffffff', '#ff8a3a']) : sub === 'bee' ? '#ffc81a' : sub === 'moth' ? pick(['#e8e4c0', '#c8d8b0'])
          : sub === 'dragonfly' ? pick(['#3ad8ff', '#7affc8']) : th === 6 ? pick(['#ff9af0', '#9ac8ff']) : th === 9 ? pick(['#ffe27a', '#c8b8ff']) : th === 1 ? '#ffd860' : '#d8ff6a';
      }
    }
    // drifting petals / leaves / ash / spores
    if (DRIFT[th]) {
      this.nDrift -= dt;
      if (this.nDrift <= 0 && this.crit.filter((c) => c.kind === 'drift').length < 7) {
        this.nDrift = rnd(1.6, 4.2);
        const sub = DRIFT[th], up = sub === 'spore' || sub === 'ash' || sub === 'rune';
        const c = this.make('drift', sub, rnd(-40, W), up ? H + 10 : rnd(-30, H * 0.5)); c.life = rnd(14, 24);
        c.vx = rnd(10, 26); c.vy = up ? rnd(-18, -8) : rnd(8, 18); c.ang = rnd(0, TAU); c.size = rnd(0.8, 1.2);
        c.c = sub === 'petal' ? pick(['#ffb0d0', '#ffffff', '#ffe08a']) : sub === 'leaf' ? pick(['#e8873a', '#c8552a', '#e8c04a']) : sub === 'spore' ? '#d8ffb0' : sub === 'ash' ? '#3a3030'
          : sub === 'shard' ? pick(['#ff9af0', '#9ac8ff', '#ffffff']) : sub === 'flake' ? '#ffffff' : pick(['#ffe27a', '#b8a8ff']);
      }
    }
    // fish leaping from ponds, lakes and the sea
    if (g.map.water.length && (th === 0 || th === 4 || th === 5)) {
      this.nFish -= dt;
      if (this.nFish <= 0) {
        this.nFish = rnd(7, 14);
        const w = pick(g.map.water), u = rnd(-0.5, 0.5), v = rnd(-0.5, 0.5), cs = Math.cos(w.rot), sn = Math.sin(w.rot);
        const px = w.x + u * w.rx * cs - v * w.ry * sn, py = w.y + u * w.rx * sn + v * w.ry * cs;
        const c = this.make('fish', 'fish', px, py); c.sx = px; c.sy = py; c.ang = rnd(0, TAU); c.life = 0.9; c.t = 0.9; c.c = pick(['#ffb04a', '#ff7a5a', '#cfe8ff']);
      }
    }
    // dust devil
    if (th === 2) {
      this.nDevil -= dt;
      if (this.nDevil <= 0 && !this.crit.some((c) => c.kind === 'devil')) {
        this.nDevil = rnd(22, 40);
        const c = this.make('devil', 'devil', rnd(80, W - 80), rnd(80, H - 80)); c.life = 16; c.vx = rnd(10, 18) * (Math.random() < 0.5 ? -1 : 1); c.vy = rnd(-6, 6);
      }
    }
    // tiny walkers marching along the edge of the track
    if (WALK[th] && this.paths.length) {
      this.nWalk -= dt;
      if (this.nWalk <= 0 && this.crit.filter((c) => c.kind === 'walk').length < 6) {
        this.nWalk = rnd(2.5, 6);
        const pi = Math.floor(Math.random() * this.paths.length), P = this.paths[pi], dir = Math.random() < 0.5 ? 1 : -1;
        const c = this.make('walk', WALK[th], 0, 0); c.sx = pi; c.tx = dir > 0 ? rnd(0, P.len * 0.3) : rnd(P.len * 0.7, P.len); c.vx = dir * rnd(7, 12); c.ty = (Math.random() < 0.5 ? -1 : 1) * rnd(0.34, 0.5) * PATH_W;
        c.life = rnd(18, 30); c.c = WALK[th] === 'ant' ? '#2a2018' : WALK[th] === 'scarab' ? '#1c3a4a' : th === 4 ? '#3a4a28' : '#40240f';
      }
    }
    // ground critters
    if (HOPPER[th]) {
      const sub = HOPPER[th];
      if (this.crit.filter((c) => c.kind === 'hop').length < (HOP_N[th] ?? 1) && Math.random() < dt * 0.35) {
        for (let tries = 0; tries < 12; tries++) {
          const x = rnd(40, W - 40), y = rnd(40, H - 40);
          if (distToPaths(g.map, x, y) < PATH_W / 2 + 26) continue;
          if (th === 5 && y > H - 90) continue;
          const c = this.make('hop', sub, x, y); c.life = rnd(24, 44); c.ang = rnd(0, TAU); c.st = 0; c.t = rnd(0.5, 2.5);
          c.c = sub === 'frog' ? pick(['#5ac84a', '#7ad84a']) : sub === 'crab' ? '#ff7a4a' : sub === 'lizard' ? '#c8a050' : sub === 'hare' ? '#f2f6fa' : pick(['#b88a5a', '#a0805a']);
          break;
        }
      }
    }
    // tumbleweed
    if (th === 2) {
      this.nTumble -= dt;
      if (this.nTumble <= 0) {
        this.nTumble = rnd(14, 26);
        const c = this.make('tumble', 'weed', -20, rnd(60, H - 60)); c.vx = rnd(45, 70); c.vy = rnd(-6, 10); c.life = 40; c.c = '#b8905a';
      }
    }
    // water ripples / lava bubbles
    if (g.map.water.length) {
      this.nRipple -= dt;
      if (this.nRipple <= 0) {
        this.nRipple = th === 7 ? rnd(0.5, 1.4) : rnd(0.9, 2.2);
        const w = pick(g.map.water);
        for (let i = 0; i < 6; i++) {
          const u = rnd(-1, 1), v = rnd(-1, 1);
          if (u * u + v * v > 0.8) continue;
          const cs = Math.cos(w.rot), sn = Math.sin(w.rot);
          const c = this.make('ripple', th === 7 ? 'bubble' : 'ring', w.x + u * w.rx * cs - v * w.ry * sn, w.y + u * w.rx * sn + v * w.ry * cs);
          c.life = th === 7 ? 1.5 : 2.1; c.c = th === 7 ? '#ffd070' : '#ffffff'; break;
        }
      }
    }
    // wisps
    if ((th === 6 || th === 9 || th === 8) && this.crit.filter((c) => c.kind === 'wisp').length < 3 && Math.random() < dt * 0.4) {
      const c = this.make('wisp', 'orb', rnd(0, W), rnd(0, H)); c.life = rnd(10, 18); c.vx = rnd(-8, 8); c.vy = rnd(-8, 4);
      c.c = th === 6 ? pick(['#ff7ae8', '#7ab8ff']) : th === 9 ? pick(['#a898ff', '#ffd23a']) : pick(['#ff3ad8', '#2affff']); c.size = rnd(5, 8);
    }
    // shooting stars / data streaks
    if (th === 9 || th === 8) {
      this.nShoot -= dt;
      if (this.nShoot <= 0) {
        this.nShoot = rnd(7, 15);
        const c = this.make('shoot', th === 9 ? 'star' : 'streak', rnd(0, W), rnd(0, H * 0.6));
        const a = th === 9 ? rnd(0.3, 0.8) : (Math.random() < 0.5 ? 0 : Math.PI / 2); const sp = th === 9 ? 520 : 700;
        c.ang = a; c.vx = Math.cos(a) * sp; c.vy = Math.sin(a) * sp; c.life = th === 9 ? 0.9 : 0.6; c.c = th === 9 ? '#ffffff' : pick(['#ff3ad8', '#2affff']);
      }
    }
    // step everything
    for (const c of this.crit) this.step(c, dt, g);
    this.crit = this.crit.filter((c) => c.life > 0);
    this.stepMotes(g, dt);
  }

  private make(kind: Kind, sub: string, x: number, y: number): Crit {
    const c: Crit = { kind, sub, x, y, vx: 0, vy: 0, ang: 0, t: 0, life: 10, alt: 0, size: 1, ph: Math.random() * 6.28, c: '#fff', st: 0, tx: 0, ty: 0, sx: x, sy: y, h: 0, n: 0, age: 0 };
    this.crit.push(c);
    return c;
  }

  private step(c: Crit, dt: number, g: Game) {
    c.life -= dt; c.n += dt; c.age += dt;
    switch (c.kind) {
      case 'bird': {
        if (c.sub === 'bat') { c.ang += Math.sin(this.t * 3 + c.ph) * dt * 3.2; }
        else if (c.sub === 'vulture') c.ang += dt * 0.35;
        else if (c.sub === 'drone') c.ang += Math.sin(this.t * 0.7 + c.ph) * dt * 0.5;
        else c.ang += Math.sin(this.t * 0.9 + c.ph) * dt * 0.12;
        const sp = Math.hypot(c.vx, c.vy);
        c.vx = Math.cos(c.ang) * sp; c.vy = Math.sin(c.ang) * sp;
        c.x += c.vx * dt; c.y += c.vy * dt;
        if (c.x < -80 || c.x > W + 80 || c.y < -80 || c.y > H + 80) c.life = Math.min(c.life, 0);
        break;
      }
      case 'flutter': {
        c.ang += Math.sin(this.t * 1.7 + c.ph) * dt * 2.4 + Math.sin(this.t * 4.1 + c.ph * 2) * dt * 1.2;
        const edge = c.x < 60 || c.x > W - 60 || c.y < 60 || c.y > H - 60;
        if (edge) { const to = Math.atan2(H / 2 - c.y, W / 2 - c.x); let d = to - c.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); c.ang += d * dt * 2; }
        const sp = c.sub === 'bee' ? 46 + Math.sin(this.t * 5 + c.ph) * 18 : c.sub === 'dragonfly' ? 64 : c.sub === 'firefly' ? 14 + Math.sin(this.t * 2 + c.ph) * 6 : 26 + Math.sin(this.t * 3 + c.ph) * 10;
        if (c.sub === 'bee') c.ang += Math.sin(this.t * 7 + c.ph) * dt * 3;
        c.x += Math.cos(c.ang) * sp * dt; c.y += Math.sin(c.ang) * sp * dt;
        break;
      }
      case 'hop': {
        const crab = c.sub === 'crab', liz = c.sub === 'lizard';
        c.t -= dt;
        if (c.st === 0) {
          c.h = 0;
          if (c.t <= 0) {
            const d = crab ? rnd(25, 60) : liz ? rnd(35, 70) : rnd(22, 40);
            const a = crab ? (Math.random() < 0.5 ? 0 : Math.PI) + rnd(-0.3, 0.3) : rnd(0, TAU);
            const tx = c.x + Math.cos(a) * d, ty = c.y + Math.sin(a) * d;
            if (tx > 30 && tx < W - 30 && ty > 30 && ty < H - 30 && distToPaths(g.map, tx, ty) > PATH_W / 2 + 18 && !(g.map.theme === 5 && ty > H - 95)) {
              c.st = 1; c.sx = c.x; c.sy = c.y; c.tx = tx; c.ty = ty; c.ang = a; c.t = crab ? d / 34 : liz ? 0.32 : 0.42; c.n = 0;
            } else c.t = 0.6;
          }
        } else {
          const dur = crab ? Math.hypot(c.tx - c.sx, c.ty - c.sy) / 34 : liz ? 0.32 : 0.42;
          const u = Math.min(1, c.n / dur);
          c.x = c.sx + (c.tx - c.sx) * u; c.y = c.sy + (c.ty - c.sy) * u;
          c.h = (crab || liz) ? 0 : Math.sin(u * Math.PI) * 9;
          if (u >= 1) { c.st = 0; c.t = crab ? rnd(0.4, 1.4) : liz ? rnd(1.8, 4.5) : rnd(1.4, 3.8); c.h = 0; }
        }
        break;
      }
      case 'tumble': {
        c.x += c.vx * dt; c.y += c.vy * dt + Math.sin(this.t * 1.3 + c.ph) * 4 * dt; c.ang += c.vx * dt / 8;
        c.h = Math.abs(Math.sin(c.n * 3.2)) * 6;
        if (c.x > W + 30) c.life = 0;
        break;
      }
      case 'wisp': {
        c.x += (c.vx + Math.sin(this.t * 0.8 + c.ph) * 10) * dt; c.y += (c.vy + Math.cos(this.t * 0.7 + c.ph) * 8) * dt;
        break;
      }
      case 'shoot': c.x += c.vx * dt; c.y += c.vy * dt; break;
      case 'ripple': break;
      case 'drift': {
        c.x += (c.vx + Math.sin(this.t * 0.9 + c.ph) * 14) * dt; c.y += (c.vy + Math.cos(this.t * 1.3 + c.ph) * 6) * dt; c.ang += dt * (c.sub === 'rune' ? 0.6 : 1.6);
        if (c.x > W + 40 || c.y > H + 40 || c.y < -40) c.life = 0;
        break;
      }
      case 'fish': {
        const u = 1 - c.life / c.t; c.h = Math.sin(Math.min(1, u) * Math.PI) * 15;
        if (c.life <= 0) { const r = this.make('ripple', 'ring', c.sx, c.sy); r.life = 2.1; r.c = '#ffffff'; }
        break;
      }
      case 'devil': c.x += c.vx * dt; c.y += c.vy * dt; if (c.x < -60 || c.x > W + 60) c.life = 0; break;
      case 'walk': {
        c.tx += c.vx * dt; const P = this.paths[c.sx];
        if (!P || c.tx < 0 || c.tx > P.len) { c.life = 0; break; }
        pathPos(P.pts, c.tx, this.tmp);
        const a = this.tmp[2] + Math.PI / 2; c.x = this.tmp[0] + Math.cos(a) * c.ty; c.y = this.tmp[1] + Math.sin(a) * c.ty; c.ang = this.tmp[2] + (c.vx < 0 ? Math.PI : 0);
        break;
      }
    }
  }

  // ───────── motes along the track ─────────
  private stepMotes(g: Game, dt: number) {
    const th = g.map.theme;
    this.nMote -= dt;
    const cap = 16;
    if (this.nMote <= 0 && this.motes.length < cap && this.paths.length) {
      this.nMote = rnd(0.16, 0.4);
      const P = pick(this.paths);
      pathPos(P.pts, rnd(0, P.len), this.tmp);
      const a = this.tmp[2] + Math.PI / 2, off = rnd(-0.42, 0.42) * PATH_W;
      const x = this.tmp[0] + Math.cos(a) * off, y = this.tmp[1] + Math.sin(a) * off;
      const m: Mote = { x, y, vx: 0, vy: 0, life: 0, max: 0, s: 2, c: '#fff', k: 'dust' };
      switch (th) {
        case 0: m.vx = rnd(4, 12); m.vy = rnd(-12, -4); m.s = 1.6; m.c = '#fff6c0'; m.life = rnd(2.5, 4); m.k = 'dust'; break;
        case 1: m.vx = rnd(6, 16); m.vy = rnd(-8, -2); m.s = 1.8; m.c = '#c8a888'; m.life = rnd(2.5, 4); m.k = 'dust'; break;
        case 2: m.vx = rnd(22, 40); m.vy = rnd(-4, 2); m.s = 2.2; m.c = '#f6e2b0'; m.life = rnd(1.5, 2.8); m.k = 'puff'; break;
        case 3: m.s = rnd(3, 5); m.c = '#ffffff'; m.life = rnd(1, 2); m.k = 'star'; break;
        case 4: m.vx = rnd(-3, 5); m.vy = rnd(-9, -3); m.s = rnd(10, 16); m.c = '#9fbf8a'; m.life = rnd(3.5, 5.5); m.k = 'puff'; break;
        case 5: m.vy = rnd(-6, -1); m.s = rnd(1.5, 2.6); m.c = '#ffffff'; m.life = rnd(1.4, 2.4); m.k = 'dust'; break;
        case 6: m.s = rnd(3.5, 5.5); m.c = pick(['#ff9af0', '#9ac8ff']); m.life = rnd(1.2, 2.4); m.k = 'star'; break;
        case 7: m.vx = rnd(-6, 6); m.vy = rnd(-34, -16); m.s = rnd(2.2, 3.6); m.c = pick(['#ff6a1a', '#ffb03a']); m.life = rnd(1, 1.9); m.k = 'soft'; break;
        case 8: m.vx = Math.cos(this.tmp[2]) * 70; m.vy = Math.sin(this.tmp[2]) * 70; m.s = 2.2; m.c = pick(['#ff3ad8', '#2affff']); m.life = rnd(0.9, 1.5); m.k = 'bit'; break;
        case 9: m.vx = rnd(-6, 6); m.vy = rnd(-14, -4); m.s = rnd(3, 5); m.c = pick(['#b8a8ff', '#ffe27a']); m.life = rnd(1.6, 3); m.k = 'soft'; break;
      }
      m.max = m.life; this.motes.push(m);
    }
    for (const m of this.motes) { m.life -= dt; m.x += m.vx * dt; m.y += m.vy * dt; if (m.k === 'puff') m.s += dt * 3; }
    this.motes = this.motes.filter((m) => m.life > 0);
  }

  // ───────── drawing ─────────
  /** Subtle motion along every track: a drifting current, a travelling sheen and theme-flavoured motes. */
  drawTrack(x: C, g: Game) {
    this.sync(g);
    const th = g.map.theme, t = this.t;
    const th0 = THEMES[th];
    x.save(); x.lineJoin = 'round';
    this.paths.forEach((P, i) => {
      // faint current of dashes flowing in the direction balloons travel
      x.setLineDash([9, 30]); x.lineDashOffset = -t * (th === 8 ? 46 : 16) - i * 11; x.lineCap = 'round';
      x.strokeStyle = th >= 6 ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.13)'; x.lineWidth = 2.2; x.stroke(P.p2);
      // travelling sheen
      const seg = th === 8 ? 40 : 90, speed = th === 8 ? 110 : 52;
      const pos = ((t * speed + i * P.len * 0.37) % (P.len + seg * 3)) - seg;
      x.setLineDash([seg, P.len * 2 + 400]); x.lineDashOffset = -pos;
      x.globalCompositeOperation = 'lighter';
      x.strokeStyle = th === 8 ? 'rgba(255,58,216,0.30)' : th === 7 ? 'rgba(255,150,60,0.12)' : th >= 6 ? 'rgba(180,170,255,0.13)' : 'rgba(255,248,215,0.09)';
      x.lineWidth = PATH_W * 0.62; x.stroke(P.p2);
      x.strokeStyle = th === 8 ? 'rgba(42,255,255,0.45)' : 'rgba(255,255,255,0.07)'; x.lineWidth = th === 8 ? 3 : PATH_W * 0.2; x.stroke(P.p2);
      x.setLineDash([]); x.globalCompositeOperation = 'source-over';
      this.trackExtras(x, th, t, P, i);
      // breathing glow for the hot / glowing tracks
      if (th === 7 || th === 6 || th === 9) {
        x.globalCompositeOperation = 'lighter';
        const a = (th === 7 ? 0.06 : 0.045) + Math.sin(t * (th === 7 ? 1.3 : 0.9) + i) * (th === 7 ? 0.045 : 0.03);
        x.strokeStyle = th === 7 ? `rgba(255,90,20,${a})` : th === 6 ? `rgba(255,122,232,${a})` : `rgba(130,110,255,${a})`;
        x.lineWidth = PATH_W + 18; x.stroke(P.p2);
        x.globalCompositeOperation = 'source-over';
      }
    });
    x.restore();
    void th0;
    // motes
    for (const m of this.motes) {
      const k = m.life / m.max, a = Math.sin(Math.min(1, k) * Math.PI);
      if (m.k === 'soft') { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a * 0.8; x.drawImage(glow(m.c), m.x - m.s * 2, m.y - m.s * 2, m.s * 4, m.s * 4); x.restore(); }
      else if (m.k === 'dust') { x.globalAlpha = a * 0.55; x.fillStyle = m.c; x.beginPath(); x.arc(m.x, m.y, m.s, 0, TAU); x.fill(); }
      else if (m.k === 'puff') { x.globalAlpha = a * (th === 4 ? 0.16 : 0.22); x.drawImage(soft(m.c), m.x - m.s, m.y - m.s, m.s * 2, m.s * 2); }
      else if (m.k === 'bit') { x.globalAlpha = a * 0.85; x.fillStyle = m.c; x.fillRect(m.x - m.s / 2, m.y - m.s / 2, m.s, m.s); }
      else this.glint(x, m.x, m.y, m.s * (0.6 + a * 0.6), m.c, a);
    }
    x.globalAlpha = 1;
  }

  private glint(x: C, px: number, py: number, s: number, c: string, a: number) {
    x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a * 0.9; x.strokeStyle = c; x.lineWidth = 1.2;
    x.beginPath(); x.moveTo(px - s, py); x.lineTo(px + s, py); x.moveTo(px, py - s); x.lineTo(px, py + s); x.stroke();
    x.globalAlpha = a * 0.5; x.drawImage(glow(c), px - s, py - s, s * 2, s * 2);
    x.restore();
  }

  /** Critters that live on the ground, ripples and glints, plus the ground shadows of everything that flies. */
  drawGround(x: C, g: Game) {
    const th = g.map.theme, t = this.t;
    // twinkling spots
    for (const s of this.spots) {
      const u = (t / s.per + s.ph) % 1, k = Math.max(0, Math.sin(u * TAU)); const a = Math.pow(k, 10);
      if (a > 0.04) this.glint(x, s.x, s.y, 3 + a * 4, s.c, a);
    }
    // shoreline foam on the coast
    if (th === 5) {
      x.save(); x.lineWidth = 2.5;
      for (let j = 0; j < 2; j++) {
        x.strokeStyle = `rgba(255,255,255,${0.35 - j * 0.12})`; x.beginPath();
        for (let px = 0; px <= W; px += 12) { const yy = H - 82 + Math.sin(px * 0.03 + t * (1.1 + j * 0.4) + j) * 6 + Math.sin(t * 0.7 + j) * 5 + j * 12; px === 0 ? x.moveTo(px, yy) : x.lineTo(px, yy); }
        x.stroke();
      }
      x.restore();
    }
    for (const c of this.crit) {
      const fade = Math.min(1, c.life / 1.2, c.age / 0.8 + 0.001);
      switch (c.kind) {
        case 'ripple': this.drawRipple(x, c); break;
        case 'hop': this.drawHopper(x, c, fade); break;
        case 'tumble': this.drawTumble(x, c); break;
        case 'walk': this.drawWalker(x, c, fade); break;
        case 'devil': this.drawDevil(x, c, fade); break;
        case 'fish': this.drawFish(x, c); break;
        case 'bird': case 'flutter': this.drawShadow(x, c, fade); break;
        default: break;
      }
    }
  }

  /** Flyers, wisps and shooting stars, drawn above the action but small and quiet. */
  drawAir(x: C, g: Game) {
    void g;
    for (const c of this.crit) {
      const fade = Math.min(1, c.life / 1.2, c.age / 0.8 + 0.001);
      if (c.kind === 'bird') this.drawBird(x, c, fade);
      else if (c.kind === 'flutter') this.drawFlutter(x, c, fade);
      else if (c.kind === 'drift') this.drawDrift(x, c, fade);
      else if (c.kind === 'wisp') {
        const a = fade * (0.35 + Math.sin(this.t * 2 + c.ph) * 0.15);
        x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; x.drawImage(glow(c.c), c.x - c.size * 3, c.y - c.size * 3, c.size * 6, c.size * 6);
        x.globalAlpha = a * 1.6; x.drawImage(glow('#ffffff'), c.x - c.size * 0.9, c.y - c.size * 0.9, c.size * 1.8, c.size * 1.8); x.restore();
      } else if (c.kind === 'shoot') {
        const k = c.life / (c.sub === 'star' ? 0.9 : 0.6), len = c.sub === 'star' ? 90 : 120;
        const gr = x.createLinearGradient(c.x, c.y, c.x - Math.cos(c.ang) * len, c.y - Math.sin(c.ang) * len);
        gr.addColorStop(0, c.c); gr.addColorStop(1, 'rgba(255,255,255,0)');
        x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, k * 1.6) * (c.sub === 'star' ? 0.85 : 0.6);
        x.strokeStyle = gr; x.lineWidth = c.sub === 'star' ? 2 : 2.5; x.lineCap = 'round';
        x.beginPath(); x.moveTo(c.x, c.y); x.lineTo(c.x - Math.cos(c.ang) * len, c.y - Math.sin(c.ang) * len); x.stroke(); x.restore();
      }
    }
  }

  /** Drifting cloud shadow (or coloured light pools in the dark worlds), wind gusts and slanting light. */
  drawLight(x: C, g: Game, dt: number) {
    const th = g.map.theme, t = this.t;
    const dark = th >= 6;
    for (const c of this.clouds) {
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (c.x - c.s * 1.5 > W) { c.x = -c.s * 1.6; c.y = rnd(0, H); }
      // each cloud is baked once into a single half-resolution sprite (it is soft, so nothing is lost) and drawn with one blit
      let sp = (c as any).sp as { cv: HTMLCanvasElement; x: number; y: number; w: number; h: number; dark: boolean } | undefined;
      if (!sp || sp.dark !== dark) {
        const f = dark ? 1.5 : 1.25, hy = dark ? 1 : 0.8;
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const [ox, oy, k] of c.parts) { const r = c.s * f * k; x0 = Math.min(x0, ox - r); x1 = Math.max(x1, ox + r); y0 = Math.min(y0, oy - r * hy); y1 = Math.max(y1, oy + r * hy); }
        const w = x1 - x0, h = y1 - y0, S = 0.5;
        const cv = document.createElement('canvas'); cv.width = Math.max(2, Math.ceil(w * S)); cv.height = Math.max(2, Math.ceil(h * S));
        const bx = cv.getContext('2d')!;
        if (dark) bx.globalCompositeOperation = 'lighter'; else bx.globalAlpha = c.a;
        const img = dark ? glow(THEMES[th].accent) : soft('#0a1020');
        for (const [ox, oy, k] of c.parts) { const r = c.s * f * k; bx.drawImage(img, (ox - r - x0) * S, (oy - r * hy - y0) * S, r * 2 * S, r * 2 * hy * S); }
        sp = { cv, x: x0, y: y0, w, h, dark }; (c as any).sp = sp;
      }
      if (dark) {
        x.save(); x.globalCompositeOperation = 'lighter';
        x.globalAlpha = 0.05 + Math.sin(t * 0.4 + c.s) * 0.025;
        x.drawImage(sp.cv, c.x + sp.x, c.y + sp.y, sp.w, sp.h);
        x.restore();
      } else {
        x.drawImage(sp.cv, c.x + sp.x, c.y + sp.y, sp.w, sp.h);
      }
    }
    // wind gust sweeping across vegetation / sand / snow
    if (th === 0 || th === 1 || th === 2 || th === 4 || th === 3) {
      const u = ((t * 0.08) % 1.7) - 0.35, cx = -250 + u * (W + 500);
      x.save(); x.translate(cx, H / 2); x.rotate(-0.4);
      const gr = x.createLinearGradient(-110, 0, 110, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, th === 3 ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,230,0.065)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(-110, -H, 220, H * 2); x.restore();
    }
    // slanting light shafts
    if (th === 0 || th === 1 || th === 4 || th === 3 || th === 5) {
      x.save(); x.globalCompositeOperation = 'lighter';
      const col = th === 1 ? '255,190,110' : th === 4 ? '190,255,170' : th === 3 ? '210,235,255' : '255,245,210';
      for (let i = 0; i < 3; i++) {
        const bx = 120 + i * 360 + Math.sin(t * 0.12 + i) * 40, a = 0.04 * (0.55 + 0.45 * Math.sin(t * 0.45 + i * 2));
        const gr = x.createLinearGradient(bx, 0, bx + 280, H);
        gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
        x.fillStyle = gr; x.beginPath(); x.moveTo(bx, -10); x.lineTo(bx + 90, -10); x.lineTo(bx + 420, H); x.lineTo(bx + 200, H); x.closePath(); x.fill();
      }
      x.restore();
    }
    // heat shimmer over the dunes
    if (th === 2) {
      x.save(); x.globalAlpha = 0.05; x.strokeStyle = '#ffffff'; x.lineWidth = 1.4;
      for (let j = 0; j < 4; j++) { const yy = 120 + j * 160 + Math.sin(t * 0.6 + j) * 10; x.beginPath(); for (let px = 0; px <= W; px += 14) x.lineTo(px, yy + Math.sin(px * 0.02 + t * 1.8 + j) * 4); x.stroke(); }
      x.restore();
    }
    // neon: a slow scan band
    if (th === 8) {
      const yy = ((t * 28) % (H + 160)) - 80;
      const gr = x.createLinearGradient(0, yy - 50, 0, yy + 50);
      gr.addColorStop(0, 'rgba(42,255,255,0)'); gr.addColorStop(0.5, 'rgba(42,255,255,0.05)'); gr.addColorStop(1, 'rgba(42,255,255,0)');
      x.fillStyle = gr; x.fillRect(0, yy - 50, W, 100);
    }
  }

  // ───────── critter art ─────────
  private drawShadow(x: C, c: Crit, fade: number) {
    const s = c.kind === 'bird' ? 7 * c.size : 3.5;
    x.globalAlpha = 0.2 * fade;
    x.drawImage(soft('#000'), c.x + c.alt * 0.55 - s, c.y + c.alt * 0.95 - s * 0.6, s * 2, s * 1.2);
    x.globalAlpha = 1;
  }

  private drawRipple(x: C, c: Crit) {
    const max = c.sub === 'bubble' ? 1.5 : 2.1, u = 1 - c.life / max;
    if (c.sub === 'bubble') {
      const r = 2 + Math.min(1, u * 1.6) * 6;
      x.save(); x.globalCompositeOperation = 'lighter';
      if (u < 0.7) { x.globalAlpha = 0.55; x.strokeStyle = '#ffd070'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(c.x, c.y, r, r * 0.8, 0, 0, TAU); x.stroke(); x.globalAlpha = 0.35; x.drawImage(glow('#ff8a2a'), c.x - r * 2, c.y - r * 2, r * 4, r * 4); }
      else { const k = (u - 0.7) / 0.3; x.globalAlpha = (1 - k) * 0.7; x.strokeStyle = '#fff0b0'; x.lineWidth = 1.4; x.beginPath(); x.ellipse(c.x, c.y, 8 + k * 12, (8 + k * 12) * 0.6, 0, 0, TAU); x.stroke();
        for (let i = 0; i < 4; i++) { const a = i * 1.6 + c.ph; x.globalAlpha = (1 - k) * 0.9; x.fillStyle = '#ffcf60'; x.beginPath(); x.arc(c.x + Math.cos(a) * k * 14, c.y - Math.sin(k * Math.PI) * 10 + Math.sin(a) * k * 6, 1.4, 0, TAU); x.fill(); } }
      x.restore();
    } else {
      x.save(); x.strokeStyle = '#ffffff';
      for (let j = 0; j < 2; j++) { const k = Math.max(0, u - j * 0.18); if (k <= 0) continue; x.globalAlpha = (1 - k) * 0.4; x.lineWidth = 1.4; x.beginPath(); x.ellipse(c.x, c.y, 3 + k * 15, (3 + k * 15) * 0.55, 0, 0, TAU); x.stroke(); }
      x.restore();
    }
  }

  private drawHopper(x: C, c: Crit, fade: number) {
    const sub = c.sub, h = c.h, face = Math.cos(c.ang) >= 0 ? 1 : -1;
    x.save(); x.globalAlpha = fade;
    // shadow
    x.fillStyle = 'rgba(0,0,0,0.22)'; x.beginPath(); x.ellipse(c.x + 1.5, c.y + 3.5, 6.5 - h * 0.25, 3 - h * 0.1, 0, 0, TAU); x.fill();
    x.translate(c.x, c.y - h);
    const idle = c.st === 0 ? Math.sin(this.t * 3 + c.ph) * 0.4 : 0;
    if (sub === 'frog') {
      x.scale(face, 1);
      x.fillStyle = c.c; x.beginPath(); x.ellipse(0, 0, 5.2, 3.8 + idle * 0.3, 0, 0, TAU); x.fill();
      x.fillStyle = 'rgba(0,0,0,0.18)'; x.beginPath(); x.ellipse(-1, 1.5, 4, 1.8, 0, 0, TAU); x.fill();
      x.fillStyle = c.c; x.beginPath(); x.arc(4.6, -0.6, 2.8, 0, TAU); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(5, -2.4, 1.5, 0, TAU); x.arc(5, 1.1, 1.5, 0, TAU); x.fill();
      x.fillStyle = '#111'; x.beginPath(); x.arc(5.4, -2.4, 0.7, 0, TAU); x.arc(5.4, 1.1, 0.7, 0, TAU); x.fill();
      x.strokeStyle = c.c; x.lineWidth = 2; x.lineCap = 'round';
      x.beginPath(); x.moveTo(-3, 2.6); x.lineTo(-6.5 - h * 0.1, 4.4); x.moveTo(-3, -2.6); x.lineTo(-6.5 - h * 0.1, -4.4); x.stroke();
    } else if (sub === 'rabbit' || sub === 'hare') {
      x.scale(face, 1);
      x.fillStyle = c.c; x.beginPath(); x.ellipse(0, 0, 5.6, 3.8, 0, 0, TAU); x.fill();
      x.beginPath(); x.arc(5, -0.4, 2.8, 0, TAU); x.fill();
      x.beginPath(); x.ellipse(4.2, -3.4, 1, 3, 0.4 + idle * 0.05, 0, TAU); x.ellipse(5.4, -3.2, 0.9, 2.8, -0.1, 0, TAU); x.fill();
      x.fillStyle = sub === 'hare' ? '#ffd8e0' : '#e8d2b0'; x.beginPath(); x.ellipse(4.3, -3.4, 0.5, 2, 0.4, 0, TAU); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(-5.6, 0.2, 1.8, 0, TAU); x.fill();
      x.fillStyle = '#222'; x.beginPath(); x.arc(5.8, -0.7, 0.6, 0, TAU); x.fill();
    } else if (sub === 'crab') {
      const w = c.st === 1 ? Math.sin(c.n * 26) : 0;
      x.strokeStyle = c.c; x.lineWidth = 1.2; x.lineCap = 'round';
      for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(-3, -2 + i * 2); x.lineTo(-6.5, -3 + i * 2.4 + w * 0.8); x.moveTo(3, -2 + i * 2); x.lineTo(6.5, -3 + i * 2.4 - w * 0.8); x.stroke(); }
      x.fillStyle = c.c; x.beginPath(); x.ellipse(0, 0, 5.2, 3.6, 0, 0, TAU); x.fill();
      const pinch = 1 + Math.sin(this.t * 5 + c.ph) * 0.15;
      x.beginPath(); x.arc(-6.4, -4.6, 2 * pinch, 0, TAU); x.arc(6.4, -4.6, 2 * pinch, 0, TAU); x.fill();
      x.strokeStyle = c.c; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-4, -2.5); x.lineTo(-6, -4); x.moveTo(4, -2.5); x.lineTo(6, -4); x.stroke();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(-1.6, -3.4, 1, 0, TAU); x.arc(1.6, -3.4, 1, 0, TAU); x.fill();
      x.fillStyle = '#111'; x.beginPath(); x.arc(-1.6, -3.6, 0.5, 0, TAU); x.arc(1.6, -3.6, 0.5, 0, TAU); x.fill();
    } else { // lizard
      x.rotate(c.ang);
      const wig = Math.sin(this.t * (c.st === 1 ? 30 : 3) + c.ph) * (c.st === 1 ? 2.4 : 1);
      x.strokeStyle = c.c; x.lineCap = 'round';
      for (let i = 0; i < 6; i++) { x.lineWidth = 3 - i * 0.4; x.beginPath(); x.moveTo(-i * 2.4, wig * (i / 5) * (i % 2 ? 1 : 1)); x.lineTo(-(i + 1) * 2.4, wig * ((i + 1) / 5)); x.stroke(); }
      x.fillStyle = c.c; x.beginPath(); x.ellipse(0, 0, 4.6, 2.6, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(5, 0, 2.6, 2, 0, 0, TAU); x.fill();
      x.strokeStyle = c.c; x.lineWidth = 1.2; x.beginPath(); x.moveTo(1.5, 2); x.lineTo(3, 4.2); x.moveTo(1.5, -2); x.lineTo(3, -4.2); x.moveTo(-2, 2); x.lineTo(-3.5, 4); x.moveTo(-2, -2); x.lineTo(-3.5, -4); x.stroke();
    }
    x.restore();
  }

  private drawTumble(x: C, c: Crit) {
    x.save(); x.fillStyle = 'rgba(0,0,0,0.18)'; x.beginPath(); x.ellipse(c.x + 2, c.y + 8, 7 - c.h * 0.3, 2.6, 0, 0, TAU); x.fill();
    x.translate(c.x, c.y - c.h); x.rotate(c.ang);
    x.strokeStyle = c.c; x.lineWidth = 1.1; x.globalAlpha = 0.9;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = 6 + (i % 3); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(Math.cos(a + 0.6) * r * 0.7, Math.sin(a + 0.6) * r * 0.7, Math.cos(a) * r, Math.sin(a) * r); x.stroke(); }
    x.beginPath(); x.arc(0, 0, 4.5, 0, TAU); x.stroke();
    x.restore();
  }

  private drawFlutter(x: C, c: Crit, fade: number) {
    if (c.sub === 'firefly') {
      const on = Math.max(0, Math.sin(this.t * 1.6 + c.ph * 3)); const a = fade * (0.15 + on * 0.85);
      x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a * 0.9; x.drawImage(glow(c.c), c.x - 11, c.y - c.alt - 11, 22, 22);
      x.globalAlpha = a; x.drawImage(glow('#ffffff'), c.x - 3, c.y - c.alt - 3, 6, 6); x.restore(); return;
    }
    if (c.sub === 'bee' || c.sub === 'dragonfly') {
      const bee = c.sub === 'bee', buzz = Math.sin(this.t * 60 + c.ph);
      x.save(); x.translate(c.x, c.y - c.alt); x.rotate(c.ang); x.globalAlpha = fade * 0.95;
      x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.ellipse(-0.5, -2.4, 2.8, 1 + Math.abs(buzz) * 0.8, 0.3, 0, TAU); x.ellipse(-0.5, 2.4, 2.8, 1 + Math.abs(buzz) * 0.8, -0.3, 0, TAU); x.fill();
      if (!bee) { x.beginPath(); x.ellipse(-3, -3, 3, 1, -0.3, 0, TAU); x.ellipse(-3, 3, 3, 1, 0.3, 0, TAU); x.fill(); }
      x.fillStyle = c.c; x.beginPath(); x.ellipse(0, 0, bee ? 3 : 5.5, bee ? 1.9 : 1, 0, 0, TAU); x.fill();
      if (bee) { x.fillStyle = '#2a1c08'; x.fillRect(-1.2, -1.7, 1, 3.4); x.fillRect(0.6, -1.5, 1, 3); }
      x.restore(); return;
    }
    const flap = Math.abs(Math.cos(this.t * (c.sub === 'moth' ? 16 : 13) + c.ph));
    x.save(); x.translate(c.x, c.y - c.alt); x.rotate(c.ang + Math.PI / 2); x.globalAlpha = fade * 0.95;
    x.fillStyle = c.c;
    const w = 1.5 + flap * 4.6;
    x.beginPath(); x.ellipse(-w * 0.55, -1, w, 3.3, -0.4, 0, TAU); x.ellipse(w * 0.55, -1, w, 3.3, 0.4, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.4)'; x.beginPath(); x.ellipse(-w * 0.55, 1.6, w * 0.7, 2.2, 0.4, 0, TAU); x.ellipse(w * 0.55, 1.6, w * 0.7, 2.2, -0.4, 0, TAU); x.fill();
    x.fillStyle = '#2a2230'; x.fillRect(-0.5, -3, 1, 6);
    x.restore();
  }

  private drawBird(x: C, c: Crit, fade: number) {
    const sub = c.sub, s = c.size, flap = Math.sin(this.t * (sub === 'bat' ? 18 : sub === 'vulture' ? 3.2 : sub === 'drone' ? 0 : 11) + c.ph);
    x.save(); x.translate(c.x, c.y - c.alt * 0.35); x.rotate(c.ang); x.globalAlpha = fade * 0.95; x.scale(s, s);
    if (sub === 'drone') {
      x.fillStyle = c.c; x.fillRect(-3, -3, 6, 6);
      x.fillStyle = 'rgba(180,200,255,0.5)';
      for (const [dx, dy] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { x.beginPath(); x.arc(dx, dy, 2.6, 0, TAU); x.fill(); }
      const on = Math.sin(this.t * 6 + c.ph) > 0;
      x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = on ? 0.9 : 0.25; x.drawImage(glow(on ? '#ff3a5a' : '#2affff'), -6, -6, 12, 12); x.restore();
    } else if (sub === 'bat') {
      x.fillStyle = c.c;
      const wy = 2 + Math.abs(flap) * 6;
      x.beginPath(); x.moveTo(1, 0); x.lineTo(-2, -wy); x.lineTo(-3.2, -wy * 0.35); x.lineTo(-5.5, -wy * 0.8); x.lineTo(-6, 0); x.lineTo(-5.5, wy * 0.8); x.lineTo(-3.2, wy * 0.35); x.lineTo(-2, wy); x.closePath(); x.fill();
      x.beginPath(); x.ellipse(0.5, 0, 2.6, 1.6, 0, 0, TAU); x.fill();
    } else {
      const wy = 3 + flap * 2.6 * (sub === 'vulture' ? 0.8 : 1), wl = sub === 'vulture' ? 8 : sub === 'owl' ? 6.5 : 5.2;
      x.fillStyle = c.c;
      x.beginPath(); x.ellipse(0, 0, sub === 'vulture' ? 5 : 4, 2, 0, 0, TAU); x.fill();
      x.beginPath(); x.ellipse(-0.5, -wy, wl * 0.6, 1.9, -0.5, 0, TAU); x.ellipse(-0.5, wy, wl * 0.6, 1.9, 0.5, 0, TAU); x.fill();
      if (sub === 'gull') { x.fillStyle = '#8a929c'; x.beginPath(); x.ellipse(-2, -wy - 1.6, 2, 1, -0.5, 0, TAU); x.ellipse(-2, wy + 1.6, 2, 1, 0.5, 0, TAU); x.fill(); }
      if (sub === 'songbird') { x.fillStyle = '#c04a3a'; x.beginPath(); x.arc(1.2, 0, 1, 0, TAU); x.fill(); }
    }
    x.restore();
  }


  private drawDrift(x: C, c: Crit, fade: number) {
    x.save(); x.translate(c.x, c.y); x.rotate(c.ang); x.globalAlpha = fade * 0.75; x.scale(c.size, c.size);
    const sub = c.sub;
    if (sub === 'petal') { x.fillStyle = c.c; x.beginPath(); x.ellipse(0, 0, 3.2, 1.6 + Math.abs(Math.sin(c.n * 3 + c.ph)), 0, 0, TAU); x.fill(); }
    else if (sub === 'leaf') { x.fillStyle = c.c; x.scale(1, 0.5 + Math.abs(Math.sin(c.n * 2.4 + c.ph)) * 0.5); x.beginPath(); x.moveTo(-4.5, 0); x.quadraticCurveTo(0, -4, 4.5, 0); x.quadraticCurveTo(0, 4, -4.5, 0); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(-4, 0); x.lineTo(4, 0); x.stroke(); }
    else if (sub === 'ash') { x.fillStyle = c.c; x.globalAlpha = fade * 0.5; x.beginPath(); x.moveTo(-3, -1); x.lineTo(1, -3); x.lineTo(3, 1); x.lineTo(-1, 3); x.closePath(); x.fill(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = fade * (0.25 + 0.2 * Math.sin(c.n * 5 + c.ph)); x.drawImage(glow('#ff6a1a'), -4, -4, 8, 8); }
    else if (sub === 'flake') { x.strokeStyle = c.c; x.lineWidth = 0.9; x.globalAlpha = fade * 0.7; x.beginPath(); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; x.moveTo(Math.cos(a) * -3, Math.sin(a) * -3); x.lineTo(Math.cos(a) * 3, Math.sin(a) * 3); } x.stroke(); }
    else if (sub === 'spore') { x.globalCompositeOperation = 'lighter'; x.globalAlpha = fade * 0.5; x.drawImage(glow(c.c), -5, -5, 10, 10); }
    else if (sub === 'shard') { x.globalCompositeOperation = 'lighter'; x.globalAlpha = fade * (0.35 + 0.35 * Math.sin(c.n * 4 + c.ph)); x.fillStyle = c.c; x.beginPath(); x.moveTo(0, -4); x.lineTo(2, 0); x.lineTo(0, 4); x.lineTo(-2, 0); x.closePath(); x.fill(); x.drawImage(glow(c.c), -7, -7, 14, 14); }
    else { // rune
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = fade * (0.3 + 0.3 * Math.sin(c.n * 2 + c.ph)); x.strokeStyle = c.c; x.lineWidth = 1.1; x.beginPath(); x.arc(0, 0, 4.5, 0, TAU); x.moveTo(-3, 0); x.lineTo(3, 0); x.moveTo(0, -3); x.lineTo(0, 3); x.stroke(); x.drawImage(glow(c.c), -8, -8, 16, 16);
    }
    x.restore();
  }

  private drawFish(x: C, c: Crit) {
    const u = 1 - c.life / c.t; if (u < 0 || u > 1) return;
    const px = c.sx + Math.cos(c.ang) * 26 * (u - 0.5), py = c.sy + Math.sin(c.ang) * 26 * (u - 0.5) - c.h;
    const tilt = Math.cos(u * Math.PI) * -1.1 + c.ang;
    x.save(); x.translate(px, py); x.rotate(tilt); x.fillStyle = c.c;
    x.beginPath(); x.ellipse(0, 0, 5, 2.2, 0, 0, TAU); x.fill();
    x.beginPath(); x.moveTo(-4, 0); x.lineTo(-8, -3); x.lineTo(-8, 3); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.7)'; x.beginPath(); x.arc(2.6, -0.6, 0.7, 0, TAU); x.fill();
    x.restore();
    if (u < 0.16) { x.save(); x.strokeStyle = '#fff'; x.globalAlpha = (1 - u / 0.16) * 0.45; x.lineWidth = 1.3; x.beginPath(); x.ellipse(c.sx, c.sy, 3 + u * 40, (3 + u * 40) * 0.55, 0, 0, TAU); x.stroke(); x.restore(); }
  }

  private drawWalker(x: C, c: Crit, fade: number) {
    x.save(); x.translate(c.x, c.y); x.rotate(c.ang); x.globalAlpha = fade * 0.8;
    const l = Math.sin(this.t * 22 + c.ph) * 1.2, big = c.sub !== 'ant';
    x.strokeStyle = c.c; x.lineWidth = 0.8; x.lineCap = 'round';
    for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(i * 1.4, 0); x.lineTo(i * 1.4 + l * (i || 1), -3); x.moveTo(i * 1.4, 0); x.lineTo(i * 1.4 - l * (i || 1), 3); x.stroke(); }
    x.fillStyle = c.c; x.beginPath(); x.ellipse(0, 0, big ? 3.4 : 2.3, big ? 2.2 : 1.3, 0, 0, TAU); x.fill();
    x.beginPath(); x.arc(big ? 3.6 : 2.8, 0, big ? 1.3 : 1, 0, TAU); x.fill();
    if (c.sub === 'scarab') { x.fillStyle = 'rgba(120,230,255,0.5)'; x.beginPath(); x.ellipse(-0.2, 0, 2.2, 1.2, 0, 0, TAU); x.fill(); }
    x.restore();
  }

  private drawDevil(x: C, c: Crit, fade: number) {
    const f = Math.min(1, c.life / 2, c.age / 2);
    x.save(); x.globalAlpha = 0.28 * fade * f; x.fillStyle = '#e6cfa0';
    for (let i = 0; i < 26; i++) {
      const k = i / 26, a = this.t * (3 + k * 3) + k * 9 + c.ph, r = 3 + k * 20, yy = c.y - k * 48;
      x.beginPath(); x.arc(c.x + Math.cos(a) * r + Math.sin(this.t + k * 3) * 3, yy + Math.sin(a) * r * 0.35, 1.2 + k * 1.4, 0, TAU); x.fill();
    }
    x.globalAlpha = 0.14 * f; x.fillStyle = '#000'; x.beginPath(); x.ellipse(c.x, c.y + 4, 16, 5, 0, 0, TAU); x.fill();
    x.restore();
  }

  /** Extra, theme-flavoured life on the surface of each track. */
  private trackExtras(x: C, th: number, t: number, P: PathInfo, i: number) {
    x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    const col = SPARK[th];
    // counter-flowing sparkle trail
    x.setLineDash([1.5, 44]); x.lineDashOffset = t * (th === 8 ? 58 : 22) + i * 7;
    x.strokeStyle = `rgba(${col},${0.2 + Math.sin(t * 1.4 + i) * 0.08})`; x.lineWidth = 3; x.stroke(P.p2);
    // slow whole-track breathing
    x.setLineDash([]); x.strokeStyle = `rgba(${col},${0.022 + Math.sin(t * 0.8 + i * 1.3) * 0.016})`; x.lineWidth = PATH_W * 0.55; x.stroke(P.p2);
    switch (th) {
      case 2: x.globalCompositeOperation = 'source-over'; x.setLineDash([16, 70]); x.lineDashOffset = -t * 78 - i * 13; x.strokeStyle = 'rgba(255,244,210,0.10)'; x.lineWidth = PATH_W * 0.7; x.stroke(P.p2); break;
      case 3: x.setLineDash([1, 96]); x.lineDashOffset = -t * 34 - i * 9; x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 5; x.stroke(P.p2); break;
      case 4: x.strokeStyle = `rgba(190,240,150,${0.03 + Math.sin(t * 0.6 + i) * 0.02})`; x.lineWidth = PATH_W * 0.95; x.setLineDash([]); x.stroke(P.p2); break;
      case 5: x.setLineDash([34, 46]); x.lineDashOffset = Math.sin(t * 0.8 + i) * 26; x.strokeStyle = 'rgba(255,255,255,0.07)'; x.lineWidth = PATH_W * 0.42; x.stroke(P.p2); break;
      case 6: case 9: { const hue = (t * 22 + i * 60) % 360; x.setLineDash([]); x.strokeStyle = `hsla(${hue},85%,70%,${th === 6 ? 0.05 : 0.045})`; x.lineWidth = PATH_W + 8; x.stroke(P.p2); break; }
      case 7: x.setLineDash([14, 22, 5, 30]); x.lineDashOffset = -t * 6; x.strokeStyle = `rgba(255,120,30,${0.13 + Math.sin(t * 5 + i * 2) * 0.07})`; x.lineWidth = 2.4; x.stroke(P.p2); break;
      case 8: x.setLineDash([]); x.strokeStyle = `rgba(255,58,216,${0.035 + Math.sin(t * 2.2 + i) * 0.03})`; x.lineWidth = PATH_W + 6; x.stroke(P.p2);
        x.setLineDash([3, 15]); x.lineDashOffset = t * 62; x.strokeStyle = 'rgba(42,255,255,0.28)'; x.lineWidth = 2; x.stroke(P.p2); break;
      case 1: x.setLineDash([2, 38]); x.lineDashOffset = -t * 12; x.strokeStyle = `rgba(255,120,40,${0.14 + Math.sin(t * 3 + i) * 0.08})`; x.lineWidth = PATH_W * 0.8; x.stroke(P.p2); break;
      default: break;
    }
    x.setLineDash([]); x.globalCompositeOperation = 'source-over';
  }
}
