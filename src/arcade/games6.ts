// Two Expert arcade games: Keepy Uppy (keep balloons off the ground) and Mirror Match (aim two linked crosshairs).
import { audio } from '../game/audio';
import { BalloonDef } from '../game/types';
import { ArcadeCtx, ArcadeGame, B, BASIC, drawBalloon, Fx, hills, Hud, popNote, sky } from './engine';

type C = CanvasRenderingContext2D;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const GOOD = BASIC.slice(0, 6);

/* ═════════════ 24. KEEPY UPPY ═════════════ */
interface Fl { x: number; y: number; vx: number; vy: number; d: BalloonDef; lead: boolean; ph: number }
export class KeepyUppy implements ArcadeGame {
  id = 'juggle' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  bs: Fl[] = []; lives = 3; elapsed = 0; addT = 0; combo = 0; comboT = 0; grav = 300; every = 13; max = 8; bops = 0;
  constructor(public mode = 'classic') {
    if (mode === 'calm') { this.lives = 5; this.grav = 230; this.every = 18; this.max = 6; }
    if (mode === 'frenzy') { this.lives = 2; this.grav = 360; this.every = 8; this.max = 10; }
  }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; this.add(); this.add(); this.addT = this.every; }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  add() {
    const lead = this.elapsed > 25 && Math.random() < 0.3;
    this.bs.push({ x: rnd(50, this.W - 50), y: rnd(30, this.H * 0.3), vx: rnd(-40, 40), vy: 0, d: lead ? B.lead : B[pick(GOOD)], lead, ph: Math.random() * 6 });
  }
  update(dt: number) {
    if (this.over) return;
    this.elapsed += dt; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    this.addT -= dt;
    if (this.addT <= 0 && this.bs.length < this.max) { this.add(); this.addT = this.every; }
    for (const b of this.bs) {
      b.ph += dt * 3;
      b.vy = Math.min(560, b.vy + this.grav * (b.lead ? 1.5 : 1) * dt);
      b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - 0.25 * dt;
      if (b.x < 24) { b.x = 24; b.vx = Math.abs(b.vx); } else if (b.x > this.W - 24) { b.x = this.W - 24; b.vx = -Math.abs(b.vx); }
      if (b.y < 22) { b.y = 22; b.vy = Math.abs(b.vy) * 0.4; }
      if (b.y > this.H - 22) {
        this.lives--; this.combo = 0; audio.play('clink', 0.7); this.fx.shake = 8;
        this.fx.burst(b.x, this.H - 22, b.d, 10); this.fx.text(b.x, this.H - 50, 'Dropped!', '#ff6a6a', 24);
        b.x = rnd(50, this.W - 50); b.y = 26; b.vy = 0; b.vx = rnd(-40, 40);
        if (this.lives <= 0) { this.over = true; audio.play('buzz'); return; }
      }
    }
  }
  down(px: number, py: number) {
    if (this.over) return;
    let best: Fl | null = null, bd = 56;
    for (const b of this.bs) { const d = Math.hypot(b.x - px, b.y - py); if (d < bd) { bd = d; best = b; } }
    if (!best) return;
    best.vy = best.lead ? -360 : -500; best.vx = Math.max(-190, Math.min(190, (best.x - px) * 6 + best.vx * 0.3));
    this.combo++; this.comboT = 1.2; this.bops++;
    const gain = 1 + Math.floor(Math.min(this.combo, 30) / 10);
    this.score += gain; popNote(this.combo);
    this.fx.sparks(best.x, best.y + 10, '#ffffff', 6, 140); this.fx.ring(best.x, best.y, 8, '#8affff', 120, 0.25, 2);
    if (this.combo % 10 === 0) this.fx.text(best.x, best.y - 30, `${this.combo} bops!`, '#ffd23a', 24);
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'day'); hills(x, this.W, this.H, 0.6);
    x.save(); x.fillStyle = 'rgba(255,90,90,.18)'; x.fillRect(0, this.H - 22, this.W, 22); x.restore();
    for (const b of this.bs) drawBalloon(x, b.d, b.x, b.y, 1.05, b.ph, { string: false });
    if (this.elapsed < 5) { x.fillStyle = '#fff'; x.font = '22px "Lilita One", sans-serif'; x.textAlign = 'center'; x.fillText('Tap balloons to bop them up · never let one land', this.W / 2, this.H * 0.55); }
  }
  hud(): Hud { return { left: `${this.score} pts`, center: this.combo >= 3 ? `${this.combo} bop streak` : 'Keepy Uppy', right: '♥'.repeat(Math.max(0, this.lives)) }; }
  hint = 'Tap a balloon to bop it up · tap near its edge to steer it · Lead falls fast · long streaks score extra';
}

/* ═════════════ 25. MIRROR MATCH ═════════════ */
interface Mb { x: number; y: number; vy: number; d: BalloonDef; lead: boolean; ph: number; dead?: boolean }
export class MirrorMatch implements ArcadeGame {
  id = 'mirror' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  bs: Mb[] = []; ax = 0; ay = 0; aiming = false; lives = 5; elapsed = 0; spawn = 0.6; speed = 1; side = false; cd = 0; flash = 0; doubles = 0;
  constructor(public mode = 'classic') {
    if (mode === 'side') this.side = true;
    if (mode === 'calm') { this.lives = 8; this.speed = 0.75; }
    if (mode === 'insane') { this.lives = 2; this.speed = 1.3; }
  }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; this.ax = this.W * 0.3; this.ay = this.H * 0.6; }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  mx() { return this.W - this.ax; }
  my() { return this.side ? this.ay : this.H - this.ay; }
  update(dt: number) {
    if (this.over) return;
    this.elapsed += dt; this.cd -= dt; this.flash = Math.max(0, this.flash - dt * 4);
    this.spawn -= dt;
    if (this.spawn <= 0) {
      const lead = Math.random() < Math.min(0.42, 0.22 + this.elapsed * 0.003);
      this.bs.push({ x: rnd(40, this.W - 40), y: this.H + 30, vy: -(70 + Math.min(150, this.elapsed * 1.6)) * this.speed * rnd(0.85, 1.25), d: lead ? B.lead : B[pick(GOOD)], lead, ph: Math.random() * 6 });
      this.spawn = Math.max(0.42, 1.1 - this.elapsed * 0.01) / this.speed;
    }
    for (const b of this.bs) {
      b.y += b.vy * dt; b.ph += dt * 3;
      if (b.y < -34 && !b.dead) {
        b.dead = true;
        if (!b.lead) { this.lives--; audio.play('clink', 0.5); this.fx.text(b.x, 40, 'Escaped!', '#ff6a6a', 22); if (this.lives <= 0) { this.over = true; audio.play('buzz'); } }
      }
    }
    this.bs = this.bs.filter((b) => !b.dead);
  }
  hitAt(px: number, py: number): Mb | null {
    let best: Mb | null = null, bd = 38;
    for (const b of this.bs) { if (b.dead) continue; const d = Math.hypot(b.x - px, b.y - py); if (d < bd) { bd = d; best = b; } }
    return best;
  }
  fire() {
    if (this.over || this.cd > 0) return;
    this.cd = 0.22; this.flash = 1;
    const shots: [number, number][] = [[this.ax, this.ay], [this.mx(), this.my()]];
    const hits = shots.map(([px, py]) => this.hitAt(px, py));
    if (hits[0] && hits[0] === hits[1]) hits[1] = null;
    let good = 0;
    for (const b of hits) {
      if (!b) continue;
      b.dead = true;
      if (b.lead) {
        this.lives--; audio.play('clink', 0.8); audio.play('buzz', 0.5); this.fx.shake = 10; this.fx.explode(b.x, b.y, 36);
        this.fx.text(b.x, b.y - 24, 'Lead!', '#ff6a6a', 26);
        if (this.lives <= 0) { this.over = true; return; }
      } else {
        good++; this.score++; popNote(this.score); this.fx.burst(b.x, b.y, b.d, 12); this.c.popped(1);
      }
    }
    if (good === 2) { this.doubles++; this.score += 4; this.fx.text(this.W / 2, this.H / 2 - 20, 'DOUBLE +4', '#ffd23a', 34); audio.play('popBig', 0.6); }
  }
  down(px: number, py: number) { if (this.over) return; this.aiming = true; this.ax = px; this.ay = py; }
  move(px: number, py: number, down: boolean) { if (this.over || !down) return; this.ax = px; this.ay = py; }
  up(px: number, py: number) { if (this.over) return; this.ax = px; this.ay = py; this.aiming = false; this.fire(); }
  cross(x: C, px: number, py: number, col: string, t: number) {
    x.save(); x.strokeStyle = col; x.lineWidth = 3; x.shadowColor = col; x.shadowBlur = 10;
    x.beginPath(); x.arc(px, py, 26, 0, 6.28); x.stroke();
    x.beginPath(); x.moveTo(px - 38, py); x.lineTo(px - 14, py); x.moveTo(px + 14, py); x.lineTo(px + 38, py); x.moveTo(px, py - 38); x.lineTo(px, py - 14); x.moveTo(px, py + 14); x.lineTo(px, py + 38); x.stroke();
    x.globalAlpha = 0.25 + this.flash * 0.5; x.fillStyle = col; x.beginPath(); x.arc(px, py, 26 - Math.sin(t * 6) * 1, 0, 6.28); x.fill();
    x.restore();
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'night'); hills(x, this.W, this.H, 0.6);
    x.save(); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 2; x.setLineDash([8, 10]); x.beginPath(); x.moveTo(this.ax, this.ay); x.lineTo(this.mx(), this.my()); x.stroke(); x.restore();
    x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(this.W / 2, this.side ? this.ay : this.H / 2, 4, 0, 6.28); x.fill();
    for (const b of this.bs) drawBalloon(x, b.d, b.x, b.y, 1.1, b.ph, { string: false });
    this.cross(x, this.mx(), this.my(), '#ff7ad8', t);
    this.cross(x, this.ax, this.ay, '#8affff', t);
    if (this.elapsed < 6) { x.fillStyle = '#fff'; x.font = '22px "Lilita One", sans-serif'; x.textAlign = 'center'; x.fillText('Drag to aim · release to fire both · skip the Lead', this.W / 2, this.H * 0.5); }
  }
  hud(): Hud { return { left: `${this.score} pts`, center: this.doubles ? `${this.doubles} doubles` : 'Mirror Match', right: '♥'.repeat(Math.max(0, this.lives)) }; }
  hint = 'Drag to aim: your crosshair has a mirror twin · release to fire both · hit two at once for +4 · Lead hits and escapes cost a heart';
}
