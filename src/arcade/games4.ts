// Arcade games built around the raiders: Raider Rush (catch the thieves with the loot) and Vault Guard (protect the vault).
import { audio } from '../game/audio';
import { drawRaiderBody } from '../game/raiderArt';
import { RAIDER_BY_ID, RaiderDef } from '../game/raiders';
import { ArcadeCtx, ArcadeGame, B, drawBalloon, Fx, hills, Hud, popNote, sky } from './engine';

type C = CanvasRenderingContext2D;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
let uid = 1;

export interface Rd {
  uid: number; def: RaiderDef; x: number; y: number; vx: number; vy: number; hp: number; max: number; ph: number; flash: number; t: number;
  loot: number; dead?: boolean; latched?: boolean; fleeing?: boolean; stun?: number; tele?: number; dir: number; zig: number;
}
export const mk = (id: string, x: number, y: number, vx: number, vy: number, loot: number): Rd => {
  const def = RAIDER_BY_ID[id];
  return { uid: uid++, def, x, y, vx, vy, hp: def.hp, max: def.hp, ph: Math.random() * 6, flash: 0, t: 0, loot, dir: vx < 0 ? -1 : 1, zig: Math.random() * 6 };
};
export const R = (r: Rd) => 30 * r.def.scale * 1.3;

export function drawRd(x: C, r: Rd, t: number, extra = '') {
  const d = r.def, hop = Math.abs(Math.sin(t * (d.id === 'sprinter' ? 14 : 7) + r.uid)) * (r.latched ? 2 : 5);
  x.save(); x.translate(r.x, r.y);
  x.globalAlpha = 0.4; x.fillStyle = '#000'; x.beginPath(); x.ellipse(0, 20 * d.scale * 1.3, 15 * d.scale * 1.3, 4.5, 0, 0, 6.28); x.fill(); x.globalAlpha = 1;
  x.save(); x.rotate(t * 1.2); x.setLineDash([6, 5]); x.strokeStyle = r.latched ? '#ff5a3a' : '#ffd23a'; x.lineWidth = 2; x.globalAlpha = 0.85; x.beginPath(); x.arc(0, 0, 30 * d.scale * 1.15, 0, 6.28); x.stroke(); x.restore();
  x.translate(0, -hop); x.scale(d.scale * 1.3 * (r.dir < 0 ? -1 : 1), d.scale * 1.3);
  x.globalAlpha = d.faint ? 0.6 : 1;
  if ((r.stun ?? 0) > 0) x.globalAlpha *= 0.55;
  drawRaiderBody(x, r, t);
  x.restore();
  if (r.max > 1) {   // hit points as pips above the head
    const w = r.max * 9, y0 = r.y - 36 * d.scale * 1.3 - 10;
    for (let i = 0; i < r.max; i++) { x.fillStyle = i < r.hp ? '#ff6a6a' : 'rgba(255,255,255,.2)'; x.fillRect(r.x - w / 2 + i * 9, y0, 7, 5); }
  }
  if (extra) { x.font = '800 13px Nunito, sans-serif'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = 'rgba(0,0,0,.7)'; x.strokeText(extra, r.x, r.y - 36 * d.scale * 1.3 - 18); x.fillStyle = '#ffd23a'; x.fillText(extra, r.x, r.y - 36 * d.scale * 1.3 - 18); }
}

export const coinBag = (x: C, px: number, py: number, s = 1) => {
  x.save(); x.translate(px, py); x.scale(s, s);
  x.fillStyle = '#c8a050'; x.strokeStyle = '#1a1a1a'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 8, 0, 6.28); x.fill(); x.stroke();
  x.fillStyle = '#5a3a10'; x.font = '900 10px Nunito'; x.textAlign = 'center'; x.fillText('$', 0, 3.5); x.restore();
};

/* ═════════════ 19. RAIDER RUSH ═════════════ */
const RUSH_POOL: [string, number, number][] = [   // id, weight, loot multiplier
  ['gremlin', 10, 1], ['sprinter', 7, 1.4], ['cutpurse', 7, 1.5], ['pickpocket', 5, 1.3], ['blinker', 4, 2], ['brute', 3, 2.5], ['ghoul', 3, 1.8],
];
export class RaiderRush implements ArcadeGame {
  id = 'raid' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  rs: Rd[] = []; decoys: { x: number; y: number; vx: number; vy: number; ph: number; dead?: boolean }[] = [];
  time = 45; spawn = 0.4; elapsed = 0; combo = 0; comboT = 0; lastTick = 99; lives = 99; escaped = 0; kingT = 14; decoyT = 3; decoyOn = true; pen = 0; speedMul = 1; rate = 1;
  constructor(public mode = 'classic') {
    if (mode === 'zen') { this.time = 60; this.decoyOn = false; }
    if (mode === 'endless') { this.time = 0; this.lives = 6; }
    if (mode === 'heist') { this.time = 35; this.pen = 6; this.speedMul = 1.35; this.rate = 1.4; }
  }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  loot(m = 1) { return Math.round(10 * m * (1 + this.elapsed / 40)); }
  spawnOne(id?: string) {
    const [rid, , lm] = id ? RUSH_POOL.find((p) => p[0] === id) ?? RUSH_POOL[0] : (() => { let t = RUSH_POOL.reduce((a, p) => a + p[1], 0) * Math.random(); for (const p of RUSH_POOL) { t -= p[1]; if (t <= 0) return p; } return RUSH_POOL[0]; })();
    const def = RAIDER_BY_ID[rid], fromL = Math.random() < 0.5, sp = 85 * def.speed * this.speedMul * (1 + Math.min(1.2, this.elapsed * 0.012));
    const y = rnd(80, this.H - 90);
    const r = mk(rid, fromL ? -40 : this.W + 40, y, fromL ? sp : -sp, 0, this.loot(lm));
    r.dir = fromL ? 1 : -1;
    this.rs.push(r);
  }
  update(dt: number) {
    if (this.over) return;
    this.elapsed += dt; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    if (this.mode !== 'endless') {
      this.time -= dt; const s = Math.ceil(this.time);
      if (s <= 5 && s !== this.lastTick && s > 0) { this.lastTick = s; audio.play('tick'); }
      if (this.time <= 0) { this.time = 0; this.over = true; audio.play('win'); return; }
    }
    this.spawn -= dt; this.kingT -= dt; this.decoyT -= dt;
    if (this.spawn <= 0) { this.spawnOne(); this.spawn = Math.max(0.28, 1.15 - this.elapsed * 0.015) / this.rate; }
    if (this.kingT <= 0) {
      this.kingT = this.mode === 'endless' ? 18 : 16;
      const fromL = Math.random() < 0.5, k = mk('king', fromL ? -60 : this.W + 60, rnd(110, this.H - 120), (fromL ? 1 : -1) * 55 * this.speedMul, 0, this.loot(5));
      k.dir = fromL ? 1 : -1; this.rs.push(k); this.fx.text(this.W / 2, 90, 'RAIDER KING!', '#ffc83a', 26); audio.play('whistle', 0.6);
    }
    if (this.decoyOn && this.decoyT <= 0) {
      this.decoyT = rnd(2.5, 4.5);
      this.decoys.push({ x: rnd(40, this.W - 40), y: this.H + 40, vx: rnd(-20, 20), vy: -rnd(60, 90), ph: Math.random() * 6 });
    }
    for (const d of this.decoys) { d.x += d.vx * dt; d.y += d.vy * dt; d.ph += dt * 2; if (d.y < -50) d.dead = true; }
    this.decoys = this.decoys.filter((d) => !d.dead);
    for (const r of this.rs) {
      if (r.dead) continue;
      r.t += dt; r.ph += dt; if (r.flash > 0) r.flash -= dt;
      if ((r.stun ?? 0) > 0) { r.stun! -= dt; continue; }
      if (r.tele !== undefined && r.tele > 0) { r.tele -= dt; if (r.tele <= 0) { r.x = rnd(60, this.W - 60); r.y = rnd(80, this.H - 90); this.fx.ring(r.x, r.y, 6, '#ff7ad8', 200, 0.3, 3); } continue; }
      r.x += r.vx * dt;
      if (r.def.id === 'cutpurse' || r.def.id === 'ghoul') r.y += Math.sin(r.t * 3 + r.zig) * 40 * dt;
      if (r.def.id === 'blinker') r.y += Math.sin(r.t * 5 + r.zig) * 25 * dt;
      r.y = Math.max(60, Math.min(this.H - 60, r.y));
      if ((r.vx > 0 && r.x > this.W + 60) || (r.vx < 0 && r.x < -60)) {
        r.dead = true; this.escaped++; this.combo = 0;
        const lost = this.pen ? this.pen : 0;
        if (lost) { this.score = Math.max(0, this.score - lost); this.fx.text(Math.max(40, Math.min(this.W - 40, r.x)), r.y, '-' + lost, '#ff7a7a', 20); }
        if (this.mode === 'endless') { this.lives--; audio.play('leak', 0.6); if (this.lives <= 0) { this.over = true; audio.play('lose'); } }
      }
    }
    this.rs = this.rs.filter((r) => !r.dead);
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'dusk'); hills(x, this.W, this.H);
    for (const d of this.decoys) drawBalloon(x, B.lead, d.x, d.y, 1.35, d.ph);
    for (const r of [...this.rs].sort((a, b) => a.y - b.y)) { drawRd(x, r, t); coinBag(x, r.x + 18 * r.def.scale * r.dir * 1.3, r.y + 4, 0.8 * r.def.scale * 1.2); }
  }
  down(px: number, py: number) {
    if (this.over) return;
    for (let i = this.rs.length - 1; i >= 0; i--) {
      const r = this.rs[i];
      if (r.dead || Math.hypot(r.x - px, r.y - py) > R(r) + 12) continue;
      r.hp--; r.flash = 0.12; this.fx.sparks(px, py, '#fff4a0', 8, 160); audio.play('pop', 0.5);
      if (r.hp > 0) {
        if (r.def.id === 'blinker') { r.tele = 0.35; this.fx.ring(r.x, r.y, 6, '#ff7ad8', 200, 0.3, 3); }
        return;
      }
      r.dead = true; this.combo++; this.comboT = 1.3;
      const pts = Math.round(r.loot * (1 + Math.floor(this.combo / 5) * 0.5));
      this.score += pts; this.fx.coins(r.x, r.y, r.def.id === 'king' ? 22 : 9);
      this.fx.burst(r.x, r.y, B.yellow, 10); this.fx.text(r.x, r.y - 30, '+$' + pts, '#ffd23a', 22 + (r.def.id === 'king' ? 8 : 0));
      audio.play('coin', 0.6); popNote(this.combo); this.c.popped(); return;
    }
    for (let i = this.decoys.length - 1; i >= 0; i--) {
      const d = this.decoys[i];
      if (d.dead || Math.hypot(d.x - px, d.y - py) > B.lead.size * 1.35 + 12) continue;
      d.dead = true; this.combo = 0; const lost = Math.min(this.score, 15 + Math.floor(this.elapsed / 4));
      this.score -= lost; this.fx.burst(d.x, d.y, B.lead, 12); this.fx.text(d.x, d.y - 24, '-$' + lost, '#ff7a7a', 22); audio.play('clink', 0.6);
      if (this.mode === 'endless') { this.lives--; if (this.lives <= 0) { this.over = true; audio.play('lose'); } }
      return;
    }
  }
  hud(): Hud {
    return { left: `$${this.score}`, center: this.combo >= 5 ? `×${1 + Math.floor(this.combo / 5) * 0.5} combo` : 'Raider Rush', right: this.mode === 'endless' ? '♥'.repeat(Math.max(0, this.lives)) : `${this.time.toFixed(1)}s`, time: this.mode === 'endless' ? undefined : this.time };
  }
  hint = 'Tap raiders to pop them and take the loot back · tap the Raider King several times · Lead balloons cost you cash';
}

/* ═════════════ 20. VAULT GUARD ═════════════ */
const DRAIN: Record<string, number> = { gremlin: 2.5, sprinter: 1.6, pickpocket: 4, cutpurse: 0, brute: 7, ghoul: 3, king: 12, blinker: 3 };
const VG_POOL: [string, number, number][] = [['gremlin', 10, 0], ['sprinter', 7, 0], ['pickpocket', 6, 8], ['cutpurse', 6, 14], ['blinker', 4, 22], ['brute', 3, 28], ['ghoul', 3, 35]];
export class VaultGuard implements ArcadeGame {
  id = 'vault' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  rs: Rd[] = []; gold = 100; maxGold = 100; spawn = 1.2; elapsed = 0; combo = 0; comboT = 0; charge = 0; shock = 0; kingT = 30; time = 0; limit = 0; lastTick = 99;
  rate = 1; speedMul = 1; drainMul = 1; hold = false; flash = 0;
  constructor(public mode = 'classic') {
    if (mode === 'zen') { this.limit = 90; this.drainMul = 0.5; }
    if (mode === 'siege') { this.rate = 1.7; this.maxGold = this.gold = 140; }
    if (mode === 'nightmare') { this.rate = 1.4; this.speedMul = 1.3; this.drainMul = 1.5; }
    this.time = this.limit;
  }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  vx() { return this.W / 2; }
  vy() { return this.H / 2 + 6; }
  spawnOne(id?: string) {
    const ok = VG_POOL.filter((p) => this.elapsed >= p[2]);
    let rid = id ?? 'gremlin';
    if (!id) { let t = ok.reduce((a, p) => a + p[1], 0) * Math.random(); for (const p of ok) { t -= p[1]; if (t <= 0) { rid = p[0]; break; } } }
    const def = RAIDER_BY_ID[rid], side = Math.floor(Math.random() * 4);
    const pos = [[rnd(0, this.W), -40], [this.W + 40, rnd(0, this.H)], [rnd(0, this.W), this.H + 40], [-40, rnd(0, this.H)]][side];
    const sp = 52 * def.speed * this.speedMul * (1 + Math.min(1, this.elapsed * 0.006));
    const r = mk(rid, pos[0], pos[1], 0, 0, 0); r.vx = sp; // vx doubles as speed
    this.rs.push(r);
  }
  update(dt: number) {
    if (this.over) return;
    this.elapsed += dt; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    if (this.flash > 0) this.flash -= dt;
    if (this.shock > 0) this.shock -= dt;
    if (this.limit) {
      this.time -= dt; const s = Math.ceil(this.time);
      if (s <= 5 && s !== this.lastTick && s > 0) { this.lastTick = s; audio.play('tick'); }
      if (this.time <= 0) { this.time = 0; this.over = true; this.score += Math.round(this.gold); audio.play('win'); return; }
    }
    this.spawn -= dt; this.kingT -= dt;
    if (this.spawn <= 0) { this.spawnOne(); this.spawn = Math.max(0.55, 2.1 - this.elapsed * 0.02) / this.rate; }
    if (this.kingT <= 0) { this.kingT = 32; this.spawnOne('king'); this.fx.text(this.W / 2, 80, 'RAIDER KING!', '#ffc83a', 26); audio.play('whistle', 0.6); }
    let drain = 0;
    for (const r of this.rs) {
      if (r.dead) continue;
      r.t += dt; r.ph += dt; if (r.flash > 0) r.flash -= dt;
      if ((r.stun ?? 0) > 0) { r.stun! -= dt; continue; }
      const id = r.def.id;
      if (r.fleeing) {   // a cutpurse running for the edge with a slice of the vault
        r.x += r.vy * dt * (r.x < this.vx() ? -1 : 1); r.dir = r.x < this.vx() ? -1 : 1;
        if (r.x < -60 || r.x > this.W + 60) { r.dead = true; this.fx.text(Math.max(30, Math.min(this.W - 30, r.x)), r.y, 'GONE', '#ff7a7a', 18); }
        continue;
      }
      if (r.latched) {
        drain += (DRAIN[id] ?? 2) * this.drainMul * dt;
        if (id === 'blinker' && Math.sin(r.t * 2) > 0.98) { r.latched = false; r.x = rnd(60, this.W - 60); r.y = rnd(60, this.H - 60); }
        continue;
      }
      const dx = this.vx() - r.x, dy = this.vy() - r.y, L = Math.hypot(dx, dy) || 1;
      r.dir = dx < 0 ? -1 : 1;
      r.x += (dx / L) * r.vx * dt; r.y += (dy / L) * r.vx * dt + (id === 'ghoul' ? Math.sin(r.t * 3) * 20 * dt : 0);
      if (L < 46) {
        if (id === 'cutpurse') {
          const take = Math.min(this.gold, 14 * this.drainMul); this.gold -= take; r.fleeing = true; r.vy = r.vx * 2.2; r.loot = Math.round(take * 2);
          this.fx.text(r.x, r.y - 30, '-' + Math.round(take), '#ff7a7a', 20); this.fx.coins(this.vx(), this.vy(), 5); audio.play('leak', 0.5);
        } else { r.latched = true; r.x = this.vx() + (r.x < this.vx() ? -38 : 38) * (0.8 + (r.uid % 3) * 0.12); r.y = this.vy() + ((r.uid % 5) - 2) * 14; }
      }
    }
    if (drain > 0) { this.gold -= drain; if (Math.random() < dt * 10) this.fx.coins(this.vx(), this.vy(), 1); }
    this.rs = this.rs.filter((r) => !r.dead);
    if (this.gold <= 0) { this.gold = 0; this.over = true; audio.play('lose'); this.fx.explode(this.vx(), this.vy(), 70, true); }
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'night'); hills(x, this.W, this.H);
    const vx = this.vx(), vy = this.vy(), k = Math.max(0.15, this.gold / this.maxGold);
    if (this.shock > 0) { x.save(); x.strokeStyle = '#8affff'; x.lineWidth = 6; x.globalAlpha = this.shock / 0.5; x.beginPath(); x.arc(vx, vy, (1 - this.shock / 0.5) * Math.max(this.W, this.H), 0, 6.28); x.stroke(); x.restore(); }
    // the vault: a steel box with a gold pile that shrinks as it is robbed
    x.save(); x.translate(vx, vy);
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(0, 40, 54, 9, 0, 0, 6.28); x.fill();
    x.fillStyle = '#5c6a8a'; x.strokeStyle = '#1a1a2a'; x.lineWidth = 3; x.beginPath(); x.roundRect(-44, -34, 88, 70, 10); x.fill(); x.stroke();
    x.fillStyle = '#7a88aa'; x.beginPath(); x.roundRect(-36, -26, 72, 54, 6); x.fill(); x.stroke();
    x.fillStyle = '#ffd23a'; x.strokeStyle = '#9a6a00'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI, h = 6 + 18 * k; x.beginPath(); x.ellipse(-30 + i * 7.5, 28 - h * 0.5 * Math.sin(a * 1.2 + 0.4), 5, 3.2, 0, 0, 6.28); x.fill(); }
    x.fillStyle = '#2a3250'; x.beginPath(); x.arc(0, -4, 14, 0, 6.28); x.fill(); x.strokeStyle = '#ffd23a'; x.lineWidth = 3; x.stroke();
    x.save(); x.rotate(t * 0.6 * (this.charge >= 1 ? 4 : 0.4)); x.strokeStyle = this.charge >= 1 ? '#8affff' : '#aab4d0'; x.lineWidth = 2.5; for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 11); x.stroke(); } x.restore();
    x.restore();
    if (this.charge >= 1) { x.save(); x.globalAlpha = 0.5 + Math.sin(t * 10) * 0.3; x.strokeStyle = '#8affff'; x.lineWidth = 3; x.beginPath(); x.arc(vx, vy, 62, 0, 6.28); x.stroke(); x.restore(); x.fillStyle = '#8affff'; x.font = '800 13px Nunito'; x.textAlign = 'center'; x.fillText('TAP VAULT: SHOCKWAVE', vx, vy - 74); }
    for (const r of [...this.rs].sort((a, b) => a.y - b.y)) drawRd(x, r, t, r.fleeing ? `$${r.loot}` : '');
  }
  down(px: number, py: number) {
    if (this.over) return;
    for (let i = this.rs.length - 1; i >= 0; i--) {
      const r = this.rs[i];
      if (r.dead || Math.hypot(r.x - px, r.y - py) > R(r) + 12) continue;
      r.hp--; r.flash = 0.12; this.fx.sparks(px, py, '#fff4a0', 8, 160); audio.play('pop', 0.5);
      if (r.hp > 0) { if (r.def.id === 'blinker') { r.latched = false; r.x = rnd(60, this.W - 60); r.y = rnd(60, this.H - 60); this.fx.ring(r.x, r.y, 6, '#ff7ad8', 200, 0.3, 3); } return; }
      r.dead = true; this.combo++; this.comboT = 1.4;
      const pts = (r.def.id === 'king' ? 40 : Math.round(5 * r.def.pay * 2)) * (1 + Math.floor(this.combo / 6));
      this.score += pts; this.charge = Math.min(1, this.charge + (r.def.id === 'king' ? 0.5 : 0.1));
      if (r.fleeing) { this.gold = Math.min(this.maxGold, this.gold + r.loot); this.fx.text(r.x, r.y - 44, '+' + r.loot + ' back', '#7be39a', 20); }
      else if (r.latched) { const back = 4; this.gold = Math.min(this.maxGold, this.gold + back); }
      this.fx.coins(r.x, r.y, 6); this.fx.burst(r.x, r.y, B.yellow, 10); this.fx.text(r.x, r.y - 26, '+' + pts, '#ffd23a', 20);
      popNote(this.combo); this.c.popped(); return;
    }
    if (this.charge >= 1 && Math.hypot(px - this.vx(), py - this.vy()) < 64) {
      this.charge = 0; this.shock = 0.5; audio.play('boomBig', 0.6); this.fx.shake = Math.max(this.fx.shake, 8);
      for (const r of this.rs) { r.stun = 3; r.latched = false; r.fleeing = r.fleeing; if (!r.fleeing) { const a = Math.atan2(r.y - this.vy(), r.x - this.vx()); r.x += Math.cos(a) * 90; r.y += Math.sin(a) * 90; } }
      this.fx.text(this.vx(), this.vy() - 90, 'SHOCKWAVE!', '#8affff', 28);
    }
  }
  hud(): Hud {
    return { left: `${this.score} pts`, center: this.combo >= 6 ? `×${1 + Math.floor(this.combo / 6)} combo` : 'Vault Guard', right: this.limit ? `${this.time.toFixed(1)}s` : `${Math.floor(this.elapsed)}s`, bar: this.gold / this.maxGold, time: this.limit ? this.time : undefined };
  }
  hint = 'Tap raiders to pop them before they drain the vault · pop cutpurses to win the loot back · fill the charge, then tap the vault for a shockwave';
}
