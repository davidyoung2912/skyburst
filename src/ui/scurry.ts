import { RAIDER_BY_ID } from '../game/raiders';
import type { RaiderDef } from '../game/raiders';
import { drawRaiderBody } from '../game/raiderArt';

/** Little raiders that scurry across the title and loading screens, the way they do in Raider Rush. Tap or swipe one to send it off in a puff. */
const POOL: [string, number][] = [['gremlin', 10], ['sprinter', 7], ['cutpurse', 7], ['pickpocket', 5], ['blinker', 4], ['brute', 3], ['ghoul', 3], ['leech', 4], ['bomber', 4], ['flicker', 4], ['swarmlings', 4], ['king', 2]];
const K = 1.1;
const ATTACK_SECS = 10;
interface Sc { uid: number; def: RaiderDef; x: number; y: number; dir: number; exit: number; run: number; pause: number; vy: number; ph: number; flash: number; mode?: 'go' | 'sit' | 'leave'; ti?: number; sitT?: number; spark?: number; vt?: number; ang?: number; wob?: number; wobT?: number; wobN?: number; }
interface Pf { x: number; y: number; vx: number; vy: number; life: number; c: string; s: number; sm?: number; }

export class Scurry {
  list: Sc[] = [];
  private fx: Pf[] = [];
  private next: number;
  private uid = 1;
  private lastId = '';
  /** Title screen only: where each letter's top edge is (null when unknown). After 5 s of scurrying a raider picks a free one, climbs on and attacks it for ATTACK_SECS. */
  targets: ({ x: number; y: number } | null)[] = [];
  attacked = new Set<number>();
  onAttack?: (i: number, on: boolean) => void;
  /** A raider was blown up while sitting on / heading for a letter (big explosion): the screen adds its own blast and shake. */
  onKill?: (x: number, y: number) => void;
  constructor(private max = 2, first = 2.5) { this.next = first * 0.4 + Math.random(); }

  update(dt: number, W: number, H: number) {
    this.next -= dt;
    if (this.next <= 0) {
      this.next = 1 + Math.random() * 2.5;
      if (this.list.length < this.max) {
        // never two of the same kind on screen, and not the one that just left either; flatter odds so the rare ones turn up too
        const here = new Set(this.list.map((r) => r.def.id));
        let pool = POOL.filter(([i]) => !here.has(i) && i !== this.lastId);
        if (!pool.length) pool = POOL.filter(([i]) => !here.has(i));
        const def = pool.length ? (() => {
          const wts = pool.map(([, w]) => Math.sqrt(w));
          let q = Math.random() * wts.reduce((a, b) => a + b, 0), k = 0;
          for (; k < pool.length - 1; k++) { q -= wts[k]; if (q <= 0) break; }
          return RAIDER_BY_ID[pool[k][0]];
        })() : undefined;
        if (def) {
          this.lastId = def.id;
          const dir = Math.random() < 0.5 ? 1 : -1;
          this.list.push({ uid: this.uid++, def, x: dir > 0 ? -50 : W + 50, y: H * (0.2 + Math.random() * 0.7), dir, exit: dir, run: 0.4 + Math.random() * 0.8, pause: 0, vy: 0, ph: Math.random() * 6, flash: 0 });
        }
      }
    }
    for (const r of this.list) {
      r.ph += dt;
      if (r.mode === 'sit') {
        const tg = this.targets[r.ti!];
        if (tg) { const ty = tg.y - 24 * r.def.scale * K; r.x += (tg.x - r.x) * Math.min(1, dt * 8); r.y += (ty - r.y) * Math.min(1, dt * 8); }
        r.sitT! -= dt; r.spark = (r.spark ?? 0) - dt;
        // shower of sparks under the raider's feet where it grinds on the letter
        r.vt = (r.vt ?? 0) - dt;
        if (r.vt <= 0) { r.vt = 0.035; const fy = r.y + 20 * r.def.scale * K; for (let k = 0; k < 2; k++) this.fx.push({ x: r.x + (Math.random() - 0.5) * 26 * r.def.scale, y: fy, vx: (Math.random() - 0.5) * 260, vy: -60 - Math.random() * 170, life: 0.35 + Math.random() * 0.35, c: ['#ffd23a', '#ff9a2e', '#fff6b0', '#fff'][Math.floor(Math.random() * 4)], s: 2 + Math.random() * 3 }); }
        if (r.spark <= 0) { r.spark = 0.12; this.fx.push({ x: r.x + (Math.random() - 0.5) * 30, y: r.y + 14, vx: (Math.random() - 0.5) * 120, vy: -80 - Math.random() * 90, life: 0.45, c: Math.random() < 0.5 ? '#ffd23a' : '#fff', s: 2 + Math.random() * 3 }); }
        if (r.sitT! <= 0) { this.release(r); }
        continue;
      }
      if (r.mode === 'go') {
        const tg = this.targets[r.ti!];
        if (!tg) { this.attacked.delete(r.ti!); this.leave(r); }
        else {
          const ty = tg.y - 24 * r.def.scale * K, dx = tg.x - r.x, dy = ty - r.y, d = Math.hypot(dx, dy), sp = (150 * r.def.speed + 60) * dt;
          if (d <= Math.max(8, sp * 1.5)) { r.x = tg.x; r.y = ty; r.mode = 'sit'; r.sitT = ATTACK_SECS; r.dir = r.dir || 1; this.onAttack?.(r.ti!, true); }
          else {
            // a winding approach: the heading swings away from the straight line in wide, changing arcs, and settles onto it only near the letter
            const bearing = Math.atan2(dy, dx);
            if (r.ang === undefined) { r.ang = bearing + (Math.random() < 0.5 ? -1 : 1) * (0.8 + Math.random() * 0.7); r.wob = 0; r.wobT = (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 0.7); r.wobN = 0.5 + Math.random(); }
            r.wobN! -= dt;
            if (r.wobN! <= 0) { r.wobN = 0.7 + Math.random() * 1.2; const flip = Math.random() < 0.55; r.wobT = (flip ? -Math.sign(r.wobT || 1) : Math.sign(r.wobT || 1)) * (0.7 + Math.random() * 0.9); }
            r.wob! += (r.wobT! - r.wob!) * Math.min(1, dt * 1.6);
            const k = Math.max(0, Math.min(1, (d - 70) / 260));
            const want = bearing + r.wob! * k;
            let da = want - r.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
            const turn = (d < 110 ? 9 : 3.4) * dt;
            r.ang += Math.max(-turn, Math.min(turn, da));
            const nx = r.x + Math.cos(r.ang) * sp, ny = r.y + Math.sin(r.ang) * sp;
            r.x = nx; r.y = Math.max(H * 0.06, Math.min(H * 0.97, ny));
            // keep on screen once it has come in (arcs never carry it off the sides)
            if (r.x > 0 && r.x < W) r.x = Math.max(8, Math.min(W - 8, r.x)); else if (r.x <= 0 && Math.cos(r.ang) < 0) r.ang = Math.PI - r.ang; else if (r.x >= W && Math.cos(r.ang) > 0) r.ang = Math.PI - r.ang;
            if (Math.abs(Math.cos(r.ang)) > 0.15) r.dir = Math.cos(r.ang) > 0 ? 1 : -1;
          }
          continue;
        }
      }
      if (r.mode === 'leave') {
        r.vt = (r.vt ?? 0) - dt; if (r.vt <= 0) { r.vt = 0.4 + Math.random() * 0.7; r.vy = (Math.random() - 0.5) * 140; }
        r.x += r.dir * (120 * r.def.speed + 50) * dt; r.y = Math.max(H * 0.12, Math.min(H * 0.95, r.y + r.vy * dt));
        continue;
      }
      if (this.targets.length && r.ph > 5 && !r.mode) {
        const free = this.targets.map((t, i) => (t && !this.attacked.has(i) ? i : -1)).filter((i) => i >= 0);
        if (free.length) { const i = free[Math.floor(Math.random() * free.length)]; this.attacked.add(i); r.ti = i; r.mode = 'go'; continue; }
        this.leave(r); continue;
      }
      if (r.pause > 0) { r.pause -= dt; if (r.pause <= 0) { r.run = 0.5 + Math.random() * 1.1; r.vy = (Math.random() - 0.5) * 120; if (Math.random() < 0.3) r.dir = -r.dir; } continue; }
      r.run -= dt;
      const sp = 120 * r.def.speed * (r.def.id === 'brute' ? 0.7 : 1) + 30;
      r.x += r.dir * sp * dt; r.y = Math.max(H * 0.12, Math.min(H * 0.95, r.y + r.vy * dt));
      if (r.run <= 0) { r.pause = 0.15 + Math.random() * 0.45; r.vy = 0; }   // stop, look around, dart off again
      // after a while it heads for the edge it came to leave by
      if (!this.targets.length && Math.abs(r.x - W / 2) < W * 0.5 && r.ph > 5 && r.dir !== r.exit) r.dir = r.exit;
    }
    this.list = this.list.filter((r) => r.mode === 'go' || r.mode === 'sit' || r.x > -90 && r.x < W + 90 || r.ph < 1);
    for (const p of this.fx) { p.life -= dt; if (p.sm) { p.vy -= 30 * dt; p.vx *= 1 - dt * 1.5; p.s += dt * p.sm; } else p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.fx = this.fx.filter((p) => p.life > 0);
  }

  /** Extra-large blast with a column of smoke, for a raider caught in the act. */
  private boom(r: Sc) {
    for (let k = 0; k < 60; k++) { const a = Math.random() * 6.28, sp = 120 + Math.random() * 360; this.fx.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 140, life: 0.8 + Math.random() * 0.5, c: ['#fff4a0', '#ffd23a', '#ff9a2e', '#ff5a2e', r.def.color][k % 5], s: 3 + Math.random() * 6 }); }
    for (let k = 0; k < 42; k++) { const a = Math.random() * 6.28, sp = 15 + Math.random() * 80; this.fx.push({ x: r.x + Math.cos(a) * 6, y: r.y + Math.sin(a) * 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 35, life: 0.9 + Math.random() * 0.9, c: k % 3 ? '#3e3e48' : '#6a6a76', s: 2 + Math.random() * 3, sm: 4 + Math.random() * 7 }); }
    this.onKill?.(r.x, r.y);
  }
  /** Blow up the raider attacking letter i. Returns true if there was one. */
  killAt(i: number): boolean {
    const k = this.list.findIndex((r) => (r.mode === 'sit' || r.mode === 'go') && r.ti === i);
    if (k < 0) return false;
    const r = this.list[k]; this.list.splice(k, 1);
    this.attacked.delete(i); this.onAttack?.(i, false); this.boom(r); return true;
  }
  private leave(r: Sc) { r.mode = 'leave'; r.exit = r.dir = Math.random() < 0.5 ? 1 : -1; r.vt = 0; }
  private release(r: Sc) { if (r.ti !== undefined) { this.attacked.delete(r.ti); this.onAttack?.(r.ti, false); } this.leave(r); }

  draw(x: CanvasRenderingContext2D, t: number) {
    for (const r of this.list) {
      const d = r.def, hop = r.mode === 'sit' ? Math.abs(Math.sin(t * 11 + r.uid)) * 4 : r.pause > 0 ? 0 : Math.abs(Math.sin(t * (d.id === 'sprinter' ? 14 : 8) + r.uid)) * 5;
      x.save(); x.translate(r.x, r.y);
      x.globalAlpha = 0.35; x.fillStyle = '#000'; x.beginPath(); x.ellipse(0, 20 * d.scale * K, 15 * d.scale * K, 4.5, 0, 0, 6.28); x.fill(); x.globalAlpha = 1;
      x.translate(0, -hop); if (r.mode === 'sit') x.rotate(Math.sin(t * 13 + r.uid) * 0.14); x.scale(d.scale * K * (r.dir < 0 ? -1 : 1), d.scale * K);
      x.globalAlpha = d.faint ? 0.6 : 1;
      drawRaiderBody(x, { uid: r.uid, def: d, flash: r.flash, ph: r.ph, t: r.ph }, t);
      x.restore();
    }
    for (const p of this.fx) {
      if (p.sm) { x.globalAlpha = Math.max(0, Math.min(0.26, p.life * 0.3)); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.s, 0, 6.28); x.fill(); continue; }
      x.globalAlpha = Math.max(0, Math.min(1, p.life * 2)); x.fillStyle = p.c; x.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    }
    x.globalAlpha = 1;
  }

  /** True when a raider was under the point and has been popped. */
  hit(px: number, py: number, pad = 8): boolean {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const r = this.list[i], rad = 24 * r.def.scale * K + pad;
      if (Math.hypot(px - r.x, py - 4 - r.y) < rad) {
        const big = r.mode === 'sit' || r.mode === 'go';
        if (big && r.ti !== undefined) { this.attacked.delete(r.ti); if (r.mode === 'sit') this.onAttack?.(r.ti, false); }
        this.list.splice(i, 1);
        if (big) { this.boom(r); return true; }
        for (let k = 0; k < 16; k++) { const a = Math.random() * 6.28, s = 80 + Math.random() * 190; this.fx.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, life: 0.7, c: k % 3 === 0 ? '#ffd23a' : k % 3 === 1 ? '#fff' : r.def.color, s: 3 + Math.random() * 4 }); }
        return true;
      }
    }
    return false;
  }
}
