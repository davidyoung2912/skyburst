// Eight more challenging arcade games.
import { audio } from '../game/audio';
import { BalloonDef } from '../game/types';
import { ArcadeCtx, ArcadeGame, B, BASIC, drawBalloon, Fx, hills, Hud, popNote, sky } from './engine';

type C = CanvasRenderingContext2D;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const hearts = (n: number, max = 3) => '♥'.repeat(Math.max(0, n)) + '♡'.repeat(Math.max(0, max - n));

/* ═════════════ 9. BALLOON BREAKOUT ═════════════ */
export class Breakout implements ArcadeGame {
  id = 'breakout' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  px = 0; pw = 110; balls: { x: number; y: number; vx: number; vy: number; stuck: boolean }[] = [];
  bricks: { x: number; y: number; d: BalloonDef; hp: number; w: number; h: number }[] = [];
  drops: { x: number; y: number; k: 'multi' | 'wide' | 'gold' }[] = [];
  lives = 3; level = 0; wideT = 0; speed = 360;
  constructor(public mode = 'classic') { if (mode === 'practice') this.lives = 6; if (mode === 'overdrive') this.lives = 2; }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; this.px = this.W / 2; this.nextLevel(); }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  nextLevel() {
    this.level++;
    this.bricks = [];
    const cols = Math.max(7, Math.min(12, Math.floor(this.W / 60))), rows = Math.min(7, 3 + this.level);
    const bw = (this.W - 40) / cols, bh = Math.min(38, (this.H * 0.45) / rows);
    for (let r = 0; r < rows; r++) for (let c2 = 0; c2 < cols; c2++) {
      if (this.level > 2 && Math.random() < 0.08) continue;
      const tough = Math.random();
      const d = r === 0 && this.level > 1 ? B.ceramic : tough < 0.08 + this.level * 0.03 ? B.lead : B[pick(['red', 'blue', 'green', 'yellow', 'pink', 'purple'])];
      this.bricks.push({ x: 20 + (c2 + 0.5) * bw, y: 60 + (r + 0.5) * bh, d, hp: d === B.ceramic ? 3 : d === B.lead ? 2 : 1, w: bw, h: bh });
    }
    this.speed = (340 + this.level * 30) * (this.mode === 'practice' ? 0.85 : this.mode === 'overdrive' ? 1.3 : 1);
    this.balls = [{ x: this.px, y: this.H - 60, vx: 0, vy: 0, stuck: true }];
    if (this.level > 1) { this.fx.text(this.W / 2, this.H / 2, `LEVEL ${this.level}`, '#ffd23a', 40); audio.play('fanfare', 0.6); }
  }
  update(dt: number) {
    if (this.over) return;
    this.wideT -= dt;
    const pw = this.wideT > 0 ? this.pw * 1.7 : this.pw;
    const py = this.H - 40;
    for (const b of this.balls) {
      if (b.stuck) { b.x = this.px; b.y = py - 14; continue; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < 8 || b.x > this.W - 8) { b.vx *= -1; b.x = Math.max(8, Math.min(this.W - 8, b.x)); audio.play('tick', 0.4); }
      if (b.y < 50) { b.vy = Math.abs(b.vy); audio.play('tick', 0.4); }
      if (b.vy > 0 && b.y > py - 10 && b.y < py + 8 && Math.abs(b.x - this.px) < pw / 2 + 6) {
        const k = (b.x - this.px) / (pw / 2);
        const a = -Math.PI / 2 + k * 1.05;
        b.vx = Math.cos(a) * this.speed; b.vy = Math.sin(a) * this.speed;
        audio.play('thump', 0.5);
      }
      for (const br of this.bricks) {
        if (br.hp <= 0) continue;
        if (Math.abs(b.x - br.x) < br.w / 2 + 6 && Math.abs(b.y - br.y) < br.h / 2 + 6) {
          const dx = (b.x - br.x) / br.w, dy = (b.y - br.y) / br.h;
          if (Math.abs(dx) > Math.abs(dy)) b.vx = Math.sign(dx) * Math.abs(b.vx); else b.vy = Math.sign(dy) * Math.abs(b.vy);
          br.hp--;
          if (br.hp <= 0) {
            this.score += br.d === B.ceramic ? 5 : br.d === B.lead ? 3 : 1;
            this.fx.burst(br.x, br.y, br.d, 10); popNote(this.score % 14); this.c.popped();
            const r = Math.random();
            if (r < 0.1) this.drops.push({ x: br.x, y: br.y, k: r < 0.035 ? 'multi' : r < 0.07 ? 'wide' : 'gold' });
          } else { audio.play('clink'); this.fx.sparks(b.x, b.y, '#ffffff', 5); }
          break;
        }
      }
    }
    const lost = this.balls.filter((b) => b.y > this.H + 20);
    this.balls = this.balls.filter((b) => b.y <= this.H + 20);
    if (lost.length && this.balls.length === 0) {
      this.lives--; audio.play('leak'); this.fx.shake = 6;
      if (this.lives <= 0) { this.over = true; audio.play('lose'); return; }
      this.balls = [{ x: this.px, y: py - 14, vx: 0, vy: 0, stuck: true }];
    }
    for (const d of this.drops) {
      d.y += 140 * dt;
      if (d.y > py - 10 && d.y < py + 10 && Math.abs(d.x - this.px) < pw / 2 + 10) {
        d.y = this.H + 99;
        if (d.k === 'gold') { this.score += 10; this.fx.coins(d.x, d.y - 99); audio.play('coin'); this.fx.text(d.x, py - 40, '+10', '#ffe066', 22); }
        if (d.k === 'wide') { this.wideT = 12; audio.play('upgrade'); this.fx.text(d.x, py - 40, 'WIDE!', '#5affc8', 24); }
        if (d.k === 'multi') { const b0 = this.balls[0]; if (b0) for (const o of [-0.5, 0.5]) this.balls.push({ x: b0.x, y: b0.y, vx: Math.cos(-Math.PI / 2 + o) * this.speed, vy: Math.sin(-Math.PI / 2 + o) * this.speed, stuck: false }); audio.play('bonus'); this.fx.text(d.x, py - 40, 'MULTI!', '#ff6aff', 24); }
      }
    }
    this.drops = this.drops.filter((d) => d.y < this.H + 20);
    if (this.bricks.every((b) => b.hp <= 0)) { this.score += 25; this.nextLevel(); }
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'arcade');
    for (const br of this.bricks) if (br.hp > 0) drawBalloon(x, br.d, br.x, br.y, Math.min(br.w, br.h * 1.3) / 38, t + br.x, { string: false, alpha: br.d === B.lead && br.hp === 1 ? 0.6 : undefined });
    for (const d of this.drops) { x.fillStyle = d.k === 'gold' ? '#ffd23a' : d.k === 'wide' ? '#5affc8' : '#ff6aff'; x.beginPath(); x.arc(d.x, d.y, 10, 0, 6.28); x.fill(); x.fillStyle = '#1a1030'; x.font = '12px "Lilita One", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(d.k === 'gold' ? '$' : d.k === 'wide' ? '↔' : '×3', d.x, d.y + 1); }
    const pw = this.wideT > 0 ? this.pw * 1.7 : this.pw, py = this.H - 40;
    const g = x.createLinearGradient(0, py - 8, 0, py + 8); g.addColorStop(0, '#ffdf5a'); g.addColorStop(1, '#c8701a');
    x.fillStyle = g; x.beginPath(); x.roundRect(this.px - pw / 2, py - 7, pw, 14, 7); x.fill();
    for (const b of this.balls) {
      x.save(); x.translate(b.x, b.y); x.rotate(t * 10);
      x.fillStyle = '#c8ccd8'; for (let k = 0; k < 8; k++) { x.rotate(Math.PI / 4); x.beginPath(); x.moveTo(0, -11); x.lineTo(3, -5); x.lineTo(-3, -5); x.fill(); }
      x.fillStyle = '#6a6e7a'; x.beginPath(); x.arc(0, 0, 6, 0, 6.28); x.fill(); x.restore();
    }
    if (this.balls.some((b) => b.stuck)) { x.fillStyle = '#fff'; x.font = '18px "Lilita One", sans-serif'; x.textAlign = 'center'; x.fillText('Tap to launch', this.W / 2, this.H - 80); }
  }
  down(px: number) { this.px = px; for (const b of this.balls) if (b.stuck) { b.stuck = false; const a = -Math.PI / 2 + rnd(-0.4, 0.4); b.vx = Math.cos(a) * this.speed; b.vy = Math.sin(a) * this.speed; audio.play('whoosh', 0.5); } }
  move(px: number) { this.px = Math.max(40, Math.min(this.W - 40, px)); }
  hud(): Hud { return { left: `${this.score} pts`, center: `Breakout · L${this.level}`, right: hearts(this.lives) }; }
  hint = 'Drag to move the paddle · lead takes 2 hits, ceramic 3 · catch power-ups';
}

/* ═════════════ 10. DART DASH ═════════════ */
export class DartDash implements ArcadeGame {
  id = 'dash' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  y = 0; vy = 0; cols: { x: number; gap: number; size: number; passed: boolean; gold: { y: number; got: boolean } | null }[] = []; spawn = 0; speed = 190; started = false; dist = 0;
  constructor(public mode = 'classic') {}
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; this.y = this.H / 2; }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  get px() { return this.W * 0.25; }
  update(dt: number) {
    if (this.over) return;
    if (!this.started) { this.y = this.H / 2 + Math.sin(performance.now() / 300) * 8; return; }
    this.dist += dt;
    this.speed = (190 + this.dist * 4) * (this.mode === 'cruise' ? 0.8 : this.mode === 'storm' ? 1.25 : 1);
    this.vy += 1100 * dt; this.y += this.vy * dt;
    this.spawn -= dt;
    if (this.spawn <= 0) {
      const size = Math.max(115, 190 - this.dist * 1.6) + (this.mode === 'cruise' ? 35 : this.mode === 'storm' ? -15 : 0);
      const gap = rnd(70 + size / 2, this.H - 70 - size / 2);
      this.cols.push({ x: this.W + 40, gap, size, passed: false, gold: Math.random() < 0.45 ? { y: gap + rnd(-size / 4, size / 4), got: false } : null });
      this.spawn = Math.max(1.05, 1.7 - this.dist * 0.01);
    }
    for (const c of this.cols) {
      c.x -= this.speed * dt;
      if (!c.passed && c.x < this.px) { c.passed = true; this.score++; audio.noteStep(this.score % 10, 0.6); }
      if (c.gold && !c.gold.got && Math.hypot(c.x - this.px, c.gold.y - this.y) < 26) { c.gold.got = true; this.score += 3; this.fx.coins(c.x, c.gold.y); this.fx.text(c.x, c.gold.y - 20, '+3', '#ffe066', 22); audio.play('coin'); this.c.popped(); }
      if (Math.abs(c.x - this.px) < 26 && (this.y < c.gap - c.size / 2 + 14 || this.y > c.gap + c.size / 2 - 14)) this.crash();
    }
    this.cols = this.cols.filter((c) => c.x > -60);
    if (this.y < 10 || this.y > this.H - 30) this.crash();
  }
  crash() {
    if (this.over) return;
    this.over = true; this.fx.sparks(this.px, this.y, '#ffffff', 20); this.fx.shake = 10;
    audio.play('clink'); audio.play('buzz');
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'day');
    hills(x, this.W, this.H, 0.6);
    for (const c of this.cols) {
      for (let yy = 16; yy < this.H; yy += 30) {
        if (yy > c.gap - c.size / 2 && yy < c.gap + c.size / 2) continue;
        drawBalloon(x, B.lead, c.x, yy, 0.95, t + yy, { string: false });
      }
      if (c.gold && !c.gold.got) drawBalloon(x, B.yellow, c.x, c.gold.y, 0.9, t, { gold: true, string: false });
    }
    x.save(); x.translate(this.px, this.y); x.rotate(Math.max(-0.6, Math.min(1, this.vy / 600)));
    x.fillStyle = '#e8ecf4'; x.fillRect(-18, -3, 30, 6);
    x.fillStyle = '#c8ccd8'; x.beginPath(); x.moveTo(12, -6); x.lineTo(24, 0); x.lineTo(12, 6); x.fill();
    x.fillStyle = '#ff5a5a'; x.beginPath(); x.moveTo(-18, 0); x.lineTo(-26, -9); x.lineTo(-12, 0); x.lineTo(-26, 9); x.fill();
    x.restore();
    if (!this.started) { x.fillStyle = '#fff'; x.font = '22px "Lilita One", sans-serif'; x.textAlign = 'center'; x.fillText('Tap to flap', this.W / 2, this.H * 0.75); }
  }
  down() { if (this.over) return; this.started = true; this.vy = -360; audio.play('whoosh', 0.35); }
  hud(): Hud { return { left: `${this.score} pts`, center: 'Dart Dash', right: `${Math.floor(this.dist)}s` }; }
  hint = 'Tap to flap through the gaps · don\'t touch the Lead · grab gold';
}

/* ═════════════ 11. ORBIT DEFENSE ═════════════ */
export class OrbitDefense implements ArcadeGame {
  id = 'orbit' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  aim = 0; firing = false; fireT = 0; hp = 10; wave = 0; waveLeft = 0; spawnT = 0; between = 2;
  constructor(public mode = 'classic') { if (mode === 'bunker') this.hp = 20; if (mode === 'siege') this.hp = 6; }
  bs: { a: number; r: number; v: number; d: BalloonDef; hp: number; max: number }[] = [];
  shots: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  get cx() { return this.W / 2; }
  get cy() { return this.H / 2 + 14; }
  get R() { return Math.hypot(this.W, this.H) / 2 + 30; }
  startWave() { this.wave++; this.waveLeft = 8 + this.wave * 4; this.fx.text(this.cx, this.cy - 70, `WAVE ${this.wave}`, '#ffd23a', 34); audio.play('wave'); }
  update(dt: number) {
    if (this.over) return;
    if (this.waveLeft <= 0 && this.bs.length === 0) { this.between -= dt; if (this.between <= 0) { this.startWave(); this.between = 2.5; } }
    if (this.waveLeft > 0) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.waveLeft--;
        const boss = this.wave % 4 === 0 && this.waveLeft === 0;
        const pool = ['red', 'blue', 'green', 'yellow', 'pink', 'black', 'zebra', 'rainbow', 'ceramic', 'lead'].slice(0, 3 + this.wave);
        const d = boss ? B.blimp : B[pick(pool)];
        const hp = boss ? 30 + this.wave * 6 : d.id === 'ceramic' ? 6 : d.id === 'lead' ? 4 : 1 + Math.floor(BASIC.indexOf(d.id) / 2);
        this.bs.push({ a: Math.random() * 6.28, r: this.R, v: (boss ? 26 : rnd(40, 70) + this.wave * 4) * (this.mode === 'bunker' ? 0.8 : this.mode === 'siege' ? 1.3 : 1), d, hp, max: hp });
        this.spawnT = Math.max(0.25, 1.1 - this.wave * 0.07) * (this.mode === 'siege' ? 0.75 : 1);
      }
    }
    this.fireT -= dt;
    if (this.firing && this.fireT <= 0) {
      this.fireT = 0.11;
      this.shots.push({ x: this.cx + Math.cos(this.aim) * 28, y: this.cy + Math.sin(this.aim) * 28, vx: Math.cos(this.aim) * 700, vy: Math.sin(this.aim) * 700, life: 1.2 });
      audio.play('gun', 0.5);
    }
    for (const s of this.shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
    for (const b of this.bs) {
      b.r -= b.v * dt;
      const bx = this.cx + Math.cos(b.a) * b.r, by = this.cy + Math.sin(b.a) * b.r;
      for (const s of this.shots) if (s.life > 0 && Math.hypot(s.x - bx, s.y - by) < b.d.size * (b.d.blimp ? 0.9 : 1.2) + 4) {
        s.life = 0; b.hp--;
        if (b.hp <= 0) { this.score += b.max; this.fx.burst(bx, by, b.d, b.d.blimp ? 30 : 10); if (b.d.blimp) { this.fx.explode(bx, by, 80); audio.play('blimpPop'); } else popNote(this.score % 12, b.max > 2); this.c.popped(); }
        else { audio.play('clink', 0.4); this.fx.sparks(s.x, s.y, '#fff', 3); }
      }
      if (b.r < 34 && b.hp > 0) { this.hp -= b.d.blimp ? 5 : Math.min(3, b.hp); b.hp = 0; this.fx.shake = 8; audio.play('leak'); this.fx.ring(this.cx, this.cy, 30, '#ff4a4a', 200, 0.4, 5); if (this.hp <= 0) { this.over = true; this.fx.explode(this.cx, this.cy, 100, true); audio.play('lose'); } }
    }
    this.bs = this.bs.filter((b) => b.hp > 0);
    this.shots = this.shots.filter((s) => s.life > 0);
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'night');
    x.strokeStyle = 'rgba(255,255,255,0.08)'; for (const r of [80, 160, 240]) { x.beginPath(); x.arc(this.cx, this.cy, r, 0, 6.28); x.stroke(); }
    for (const b of this.bs) {
      const bx = this.cx + Math.cos(b.a) * b.r, by = this.cy + Math.sin(b.a) * b.r;
      drawBalloon(x, b.d, bx, by, b.d.blimp ? 1 : 1.1, t + b.a, { string: false });
      if (b.max > 1) { x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(bx - 16, by - b.d.size - 12, 32, 4); x.fillStyle = '#ff5a5a'; x.fillRect(bx - 16, by - b.d.size - 12, 32 * b.hp / b.max, 4); }
    }
    x.save(); x.globalCompositeOperation = 'lighter';
    for (const s of this.shots) { x.strokeStyle = '#ffd36b'; x.lineWidth = 3; x.beginPath(); x.moveTo(s.x, s.y); x.lineTo(s.x - s.vx * 0.02, s.y - s.vy * 0.02); x.stroke(); }
    x.restore();
    x.save(); x.translate(this.cx, this.cy);
    x.fillStyle = '#3a4250'; x.beginPath(); x.arc(0, 0, 30, 0, 6.28); x.fill();
    x.strokeStyle = this.hp > 3 ? '#5aff8a' : '#ff4a4a'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 34, -Math.PI / 2, -Math.PI / 2 + (this.hp / 10) * 6.28); x.stroke();
    x.rotate(this.aim); x.fillStyle = '#c8ccd8'; x.fillRect(4, -5, 30, 10); x.fillStyle = '#ffcf4a'; x.beginPath(); x.arc(0, 0, 12, 0, 6.28); x.fill();
    x.restore();
  }
  setAim(px: number, py: number) { this.aim = Math.atan2(py - this.cy, px - this.cx); }
  down(px: number, py: number) { this.setAim(px, py); this.firing = true; }
  move(px: number, py: number, d: boolean) { if (d) this.setAim(px, py); }
  up() { this.firing = false; }
  hud(): Hud { return { left: `${this.score} pts`, center: `Orbit Defense · Wave ${this.wave}`, right: `Core ${this.hp}/10`, bar: this.hp / 10 }; }
  hint = 'Hold and drag to aim and fire in any direction · protect the core';
}

/* ═════════════ 12. SKY SERPENT ═════════════ */
export class SkySerpent implements ArcadeGame {
  id = 'serpent' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  hx = 0; hy = 0; ang = 0; target: { x: number; y: number } | null = null; trail: { x: number; y: number }[] = []; len = 8; speed = 150;
  food: { x: number; y: number; d: BalloonDef; gold: boolean; ph: number }[] = []; rocks: { x: number; y: number; ph: number }[] = []; rockT = 6;
  constructor(public mode = 'classic') { if (mode === 'zen') this.rockT = 1e9; }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; this.hx = this.W / 2; this.hy = this.H / 2; for (let i = 0; i < 5; i++) this.addFood(); }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  addFood() { this.food.push({ x: rnd(40, this.W - 40), y: rnd(70, this.H - 40), d: B[pick(BASIC.slice(0, 8))], gold: Math.random() < 0.12, ph: Math.random() * 6 }); }
  update(dt: number) {
    if (this.over) return;
    if (this.target) {
      const want = Math.atan2(this.target.y - this.hy, this.target.x - this.hx);
      let d = want - this.ang; while (d > Math.PI) d -= 6.28; while (d < -Math.PI) d += 6.28;
      this.ang += Math.sign(d) * Math.min(Math.abs(d), dt * 4.5);
    }
    this.speed = (150 + this.score * 1.5) * (this.mode === 'rush' ? 1.35 : 1);
    this.hx += Math.cos(this.ang) * this.speed * dt; this.hy += Math.sin(this.ang) * this.speed * dt;
    if (this.hx < 0) this.hx += this.W; if (this.hx > this.W) this.hx -= this.W;
    if (this.hy < 50) this.hy += this.H - 50; if (this.hy > this.H) this.hy -= this.H - 50;
    this.trail.unshift({ x: this.hx, y: this.hy });
    const maxPts = this.len * 6;
    if (this.trail.length > maxPts) this.trail.length = maxPts;
    for (const f of this.food) {
      f.ph += dt * 2;
      if (Math.hypot(f.x - this.hx, f.y - this.hy) < 22) {
        f.x = -999;
        const pts = f.gold ? 5 : 1;
        this.score += pts; this.len += f.gold ? 3 : 1;
        this.fx.burst(f.x + 999 - 999 + this.hx, this.hy, f.d, 10);
        if (f.gold) { this.fx.coins(this.hx, this.hy); audio.play('coin'); }
        popNote(this.score % 14); this.c.popped();
        this.fx.text(this.hx, this.hy - 20, `+${pts}`, f.gold ? '#ffe066' : '#fff', 18);
      }
    }
    this.food = this.food.filter((f) => f.x > -900);
    while (this.food.length < 5) this.addFood();
    this.rockT -= dt;
    if (this.rockT <= 0) { this.rockT = this.mode === 'zen' ? 1e9 : Math.max(2.5, 7 - this.score * 0.06); let rx = 0, ry = 0; do { rx = rnd(40, this.W - 40); ry = rnd(70, this.H - 40); } while (Math.hypot(rx - this.hx, ry - this.hy) < 120); this.rocks.push({ x: rx, y: ry, ph: 0 }); audio.play('clink', 0.4); }
    for (const r of this.rocks) { r.ph += dt; if (r.ph > 0.6 && Math.hypot(r.x - this.hx, r.y - this.hy) < 24) this.die(); }
    for (let i = 24; i < this.trail.length; i += 3) if (Math.hypot(this.trail[i].x - this.hx, this.trail[i].y - this.hy) < 9) { this.die(); break; }
  }
  die() { if (this.over) return; this.over = true; this.fx.shake = 10; audio.play('buzz'); for (let i = 0; i < this.trail.length; i += 6) this.fx.sparks(this.trail[i].x, this.trail[i].y, '#8affff', 2); }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'arcade');
    for (const f of this.food) drawBalloon(x, f.d, f.x, f.y + Math.sin(f.ph) * 4, 1, f.ph, { gold: f.gold, string: false });
    for (const r of this.rocks) { x.globalAlpha = Math.min(1, r.ph * 1.7); drawBalloon(x, B.lead, r.x, r.y, 1.2, t, { string: false }); x.globalAlpha = 1; }
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    for (let i = this.trail.length - 1; i > 0; i -= 2) {
      const p = this.trail[i], q = this.trail[i - 1] ?? p;
      if (Math.abs(p.x - q.x) > 50 || Math.abs(p.y - q.y) > 50) continue;
      x.strokeStyle = `hsl(${(i * 4 + t * 120) % 360} 90% 60%)`; x.lineWidth = 10 - (i / this.trail.length) * 5;
      x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke();
    }
    x.restore();
    x.save(); x.translate(this.hx, this.hy); x.rotate(this.ang);
    x.fillStyle = '#e8ecf4'; x.beginPath(); x.moveTo(16, 0); x.lineTo(-6, -8); x.lineTo(-6, 8); x.fill();
    x.fillStyle = '#ff5a5a'; x.beginPath(); x.arc(2, -3, 2, 0, 6.28); x.arc(2, 3, 2, 0, 6.28); x.fill();
    x.restore();
  }
  down(px: number, py: number) { this.target = { x: px, y: py }; }
  move(px: number, py: number, d: boolean) { if (d) this.target = { x: px, y: py }; }
  up() { this.target = null; }
  hud(): Hud { return { left: `${this.score} pts`, center: 'Sky Serpent', right: `Length ${this.len}` }; }
  hint = 'Hold to steer toward your finger · eat balloons to grow · avoid Lead and your tail';
}

/* ═════════════ 13. BEAT POP ═════════════ */
export class BeatPop implements ArcadeGame {
  id = 'beat' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  notes: { lane: number; t: number; hit: boolean; miss: boolean }[] = []; time = -1.5; bpm = 112; combo = 0; best = 0; judge = ''; judgeT = 0; length = 64; flash = [0, 0, 0, 0];
  static COLS = ['red', 'blue', 'green', 'yellow'];
  constructor(public mode: string = 'normal') {}
  init(c: ArcadeCtx) {
    this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx;
    if (this.mode === 'hard') this.bpm = 132; else if (this.mode === 'easy') this.bpm = 96; else if (this.mode === 'expert') this.bpm = 150;
    const beat = 60 / this.bpm;
    let lastLane = 0;
    for (let i = 4; i < this.length / beat; i++) {
      const tt = i * beat;
      const dens = Math.min(0.9, 0.45 + tt / this.length * 0.5) + (this.mode === 'hard' ? 0.1 : this.mode === 'expert' ? 0.15 : this.mode === 'easy' ? -0.12 : 0);
      if (Math.random() < dens) { let l = Math.floor(Math.random() * 4); if (l === lastLane && Math.random() < 0.5) l = (l + 1) % 4; lastLane = l; this.notes.push({ lane: l, t: tt, hit: false, miss: false }); }
      if (tt > 16 && Math.random() < (this.mode === 'expert' ? 0.45 : this.mode === 'hard' ? 0.35 : this.mode === 'easy' ? 0.06 : 0.18)) this.notes.push({ lane: (lastLane + 2) % 4, t: tt, hit: false, miss: false });
      if (tt > 24 && Math.random() < (this.mode === 'expert' ? 0.4 : this.mode === 'hard' ? 0.3 : this.mode === 'easy' ? 0 : 0.12)) this.notes.push({ lane: Math.floor(Math.random() * 4), t: tt + beat / 2, hit: false, miss: false });
    }
  }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  get lineY() { return this.H * 0.22; }
  get travel() { return 1.6; }
  laneX(l: number) { const w = Math.min(this.W * 0.7, 520); return this.W / 2 - w / 2 + (l + 0.5) * (w / 4); }
  update(dt: number) {
    if (this.over) return;
    const prev = this.time;
    this.time += dt;
    const beat = 60 / this.bpm;
    if (Math.floor(this.time / beat) !== Math.floor(prev / beat) && this.time > 0) audio.play(Math.floor(this.time / beat) % 4 === 0 ? 'thump' : 'tick', 0.35);
    for (const n of this.notes) if (!n.hit && !n.miss && this.time - n.t > 0.18) { n.miss = true; this.combo = 0; this.judge = 'MISS'; this.judgeT = 0.5; audio.play('leak', 0.3); }
    this.judgeT -= dt;
    for (let i = 0; i < 4; i++) this.flash[i] = Math.max(0, this.flash[i] - dt * 4);
    if (this.time > this.length + 1) { this.over = true; audio.play('fanfare'); }
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'arcade');
    const beat = 60 / this.bpm, pulse = 1 - ((this.time % beat) / beat);
    for (let l = 0; l < 4; l++) {
      const lx = this.laneX(l), w = Math.min(this.W * 0.7, 520) / 4;
      x.fillStyle = `rgba(255,255,255,${0.04 + this.flash[l] * 0.25})`; x.fillRect(lx - w / 2 + 3, 40, w - 6, this.H - 40);
      x.strokeStyle = `rgba(255,255,255,${0.4 + pulse * 0.4})`; x.lineWidth = 3; x.beginPath(); x.arc(lx, this.lineY, 24 + pulse * 3, 0, 6.28); x.stroke();
    }
    for (const n of this.notes) {
      if (n.hit) continue;
      const k = (n.t - this.time) / this.travel;
      if (k > 1.1 || k < -0.3) continue;
      const y = this.lineY + k * (this.H - this.lineY);
      drawBalloon(x, B[BeatPop.COLS[n.lane]], this.laneX(n.lane), y, 1.15, t, { alpha: n.miss ? 0.3 : 1, string: false });
    }
    if (this.judgeT > 0) { x.font = '30px "Lilita One", sans-serif'; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = 'rgba(0,0,0,.6)'; const c = this.judge === 'PERFECT' ? '#ffd23a' : this.judge === 'GOOD' ? '#5aff8a' : '#ff5a7a'; x.strokeText(this.judge, this.W / 2, this.H * 0.55); x.fillStyle = c; x.fillText(this.judge, this.W / 2, this.H * 0.55); }
    const prog = Math.max(0, Math.min(1, this.time / this.length));
    x.fillStyle = 'rgba(255,255,255,.15)'; x.fillRect(0, this.H - 6, this.W, 6); x.fillStyle = '#ff6aff'; x.fillRect(0, this.H - 6, this.W * prog, 6);
  }
  down(px: number) {
    if (this.over) return;
    const w = Math.min(this.W * 0.7, 520);
    const lane = Math.max(0, Math.min(3, Math.floor((px - (this.W / 2 - w / 2)) / (w / 4))));
    this.flash[lane] = 1;
    let best: (typeof this.notes)[number] | null = null, bd = 1;
    for (const n of this.notes) if (n.lane === lane && !n.hit && !n.miss) { const d = Math.abs(n.t - this.time); if (d < bd) { bd = d; best = n; } }
    if (best && bd < 0.16) {
      best.hit = true;
      const perfect = bd < 0.06;
      this.combo++; this.best = Math.max(this.best, this.combo);
      const pts = (perfect ? 3 : 1) * (1 + Math.floor(this.combo / 10));
      this.score += pts;
      this.judge = perfect ? 'PERFECT' : 'GOOD'; this.judgeT = 0.4;
      audio.noteStep([0, 2, 4, 7][lane] + (this.combo % 3) * 2, 1, 'square');
      this.fx.burst(this.laneX(lane), this.lineY, B[BeatPop.COLS[lane]], perfect ? 14 : 8);
      this.c.popped();
    } else { audio.play('buzz', 0.3); this.combo = 0; }
  }
  hud(): Hud { return { left: `${this.score} pts`, center: this.combo >= 10 ? `${this.combo} combo ×${1 + Math.floor(this.combo / 10)}` : 'Beat Pop', right: `Best combo ${this.best}` }; }
  hint = 'Tap a lane as its balloon reaches the ring · hit on the beat for PERFECT';
}

/* ═════════════ 14. CHAIN REACTION ═════════════ */
export class ChainReaction implements ArcadeGame {
  id = 'chain' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  level = 0; tries = 3; bs: { x: number; y: number; vx: number; vy: number; d: BalloonDef; dead: boolean; ph: number }[] = [];
  blasts: { x: number; y: number; t: number; max: number }[] = []; used = false; popped = 0; goal = 0; settle = 0; chainN = 0;
  constructor(public mode = 'classic') { if (mode === 'forgiving') this.tries = 5; if (mode === 'tight') this.tries = 2; }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; this.start(true); }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  start(advance: boolean) {
    if (advance) this.level++;
    const n = 6 + this.level * 4;
    this.goal = Math.min(n - 1, Math.ceil(n * (0.25 + this.level * 0.05) * (this.mode === 'tight' ? 1.18 : this.mode === 'forgiving' ? 0.85 : 1)));
    this.bs = Array.from({ length: n }, () => ({ x: rnd(30, this.W - 30), y: rnd(70, this.H - 30), vx: rnd(-60, 60), vy: rnd(-60, 60), d: B[pick(BASIC.slice(0, 9))], dead: false, ph: rnd(0, 100) }));
    this.blasts = []; this.used = false; this.popped = 0; this.settle = 0; this.chainN = 0;
    this.fx.text(this.W / 2, this.H / 2, `Level ${this.level}: pop ${this.goal} of ${n}`, '#ffffff', 26);
  }
  update(dt: number) {
    if (this.over) return;
    for (const b of this.bs) if (!b.dead) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < 20) { b.x = 20; b.vx = Math.abs(b.vx); } else if (b.x > this.W - 20) { b.x = this.W - 20; b.vx = -Math.abs(b.vx); } if (b.y < 60) { b.y = 60; b.vy = Math.abs(b.vy); } else if (b.y > this.H - 20) { b.y = this.H - 20; b.vy = -Math.abs(b.vy); } }
    for (const bl of this.blasts) {
      bl.t += dt;
      const r = bl.t < 0.4 ? (bl.t / 0.4) * bl.max : bl.t < 2 ? bl.max : bl.max * (1 - (bl.t - 2) / 0.5);
      for (const b of this.bs) if (!b.dead && Math.hypot(b.x - bl.x, b.y - bl.y) < r + 12) {
        b.dead = true; this.popped++; this.chainN++; this.score += this.chainN;
        this.fx.burst(b.x, b.y, b.d, 8); popNote(this.chainN); this.c.popped();
        this.blasts.push({ x: b.x, y: b.y, t: 0, max: 46 });
      }
    }
    this.blasts = this.blasts.filter((b) => b.t < 2.5);
    if (this.used && this.blasts.length === 0) {
      this.settle += dt;
      if (this.settle > 0.5) {
        if (this.popped >= this.goal) { this.score += 20 * this.level; audio.play('fanfare', 0.6); this.fx.text(this.W / 2, this.H / 2 - 40, 'CLEARED!', '#5aff8a', 36); this.start(true); }
        else { this.tries--; audio.play('buzz'); if (this.tries <= 0) { this.over = true; audio.play('lose'); } else { this.fx.text(this.W / 2, this.H / 2 - 40, `${this.popped}/${this.goal} — try again`, '#ff6a7a', 28); this.start(false); } }
      }
    }
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'night');
    for (const bl of this.blasts) {
      const r = bl.t < 0.4 ? (bl.t / 0.4) * bl.max : bl.t < 2 ? bl.max : bl.max * (1 - (bl.t - 2) / 0.5);
      const g = x.createRadialGradient(bl.x, bl.y, 2, bl.x, bl.y, Math.max(3, r));
      g.addColorStop(0, 'rgba(255,240,180,0.9)'); g.addColorStop(0.7, 'rgba(255,140,60,0.45)'); g.addColorStop(1, 'rgba(255,90,40,0)');
      x.fillStyle = g; x.beginPath(); x.arc(bl.x, bl.y, Math.max(3, r), 0, 6.28); x.fill();
    }
    for (const b of this.bs) if (!b.dead) drawBalloon(x, b.d, b.x, b.y, 0.9, t + b.ph, { string: false });
    if (!this.used) { x.fillStyle = 'rgba(255,255,255,0.8)'; x.font = '18px "Lilita One", sans-serif'; x.textAlign = 'center'; x.fillText('One tap — make it count', this.W / 2, this.H - 24); }
  }
  down(px: number, py: number) { if (this.used || this.over) return; this.used = true; this.blasts.push({ x: px, y: py, t: 0, max: 60 }); audio.play('boom'); }
  hud(): Hud { return { left: `${this.score} pts`, center: `Level ${this.level} · ${this.popped}/${this.goal}`, right: `${this.tries} tries`, bar: Math.min(1, this.popped / Math.max(1, this.goal)), res: this.tries }; }
  hint = 'One tap sets off a blast · every popped balloon explodes too · hit the goal';
}

/* ═════════════ 15. WHACK-A-POP ═════════════ */
export class WhackAPop implements ArcadeGame {
  id = 'whack' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  holes: { up: number; t: number; d: BalloonDef | null; kind: '' | 'bomb' | 'gold' | 'lead'; hp: number; dur: number }[] = []; time = 45; spawnT = 0.5; combo = 0; lastTick = 99; elapsed = 0;
  constructor(public mode = 'classic') { if (mode === 'frenzy') this.time = 30; if (mode === 'zen') this.time = 75; }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; for (let i = 0; i < 9; i++) this.holes.push({ up: 0, t: 0, d: null, kind: '', hp: 0, dur: 0 }); }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  pos(i: number): [number, number] { const cw = Math.min(this.W / 3.4, 200), ch = Math.min((this.H - 70) / 3.1, 130); return [this.W / 2 + ((i % 3) - 1) * cw, 70 + ch * 0.6 + Math.floor(i / 3) * ch]; }
  update(dt: number) {
    if (this.over) return;
    this.elapsed += dt; this.time -= dt;
    const sec = Math.ceil(this.time);
    if (sec <= 5 && sec !== this.lastTick && sec > 0) { this.lastTick = sec; audio.play('tick'); }
    if (this.time <= 0) { this.over = true; audio.play('whistle'); return; }
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      const free = this.holes.map((h, i) => (h.d ? -1 : i)).filter((i) => i >= 0);
      if (free.length) {
        const h = this.holes[pick(free)], r = Math.random();
        h.kind = this.mode === 'zen' ? (r < 0.08 ? 'gold' : r < 0.2 ? 'lead' : '') : r < (this.mode === 'frenzy' ? 0.2 : 0.12) ? 'bomb' : r < 0.18 + (this.mode === 'frenzy' ? 0.08 : 0) ? 'gold' : r < 0.3 + (this.mode === 'frenzy' ? 0.08 : 0) ? 'lead' : '';
        h.d = h.kind === 'bomb' ? B.black : h.kind === 'gold' ? B.yellow : h.kind === 'lead' ? B.lead : B[pick(BASIC.slice(0, 7))];
        h.hp = h.kind === 'lead' ? 2 : 1; h.t = 0; h.dur = Math.max(0.55, 1.4 - this.elapsed * 0.02) * (this.mode === 'frenzy' ? 0.7 : this.mode === 'zen' ? 1.3 : 1);
      }
      this.spawnT = Math.max(0.22, 0.75 - this.elapsed * 0.012) * (this.mode === 'frenzy' ? 0.65 : 1);
    }
    for (const h of this.holes) {
      if (!h.d) { h.up = Math.max(0, h.up - dt * 6); continue; }
      h.t += dt; h.up = Math.min(1, h.up + dt * 8);
      if (h.t > h.dur) { if (h.kind !== 'bomb' && h.kind !== '') { /* missed special */ } if (h.kind === '' || h.kind === 'lead') this.combo = 0; h.d = null; }
    }
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'day');
    hills(x, this.W, this.H, 1.6);
    for (let i = 0; i < 9; i++) {
      const [hx, hy] = this.pos(i), h = this.holes[i];
      x.fillStyle = 'rgba(255,255,255,0.85)';
      for (const [dx, dy, r] of [[-26, 8, 20], [0, 4, 26], [26, 8, 20], [0, 16, 22]]) { x.beginPath(); x.arc(hx + dx, hy + dy + 20, r, 0, 6.28); x.fill(); }
      if (h.d || h.up > 0) {
        x.save(); x.beginPath(); x.rect(hx - 60, hy - 90, 120, 110); x.clip();
        const d = h.d ?? B.red;
        drawBalloon(x, d, hx, hy + 20 - h.up * 40, 1.4, t, { gold: h.kind === 'gold', string: false });
        if (h.kind === 'bomb') { x.fillStyle = '#fff'; x.font = '22px "Lilita One", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('☠', hx, hy + 20 - h.up * 40); }
        x.restore();
      }
      x.fillStyle = '#ffffff';
      for (const [dx, dy, r] of [[-30, 26, 16], [30, 26, 16], [0, 30, 20]]) { x.beginPath(); x.arc(hx + dx, hy + dy, r, 0, 6.28); x.fill(); }
    }
  }
  down(px: number, py: number) {
    if (this.over) return;
    for (let i = 0; i < 9; i++) {
      const [hx, hy] = this.pos(i), h = this.holes[i];
      if (!h.d || Math.hypot(px - hx, py - (hy + 20 - h.up * 40)) > 46) continue;
      if (h.kind === 'bomb') { this.fx.explode(hx, hy, 60); audio.play('boom'); audio.play('buzz'); this.time = Math.max(0, this.time - 3); this.combo = 0; this.fx.text(hx, hy - 50, '−3s', '#ff5a5a', 26); h.d = null; return; }
      h.hp--;
      if (h.hp > 0) { audio.play('clink'); this.fx.sparks(hx, hy, '#fff', 6); return; }
      this.combo++;
      const pts = (h.kind === 'gold' ? 5 : h.kind === 'lead' ? 3 : 1) * (1 + Math.floor(this.combo / 6));
      this.score += pts;
      this.fx.burst(hx, hy, h.d, 12); popNote(this.combo); this.c.popped();
      this.fx.text(hx, hy - 50, `+${pts}`, h.kind === 'gold' ? '#ffe066' : '#fff', 20);
      if (h.kind === 'gold') { this.fx.coins(hx, hy); audio.play('coin'); this.time += 2; }
      h.d = null;
      return;
    }
    this.combo = 0;
  }
  hud(): Hud { return { left: `${this.score} pts`, center: this.combo >= 6 ? `×${1 + Math.floor(this.combo / 6)} combo` : 'Whack-a-Pop', right: `${this.time.toFixed(1)}s`, time: this.time }; }
  hint = 'Tap balloons as they peek out · Lead takes 2 taps · avoid skull bombs';
}

/* ═════════════ 16. SKY SORTER ═════════════ */
const SORT_COLS = ['red', 'blue', 'green', 'yellow'];
export class SkySorter implements ArcadeGame {
  id = 'sorter' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  gates: string[] = ['red', 'blue']; cur: { x: number; y: number; d: BalloonDef; bomb: boolean; vx: number; vy: number; flung: boolean } | null = null; lives = 3; rise = 70; swapT = 15; sx = 0; sy = 0; elapsed = 0;
  constructor(public mode = 'classic') { if (mode === 'calm') this.lives = 5; if (mode === 'rapid') this.lives = 2; }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; this.next(); }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  next() {
    const bomb = this.elapsed > 10 && Math.random() < 0.14;
    const col = Math.random() < 0.5 ? this.gates[0] : this.gates[1];
    this.cur = { x: this.W / 2, y: this.H + 30, d: bomb ? B.black : B[col], bomb, vx: 0, vy: 0, flung: false };
  }
  lose(msg: string) { this.lives--; audio.play('buzz'); this.fx.text(this.W / 2, this.H / 2, msg, '#ff6a7a', 28); this.fx.shake = 6; if (this.lives <= 0) { this.over = true; audio.play('lose'); } }
  update(dt: number) {
    if (this.over || !this.cur) return;
    this.elapsed += dt;
    this.rise = (70 + this.elapsed * 3.2) * (this.mode === 'calm' ? 0.7 : this.mode === 'rapid' ? 1.3 : 1);
    this.swapT -= dt;
    if (this.swapT <= 0) {
      this.swapT = Math.max(6, 15 - this.elapsed * 0.1) * (this.mode === 'rapid' ? 0.6 : 1);
      const opts = SORT_COLS.filter((c) => !this.gates.includes(c));
      this.gates[Math.random() < 0.5 ? 0 : 1] = pick(opts);
      if (Math.random() < 0.5) this.gates.reverse();
      audio.play('whistle', 0.6); this.fx.text(this.W / 2, 90, 'GATES CHANGED!', '#ffd23a', 24);
    }
    const c = this.cur;
    if (!c.flung) { c.y -= this.rise * dt; if (c.y < 60) { if (c.bomb) { this.score++; this.next(); } else { this.lose('Too slow!'); this.next(); } } return; }
    c.x += c.vx * dt; c.y += c.vy * dt;
    const out = c.x < -30 ? 0 : c.x > this.W + 30 ? 1 : c.y > this.H + 30 ? 2 : -1;
    if (out < 0) return;
    if (c.bomb) { if (out === 2) { this.score += 2; audio.play('thump'); this.fx.text(this.W / 2, this.H - 60, 'Bomb dumped +2', '#5aff8a', 22); } else { this.fx.explode(out === 0 ? 20 : this.W - 20, this.H / 2, 70); audio.play('boom'); this.lose('Bomb in the gate!'); } }
    else if (out < 2 && this.gates[out] === c.d.id) { this.score++; popNote(this.score % 12); this.c.popped(); this.fx.burst(out === 0 ? 30 : this.W - 30, Math.max(60, Math.min(this.H - 60, c.y)), c.d, 12); }
    else this.lose(out === 2 ? 'Wrong way!' : 'Wrong gate!');
    this.next();
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'dusk');
    for (let i = 0; i < 2; i++) {
      const gx = i === 0 ? 0 : this.W - 70, d = B[this.gates[i]];
      const g = x.createLinearGradient(gx, 0, gx + 70, 0);
      g.addColorStop(i === 0 ? 0 : 1, d.color); g.addColorStop(i === 0 ? 1 : 0, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(gx, 50, 70, this.H - 50);
      drawBalloon(x, d, i === 0 ? 34 : this.W - 34, this.H / 2, 1.1, t, { string: false });
      x.fillStyle = '#fff'; x.font = '26px "Lilita One", sans-serif'; x.textAlign = 'center'; x.fillText(i === 0 ? '◀' : '▶', i === 0 ? 34 : this.W - 34, this.H / 2 + 50);
    }
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(this.W / 2 - 60, this.H - 26, 120, 26);
    x.fillStyle = '#fff'; x.font = '14px "Lilita One", sans-serif'; x.textAlign = 'center'; x.fillText('▼ bombs ▼', this.W / 2, this.H - 8);
    const c = this.cur;
    if (c) { drawBalloon(x, c.d, c.x, c.y, 1.6, t, { string: !c.flung }); if (c.bomb) { x.fillStyle = '#fff'; x.font = '26px "Lilita One", sans-serif'; x.textBaseline = 'middle'; x.fillText('☠', c.x, c.y); x.textBaseline = 'alphabetic'; } }
  }
  down(px: number, py: number) { this.sx = px; this.sy = py; }
  up(px: number, py: number) {
    const c = this.cur;
    if (!c || c.flung) return;
    const dx = px - this.sx, dy = py - this.sy;
    if (Math.hypot(dx, dy) < 25) return;
    c.flung = true;
    if (Math.abs(dx) > Math.abs(dy)) { c.vx = Math.sign(dx) * 1100; c.vy = dy * 2; } else if (dy > 0) { c.vx = dx; c.vy = 1100; } else { c.vx = 0; c.vy = -1100; this.cur = c; c.flung = false; return; }
    audio.play('slice', 0.6);
  }
  hud(): Hud { return { left: `${this.score} sorted`, center: 'Sky Sorter', right: hearts(this.lives), bar: this.swapT / 15 }; }
  hint = 'Swipe each balloon into its matching gate · swipe skull bombs down · gates change!';
}
