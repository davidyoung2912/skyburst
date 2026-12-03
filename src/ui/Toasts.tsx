import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { audio } from '../game/audio';
import { progress, Toast } from './progress';
import { GROUPS, TIERS, Tier } from './trophies';

// ───────────── celebration particles: a full-screen canvas that only runs while something is flying ─────────────
type Kind = 'rect' | 'streamer' | 'coin' | 'star' | 'balloon' | 'spark' | 'ring' | 'emoji';
interface P { k: Kind; x: number; y: number; vx: number; vy: number; g: number; drag: number; life: number; max: number; s: number; rot: number; vr: number; c: string; w?: number; e?: string }
const COLORS = ['#ff4a6a', '#ffd23a', '#5aff8a', '#5ab8ff', '#d07aff', '#ff9a3a', '#ffffff', '#ff6ad8'];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const R = (a: number, b: number) => a + Math.random() * (b - a);

class Celebrate {
  cv: HTMLCanvasElement | null = null;
  ps: P[] = [];
  raf = 0; last = 0; flash = 0; flashC = '#ffffff'; wd = 0; listening = false;
  /** Wipe the canvas and forget every particle: used when an animation frame is lost, so nothing is ever left frozen on screen. */
  private reset() {
    cancelAnimationFrame(this.raf); this.raf = 0; this.ps = []; this.flash = 0;
    const cv = this.cv; if (cv) cv.getContext('2d')?.clearRect(0, 0, cv.width, cv.height);
  }
  attach(cv: HTMLCanvasElement | null) {
    this.cv = cv;
    if (cv && !this.listening && typeof document !== 'undefined') {
      this.listening = true;
      // coming back to the page (or a new view) after a stall: clear whatever the last frame left
      const wake = () => { if (!document.hidden && this.raf && performance.now() - this.last > 1200) this.reset(); else if (!document.hidden && !this.raf && !this.ps.length) cv.getContext('2d')?.clearRect(0, 0, cv.width, cv.height); };
      document.addEventListener('visibilitychange', wake); window.addEventListener('pageshow', wake); window.addEventListener('focus', wake);
    }
  }
  private start() {
    if (!this.cv) return;
    // safety net: nothing legitimate runs longer than a few seconds after the last effect was added
    window.clearTimeout(this.wd); this.wd = window.setTimeout(() => this.reset(), 10000);
    // a loop that stopped getting frames (page throttled, view swapped) would block every later show: restart it
    if (this.raf && performance.now() - this.last > 1200) { cancelAnimationFrame(this.raf); this.raf = 0; }
    if (this.raf) return;
    this.last = performance.now();
    const tick = (now: number) => {
      const cv = this.cv; if (!cv) { this.raf = 0; return; }
      try {
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      const dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      const x = cv.getContext('2d')!;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
      if (this.flash > 0) { x.globalAlpha = Math.min(0.5, this.flash); x.fillStyle = this.flashC; x.fillRect(0, 0, W, H); x.globalAlpha = 1; this.flash -= dt * 2.4; }
      this.draw(x, dt);
      if (this.ps.length || this.flash > 0) this.raf = requestAnimationFrame(tick);
      else { this.raf = 0; x.clearRect(0, 0, cv.width, cv.height); }
      } catch { this.reset(); }   // a drawing error must never leave a frozen frame behind
    };
    this.raf = requestAnimationFrame(tick);
  }
  private draw(x: CanvasRenderingContext2D, dt: number) {
    const H = window.innerHeight;
    for (const p of this.ps) {
      p.life -= dt; p.vy += p.g * dt; p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt * 0.5; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.k === 'balloon') p.vx += Math.sin(p.life * 3 + p.s) * 40 * dt;
      const a = Math.max(0, Math.min(1, p.life / Math.min(0.6, p.max)));
      x.globalAlpha = a;
      switch (p.k) {
        case 'rect': { const f = Math.abs(Math.cos(p.rot * 2)); x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.c; x.fillRect(-p.s, -p.s * 0.5 * f, p.s * 2, p.s * f + 0.5); x.restore(); break; }
        case 'streamer': {
          x.strokeStyle = p.c; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath();
          const L = p.w ?? 26;
          for (let i = 0; i <= 6; i++) { const t = i / 6; const px = p.x - p.vx * 0.02 * L * t * 0.2 + Math.sin(p.rot + t * 5) * 6 * t, py = p.y - t * L; i ? x.lineTo(px, py) : x.moveTo(px, py); }
          x.stroke(); break;
        }
        case 'coin': { const f = Math.abs(Math.cos(p.rot * 1.5)); x.fillStyle = '#c8901a'; x.beginPath(); x.ellipse(p.x, p.y, p.s, p.s * f + 1, 0, 0, 6.28); x.fill(); x.fillStyle = '#ffe07a'; x.beginPath(); x.ellipse(p.x, p.y, p.s * 0.7, (p.s * f + 1) * 0.7, 0, 0, 6.28); x.fill(); break; }
        case 'star': { x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.c; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? p.s * 0.45 : p.s; const an = (i / 10) * 6.283 - 1.57; x.lineTo(Math.cos(an) * r, Math.sin(an) * r); } x.closePath(); x.fill(); x.restore(); break; }
        case 'balloon': {
          x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(p.x, p.y + p.s * 1.2); x.quadraticCurveTo(p.x + 5, p.y + p.s * 2.2, p.x - 2, p.y + p.s * 3.2); x.stroke();
          x.fillStyle = p.c; x.beginPath(); x.ellipse(p.x, p.y, p.s, p.s * 1.2, 0, 0, 6.28); x.fill();
          x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(p.x - p.s * 0.35, p.y - p.s * 0.4, p.s * 0.25, p.s * 0.4, 0.5, 0, 6.28); x.fill(); break;
        }
        case 'spark': x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = p.c; x.lineWidth = p.s; x.lineCap = 'round'; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); x.stroke(); x.restore(); break;
        case 'ring': { const k = 1 - p.life / p.max; x.strokeStyle = p.c; x.lineWidth = 4 * (1 - k) + 1; x.beginPath(); x.arc(p.x, p.y, p.s * k, 0, 6.28); x.stroke(); break; }
        case 'emoji': x.save(); x.translate(p.x, p.y); x.rotate(p.rot * 0.3); x.font = `${p.s}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p.e ?? '🎉', 0, 0); x.restore(); break;
      }
    }
    x.globalAlpha = 1;
    this.ps = this.ps.filter((p) => p.life > 0 && p.y < H + 80);
    if (this.ps.length > 900) this.ps.splice(0, this.ps.length - 900);
  }
  private add(p: Partial<P> & { k: Kind }) {
    const life = p.life ?? 2;
    this.ps.push({ x: 0, y: 0, vx: 0, vy: 0, g: 400, drag: 0.3, s: 6, rot: 0, vr: 0, c: '#fff', ...p, life, max: life } as P);
  }
  // ── individual effects ──
  confetti(x: number, y: number, n = 70, spread = 6.28, dir = -1.57, pw = 520) {
    for (let i = 0; i < n; i++) { const a = dir + (Math.random() - 0.5) * spread, sp = R(120, pw); this.add({ k: 'rect', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 520, drag: 1.4, life: R(1.6, 3), s: R(3.5, 7), rot: R(0, 6), vr: R(-9, 9), c: pick(COLORS) }); }
    this.start();
  }
  cannons(y: number, n = 60) {
    const W = window.innerWidth;
    for (let i = 0; i < n; i++) {
      const left = i % 2 === 0, a = left ? -0.95 + R(-0.25, 0.25) : -Math.PI + 0.95 + R(-0.25, 0.25), sp = R(420, 900);
      this.add({ k: Math.random() < 0.3 ? 'streamer' : 'rect', x: left ? 4 : W - 4, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 600, drag: 1.5, life: R(1.8, 3.2), s: R(3.5, 7), w: R(24, 44), rot: R(0, 6), vr: R(-9, 9), c: pick(COLORS) });
    }
    this.start();
  }
  fireworks(x: number, y: number, n = 3) {
    const W = window.innerWidth;
    for (let b = 0; b < n; b++) {
      window.setTimeout(() => {
        const cx = b === 0 ? x : R(W * 0.15, W * 0.85), cy = b === 0 ? y + 40 : R(60, window.innerHeight * 0.5);
        const c1 = pick(COLORS), c2 = pick(COLORS);
        this.add({ k: 'ring', x: cx, y: cy, s: 90, life: 0.45, c: c1 });
        for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.283, sp = R(160, 340); this.add({ k: 'spark', x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 220, drag: 1.7, life: R(0.7, 1.3), s: R(2, 3.4), c: i % 2 ? c1 : c2 }); }
        this.start();
      }, b * 260);
    }
  }
  coins(x: number, y: number, n = 40) {
    for (let i = 0; i < n; i++) this.add({ k: 'coin', x: x + R(-60, 60), y, vx: R(-260, 260), vy: R(-620, -240), g: 900, drag: 0.2, life: R(1.3, 2.2), s: R(5, 9), rot: R(0, 6), vr: R(8, 16) });
    this.start();
  }
  stars(x: number, y: number, n = 36) {
    for (let i = 0; i < n; i++) { const a = R(0, 6.28), sp = R(120, 420); this.add({ k: 'star', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 200, drag: 1.2, life: R(1, 2), s: R(6, 12), rot: R(0, 6), vr: R(-6, 6), c: pick(['#ffe066', '#ffffff', '#ffb02e', '#9af0ff']) }); }
    this.start();
  }
  balloons(n = 22) {
    const W = window.innerWidth, H = window.innerHeight;
    for (let i = 0; i < n; i++) this.add({ k: 'balloon', x: R(20, W - 20), y: H + R(10, 160), vx: R(-20, 20), vy: R(-220, -120), g: -8, drag: 0, life: R(4, 6), s: R(12, 20), c: pick(COLORS) });
    this.start();
  }
  emojiRain(emoji: string[], n = 22) {
    const W = window.innerWidth;
    for (let i = 0; i < n; i++) this.add({ k: 'emoji', x: R(10, W - 10), y: -R(10, 300), vx: R(-30, 30), vy: R(80, 200), g: 120, drag: 0, life: R(3, 5), s: R(22, 38), rot: R(0, 6), vr: R(-3, 3), e: pick(emoji) });
    this.start();
  }
  rain(n = 120) {
    const W = window.innerWidth;
    for (let i = 0; i < n; i++) this.add({ k: 'rect', x: R(0, W), y: -R(0, 500), vx: R(-40, 40), vy: R(100, 260), g: 80, drag: 0.5, life: R(3, 5), s: R(3.5, 7), rot: R(0, 6), vr: R(-8, 8), c: pick(COLORS) });
    this.start();
  }
  screenFlash(c = '#fff7c0') { this.flash = 0.6; this.flashC = c; this.start(); }
  /** Picks a show that scales with the tier; the variety keeps unlocking from getting stale. */
  show(tier: Tier, ox: number, oy: number, emoji: string) {
    const H = window.innerHeight;
    if (tier === 'bronze') {
      pick<() => void>([() => this.confetti(ox, oy, 60), () => this.confetti(ox, oy, 40, 1.6, -1.57, 700), () => this.balloons(10)])();
    } else if (tier === 'silver') {
      pick<() => void>([() => { this.confetti(ox, oy, 70); this.stars(ox, oy, 14); }, () => this.cannons(H * 0.7, 56), () => { this.balloons(16); this.confetti(ox, oy, 40); }, () => this.fireworks(ox, oy, 1)])();
    } else if (tier === 'gold') {
      pick<() => void>([
        () => { this.fireworks(ox, oy, 3); this.confetti(ox, oy, 60); },
        () => { this.cannons(H * 0.75, 90); this.stars(ox, oy, 24); },
        () => { this.coins(ox, oy + 20, 44); this.stars(ox, oy, 22); this.confetti(ox, oy, 50); },
        () => { this.emojiRain([emoji, '⭐', '🎉'], 24); this.fireworks(ox, oy, 2); },
      ])();
    } else {
      this.screenFlash('#e8fbff');
      this.cannons(H * 0.8, 120); this.fireworks(ox, oy, 5); this.coins(ox, oy + 20, 50); this.stars(ox, oy, 40); this.rain(110); this.balloons(18);
      this.emojiRain([emoji, '👑', '🏆', '✨'], 26);
    }
  }
}
const celebrate = new Celebrate();
(window as any).__celebrate = celebrate;

const DUR: Record<Tier, number> = { bronze: 4.2, silver: 4.8, gold: 5.6, platinum: 7 };
const SPLASH: Record<Tier, string[]> = {
  bronze: ['Fine. You earned it.', 'Participation counts!', 'Look at you go!', 'A trophy! For that!'],
  silver: ['Okay, okay, we see you.', 'Not bad. Not bad at all.', 'Somebody call the press.', 'Look who has skills.'],
  gold: ['Absolutely unhinged. Bravo.', 'Frame this one.', 'Show-off alert!', 'The crowd goes wild.'],
  platinum: ['LEGENDARY. Touch grass now.', 'Please seek help. And a medal.', 'The balloons weep.', 'History will remember this.'],
};

/** Trophy pop-ups shown over any screen, with a tier-scaled celebration. */
export function Toasts() {
  const [list, setList] = useState<(Toast & { quip: string })[]>([]);
  const queue = useRef<Toast[]>([]);
  const shown = useRef(0);
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  const root = useRef<HTMLDivElement>(null);

  const timers = useRef(new Map<number, number>());
  const finish = (id: number) => {
    const tm = timers.current.get(id);
    if (tm === undefined) return;            // already gone
    clearTimeout(tm); timers.current.delete(id);
    setList((l) => l.filter((x) => x.id !== id));
    shown.current--;
    const next = queue.current.shift();
    if (next) launch(next);
  };
  const launch = (t: Toast) => {
    shown.current++;
    const quip = pick(SPLASH[t.tier]);
    setList((l) => [...l, { ...t, quip }]);
    audio.play('achieve');
    if (t.tier === 'gold') window.setTimeout(() => audio.play('bonus'), 250);
    if (t.tier === 'platinum') { window.setTimeout(() => audio.play('fanfare'), 200); window.setTimeout(() => audio.play('win', 0.6), 900); }
    const emoji = GROUPS.find((g) => g.id === t.group)?.icon ?? '🏆';
    window.setTimeout(() => {
      const r = root.current?.getBoundingClientRect();
      const ox = r ? r.left + r.width / 2 : window.innerWidth / 2, oy = r ? r.top + 40 : 50;
      celebrate.show(t.tier, ox, oy, emoji);
    }, 120);
    timers.current.set(t.id, window.setTimeout(() => finish(t.id), DUR[t.tier] * 1000));
  };

  const [, bump] = useState(0);
  // tell the in-game banners how tall the trophy toasts are, so they sit below them and glide up as each closes
  useLayoutEffect(() => { const h = root.current?.offsetHeight ?? 0; document.documentElement.style.setProperty('--toasts-h', h ? h + 8 + 'px' : '0px'); });
  useEffect(() => progress.onToast((t) => {
    if (shown.current < 3) { launch(t); return; }
    const q = queue.current;
    if (q.length >= 4) {
      // too many at once: fold the rest into one summary toast
      const last = q[q.length - 1];
      if (last.group === '__more') { const n = Number(last.desc) + 1; last.desc = String(n); last.title = `+${n} more trophies!`; }
      else q.push({ id: Date.now() + Math.random(), title: '+1 more trophies!', desc: '1', tier: 'silver', group: '__more' });
    } else q.push(t);
    bump((n) => n + 1);
  }), []); // eslint-disable-line

  return (
    <>
      {createPortal(<canvas ref={(c) => { cvRef.current = c; celebrate.attach(c); }} className="celebrate" />, document.body)}
      <div className="toasts" ref={root}>
        {list.map((t) => {
          const tier = TIERS.find((x) => x.id === t.tier)!;
          const g = GROUPS.find((x) => x.id === t.group);
          return (
            <div key={t.id} className={`toast tier-${t.tier}`} onClick={() => finish(t.id)} style={{ ['--dur' as any]: DUR[t.tier] + 's', ['--tc' as any]: tier.color }}>
              <span className="toast-medal"><i>{g?.icon ?? '🏆'}</i></span>
              <div>
                <small>Trophy unlocked · {tier.name}</small>
                <b>{t.title}</b>
                <span>{t.group === '__more' ? 'Check the Encyclopedia, Trophies tab, for the full list' : t.desc}</span>
                <span className="quip">{t.quip}</span>
                {t.reward && <em>{t.reward}</em>}
              </div>
              <u className="shine" />
            </div>
          );
        })}
        {queue.current.length > 0 && <div className="toast-more" onClick={() => { queue.current = []; bump((n) => n + 1); }}>+{queue.current.length} more trophies waiting…</div>}
      </div>
    </>
  );
}
