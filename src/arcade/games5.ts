// More raider arcade games: Heist Chase (steer a tower after a runaway thief), Loot Roulette (press-your-luck crates) and Lockpick Defense (lane defense of a wallet).
import { audio } from '../game/audio';
import { drawRaiderBody } from '../game/raiderArt';
import { RAIDER_BY_ID } from '../game/raiders';
import { ArcadeCtx, ArcadeGame, B, Fx, hills, Hud, popNote, sky } from './engine';
import { coinBag, drawRd, mk, R, Rd } from './games4';

type C = CanvasRenderingContext2D;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/* ═════════════ 21. HEIST CHASE ═════════════ */
export class HeistChase implements ArcadeGame {
  id = 'heist' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  r!: Rd; pathT = 0; speed = 0.075; lives = 3; caught = 0; hp0 = 8; tx = 0; ty = 0; range = 120; cd = 0; elapsed = 0; combo = 0; shots: { x: number; y: number; life: number }[] = [];
  fast = 1; wiggle = 1;
  constructor(public mode = 'classic') {
    if (mode === 'sprint') { this.fast = 1.4; this.lives = 2; }
    if (mode === 'zen') { this.lives = 99; this.fast = 0.8; }
    if (mode === 'twisty') { this.wiggle = 1.8; }
  }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; this.tx = this.W / 2; this.ty = this.H / 2; this.next(); }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  at(u: number): [number, number] {   // the escape route: a winding line left to right
    const w = this.wiggle;
    return [-30 + u * (this.W + 60), this.H * 0.5 + Math.sin(u * 9 * w + 0.6) * this.H * 0.26 + Math.sin(u * 4.3 * w) * this.H * 0.1];
  }
  next() {
    const id = ['cutpurse', 'sprinter', 'pickpocket', 'brute', 'blinker'][this.caught % 5];
    const [x, y] = this.at(0);
    this.r = mk(id, x, y, 0, 0, 0); this.r.max = this.r.hp = this.hp0 + this.caught * 2; this.pathT = 0; this.r.loot = 40 + this.caught * 15;
  }
  update(dt: number) {
    if (this.over) return;
    this.elapsed += dt; this.cd -= dt;
    for (const s of this.shots) s.life -= dt;
    this.shots = this.shots.filter((s) => s.life > 0);
    const r = this.r; r.t += dt; r.ph += dt; if (r.flash > 0) r.flash -= dt;
    const sp = (this.speed * r.def.speed * this.fast * (1 + this.caught * 0.07)) * (r.def.id === 'brute' ? 0.9 : 1);
    this.pathT += sp * dt;
    const [nx, ny] = this.at(Math.min(1, this.pathT)); r.dir = nx >= r.x ? 1 : -1; r.x = nx; r.y = ny;
    const inRange = Math.hypot(r.x - this.tx, r.y - this.ty) < this.range;
    if (inRange && this.cd <= 0) {
      this.cd = 0.28; r.hp--; r.flash = 0.1; this.shots.push({ x: r.x, y: r.y, life: 0.12 });
      this.fx.sparks(r.x, r.y, '#fff4a0', 5, 120); audio.play('pop', 0.35);
      if (r.hp <= 0) {
        this.combo++; this.caught++;
        const pts = r.loot + this.combo * 10; this.score += pts;
        this.fx.coins(r.x, r.y, 18); this.fx.text(r.x, r.y - 40, '+$' + pts, '#ffd23a', 26); this.fx.ring(r.x, r.y, 10, '#ffd23a', 300, 0.5, 4);
        audio.play('coin', 0.7); popNote(this.combo, true); this.c.popped(); this.next();
        return;
      }
    }
    if (this.pathT >= 1) {
      this.lives--; this.combo = 0; this.fx.text(this.W - 70, r.y, 'ESCAPED!', '#ff7a7a', 24); audio.play('leak', 0.7);
      if (this.lives <= 0) { this.over = true; audio.play('lose'); return; }
      this.next();
    }
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'dusk'); hills(x, this.W, this.H);
    x.save(); x.lineCap = 'round'; x.strokeStyle = 'rgba(30,20,50,.55)'; x.lineWidth = 34; x.beginPath();
    for (let i = 0; i <= 80; i++) { const [px, py] = this.at(i / 80); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
    x.strokeStyle = 'rgba(255,210,58,.5)'; x.lineWidth = 3; x.setLineDash([10, 12]); x.lineDashOffset = -t * 30; x.stroke(); x.restore();
    // the tower and its range
    x.save(); x.globalAlpha = 0.22; x.fillStyle = '#8affff'; x.beginPath(); x.arc(this.tx, this.ty, this.range, 0, 6.28); x.fill(); x.globalAlpha = 0.7; x.strokeStyle = '#8affff'; x.lineWidth = 2; x.stroke(); x.restore();
    x.fillStyle = '#2a3250'; x.strokeStyle = '#8affff'; x.lineWidth = 3; x.beginPath(); x.arc(this.tx, this.ty, 18, 0, 6.28); x.fill(); x.stroke();
    x.fillStyle = '#8affff'; x.beginPath(); x.arc(this.tx, this.ty, 7, 0, 6.28); x.fill();
    for (const s of this.shots) { x.save(); x.strokeStyle = '#fff4a0'; x.lineWidth = 3; x.globalAlpha = s.life / 0.12; x.beginPath(); x.moveTo(this.tx, this.ty); x.lineTo(s.x, s.y); x.stroke(); x.restore(); }
    drawRd(x, this.r, t); coinBag(x, this.r.x + 18 * this.r.def.scale * this.r.dir * 1.3, this.r.y + 4, 1);
    x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(this.W - 130, this.H - 22, 118, 8); x.fillStyle = '#ff6a6a'; x.fillRect(this.W - 130, this.H - 22, 118 * Math.max(0, this.r.hp / this.r.max), 8);
  }
  move(px: number, py: number, down: boolean) { if (down && !this.over) { this.tx = Math.max(20, Math.min(this.W - 20, px)); this.ty = Math.max(50, Math.min(this.H - 20, py)); } }
  down(px: number, py: number) { this.move(px, py, true); }
  hud(): Hud { return { left: `$${this.score}`, center: this.combo >= 2 ? `${this.combo} caught in a row` : 'Heist Chase', right: this.mode === 'zen' ? `${this.caught} caught` : '♥'.repeat(Math.max(0, this.lives)) }; }
  hint = 'Drag the tower to keep the thief inside its range · the tower fires on its own · each thief is tougher than the last';
}

/* ═════════════ 22. LOOT ROULETTE ═════════════ */
type Crate = { kind: 'coin' | 'bomb' | 'mult' | 'shield'; v: number; open: boolean; pop: number };
export class LootRoulette implements ArcadeGame {
  id = 'roulette' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  crates: Crate[] = []; bank = 0; round = 0; lives = 3; mult = 1; shield = 0; flips = 0; boom = 0; time = 0; limit = 0; lastTick = 99; bombBase = 1; msg = ''; msgT = 0;
  constructor(public mode = 'classic') {
    if (mode === 'quick') { this.limit = 60; this.time = 60; }
    if (mode === 'hardcore') { this.lives = 1; this.bombBase = 2; }
    if (mode === 'zen') { this.lives = 99; }
  }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; this.deal(); }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  deal() {
    this.round++; this.bank = 0; this.mult = 1; this.flips = 0;
    const n = Math.min(12, 6 + Math.floor(this.round / 2) * 2), bombs = Math.min(Math.floor(n / 2), this.bombBase + Math.floor(this.round / 2));
    const arr: Crate[] = [];
    for (let i = 0; i < bombs; i++) arr.push({ kind: 'bomb', v: 0, open: false, pop: 0 });
    if (this.round % 2 === 0) arr.push({ kind: 'mult', v: 2, open: false, pop: 0 });
    if (this.round % 3 === 0) arr.push({ kind: 'shield', v: 0, open: false, pop: 0 });
    while (arr.length < n) arr.push({ kind: 'coin', v: Math.round(rnd(10, 30) * (1 + this.round * 0.25)), open: false, pop: 0 });
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    this.crates = arr;
  }
  cols() { return this.crates.length <= 6 ? 3 : this.crates.length <= 8 ? 4 : 6; }
  rect(i: number): [number, number, number, number] {
    const cols = this.cols(), rows = Math.ceil(this.crates.length / cols), top = 76, bot = this.H - 70, gap = 12;
    const w = Math.min(120, (this.W - 40 - gap * (cols - 1)) / cols), h = Math.min(w * 0.85, (bot - top - gap * (rows - 1)) / rows);
    const gx = (this.W - (cols * w + (cols - 1) * gap)) / 2, gy = top + (bot - top - (rows * h + (rows - 1) * gap)) / 2;
    return [gx + (i % cols) * (w + gap), gy + Math.floor(i / cols) * (h + gap), w, h];
  }
  cashBtn(): [number, number, number, number] { return [this.W / 2 - 90, this.H - 58, 180, 44]; }
  update(dt: number) {
    if (this.over) return;
    if (this.boom > 0) this.boom -= dt; if (this.msgT > 0) this.msgT -= dt;
    for (const c of this.crates) if (c.pop > 0) c.pop = Math.max(0, c.pop - dt * 3);
    if (this.limit) {
      this.time -= dt; const s = Math.ceil(this.time);
      if (s <= 5 && s !== this.lastTick && s > 0) { this.lastTick = s; audio.play('tick'); }
      if (this.time <= 0) { this.time = 0; this.score += this.bank; this.over = true; audio.play('win'); }
    }
  }
  cash() {
    if (this.bank <= 0 && this.flips === 0) return;
    this.score += this.bank; this.fx.text(this.W / 2, this.H - 90, '+$' + this.bank + ' BANKED', '#7be39a', 26); this.fx.coins(this.W / 2, this.H - 60, 14); audio.play('coin', 0.8);
    this.c.popped(); this.deal();
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'arcade'); hills(x, this.W, this.H);
    this.crates.forEach((c, i) => {
      const [bx, by, w, h] = this.rect(i), s = 1 + c.pop * 0.18;
      x.save(); x.translate(bx + w / 2, by + h / 2); x.scale(s, s);
      x.fillStyle = c.open ? (c.kind === 'bomb' ? '#5a1a1a' : '#2a3a2a') : '#8a5a2a'; x.strokeStyle = '#1a1a1a'; x.lineWidth = 3;
      x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, 10); x.fill(); x.stroke();
      if (!c.open) {
        x.strokeStyle = '#c8924a'; x.lineWidth = 3; x.beginPath(); x.moveTo(-w / 2 + 6, 0); x.lineTo(w / 2 - 6, 0); x.moveTo(0, -h / 2 + 6); x.lineTo(0, h / 2 - 6); x.stroke();
        x.fillStyle = '#ffd23a'; x.font = `900 ${Math.round(h * 0.38)}px Nunito`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = '#3a2000'; x.lineWidth = 4; x.strokeText('?', 0, 2); x.fillText('?', 0, 2);
      } else {
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${Math.round(h * 0.3)}px Nunito`; x.lineWidth = 4; x.strokeStyle = '#000';
        const label = c.kind === 'coin' ? '$' + c.v : c.kind === 'bomb' ? 'BOOM' : c.kind === 'mult' ? '×2' : 'SHIELD';
        x.fillStyle = c.kind === 'bomb' ? '#ff6a4a' : c.kind === 'coin' ? '#ffd23a' : '#8affff'; x.strokeText(label, 0, 0); x.fillText(label, 0, 0);
      }
      x.restore();
    });
    const [cx, cy, cw, ch] = this.cashBtn(), can = this.flips > 0;
    x.save(); x.globalAlpha = can ? 1 : 0.4; x.fillStyle = '#2fbf5a'; x.strokeStyle = '#0d5a25'; x.lineWidth = 3; x.beginPath(); x.roundRect(cx, cy, cw, ch, 14); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.font = '900 18px Nunito'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`CASH OUT  $${this.bank}`, cx + cw / 2, cy + ch / 2); x.restore();
    if (this.shield) { x.fillStyle = '#8affff'; x.font = '800 13px Nunito'; x.textAlign = 'left'; x.fillText('SHIELD READY', 14, this.H - 20); }
    if (this.mult > 1) { x.fillStyle = '#ffd23a'; x.font = '800 13px Nunito'; x.textAlign = 'right'; x.fillText('×' + this.mult + ' on next crates', this.W - 14, this.H - 20); }
    if (this.boom > 0) { x.save(); x.globalAlpha = this.boom * 0.5; x.fillStyle = '#ff3a1a'; x.fillRect(0, 0, this.W, this.H); x.restore(); }
    if (this.msgT > 0) { x.fillStyle = '#fff'; x.font = '800 16px Nunito'; x.textAlign = 'center'; x.fillText(this.msg, this.W / 2, 62); }
    // a lookout raider keeps watch in the corner
    x.save(); x.translate(this.W - 34, 74); x.scale(0.8, 0.8); drawRaiderBody(x, { uid: 1, def: RAIDER_BY_ID.pickpocket, flash: 0, ph: 0, t }, t); x.restore();
  }
  down(px: number, py: number) {
    if (this.over) return;
    const [cx, cy, cw, ch] = this.cashBtn();
    if (px >= cx && px <= cx + cw && py >= cy && py <= cy + ch) { this.cash(); return; }
    for (let i = 0; i < this.crates.length; i++) {
      const c = this.crates[i], [bx, by, w, h] = this.rect(i);
      if (c.open || px < bx || px > bx + w || py < by || py > by + h) continue;
      c.open = true; c.pop = 1; this.flips++;
      const ex = bx + w / 2, ey = by + h / 2;
      if (c.kind === 'coin') { const v = c.v * this.mult; this.bank += v; this.mult = 1; this.fx.coins(ex, ey, 6); audio.play('coin', 0.5); popNote(this.flips); }
      else if (c.kind === 'mult') { this.mult = 2; this.msg = 'Next coins crate counts double'; this.msgT = 1.6; audio.play('bonus', 0.6); this.fx.ring(ex, ey, 10, '#ffd23a', 220, 0.4, 3); }
      else if (c.kind === 'shield') { this.shield = 1; this.msg = 'Shield: the next bomb is harmless'; this.msgT = 1.6; audio.play('bonus', 0.6); this.fx.ring(ex, ey, 10, '#8affff', 220, 0.4, 3); }
      else {
        if (this.shield) { this.shield = 0; this.msg = 'Shield absorbed the bomb!'; this.msgT = 1.6; this.fx.ring(ex, ey, 10, '#8affff', 300, 0.5, 4); audio.play('clink', 0.7); }
        else { this.fx.explode(ex, ey, 60); audio.play('boomBig', 0.6); this.boom = 0.5; this.fx.text(ex, ey - 40, '-$' + this.bank, '#ff7a7a', 26); this.bank = 0; this.lives--; if (this.lives <= 0) { this.over = true; audio.play('lose'); return; } this.deal(); return; }
      }
      if (this.crates.every((q) => q.open || q.kind === 'bomb')) { this.bank = Math.round(this.bank * 1.25); this.msg = 'Cleared! +25% bonus'; this.msgT = 1.6; this.cash(); }
      return;
    }
  }
  hud(): Hud { return { left: `$${this.score}`, center: `Round ${this.round}`, right: this.limit ? `${this.time.toFixed(1)}s` : this.mode === 'zen' ? `bank $${this.bank}` : '♥'.repeat(Math.max(0, this.lives)), time: this.limit ? this.time : undefined }; }
  hint = 'Tap crates to open them · coins add to your bank · a bomb wipes the bank and costs a life · cash out before you push your luck';
}

/* ═════════════ 23. LOCKPICK DEFENSE ═════════════ */
export class LockpickDefense implements ArcadeGame {
  id = 'lockpick' as const; score = 0; over = false;
  c!: ArcadeCtx; W = 0; H = 0; fx!: Fx;
  rs: (Rd & { lane: number; pick: number })[] = []; wallet = 100; wave = 0; toSpawn = 0; spawnT = 1.5; breakT = 2; elapsed = 0; combo = 0; comboT = 0; lockCd: number[] = [0, 0, 0, 0, 0]; shield: number[] = [0, 0, 0, 0, 0];
  lanes = 5; speedMul = 1; pickMul = 1; limit = 0; time = 0; lastTick = 99;
  constructor(public mode = 'classic') {
    if (mode === 'rush') { this.speedMul = 1.4; }
    if (mode === 'zen') { this.pickMul = 0.5; this.limit = 90; this.time = 90; }
    if (mode === 'bank') { this.lanes = 7; this.lockCd = new Array(7).fill(0); this.shield = new Array(7).fill(0); this.wallet = 140; }
  }
  init(c: ArcadeCtx) { this.c = c; this.W = c.W; this.H = c.H; this.fx = c.fx; }
  resize(W: number, H: number) { this.W = W; this.H = H; }
  lx(i: number) { return (this.W / this.lanes) * (i + 0.5); }
  ly() { return this.H - 70; }
  update(dt: number) {
    if (this.over) return;
    this.elapsed += dt; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    if (this.limit) {
      this.time -= dt; const s = Math.ceil(this.time);
      if (s <= 5 && s !== this.lastTick && s > 0) { this.lastTick = s; audio.play('tick'); }
      if (this.time <= 0) { this.time = 0; this.score += Math.round(this.wallet); this.over = true; audio.play('win'); return; }
    }
    for (let i = 0; i < this.lanes; i++) { if (this.lockCd[i] > 0) this.lockCd[i] -= dt; if (this.shield[i] > 0) this.shield[i] -= dt; }
    if (this.toSpawn > 0) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        const lane = Math.floor(Math.random() * this.lanes), pool = ['gremlin', 'gremlin', 'sprinter', 'pickpocket', 'cutpurse', 'ghoul', 'brute'].slice(0, Math.min(7, 3 + this.wave));
        const id = pool[Math.floor(Math.random() * pool.length)], r = mk(id, this.lx(lane), -30, 0, 0, 0) as Rd & { lane: number; pick: number };
        r.lane = lane; r.pick = 0; r.vy = (46 + this.wave * 3) * r.def.speed * this.speedMul; this.rs.push(r); this.toSpawn--;
        this.spawnT = Math.max(0.45, 1.6 - this.wave * 0.1);
      }
    } else if (this.rs.length === 0) {
      this.breakT -= dt;
      if (this.breakT <= 0) { this.wave++; this.toSpawn = 4 + this.wave * 2; this.breakT = 2.5; this.score += this.wave > 1 ? 20 * (this.wave - 1) : 0; if (this.wave > 1) { this.fx.text(this.W / 2, this.H / 2, `WAVE ${this.wave}`, '#ffd23a', 34); audio.play('wave', 0.5); } this.wallet = Math.min(this.wallet + 8, 100 + (this.lanes > 5 ? 40 : 0)); }
    }
    for (const r of this.rs) {
      if (r.dead) continue;
      r.t += dt; r.ph += dt; if (r.flash > 0) r.flash -= dt;
      if ((r.stun ?? 0) > 0) { r.stun! -= dt; continue; }
      if (r.fleeing) { r.y -= (r.vy ?? 80) * 2 * dt; if (r.y < -50) r.dead = true; continue; }
      if (r.y < this.ly() - 34) { r.y += r.vy * dt; r.x += (this.lx(r.lane) - r.x) * Math.min(1, dt * 4); continue; }
      if (this.shield[r.lane] > 0) { r.y -= 60 * dt; continue; }
      r.pick += dt * this.pickMul * (r.def.id === 'brute' ? 0.7 : r.def.id === 'sprinter' ? 1.6 : 1);
      if (r.pick >= 3) {
        const take = r.def.id === 'cutpurse' ? 18 : 12; this.wallet -= take; r.fleeing = true; r.pick = 0; r.latched = false; r.loot = take;
        this.fx.text(this.lx(r.lane), this.ly() - 20, '-' + take, '#ff7a7a', 22); this.fx.coins(this.lx(r.lane), this.ly(), 5); audio.play('leak', 0.6); this.combo = 0;
        if (this.wallet <= 0) { this.wallet = 0; this.over = true; audio.play('lose'); this.fx.explode(this.W / 2, this.ly(), 60, true); return; }
      }
    }
    this.rs = this.rs.filter((r) => !r.dead);
  }
  draw(x: C, t: number) {
    sky(x, this.W, this.H, t, 'night'); hills(x, this.W, this.H);
    for (let i = 0; i < this.lanes; i++) {
      const lx = this.lx(i), ly = this.ly(), sh = this.shield[i] > 0, cd = this.lockCd[i] > 0;
      x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(lx - this.W / this.lanes / 2 + 3, 40, this.W / this.lanes - 6, this.H - 40);
      x.save(); x.translate(lx, ly); x.fillStyle = sh ? '#8affff' : cd ? '#5a6280' : '#ffd23a'; x.strokeStyle = '#1a1a1a'; x.lineWidth = 3;
      x.beginPath(); x.roundRect(-18, -6, 36, 26, 6); x.fill(); x.stroke(); x.beginPath(); x.arc(0, -6, 11, Math.PI, 0); x.lineWidth = 5; x.strokeStyle = sh ? '#8affff' : '#c8c8d8'; x.stroke();
      x.fillStyle = '#1a1a1a'; x.beginPath(); x.arc(0, 8, 4, 0, 6.28); x.fill(); x.restore();
    }
    for (const r of [...this.rs].sort((a, b) => a.y - b.y)) {
      drawRd(x, r, t, r.fleeing ? `$${r.loot}` : '');
      if (!r.fleeing && r.pick > 0) { const lx = this.lx(r.lane), ly = this.ly(); x.save(); x.strokeStyle = '#ff5a3a'; x.lineWidth = 5; x.beginPath(); x.arc(lx, ly + 7, 26, -Math.PI / 2, -Math.PI / 2 + (r.pick / 3) * 6.28); x.stroke(); x.restore(); }
    }
    x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(12, this.H - 22, this.W - 24, 10); x.fillStyle = this.wallet > 40 ? '#7be39a' : '#ff7a7a'; x.fillRect(12, this.H - 22, (this.W - 24) * Math.max(0, this.wallet / 100), 10);
  }
  down(px: number, py: number) {
    if (this.over) return;
    for (let i = this.rs.length - 1; i >= 0; i--) {
      const r = this.rs[i];
      if (r.dead || Math.hypot(r.x - px, r.y - py) > R(r) + 12) continue;
      r.hp--; r.flash = 0.12; this.fx.sparks(px, py, '#fff4a0', 8, 160); audio.play('pop', 0.5);
      if (r.hp > 0) return;
      r.dead = true; this.combo++; this.comboT = 1.3;
      const pts = Math.round(8 * r.def.pay * (1 + Math.floor(this.combo / 5))) + (r.fleeing ? r.loot : 0);
      this.score += pts; if (r.fleeing) { this.wallet = Math.min(100 + (this.lanes > 5 ? 40 : 0), this.wallet + r.loot); this.fx.text(r.x, r.y - 44, '+' + r.loot + ' back', '#7be39a', 18); }
      this.fx.coins(r.x, r.y, 6); this.fx.burst(r.x, r.y, B.yellow, 10); this.fx.text(r.x, r.y - 26, '+' + pts, '#ffd23a', 20); popNote(this.combo); this.c.popped(); return;
    }
    for (let i = 0; i < this.lanes; i++) {   // reinforce a lock: a shield that pushes pickers back
      if (Math.hypot(px - this.lx(i), py - this.ly()) < 34 && this.lockCd[i] <= 0) { this.lockCd[i] = 7; this.shield[i] = 2.5; this.fx.ring(this.lx(i), this.ly(), 8, '#8affff', 240, 0.4, 3); audio.play('clink', 0.7); for (const r of this.rs) if (r.lane === i && !r.fleeing) r.pick = 0; return; }
    }
  }
  hud(): Hud { return { left: `${this.score} pts`, center: this.wave ? `Wave ${this.wave}` : 'Lockpick Defense', right: this.limit ? `${this.time.toFixed(1)}s` : `${Math.round(this.wallet)}%`, bar: this.wallet / 100, time: this.limit ? this.time : undefined }; }
  hint = 'Tap raiders to pop them before they finish picking the lock · tap a lock to reinforce it for a moment · pop thieves who run off to win the cash back';
}
