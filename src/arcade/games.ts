import { audio } from '../game/audio';
import { BalloonDef } from '../game/types';
import { towerIcon } from '../game/sprites';
import { TOWERS } from '../game/towers';
import { ArcadeCtx, ArcadeGame, B, BASIC, drawBalloon, Fx, hills, Hud, popNote, segHit, sky } from './engine';

type C = CanvasRenderingContext2D;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

interface Bal { x: number; y: number; vx: number; vy: number; d: BalloonDef; s: number; ph: number; dead?: boolean; kind?: 'gold' | 'bomb' | 'lead' | 'fuse' | 'fake'; hp?: number; }

const imgCache = new Map<string, HTMLImageElement>();
function towerImg(id: string) {
  let im = imgCache.get(id);
  if (!im) { im = new Image(); im.src = towerIcon(TOWERS[id], 96); imgCache.set(id, im); }
  return im;
}

/* ═════════════ 1. POP RUSH ═════════════ */
export class PopRush implements ArcadeGame {
  id = 'rush' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  bs: Bal[] = []; time = 30; spawn = 0; combo = 0; comboT = 0; lastTick = 99; elapsed = 0; misses = 0;
  constructor(public mode = 'classic') { if (mode === 'zen') this.time = 60; if (mode === 'blitz') this.time = 15; if (mode === 'minefield') this.time = 40; if (mode === 'mirage') this.time = 35; }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  add() {
    const r = Math.random();
    const bombP = this.mode === 'minefield' ? 0.32 : 0.12;
    let kind: Bal['kind'] = r < (this.mode === 'minefield' ? 0.1 : 0.05) ? 'gold' : r < bombP && this.mode !== 'zen' ? 'bomb' : undefined;
    if (this.mode === 'fuse' && kind !== 'gold') kind = Math.random() < 0.22 ? 'fuse' : kind === 'bomb' ? undefined : kind;
    if (this.mode === 'mirage' && kind !== 'gold') kind = Math.random() < 0.38 ? 'fake' : kind === 'bomb' ? undefined : kind;
    const d = kind === 'fuse' ? B.fuse : kind === 'fake' ? B.mirage : kind === 'bomb' ? B.black : kind === 'gold' ? B.yellow : B[pick(BASIC.slice(0, 6 + Math.min(8, Math.floor(this.elapsed / 3))))];
    this.bs.push({ x: rnd(30, this.W - 30), y: this.H + 40, vx: rnd(-20, 20), vy: (rnd(70, 120) + this.elapsed * 3) * (this.mode === 'blitz' ? 1.55 : 1), d, s: rnd(1.1, 1.6) * (this.mode === 'minefield' ? 0.9 : 1), ph: Math.random() * 6, kind });
  }
  hitAt(px: number, py: number, pad = 8) {
    for (let i = this.bs.length - 1; i >= 0; i--) { const b = this.bs[i]; if (!b.dead && Math.hypot(b.x + Math.sin(b.ph) * 8 - px, b.y - py) < b.d.size * b.s + pad) return b; }
    return null;
  }
  pop(b: Bal) {
    b.dead = true;
    const fx = this.fx;
    if (b.kind === 'fake') {
      fx.explode(b.x, b.y, 40); audio.play('buzz'); this.time = Math.max(0, this.time - 2); fx.text(b.x, b.y - 20, 'FAKE −2s', '#ff5a5a', 24); this.combo = 0;
      return;
    }
    if (b.kind === 'fuse') {
      let n = 0;
      for (const o of this.bs) if (!o.dead && o !== b && o.kind !== 'bomb' && o.kind !== 'fake' && Math.hypot(o.x - b.x, o.y - b.y) < 135) { o.dead = true; n++; this.combo++; this.score += 1 + Math.floor(this.combo / 5); fx.burst(o.x, o.y, o.d, 8); fx.bolt(b.x, b.y, o.x, o.y, '#ffe9a0', 2); this.c.popped(); }
      fx.ring(b.x, b.y, 10, '#ff9a3a', 420, 0.45, 5); fx.text(b.x, b.y - 24, n ? `CHAIN ×${n}` : 'FUSE', '#ffb04a', 26); audio.play('boom', 0.4);
    }
    if (b.kind === 'bomb') {
      fx.explode(b.x, b.y, 70); audio.play('boom'); audio.play('buzz');
      this.time = Math.max(0, this.time - 4); fx.text(b.x, b.y - 20, '−4s', '#ff5a5a', 28); this.combo = 0;
      return;
    }
    this.combo++; this.comboT = 0.9;
    const mult = 1 + Math.floor(this.combo / 5);
    let pts = mult;
    if (b.kind === 'gold') { pts += 10; if (this.mode === 'classic' || this.mode === 'blitz' || this.mode === 'minefield') this.time += 3; fx.coins(b.x, b.y, 10); fx.text(b.x, b.y - 24, '+3s  +10', '#ffe066', 26); audio.play('bonus'); }
    else fx.text(b.x, b.y - 14, '+' + pts, mult > 1 ? '#ffd23a' : '#ffffff', 16 + mult * 2);
    this.score += pts;
    fx.burst(b.x, b.y, b.d);
    popNote(this.combo, b.d.hp > 1);
    this.c.popped();
    const kids = b.d.children.slice(0, 2);
    kids.forEach((id, i) => this.bs.push({ x: b.x + (i - 0.5) * 18, y: b.y, vx: (i - 0.5) * 60, vy: b.vy * 1.1, d: B[id], s: b.s, ph: b.ph }));
  }
  update(dt: number) {
    if (this.over) return;
    this.elapsed += dt;
    if (this.mode !== 'endless') this.time -= dt;
    const sec = Math.ceil(this.time);
    if (sec <= 5 && sec !== this.lastTick && sec > 0) { this.lastTick = sec; audio.play('tick'); }
    if (this.mode !== 'endless' && this.time <= 0) { this.time = 0; this.over = true; audio.play('whistle'); return; }
    if (this.mode === 'endless') for (const b of this.bs) if (!b.dead && b.y < -40 && b.kind !== 'bomb') { b.dead = true; this.misses++; audio.play('leak', 0.5); if (this.misses >= 10) { this.over = true; audio.play('lose'); } }
    this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    this.spawn -= dt;
    if (this.spawn <= 0) { this.add(); this.spawn = Math.max(0.12, 0.55 - this.elapsed * 0.012) * (this.mode === 'blitz' ? 0.55 : 1); }
    for (const b of this.bs) { b.y -= b.vy * dt; b.x += b.vx * dt; b.ph += dt * 2; if (b.x < 20 || b.x > this.W - 20) b.vx *= -1; }
    this.bs = this.bs.filter((b) => !b.dead && b.y > -60);
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, this.time < 6 ? 'dusk' : 'day');
    hills(x, this.W, this.H);
    for (const b of this.bs) {
      const bx = b.x + Math.sin(b.ph) * 8;
      drawBalloon(x, b.d, bx, b.y, b.s, b.ph, { gold: b.kind === 'gold', alpha: b.kind === 'fake' ? 0.5 + 0.3 * Math.sin(t * 7 + b.ph * 3) : 1 });
      if (b.kind === 'fuse') { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.sin(t * 22 + b.ph) > 0 ? 0.7 : 0.15; x.strokeStyle = '#ffd08a'; x.lineWidth = 4; x.beginPath(); x.arc(bx, b.y, b.d.size * b.s + 6, 0, 6.28); x.stroke(); x.restore(); }
      if (b.kind === 'bomb') {
        x.fillStyle = '#fff'; x.font = `${Math.round(16 * b.s)}px "Lilita One", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('☠', bx, b.y);
        x.strokeStyle = '#c8a060'; x.lineWidth = 2; x.beginPath(); x.moveTo(bx, b.y - b.d.size * b.s); x.lineTo(bx + 6, b.y - b.d.size * b.s - 8); x.stroke();
        x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.6 + Math.sin(t * 20) * 0.4; x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(bx + 6, b.y - b.d.size * b.s - 9, 3, 0, 6.28); x.fill(); x.restore();
      }
    }
  }
  down(px: number, py: number) { const b = this.hitAt(px, py, 10); if (b) this.pop(b); }
  move(px: number, py: number, down: boolean) { if (!down) return; const b = this.hitAt(px, py, 2); if (b && b.kind !== 'bomb' && b.kind !== 'fake') this.pop(b); }
  hud(): Hud { return { left: `${this.score} pts`, center: this.combo >= 5 ? `×${1 + Math.floor(this.combo / 5)} combo` : 'Pop Rush', right: this.mode === 'endless' ? `Missed ${this.misses}/10` : `${this.time.toFixed(1)}s`, bar: this.mode === 'endless' ? 1 - this.misses / 10 : undefined, time: this.mode === 'endless' ? undefined : this.time }; }
  hint = this.mode === 'fuse' ? 'Strobing Fuse balloons pop everything around them' : this.mode === 'mirage' ? 'Shimmering fakes cost 2s · pop the solid ones' : 'Tap or swipe to pop · gold = +3s · skull bombs cost 4s';
}

/* ═════════════ 2. SKY SLICER ═════════════ */
export class SkySlicer implements ArcadeGame {
  id = 'slicer' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  bs: Bal[] = []; lives = 3; wave = 0; timer = 1; trail: { x: number; y: number; t: number }[] = []; sliceCount = 0; lastX = 0; lastY = 0; elapsed = 0; time = 60;
  constructor(public mode = 'classic') { if (mode === 'fury') this.elapsed = 40; if (mode === 'zen') this.time = 90; }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  launch() {
    const n = 1 + Math.floor(Math.random() * Math.min(5, 1 + this.elapsed / 12));
    for (let i = 0; i < n; i++) {
      const lead = this.mode !== 'zen' && Math.random() < Math.min(0.28, 0.08 + this.elapsed / 200);
      const x0 = rnd(this.W * 0.15, this.W * 0.85);
      const peak = rnd(this.H * 0.12, this.H * 0.45);
      const vy = -Math.sqrt(2 * 520 * (this.H + 40 - peak));
      this.bs.push({ x: x0, y: this.H + 40, vx: (this.W / 2 - x0) * rnd(0.2, 0.6), vy, d: lead ? B.lead : B[pick(BASIC.slice(0, 10))], s: rnd(1.3, 1.8), ph: Math.random() * 6, kind: lead ? 'lead' : undefined });
    }
    audio.play('whoosh', 0.5);
  }
  update(dt: number) {
    if (this.over) return;
    this.elapsed += dt;
    if (this.mode === 'timed' || this.mode === 'zen') { this.time -= dt; if (this.time <= 0) { this.time = 0; this.over = true; audio.play('whistle'); return; } }
    this.timer -= dt;
    if (this.timer <= 0) { this.launch(); this.timer = Math.max(0.7, 2 - this.elapsed * 0.02); }
    for (const b of this.bs) {
      b.vy += 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.ph += dt * 3;
      if (b.vy > 0 && b.y > this.H + 50 && !b.dead) {
        b.dead = true;
        if (b.kind !== 'lead' && this.mode !== 'timed' && this.mode !== 'zen') { this.lives--; audio.play('leak'); this.fx.text(Math.min(this.W - 40, Math.max(40, b.x)), this.H - 40, 'MISS', '#ff5a5a', 24); if (this.lives <= 0) { this.over = true; audio.play('lose'); } }
      }
    }
    this.bs = this.bs.filter((b) => !b.dead);
    for (const p of this.trail) p.t -= dt;
    this.trail = this.trail.filter((p) => p.t > 0);
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'dusk');
    hills(x, this.W, this.H, 0.8);
    for (const b of this.bs) drawBalloon(x, b.d, b.x, b.y, b.s, b.ph, { string: false });
    if (this.trail.length > 1) {
      x.save(); x.lineCap = 'round'; x.globalCompositeOperation = 'lighter';
      for (let i = 1; i < this.trail.length; i++) {
        const a = this.trail[i].t / 0.25;
        x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = 2 + i * 0.6;
        x.beginPath(); x.moveTo(this.trail[i - 1].x, this.trail[i - 1].y); x.lineTo(this.trail[i].x, this.trail[i].y); x.stroke();
      }
      x.restore();
    }
  }
  down(px: number, py: number) { this.trail = [{ x: px, y: py, t: 0.25 }]; this.sliceCount = 0; this.lastX = px; this.lastY = py; }
  move(px: number, py: number, down: boolean) {
    if (!down || this.over) return;
    this.trail.push({ x: px, y: py, t: 0.25 }); if (this.trail.length > 18) this.trail.shift();
    if (Math.hypot(px - this.lastX, py - this.lastY) < 4) return;
    for (const b of this.bs) {
      if (b.dead || !segHit(this.lastX, this.lastY, px, py, b.x, b.y, b.d.size * b.s)) continue;
      b.dead = true;
      if (b.kind === 'lead') {
        if (this.mode === 'timed') this.score = Math.max(0, this.score - 3); else this.lives--;
        audio.play('clink'); audio.play('buzz'); this.fx.sparks(b.x, b.y, '#ffffff', 14); this.fx.text(b.x, b.y - 20, this.mode === 'timed' ? 'CLANG! −3' : 'CLANG!', '#c8ccd8', 26); this.fx.shake = 8;
        if (this.lives <= 0) { this.over = true; audio.play('lose'); }
        continue;
      }
      this.sliceCount++;
      this.score++;
      this.fx.burst(b.x, b.y, b.d, 16);
      audio.play('slice');
      popNote(this.sliceCount + 3);
      this.c.popped();
      if (this.sliceCount === 3) { this.score += 3; this.fx.text(b.x, b.y - 30, 'TRIPLE! +3', '#ffd23a', 28); audio.play('bonus'); }
      if (this.sliceCount === 5) { this.score += 7; this.fx.text(b.x, b.y - 30, 'MEGA SLICE! +7', '#ff6aff', 30); audio.play('fanfare', 0.6); }
    }
    this.lastX = px; this.lastY = py;
  }
  up() { this.sliceCount = 0; }
  hud(): Hud { return { left: `${this.score} sliced`, center: 'Sky Slicer', right: this.mode === 'timed' || this.mode === 'zen' ? `${this.time.toFixed(1)}s` : '♥'.repeat(Math.max(0, this.lives)) + '♡'.repeat(Math.max(0, 3 - this.lives)), time: this.mode === 'timed' || this.mode === 'zen' ? this.time : undefined }; }
  hint = 'Swipe to slice · never slice the metal Lead balloons · don\'t let balloons drop';
}

/* ═════════════ 3. TOWER POP ═════════════ */
type ShotKind = 'needle' | 'cannon' | 'coil' | 'glaive' | 'rail' | 'saw';
const SHOT_INFO: Record<ShotKind, string> = { needle: 'Needle spread', cannon: 'Bomb blast', coil: 'Chain lightning', glaive: 'Bouncing glaive', rail: 'Railgun', saw: 'Ricochet saw' };
export class TowerPop implements ArcadeGame {
  id = 'towerpop' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  bs: Bal[] = []; shots: ShotKind[] = []; shot = 0; aim: { x: number; y: number } | null = null; busy = 0;
  projs: { x: number; y: number; vx: number; vy: number; kind: ShotKind; pierce: number; life: number; bounces: number; hit: Set<Bal>; tx?: number; ty?: number }[] = [];
  constructor(public mode = 'classic') {}
  init(c: ArcadeCtx) {
    this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx;
    const all: ShotKind[] = ['needle', 'cannon', 'coil', 'glaive', 'rail', 'saw'];
    const n = this.mode === 'marathon' ? 20 : this.mode === 'sniper' ? 6 : this.mode === 'drift' ? 12 : 10;
    for (let i = 0; i < n; i++) this.shots.push(i < 6 ? all[i] : pick(all));
    this.shots.sort(() => Math.random() - 0.5);
    this.fill();
  }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  get base() { return { x: this.W / 2, y: this.H - 46 }; }
  fill() {
    while (this.bs.filter((b) => !b.dead).length < 34) {
      this.bs.push({ x: rnd(40, this.W - 40), y: rnd(60, this.H * 0.62), vx: rnd(-30, 30) * (this.mode === 'drift' ? 4 : 1), vy: rnd(-10, 10) * (this.mode === 'drift' ? 4 : 1), d: B[pick(BASIC.slice(0, 12))], s: rnd(1, 1.35) * (this.mode === 'sniper' ? 0.7 : 1), ph: Math.random() * 6 });
    }
  }
  popB(b: Bal) {
    if (b.dead) return;
    b.dead = true;
    this.score++;
    this.fx.burst(b.x, b.y, b.d, 10);
    popNote(this.score % 14, b.d.hp > 1);
    this.c.popped();
    const kid = b.d.children[0];
    if (kid && Math.random() < 0.5) this.bs.push({ x: b.x, y: b.y, vx: rnd(-40, 40), vy: rnd(-20, 20), d: B[kid], s: b.s, ph: b.ph });
  }
  fire(tx: number, ty: number) {
    if (this.shot >= this.shots.length || this.busy > 0) return;
    const kind = this.shots[this.shot++];
    const { x: bx, y: by } = this.base;
    const a = Math.atan2(ty - by, tx - bx);
    this.busy = 1.1;
    const live = () => this.bs.filter((b) => !b.dead);
    switch (kind) {
      case 'needle':
        for (const o of [-0.12, 0, 0.12]) this.projs.push({ x: bx, y: by, vx: Math.cos(a + o) * 900, vy: Math.sin(a + o) * 900, kind, pierce: 5, life: 2, bounces: 0, hit: new Set() });
        audio.play('dart'); audio.play('bolt'); break;
      case 'cannon': {
        const dist = Math.min(Math.hypot(tx - bx, ty - by), this.H);
        this.projs.push({ x: bx, y: by, vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, kind, pierce: 1, life: dist / 600, bounces: 0, hit: new Set(), tx, ty });
        audio.play('thump'); break;
      }
      case 'coil': {
        let cx = bx, cy = by;
        const used = new Set<Bal>();
        let first: Bal | undefined = live().filter((b) => Math.abs(Math.atan2(b.y - by, b.x - bx) - a) < 0.4).sort((p, q) => Math.hypot(p.x - bx, p.y - by) - Math.hypot(q.x - bx, q.y - by))[0];
        for (let j = 0; j < 12; j++) {
          const nb = first ?? live().filter((b) => !used.has(b)).sort((p, q) => Math.hypot(p.x - cx, p.y - cy) - Math.hypot(q.x - cx, q.y - cy))[0];
          first = undefined;
          if (!nb || Math.hypot(nb.x - cx, nb.y - cy) > 220) break;
          used.add(nb);
          this.fx.bolt(cx, cy, nb.x, nb.y);
          cx = nb.x; cy = nb.y;
          this.popB(nb);
        }
        audio.play('zap'); break;
      }
      case 'glaive':
        this.projs.push({ x: bx, y: by, vx: Math.cos(a) * 650, vy: Math.sin(a) * 650, kind, pierce: 10, life: 3, bounces: 0, hit: new Set() });
        audio.play('whoosh'); break;
      case 'rail': {
        const ex = bx + Math.cos(a) * 2000, ey = by + Math.sin(a) * 2000;
        this.fx.beam(bx, by, ex, ey, '#8ad0ff', 12, 0.45);
        for (const b of live()) if (segHit(bx, by, ex, ey, b.x, b.y, b.d.size * b.s + 10)) this.popB(b);
        this.fx.shake = 6; audio.play('rail'); break;
      }
      case 'saw':
        this.projs.push({ x: bx, y: by, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, kind, pierce: 16, life: 4, bounces: 3, hit: new Set() });
        audio.play('saw'); audio.play('whoosh'); break;
    }
  }
  update(dt: number) {
    for (const b of this.bs) {
      b.x += b.vx * dt; b.y += b.vy * dt + Math.sin(b.ph) * 4 * dt; b.ph += dt * 1.5;
      if (b.x < 30 || b.x > this.W - 30) b.vx *= -1;
      if (b.y < 50 || b.y > this.H * 0.68) b.vy *= -1;
    }
    for (const p of this.projs) {
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const r = p.kind === 'saw' ? 22 : p.kind === 'glaive' ? 12 : 6;
      if (p.kind === 'saw' && p.bounces > 0) {
        if (p.x < 10 || p.x > this.W - 10) { p.vx *= -1; p.bounces--; audio.play('clink'); }
        if (p.y < 10) { p.vy *= -1; p.bounces--; audio.play('clink'); }
      }
      if (p.kind === 'cannon') {
        if (p.life <= 0) {
          this.fx.explode(p.x, p.y, 90); audio.play('boom');
          for (const b of this.bs) if (!b.dead && Math.hypot(b.x - p.x, b.y - p.y) < 110) this.popB(b);
        }
        continue;
      }
      for (const b of this.bs) {
        if (b.dead || p.hit.has(b) || p.pierce <= 0) continue;
        if (Math.hypot(b.x - p.x, b.y - p.y) < b.d.size * b.s + r) {
          p.hit.add(b); p.pierce--; this.popB(b);
          if (p.kind === 'glaive') {
            const nb = this.bs.filter((q) => !q.dead && !p.hit.has(q)).sort((m, n) => Math.hypot(m.x - p.x, m.y - p.y) - Math.hypot(n.x - p.x, n.y - p.y))[0];
            if (nb) { const a = Math.atan2(nb.y - p.y, nb.x - p.x); p.vx = Math.cos(a) * 650; p.vy = Math.sin(a) * 650; }
          }
        }
      }
    }
    this.projs = this.projs.filter((p) => p.life > 0 && p.pierce > 0 && p.x > -50 && p.x < this.W + 50 && p.y > -50 && p.y < this.H + 50);
    this.bs = this.bs.filter((b) => !b.dead);
    if (this.busy > 0) { this.busy -= dt; if (this.busy <= 0 && this.projs.length === 0) { if (this.shot >= this.shots.length) { this.over = true; audio.play('fanfare', 0.7); } else this.fill(); } }
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'day');
    hills(x, this.W, this.H, 1.2);
    for (const b of this.bs) drawBalloon(x, b.d, b.x, b.y, b.s, b.ph);
    for (const p of this.projs) {
      x.save(); x.translate(p.x, p.y); x.rotate(t * (p.kind === 'saw' || p.kind === 'glaive' ? 25 : 0) + (p.kind === 'needle' ? Math.atan2(p.vy, p.vx) : 0));
      if (p.kind === 'needle') { x.fillStyle = '#e8ecf4'; x.fillRect(-10, -1.5, 18, 3); x.fillStyle = '#ffd36b'; x.fillRect(-12, -3, 4, 6); }
      else if (p.kind === 'cannon') { x.fillStyle = '#222'; x.beginPath(); x.arc(0, 0, 9, 0, 6.28); x.fill(); x.fillStyle = '#ffd23a'; x.fillRect(4, -10, 3, 5); }
      else { const r = p.kind === 'saw' ? 20 : 11; x.fillStyle = p.kind === 'saw' ? '#e0e0e0' : '#bfefff'; x.beginPath(); for (let k = 0; k < 12; k++) { const aa = (k / 12) * 6.28, rr = k % 2 ? r : r * 0.7; x.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } x.fill(); x.fillStyle = '#555'; x.beginPath(); x.arc(0, 0, 3, 0, 6.28); x.fill(); }
      x.restore();
    }
    // launcher + aim line
    const { x: bx, y: by } = this.base;
    if (this.aim && this.shot < this.shots.length && this.busy <= 0) {
      x.save(); x.setLineDash([10, 10]); x.lineDashOffset = -t * 40; x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 3;
      const a = Math.atan2(this.aim.y - by, this.aim.x - bx);
      const len = this.shots[this.shot] === 'cannon' ? Math.hypot(this.aim.x - bx, this.aim.y - by) : 900;
      x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + Math.cos(a) * len, by + Math.sin(a) * len); x.stroke();
      if (this.shots[this.shot] === 'cannon') { x.setLineDash([]); x.strokeStyle = 'rgba(255,90,60,0.8)'; x.beginPath(); x.arc(this.aim.x, this.aim.y, 110, 0, 6.28); x.stroke(); }
      x.restore();
    }
    const cur = this.shots[Math.min(this.shot, this.shots.length - 1)];
    const im = towerImg(cur === 'glaive' ? 'glaive' : cur === 'rail' ? 'rail' : cur);
    if (im.complete) x.drawImage(im, bx - 40, by - 40, 80, 80);
    // upcoming shots
    for (let i = this.shot + 1; i < Math.min(this.shots.length, this.shot + 5); i++) {
      const im2 = towerImg(this.shots[i]);
      if (im2.complete) { x.globalAlpha = 0.75; x.drawImage(im2, bx + 50 + (i - this.shot - 1) * 40, by - 4, 34, 34); x.globalAlpha = 1; }
    }
  }
  down(px: number, py: number) { this.aim = { x: px, y: py }; }
  move(px: number, py: number, down: boolean) { if (down) this.aim = { x: px, y: py }; }
  up(px: number, py: number) { if (this.aim) this.fire(px, py); this.aim = null; }
  hud(): Hud { return { left: `${this.score} popped`, center: this.shot < this.shots.length ? SHOT_INFO[this.shots[this.shot]] : 'Final tally', right: `${this.shots.length - this.shot} shots`, res: this.shots.length - this.shot }; }
  hint = 'Drag to aim, release to fire · every shot uses a different tower';
}

/* ═════════════ 4. SKYSHIP SIEGE ═════════════ */
export class SkyshipSiege implements ArcadeGame {
  id = 'siege' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  stage = 0; boss: { x: number; y: number; hp: number; max: number; d: BalloonDef; v: number; hitT: number } | null = null;
  kids: Bal[] = []; lives = 3; charge = 0; gap = 1;
  static ORDER = ['blimp', 'titan', 'dreadnought', 'phantom', 'behemoth'];
  constructor(public mode = 'normal') { if (mode === 'hard' || mode === 'nightmare') this.lives = 1; if (mode === 'relaxed') this.lives = 5; }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  spawn() {
    const id = SkyshipSiege.ORDER[this.stage % 5];
    const loop = Math.floor(this.stage / 5);
    const hp = [25, 45, 80, 60, 140][this.stage % 5] * (1 + loop * 0.6) * (this.mode === 'nightmare' ? 1.5 : 1);
    this.boss = { x: -120, y: rnd(this.H * 0.3, this.H * 0.55), hp, max: hp, d: B[id], v: [70, 55, 42, 120, 32][this.stage % 5] * (1 + loop * 0.15) * (this.mode === 'hard' ? 1.35 : this.mode === 'nightmare' ? 1.7 : this.mode === 'relaxed' ? 0.8 : 1), hitT: 0 };
    this.fx.text(this.W / 2, this.H * 0.18, B[id].name.toUpperCase() + ' INBOUND!', '#ff6a7a', 30);
    audio.play('wave');
  }
  update(dt: number) {
    if (this.over) return;
    if (!this.boss) { this.gap -= dt; if (this.gap <= 0) this.spawn(); }
    const b = this.boss;
    if (b) {
      b.x += b.v * dt; b.hitT -= dt;
      if (b.x > this.W + 140) {
        this.boss = null; this.gap = 1.5; this.lives--; audio.play('leak'); this.fx.text(this.W - 80, b.y, 'ESCAPED', '#ff5a5a', 26);
        if (this.lives <= 0) { this.over = true; audio.play('lose'); }
      }
    }
    for (const k of this.kids) { k.y -= k.vy * dt; k.x += k.vx * dt; k.ph += dt * 3; }
    this.kids = this.kids.filter((k) => !k.dead && k.y > -50);
  }
  hitBoss(dmg: number, px: number, py: number) {
    const b = this.boss!;
    b.hp -= dmg; b.hitT = 0.08; this.score += dmg;
    this.fx.sparks(px, py, '#ffffff', 6);
    audio.play('clink', 0.7);
    if (b.hp <= 0) {
      this.fx.explode(b.x, b.y, b.d.size * 1.6, true); audio.play('blimpPop'); audio.play('boomBig', 0.7);
      this.score += Math.round(b.max * 0.5);
      this.c.popped(1);
      const n = 4 + this.stage;
      for (let i = 0; i < n; i++) this.kids.push({ x: b.x + rnd(-40, 40), y: b.y, vx: rnd(-60, 60), vy: rnd(120, 200), d: B[pick(['ceramic', 'rainbow', 'zebra', 'lead', 'armored'])], s: 1.2, ph: Math.random() * 6 });
      this.fx.text(b.x, b.y - 50, b.d.name + ' DOWN!', '#ffd23a', 30);
      this.boss = null; this.stage++; this.gap = 2.2;
    }
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, this.stage >= 4 ? 'night' : 'dusk');
    hills(x, this.W, this.H, 0.9);
    for (const k of this.kids) drawBalloon(x, k.d, k.x, k.y, k.s, k.ph);
    const b = this.boss;
    if (b) {
      const s = Math.min(1.6, this.H / 300);
      x.save(); x.translate(b.x, b.y); x.scale(s, s); x.translate(-b.x, -b.y);
      drawBalloon(x, b.d, b.x, b.y + Math.sin(t * 2) * 4, 1, t);
      x.restore();
      if (b.hitT > 0) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.25; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(b.x, b.y, b.d.size * 1.3 * s, b.d.size * 0.7 * s, 0, 0, 6.28); x.fill(); x.restore(); }
      const w = 160;
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(b.x - w / 2 - 2, b.y - b.d.size * s - 26, w + 4, 12);
      x.fillStyle = b.d.id === 'behemoth' ? '#d05aff' : '#ff4a4a'; x.fillRect(b.x - w / 2, b.y - b.d.size * s - 24, (w * b.hp) / b.max, 8);
    }
  }
  down(px: number, py: number) {
    const b = this.boss;
    for (const k of this.kids) if (!k.dead && Math.hypot(k.x - px, k.y - py) < k.d.size * k.s + 12) {
      k.dead = true; this.score += 5; this.fx.burst(k.x, k.y, k.d); popNote(this.score % 12, true); this.c.popped(); this.fx.text(k.x, k.y - 16, '+5', '#ffe066', 18); return;
    }
    if (b) {
      const s = Math.min(1.6, this.H / 300);
      if (Math.abs(px - b.x) < b.d.size * 1.35 * s && Math.abs(py - b.y) < b.d.size * 0.75 * s) {
        this.charge++;
        let dmg = Math.random() < 0.12 ? 3 : 1;
        if (dmg > 1) this.fx.text(px, py - 20, 'CRIT!', '#ff5a5a', 20);
        if (this.charge >= 20) {
          this.charge = 0; dmg += 15;
          this.fx.bolt(px, -20, b.x, b.y, '#bfffff', 6); this.fx.bolt(px + 60, -20, b.x + 20, b.y, '#bfffff', 4);
          this.fx.text(b.x, b.y - 70, 'STORM STRIKE −15', '#8affff', 26); audio.play('zap'); audio.play('boom'); this.fx.shake = 8;
        }
        this.hitBoss(dmg, px, py);
      }
    }
  }
  hud(): Hud { return { left: `${this.score} pts`, center: this.boss ? this.boss.d.name : 'Next wave…', right: '♥'.repeat(Math.max(0, this.lives)) + '♡'.repeat(Math.max(0, (this.mode === 'hard' ? 1 : 3) - this.lives)), bar: this.charge / 20 }; }
  hint = 'Tap the airship fast · fill the bar for a Storm Strike · tap falling cargo for +5';
}

/* ═════════════ 5. BALLOON MATCH ═════════════ */
const MATCH_TYPES = ['red', 'blue', 'green', 'yellow', 'purple'];
export class BalloonMatch implements ArcadeGame {
  id = 'match' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  cols = 7; rows = 9; grid: ({ t: string; y: number; bomb?: boolean } | null)[][] = []; rowT = 8; cell = 40; ox = 0; oy = 0; elapsed = 0; chain = 0; time = 90;
  constructor(public mode = 'classic') {}
  init(c: ArcadeCtx) {
    this.c = c; this.fx = c.fx; this.resize(c.W, c.H);
    for (let cx = 0; cx < this.cols; cx++) { this.grid[cx] = []; for (let r = 0; r < this.rows; r++) this.grid[cx][r] = r < 4 ? this.mk(r) : null; }
  }
  mk(r: number) { return { t: pick(MATCH_TYPES), y: r, bomb: Math.random() < 0.03 }; }
  resize(W: number, H: number) {
    this.W = W; this.H = H;
    this.cell = Math.min((W - 40) / this.cols, (H - 70) / (this.rows + 0.5));
    this.ox = (W - this.cell * this.cols) / 2; this.oy = 54;
  }
  // row 0 is the TOP; balloons float up so they pack toward row 0
  pos(cx: number, ry: number) { return [this.ox + (cx + 0.5) * this.cell, this.oy + (ry + 0.5) * this.cell]; }
  group(cx: number, r: number) {
    const t = this.grid[cx][r]!.t, seen = new Set<string>(), out: [number, number][] = [], st: [number, number][] = [[cx, r]];
    while (st.length) {
      const [a, b] = st.pop()!; const k = a + ',' + b;
      if (seen.has(k) || a < 0 || b < 0 || a >= this.cols || b >= this.rows) continue;
      seen.add(k);
      const cell = this.grid[a][b];
      if (!cell || cell.t !== t) continue;
      out.push([a, b]); st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
    }
    return out;
  }
  settle() { for (let cx = 0; cx < this.cols; cx++) { const col = this.grid[cx].filter((v) => v); while (col.length < this.rows) col.push(null); this.grid[cx] = col; } }
  pushRow() {
    for (let cx = 0; cx < this.cols; cx++) {
      const col = this.grid[cx];
      const count = col.filter((v) => v).length;
      if (count >= this.rows) { this.over = true; audio.play('lose'); return; }
      col.splice(count, 0, { t: pick(MATCH_TYPES), y: this.rows + 1, bomb: Math.random() < 0.03 });
      col.length = this.rows;
    }
    audio.play('whoosh', 0.5);
  }
  update(dt: number) {
    if (this.over) return;
    this.elapsed += dt;
    if (this.mode === 'timed') { this.time -= dt; if (this.time <= 0) { this.over = true; audio.play('whistle'); return; } }
    this.rowT -= dt * (this.mode === 'timed' ? 1.6 : this.mode === 'relaxed' ? 0.55 : this.mode === 'frenzy' ? 2.2 : 1);
    if (this.rowT <= 0) { this.pushRow(); this.rowT = Math.max(3.2, 8 - this.elapsed * 0.04); }
    for (let cx = 0; cx < this.cols; cx++) this.grid[cx].forEach((c, r) => { if (c) c.y += (r - c.y) * Math.min(1, dt * 10); });
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'arcade');
    x.fillStyle = 'rgba(255,255,255,0.05)';
    x.fillRect(this.ox - 6, this.oy - 6, this.cell * this.cols + 12, this.cell * this.rows + 12);
    // danger line
    const danger = this.grid.some((col) => col.filter((v) => v).length >= this.rows - 1);
    if (danger) { x.fillStyle = `rgba(255,60,80,${0.15 + Math.sin(t * 8) * 0.1})`; x.fillRect(this.ox - 6, this.oy + this.cell * (this.rows - 1), this.cell * this.cols + 12, this.cell); }
    for (let cx = 0; cx < this.cols; cx++) this.grid[cx].forEach((c) => {
      if (!c) return;
      const [px, py] = this.pos(cx, c.y);
      drawBalloon(x, B[c.t], px, py, this.cell / 34, t + cx, { string: false });
      if (c.bomb) { x.fillStyle = '#fff'; x.font = `${Math.round(this.cell * 0.4)}px "Lilita One", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('✸', px, py); }
    });
    // next-row timer
    x.fillStyle = 'rgba(255,255,255,0.2)'; x.fillRect(this.ox, this.H - 10, this.cell * this.cols, 4);
    x.fillStyle = '#ffd23a'; x.fillRect(this.ox, this.H - 10, this.cell * this.cols * (1 - this.rowT / Math.max(3.2, 8 - this.elapsed * 0.04)), 4);
  }
  down(px: number, py: number) {
    const cx = Math.floor((px - this.ox) / this.cell), r = Math.floor((py - this.oy) / this.cell);
    if (cx < 0 || r < 0 || cx >= this.cols || r >= this.rows || !this.grid[cx][r]) return;
    const cell = this.grid[cx][r]!;
    let g = this.group(cx, r);
    if (cell.bomb) { g = []; for (let a = cx - 1; a <= cx + 1; a++) for (let b = r - 1; b <= r + 1; b++) if (a >= 0 && b >= 0 && a < this.cols && b < this.rows && this.grid[a][b]) g.push([a, b]); const [ex, ey] = this.pos(cx, r); this.fx.explode(ex, ey, this.cell * 1.5); audio.play('boom'); }
    else if (g.length < 3) { audio.play('buzz', 0.5); this.fx.shake = 3; return; }
    const pts = g.length * g.length * 10;
    this.score += pts;
    g.forEach(([a, b], i) => { const [ex, ey] = this.pos(a, b); this.fx.burst(ex, ey, B[this.grid[a][b]!.t], 8); this.grid[a][b] = null; if (i < 8) setTimeout(() => popNote(i + g.length), i * 35); });
    this.c.popped(g.length);
    audio.play('match');
    const [tx, ty] = this.pos(cx, r);
    this.fx.text(tx, ty, `+${pts}`, g.length >= 8 ? '#ff6aff' : g.length >= 5 ? '#ffd23a' : '#ffffff', 18 + Math.min(16, g.length * 2));
    if (g.length >= 8) audio.play('bonus');
    this.settle();
  }
  hud(): Hud { return { left: `${this.score} pts`, center: 'Balloon Match', right: this.mode === 'timed' ? `${Math.ceil(this.time)}s left` : `Row in ${Math.ceil(this.rowT)}s`, time: this.mode === 'timed' ? this.time : undefined }; }
  hint = 'Tap groups of 3+ matching balloons · ✸ balloons blast everything around them';
}

/* ═════════════ 6. DART ALLEY ═════════════ */
export class DartAlley implements ArcadeGame {
  id = 'darts' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  ang = 0; dir = 1; darts = 25; flying: { x: number; y: number; vx: number; vy: number; pierce: number }[] = []; bs: Bal[] = []; spawnT = 0; streak = 0; wind = 0; windT = 0;
  constructor(public mode = 'classic') { if (mode === 'sprint') this.darts = 12; if (mode === 'turbo') this.darts = 20; }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  lanes() { return [0.18, 0.32, 0.46, 0.6].map((k) => k * this.H); }
  update(dt: number, t: number) {
    if (this.over) return;
    this.ang += this.dir * dt * (this.mode === 'turbo' ? 2.6 : 1.4);
    if (Math.abs(this.ang) > 1.05) { this.dir *= -1; this.ang = Math.sign(this.ang) * 1.05; }
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      const lanes = this.lanes(), li = Math.floor(Math.random() * 4), right = li % 2 === 0;
      const gold = Math.random() < 0.08;
      this.bs.push({ x: right ? -30 : this.W + 30, y: lanes[li], vx: (right ? 1 : -1) * rnd(70, 150 + li * 25) * (this.mode === 'sprint' ? 1.6 : 1), vy: 0, d: gold ? B.yellow : B[pick(BASIC.slice(0, 8))], s: 1.2, ph: Math.random() * 6, kind: gold ? 'gold' : undefined });
      this.spawnT = rnd(0.35, 0.8);
    }
    for (const b of this.bs) { b.x += b.vx * dt; b.ph += dt * 2; }
    this.bs = this.bs.filter((b) => !b.dead && b.x > -60 && b.x < this.W + 60);
    if (this.mode === 'wind') { this.windT -= dt; if (this.windT <= 0) { this.windT = 5; this.wind = rnd(-420, 420); audio.play('whoosh', 0.4); } }
    for (const d of this.flying) {
      d.vx += this.wind * dt;
      d.x += d.vx * dt; d.y += d.vy * dt;
      for (const b of this.bs) if (!b.dead && d.pierce > 0 && Math.hypot(b.x - d.x, b.y + Math.sin(b.ph) * 4 - d.y) < b.d.size * b.s + 4) {
        b.dead = true; d.pierce--; this.streak++;
        const pts = b.kind === 'gold' ? 5 : 1;
        this.score += pts;
        this.fx.burst(b.x, b.y, b.d); popNote(this.streak); this.c.popped();
        this.fx.text(b.x, b.y - 18, b.kind === 'gold' ? '+5 GOLD' : `+1`, b.kind === 'gold' ? '#ffe066' : '#fff', b.kind === 'gold' ? 22 : 16);
        if (b.kind === 'gold') { this.fx.coins(b.x, b.y); audio.play('coin'); }
      }
    }
    const before = this.flying.length;
    this.flying = this.flying.filter((d) => d.y > -30 && d.x > -30 && d.x < this.W + 30 && d.pierce > 0);
    if (this.flying.length < before && this.flying.length === 0 && this.darts === 0) { this.over = true; audio.play('fanfare', 0.6); }
    void t;
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'day');
    for (const ly of this.lanes()) { x.strokeStyle = 'rgba(255,255,255,0.12)'; x.setLineDash([12, 12]); x.beginPath(); x.moveTo(0, ly + 30); x.lineTo(this.W, ly + 30); x.stroke(); x.setLineDash([]); }
    hills(x, this.W, this.H, 1.3);
    for (const b of this.bs) drawBalloon(x, b.d, b.x, b.y + Math.sin(b.ph) * 4, b.s, b.ph, { gold: b.kind === 'gold' });
    for (const d of this.flying) { x.save(); x.translate(d.x, d.y); x.rotate(Math.atan2(d.vy, d.vx)); x.fillStyle = '#e8ecf4'; x.fillRect(-12, -1.5, 20, 3); x.fillStyle = '#ff5a5a'; x.fillRect(-14, -3, 4, 6); x.restore(); }
    const bx = this.W / 2, by = this.H - 40, a = -Math.PI / 2 + this.ang;
    x.save(); x.setLineDash([6, 8]); x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + Math.cos(a) * this.H, by + Math.sin(a) * this.H); x.stroke(); x.restore();
    const im = towerImg('needle');
    x.save(); x.translate(bx, by); x.rotate(this.ang); if (im.complete) x.drawImage(im, -38, -38, 76, 76); x.restore();
  }
  down() {
    if (this.over || this.darts <= 0) return;
    this.darts--;
    const a = -Math.PI / 2 + this.ang;
    this.flying.push({ x: this.W / 2 + Math.cos(a) * 30, y: this.H - 40 + Math.sin(a) * 30, vx: Math.cos(a) * 950, vy: Math.sin(a) * 950, pierce: 3 });
    audio.play('dart'); audio.play('bolt', 0.5);
    if (this.flying.length === 1) this.streak = 0;
  }
  hud(): Hud { return { left: `${this.score} pts`, center: this.mode === 'wind' ? `Wind ${this.wind > 0 ? '→' : '←'} ${Math.round(Math.abs(this.wind) / 42)}` : 'Dart Alley', right: `${this.darts} darts` , res: this.darts }; }
  hint = 'Tap anywhere to fire as the turret sweeps · darts pierce 3 · gold = +5';
}

/* ═════════════ 7. PUMP IT ═════════════ */
export class PumpIt implements ArcadeGame {
  id = 'pump' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  round = 0; size = 0.15; pumping = false; state: 'pump' | 'result' = 'pump'; resT = 0; popAt = 1; band: [number, number] = [0.6, 0.8]; d: BalloonDef = B.red; msg = ''; vel = 0;
  static TYPES = ['red', 'blue', 'green', 'yellow', 'pink', 'rainbow', 'zebra', 'ceramic'];
  constructor(public mode = 'classic') {}
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; this.next(); }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  next() {
    if (this.round >= (this.mode === 'marathon' ? 16 : 8)) { this.over = true; audio.play('fanfare'); return; }
    this.d = B[PumpIt.TYPES[this.round % 8]];
    const lo = rnd(0.45, 0.65), w = Math.max(0.05, 0.2 - this.round * 0.012) * (this.mode === 'hardcore' ? 0.6 : this.mode === 'gentle' ? 1.5 : 1);
    this.band = [lo, lo + w];
    // riskier balloons pop closer to the top of the band
    this.popAt = Math.min(1, this.band[1] + (this.mode === 'gentle' ? 0.3 : this.mode === 'hardcore' ? rnd(-0.02, 0.06) : rnd(0.02, 0.3 - this.round * 0.03)));
    this.size = 0.12; this.vel = 0; this.state = 'pump'; this.round++;
  }
  get R() { return Math.min(this.W, this.H) * 0.42; }
  update(dt: number) {
    if (this.state === 'pump') {
      if (this.pumping) {
        this.vel = Math.min(0.55, this.vel + dt * 0.5);
        this.size += this.vel * dt;
        audio.squeak(this.size);
        if (this.size >= this.popAt) {
          this.fx.burst(this.W / 2, this.H / 2, this.d, 40); this.fx.shake = 10;
          audio.play('popBig'); audio.play('buzz', 0.5);
          this.msg = 'POPPED! +0'; this.state = 'result'; this.resT = 1.4; this.pumping = false; this.c.popped();
        }
      } else this.vel = 0;
    } else {
      this.resT -= dt;
      if (this.resT <= 0) this.next();
    }
  }
  release() {
    if (this.state !== 'pump' || this.size < 0.15) { this.pumping = false; return; }
    this.pumping = false;
    const [lo, hi] = this.band, mid = (lo + hi) / 2;
    let pts = 0;
    if (this.size >= lo && this.size <= hi) {
      const acc = 1 - Math.abs(this.size - mid) / ((hi - lo) / 2);
      pts = 100 + Math.round(acc * 50);
      if (acc > 0.88) { pts += 50; this.msg = `PERFECT! +${pts}`; audio.play('fanfare', 0.5); this.fx.coins(this.W / 2, this.H / 2, 14); }
      else { this.msg = `Nice! +${pts}`; audio.play('ding'); }
    } else if (this.size > hi) { pts = 30; this.msg = 'Too big +30'; audio.play('clink'); }
    else { pts = 10; this.msg = 'Too small +10'; audio.play('leak'); }
    this.score += pts;
    this.state = 'result'; this.resT = 1.4;
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'dusk');
    const cx = this.W / 2, cy = this.H / 2 + 10, R = this.R;
    // target band rings
    x.save();
    x.strokeStyle = 'rgba(90,255,138,0.35)'; x.lineWidth = (this.band[1] - this.band[0]) * R; x.beginPath(); x.arc(cx, cy, ((this.band[0] + this.band[1]) / 2) * R, 0, 6.28); x.stroke();
    x.setLineDash([8, 8]); x.lineWidth = 2; x.strokeStyle = '#5aff8a';
    for (const k of this.band) { x.beginPath(); x.arc(cx, cy, k * R, 0, 6.28); x.stroke(); }
    x.restore();
    if (!(this.state === 'result' && this.msg.startsWith('POPPED'))) {
      const s = (this.size * R) / this.d.size;
      const wob = this.pumping ? Math.sin(t * 40) * 0.015 : 0;
      x.save(); x.translate(cx, cy); x.scale(1 + wob, 1 - wob); x.translate(-cx, -cy);
      drawBalloon(x, this.d, cx, cy, s, t, { string: false });
      x.restore();
      x.strokeStyle = '#ddd'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, cy + this.size * R); x.lineTo(cx, this.H); x.stroke();
    }
    x.fillStyle = '#5a5a66'; x.fillRect(cx - 18, this.H - 60, 36, 60);
    x.fillStyle = '#8a8a96'; x.fillRect(cx - 30, this.H - 70 + (this.pumping ? Math.abs(Math.sin(t * 12)) * 16 : 0), 60, 10);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (this.state === 'result') { x.font = '34px "Lilita One", sans-serif'; x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.6)'; x.strokeText(this.msg, cx, this.H * 0.16); x.fillStyle = this.msg.startsWith('PERF') ? '#ffd23a' : '#fff'; x.fillText(this.msg, cx, this.H * 0.16); }
  }
  down() { if (this.state === 'pump') this.pumping = true; }
  up() { this.release(); }
  hud(): Hud { return { left: `${this.score} pts`, center: `${this.d.name} · round ${this.round}/8`, right: this.pumping ? 'Pumping…' : 'Hold to pump' }; }
  hint = 'Hold to inflate · let go inside the green zone · don\'t pop it!';
}

/* ═════════════ 8. MEMORY POPS ═════════════ */
export class MemoryPops implements ArcadeGame {
  id = 'memory' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  seq: number[] = []; input = 0; showing = true; showI = 0; showT = 0.8; lit = -1; litT = 0; pressed = -1; pressT = 0; wait = 0;
  static COLS = ['red', 'blue', 'green', 'yellow'];
  static STEPS = [0, 2, 4, 7];
  constructor(public mode = 'classic') {}
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; this.extend(); }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  extend() { this.seq.push(Math.floor(Math.random() * 4)); this.showing = true; this.showI = 0; this.showT = 0.9; this.input = 0; }
  pos(i: number): [number, number] { const gx = i % 2, gy = Math.floor(i / 2); const sw = Math.min(this.W * 0.22, this.H * 0.26); return [this.W / 2 + (gx - 0.5) * sw * 2.1, this.H / 2 + 20 + (gy - 0.5) * sw * 1.9]; }
  play(i: number) { audio.noteStep(MemoryPops.STEPS[i] + 5, 1.4, 'square'); audio.noteStep(MemoryPops.STEPS[i], 0.6); }
  update(dt: number) {
    if (this.over) return;
    this.litT -= dt; if (this.litT <= 0) this.lit = -1;
    this.pressT -= dt; if (this.pressT <= 0) this.pressed = -1;
    if (this.wait > 0) { this.wait -= dt; return; }
    if (this.showing) {
      this.showT -= dt;
      if (this.showT <= 0) {
        if (this.showI >= this.seq.length) { this.showing = false; return; }
        const i = this.seq[this.showI++];
        this.lit = i; this.litT = this.mode === 'speed' ? 0.25 : 0.45; this.play(i);
        this.showT = this.mode === 'speed' ? Math.max(0.2, 0.42 - this.seq.length * 0.015) : Math.max(0.35, 0.7 - this.seq.length * 0.02);
      }
    }
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'night');
    const sw = Math.min(this.W * 0.22, this.H * 0.26);
    for (let i = 0; i < 4; i++) {
      const [px, py] = this.pos(i);
      const d = B[MemoryPops.COLS[i]];
      const on = this.lit === i || this.pressed === i;
      const s = (sw / d.size) * 0.45 * (on ? 1.12 : 1) * (1 + Math.sin(t * 2 + i) * 0.02);
      drawBalloon(x, d, px, py, s, t + i, { lit: on ? 0.9 : 0, string: false });
    }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '22px "Lilita One", sans-serif'; x.fillStyle = '#fff';
    x.fillText(this.showing ? 'Watch…' : this.mode === 'reverse' ? 'Play it BACKWARDS!' : 'Your turn!', this.W / 2, 74);
  }
  down(px: number, py: number) {
    if (this.showing || this.over || this.wait > 0) return;
    const sw = Math.min(this.W * 0.22, this.H * 0.26);
    for (let i = 0; i < 4; i++) {
      const [bx, by] = this.pos(i);
      if (Math.hypot(px - bx, py - by) > sw * 0.6) continue;
      this.pressed = i; this.pressT = 0.25; this.play(i);
      this.fx.sparks(bx, by, B[MemoryPops.COLS[i]].color, 10, 160);
      const want = this.mode === 'reverse' ? this.seq[this.seq.length - 1 - this.input] : this.seq[this.input];
      if (want !== i) {
        audio.play('buzz'); this.over = true; this.fx.shake = 8;
        const [cx, cy] = this.pos(want); this.lit = want; this.litT = 1.2;
        this.fx.text(cx, cy - sw * 0.6, 'This one!', '#ff6a7a', 22);
        return;
      }
      this.input++;
      this.c.popped();
      if (this.input >= this.seq.length) {
        this.score = this.seq.length;
        this.fx.text(this.W / 2, this.H * 0.2, `${this.seq.length} in a row!`, '#5aff8a', 26);
        audio.play('ding');
        this.wait = 0.8;
        this.extend();
      }
      return;
    }
  }
  hud(): Hud { return { left: `Best run ${this.score}`, center: 'Memory Pops', right: `Length ${this.seq.length}` }; }
  hint = 'Watch the balloons sing, then repeat the tune';
}

