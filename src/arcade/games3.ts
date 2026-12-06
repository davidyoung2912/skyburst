// Arcade games built around the cunning balloons: EMP Defense (seekers) and Mirage Hunt (fakes).
import { audio } from '../game/audio';
import { SEEK_COL } from '../game/balloons';
import { towerIcon } from '../game/sprites';
import { TOWER_LIST } from '../game/towers';
import { BalloonDef } from '../game/types';
import { ArcadeCtx, ArcadeGame, B, BASIC, drawBalloon, Fx, hills, Hud, popNote, sky } from './engine';

type C = CanvasRenderingContext2D;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

const imgCache = new Map<string, HTMLImageElement>();
function towerImg(id: string) {
  let im = imgCache.get(id);
  if (!im) { const t = TOWER_LIST.find((q) => q.id === id)!; im = new Image(); im.src = towerIcon(t, 96); imgCache.set(id, im); }
  return im;
}
const CATS = ['ranged', 'siege', 'arcane', 'tech', 'area', 'support'] as const;
const SEEKER_OF: Record<string, string> = { ranged: 'sk_ranged', siege: 'sk_siege', arcane: 'sk_arcane', tech: 'sk_tech', area: 'sk_trap', support: 'sk_support' };
const towerFor = (cat: string) => [...TOWER_LIST].filter((t) => t.cat === cat).sort((a, b) => a.cost - b.cost)[0].id;

/* ═════════════ 17. EMP DEFENSE ═════════════ */
interface Seek { x: number; y: number; vx: number; vy: number; d: BalloonDef; cat: number; ph: number; s: number; dead?: boolean; escort?: boolean }
export class EmpDefense implements ArcadeGame {
  id = 'emp' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  bs: Seek[] = []; down_: number[] = [0, 0, 0, 0, 0, 0]; lives = 5; time = 0; spawn = 1; elapsed = 0; combo = 0; comboT = 0; lastTick = 99;
  fast = 1; rate = 1;
  constructor(public mode = 'classic') {
    if (mode === 'swarm') { this.lives = 3; this.rate = 2; }
    if (mode === 'zen') { this.lives = 99; this.time = 90; }
    if (mode === 'nightmare') { this.lives = 2; this.fast = 1.5; this.rate = 1.3; }
  }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  tx(i: number) { return this.W * (0.1 + 0.16 * i); }
  ty() { return this.H - 52; }
  add() {
    const cat = Math.floor(Math.random() * 6), esc = Math.random() < 0.3;
    const d = esc ? B[pick(BASIC.slice(0, 6))] : B[SEEKER_OF[CATS[cat]]];
    const x = rnd(30, this.W - 30), sp = (48 + this.elapsed * 1.6) * this.fast * (esc ? 1.2 : 1);
    const dx = this.tx(cat) - x, dy = this.ty() - -30, L = Math.hypot(dx, dy);
    this.bs.push({ x, y: -30, vx: esc ? rnd(-20, 20) : (dx / L) * sp, vy: esc ? sp : (dy / L) * sp, d, cat, ph: Math.random() * 6, s: esc ? rnd(1.0, 1.3) : 1.35, escort: esc });
  }
  update(dt: number) {
    if (this.over) return;
    this.elapsed += dt; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    if (this.mode === 'zen') { this.time -= dt; const s = Math.ceil(this.time); if (s <= 5 && s !== this.lastTick && s > 0) { this.lastTick = s; audio.play('tick'); } if (this.time <= 0) { this.time = 0; this.over = true; audio.play('whistle'); return; } }
    this.spawn -= dt;
    if (this.spawn <= 0) { this.add(); this.spawn = Math.max(0.35, 1.3 - this.elapsed * 0.02) / this.rate; }
    for (let i = 0; i < 6; i++) if (this.down_[i] > 0) this.down_[i] = Math.max(0, this.down_[i] - dt);
    for (const b of this.bs) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.ph += dt * 3;
      if (b.dead) continue;
      if (b.escort) { if (b.y > this.H + 40) b.dead = true; continue; }
      if (Math.hypot(b.x - this.tx(b.cat), b.y - this.ty()) < 46) {
        b.dead = true;
        const col = SEEK_COL[CATS[b.cat]];
        this.fx.explode(b.x, b.y, 50); this.fx.ring(b.x, b.y, 10, col, 400, 0.5, 5); this.fx.bolt(b.x, b.y, this.tx(b.cat), this.ty(), col, 4);
        audio.play('zap', 0.7); audio.play('boom', 0.4);
        if (this.down_[b.cat] <= 0) { this.down_[b.cat] = 3; this.lives--; this.fx.text(this.tx(b.cat), this.ty() - 50, 'EMP!', col, 26); this.combo = 0; if (this.lives <= 0) { this.over = true; audio.play('lose'); } }
      }
    }
    this.bs = this.bs.filter((b) => !b.dead);
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'dusk'); hills(x, this.W, this.H);
    for (let i = 0; i < 6; i++) {
      const tx = this.tx(i), ty = this.ty(), col = SEEK_COL[CATS[i]], dn = this.down_[i] > 0;
      x.save(); x.globalAlpha = dn ? 0.4 : 1; x.fillStyle = 'rgba(10,14,30,0.75)'; x.strokeStyle = col; x.lineWidth = 3;
      x.beginPath(); x.arc(tx, ty, 32, 0, 6.28); x.fill(); x.stroke();
      const im = towerImg(towerFor(CATS[i])); if (im.complete) x.drawImage(im, tx - 26, ty - 26, 52, 52);
      x.restore();
      if (dn) { x.strokeStyle = '#ffffff'; x.lineWidth = 2; x.globalAlpha = 0.6 + Math.sin(t * 20) * 0.3; x.beginPath(); x.arc(tx, ty, 38, t * 4, t * 4 + 2); x.stroke(); x.globalAlpha = 1; x.fillStyle = '#fff'; x.font = '700 14px Nunito, sans-serif'; x.textAlign = 'center'; x.fillText(this.down_[i].toFixed(1) + 's · tap to reboot', tx, ty - 46); }
    }
    for (const b of this.bs) {
      const bx = b.x + Math.sin(b.ph) * 4;
      if (!b.escort) { x.save(); x.strokeStyle = SEEK_COL[CATS[b.cat]]; x.globalAlpha = 0.25; x.setLineDash([4, 8]); x.lineDashOffset = -t * 40; x.beginPath(); x.moveTo(bx, b.y); x.lineTo(this.tx(b.cat), this.ty()); x.stroke(); x.restore(); }
      drawBalloon(x, b.d, bx, b.y, b.s, b.ph);
      if (!b.escort) { x.save(); x.strokeStyle = SEEK_COL[CATS[b.cat]]; x.lineWidth = 3; x.globalAlpha = 0.4 + 0.4 * Math.sin(t * 8 + b.ph); x.beginPath(); x.arc(bx, b.y, b.d.size * b.s + 6, 0, 6.28); x.stroke(); x.restore(); }
    }
  }
  down(px: number, py: number) {
    if (this.over) return;
    for (let i = 0; i < 6; i++) if (this.down_[i] > 0 && Math.hypot(px - this.tx(i), py - this.ty()) < 40) { this.down_[i] = 0; this.fx.ring(this.tx(i), this.ty(), 10, '#ffffff', 300, 0.35, 3); this.fx.text(this.tx(i), this.ty() - 50, 'ONLINE', '#9aff9a', 20); audio.play('tick'); return; }
    for (let i = this.bs.length - 1; i >= 0; i--) {
      const b = this.bs[i];
      if (b.dead || Math.hypot(b.x - px, b.y - py) > b.d.size * b.s + 14) continue;
      b.dead = true; this.combo++; this.comboT = 1.2;
      const pts = (b.escort ? 1 : 5) * (1 + Math.floor(this.combo / 6));
      this.score += pts; this.fx.burst(b.x, b.y, b.d, 12); this.fx.text(b.x, b.y - 20, '+' + pts, b.escort ? '#fff' : SEEK_COL[CATS[b.cat]], 20);
      popNote(this.combo); this.c.popped(); return;
    }
  }
  hud(): Hud { return { left: `${this.score} pts`, center: this.combo >= 6 ? `×${1 + Math.floor(this.combo / 6)} combo` : 'EMP Defense', right: this.mode === 'zen' ? `${this.time.toFixed(1)}s` : '♥'.repeat(Math.max(0, this.lives)), time: this.mode === 'zen' ? this.time : undefined }; }
  hint = 'Tap Seekers before they reach their tower · tap a downed tower to reboot it';
}

/* ═════════════ 18. MIRAGE HUNT ═════════════ */
interface Mir { x: number; y: number; vx: number; vy: number; fake: boolean; ph: number; s: number; dead?: boolean }
export class MirageHunt implements ArcadeGame {
  id = 'mirage' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  bs: Mir[] = []; time = 40; spawn = 0.5; elapsed = 0; combo = 0; comboT = 0; lastTick = 99; lens = 0; lensT = 0; lives = 99; misses = 0;
  subtle = 0.25; fakeP = 0.4;
  constructor(public mode = 'classic') {
    if (mode === 'blur') { this.time = 30; this.subtle = 0.55; }
    if (mode === 'zen') { this.time = 60; this.fakeP = 0.3; }
    if (mode === 'endless') { this.time = 0; this.lives = 3; }
  }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  lensPos(): [number, number] { return [this.W - 56, this.H - 56]; }
  update(dt: number) {
    if (this.over) return;
    this.elapsed += dt; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; if (this.lensT > 0) this.lensT -= dt;
    if (this.mode !== 'endless') { this.time -= dt; const s = Math.ceil(this.time); if (s <= 5 && s !== this.lastTick && s > 0) { this.lastTick = s; audio.play('tick'); } if (this.time <= 0) { this.time = 0; this.over = true; audio.play('whistle'); return; } }
    this.spawn -= dt;
    if (this.spawn <= 0) {
      this.bs.push({ x: rnd(30, this.W - 30), y: this.H + 40, vx: rnd(-25, 25), vy: rnd(70, 110) + this.elapsed * 2.5, fake: this.mode !== 'zen' ? Math.random() < this.fakeP : Math.random() < this.fakeP, ph: Math.random() * 6, s: rnd(1.2, 1.6) });
      this.spawn = Math.max(0.2, 0.7 - this.elapsed * 0.01);
    }
    for (const b of this.bs) {
      b.y -= b.vy * dt; b.x += b.vx * dt; b.ph += dt * 2; if (b.x < 20 || b.x > this.W - 20) b.vx *= -1;
      if (b.y < -50 && !b.dead) { b.dead = true; if (!b.fake && this.mode === 'endless') { this.lives--; this.fx.text(b.x, 30, 'MISSED', '#ff5a5a', 20); audio.play('leak', 0.5); if (this.lives <= 0) { this.over = true; audio.play('lose'); } } }
    }
    this.bs = this.bs.filter((b) => !b.dead);
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'day'); hills(x, this.W, this.H);
    for (const b of this.bs) {
      const bx = b.x + Math.sin(b.ph) * 8, shim = b.fake ? Math.min(1, 0.5 + this.subtle + 0.28 * Math.sin(t * 7 + b.ph * 3)) : 1;
      drawBalloon(x, B.mirage, bx, b.y, b.s, b.ph, { alpha: shim });
      if (this.lensT > 0) {
        x.save(); x.lineWidth = 3; x.strokeStyle = b.fake ? '#ff5a5a' : '#6aff8a'; x.beginPath(); x.arc(bx, b.y, B.mirage.size * b.s + 6, 0, 6.28); x.stroke();
        if (b.fake) { const r = B.mirage.size * b.s * 0.7; x.beginPath(); x.moveTo(bx - r, b.y - r); x.lineTo(bx + r, b.y + r); x.moveTo(bx + r, b.y - r); x.lineTo(bx - r, b.y + r); x.stroke(); }
        x.restore();
      }
    }
    const [lx, ly] = this.lensPos(), ready = this.lens >= 1;
    x.save(); x.fillStyle = 'rgba(10,14,30,0.7)'; x.strokeStyle = ready ? '#ffe96b' : 'rgba(255,255,255,0.35)'; x.lineWidth = 3; x.beginPath(); x.arc(lx, ly, 34, 0, 6.28); x.fill(); x.stroke();
    x.beginPath(); x.arc(lx, ly, 34, -Math.PI / 2, -Math.PI / 2 + this.lens * 6.283); x.strokeStyle = '#ffe96b'; x.lineWidth = 5; x.stroke();
    x.fillStyle = ready ? '#fff4a0' : 'rgba(255,255,255,0.5)'; x.beginPath(); x.ellipse(lx, ly, 18, 11, 0, 0, 6.28); x.fill(); x.fillStyle = '#3a3a10'; x.beginPath(); x.arc(lx, ly, 6, 0, 6.28); x.fill();
    x.restore();
  }
  down(px: number, py: number) {
    if (this.over) return;
    const [lx, ly] = this.lensPos();
    if (Math.hypot(px - lx, py - ly) < 44) { if (this.lens >= 1) { this.lens = 0; this.lensT = 2.5; audio.play('zap', 0.5); this.fx.ring(lx, ly, 10, '#ffe96b', 500, 0.5, 4); } return; }
    for (let i = this.bs.length - 1; i >= 0; i--) {
      const b = this.bs[i], bx = b.x + Math.sin(b.ph) * 8;
      if (b.dead || Math.hypot(bx - px, b.y - py) > B.mirage.size * b.s + 12) continue;
      b.dead = true;
      if (b.fake) {
        this.combo = 0; this.fx.explode(bx, b.y, 40); audio.play('buzz');
        if (this.mode === 'endless') { this.lives--; if (this.lives <= 0) { this.over = true; audio.play('lose'); } this.fx.text(bx, b.y - 24, 'FAKE! −1 life', '#ff5a5a', 20); }
        else if (this.mode !== 'zen') { this.time = Math.max(0, this.time - 2); this.fx.text(bx, b.y - 24, 'FAKE! −2s', '#ff5a5a', 24); }
        else this.fx.text(bx, b.y - 24, 'fake', '#ffe0a0', 18);
        return;
      }
      this.combo++; this.comboT = 1; this.lens = Math.min(1, this.lens + 0.11);
      const pts = 1 + Math.floor(this.combo / 5); this.score += pts;
      this.fx.burst(bx, b.y, B.pink, 12); this.fx.text(bx, b.y - 18, '+' + pts, '#fff', 18); popNote(this.combo); this.c.popped(); return;
    }
  }
  hud(): Hud { return { left: `${this.score} pts`, center: this.combo >= 5 ? `×${1 + Math.floor(this.combo / 5)} combo` : 'Mirage Hunt', right: this.mode === 'endless' ? '♥'.repeat(Math.max(0, this.lives)) : `${this.time.toFixed(1)}s`, time: this.mode === 'endless' ? undefined : this.time }; }
  hint = 'Pop the solid balloons · shimmering fakes cost you · fill the lens, then tap it to expose fakes';
}
