import { ResetStatsBtn, StatsModal } from './StatsModal';
import { TROPHIES } from './trophies';
import { togglePerf } from './perf';
import { buzz } from './haptics';
import { useScreenTips, useTipWhen } from './useTips';
import { afterBoing } from './boing';
import { BackupPanel } from './ShareHub';
import { dailyWildcards, TWIST_BY_ID } from '../game/challenges';
import { Ai } from './AnimIcons';
import React, { useEffect, useRef, useState } from 'react';
import { audio } from '../game/audio';
import { SettingsPanel } from './SettingsPanel';
import { BALLOONS, BALLOON_LIST } from '../game/balloons';
import { Scurry } from './scurry';
import { Critters } from './critters';
import { balloonSprite, drawBlimp, glow, SPR_K, towerIcon } from '../game/sprites';
import { TOWERS } from '../game/towers';
import { BalloonDef } from '../game/types';
import { ResetGameButton } from './ResetGame';
import { Back, Book, Chart, Play, Speaker, Star, Gear } from './icons';
import { CARD_BY_ID } from '../game/mission';
import { ACHIEVEMENTS, COSMETICS, dailyChallenge, progress } from './progress';
import { DIFFICULTIES } from '../game/maps';
import { Save } from './store';

interface Props { data: Save; update: (f: (s: Save) => Save) => void; onPlay: () => void; onAlmanac: () => void; onArcade: () => void; onDaily: (wild?: string) => void; onChallenge: () => void; onGuide: () => void; onTd: () => void; onStory: () => void; onHistory: () => void; onPractice?: () => void; }

/** Each title letter is dressed as a balloon type; styles rotate through the letters over time. */
const LETTER_STYLES = ['rainbow', 'zebra', 'ghost', 'lead', 'ceramic', 'camo', 'glass', 'gold', 'speed', 'regen'] as const;
const WORD = 'SKYBURST';

type FxApi = { volley: () => void; blast: () => void; storm: () => void; laser: () => void; saws: () => void; rockets: () => void };

const SHOWCASE: { id: string; fx: keyof FxApi; label: string }[] = [
  { id: 'needle', fx: 'volley', label: 'Needle volley' },
  { id: 'cannon', fx: 'blast', label: 'Big blast' },
  { id: 'coil', fx: 'storm', label: 'Chain lightning' },
  { id: 'prism', fx: 'laser', label: 'Laser sweep' },
  { id: 'saw', fx: 'saws', label: 'Saw storm' },
  { id: 'rocket', fx: 'rockets', label: 'Rocket salvo' },
];

export function Title({ data, update, onPlay, onAlmanac, onArcade, onDaily, onChallenge, onGuide, onTd, onStory, onHistory, onPractice }: Props) {
  useScreenTips(() => ['title:pop', 'title:play', 'title:arcade', 'title:challenge', 'title:daily', 'title:almanac', 'title:history', 'title:trophies', 'title:stats', 'title:style'], { delay: 3200, max: 1 });
  const ref = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<FxApi | null>(null);
  const letterFxRef = useRef<((i: number) => void) | null>(null);
  const fireworksRef = useRef<(() => void) | null>(null);
  const [pops, setPops] = useState(0);
  const [best, setBest] = useState(() => { try { return Number(localStorage.getItem('skyburst-pops') || 0); } catch { return 0; } });
  const [combo, setCombo] = useState<{ n: number; key: number } | null>(null);
  const [shift, setShift] = useState(0);
  const [popped, setPopped] = useState<Record<number, number>>({});
  const popsRef = useRef(0);
  const modalRef = useRef('');
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const scurryRef = useRef<Scurry | null>(null);
  const wildDelay = useRef<Record<string, number>>({});
  const letterPopTimes = useRef<Record<number, number>>({});
  const [modal, setModal] = useState<'' | 'trophies' | 'style' | 'stats' | 'guideOffer' | 'menu' | 'wild' | 'backup'>('');
  const [, forceP] = useState(0);
  useEffect(() => progress.on(() => forceP((n) => n + 1)), []);
  modalRef.current = modal;
  const cos = progress.get().cos;

  // rotate the balloon costume on each letter
  useEffect(() => { const id = window.setInterval(() => setShift((s) => s + 1), 2600); return () => clearInterval(id); }, []);

  useEffect(() => {
    const cv = ref.current!;
    const x = cv.getContext('2d')!;
    let raf = 0, last = performance.now(), t = 0;
    const types = BALLOON_LIST.filter((b) => !b.blimp);
    type B = { x: number; y: number; vy: number; d: BalloonDef; ph: number; s: number; dead?: boolean; gold?: boolean; hit?: number; bumped?: boolean };
    type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; s: number; k: number; rot: number };
    type Bolt = { pts: number[]; life: number; c: string; w: number };
    type Txt = { x: number; y: number; s: string; life: number; c: string; size: number };
    let bs: B[] = [];
    const scurry = new Scurry(3, 3);
    const critters = new Critters();
    scurryRef.current = scurry;
    scurry.onKill = (kx, ky) => { explode(kx, ky, 120); shake = 16; audio.play('blimpPop'); audio.play('clink', 0.5); scorePop(kx, ky); };
    scurry.onAttack = (i, on) => { const el = letterRefs.current[i]; if (el) el.classList.toggle('deact', on); };
    let ps: P[] = [];
    let shells: { x0: number; y0: number; x1: number; y1: number; t: number; dur: number; land: () => void }[] = [];
    let gustDir = 1, gustStart = -1;
    let bolts: Bolt[] = [];
    let texts: Txt[] = [];
    let rings: { x: number; y: number; r: number; life: number; c: string }[] = [];
    let beam: { y: number; life: number } | null = null;
    let sawRing: { x: number; y: number; r: number; life: number } | null = null;
    let W = 0, H = 0, dpr = 1;
    let shake = 0;
    let streak = 0, streakT = 0;
    let trail: { x: number; y: number; life: number }[] = [];
    let swiping = false;
    // Pre-rendered layers: the sky and hills only redraw on resize, not every frame
    let skyLayer: HTMLCanvasElement | null = null, hillLayer: HTMLCanvasElement | null = null;
    const bake = () => {
      const mk = () => { const c = document.createElement('canvas'); c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr); const g = c.getContext('2d')!; g.scale(dpr, dpr); return [c, g] as const; };
      const [sc, sx] = mk();
      const pal = { day: ['#1b2a6b', '#3f6fd8', '#8fd3ff'], sunset: ['#2a1a5a', '#c84a7a', '#ffb06a'], night: ['#04051a', '#121848', '#26346e'], aurora: ['#020a1a', '#0a2a3a', '#1a4a5a'] }[mood];
      const gr = sx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, raining ? '#3a4458' : pal[0]); gr.addColorStop(0.55, raining ? '#5a6a84' : pal[1]); gr.addColorStop(1, raining ? '#8a9ab0' : pal[2]);
      sx.fillStyle = gr; sx.fillRect(0, 0, W, H);
      if (mood === 'night' || mood === 'aurora') {
        for (let i = 0; i < 90; i++) { sx.globalAlpha = 0.3 + ((i * 37) % 10) / 14; sx.fillStyle = '#fff'; sx.fillRect((i * 197) % W, (i * 131) % (H * 0.7), 2, 2); }
        sx.globalAlpha = 1;
        sx.fillStyle = '#fff7d8'; sx.beginPath(); sx.arc(W * 0.82, H * 0.16, 26, 0, 6.28); sx.fill();
        sx.fillStyle = pal[0]; sx.beginPath(); sx.arc(W * 0.82 + 10, H * 0.16 - 6, 23, 0, 6.28); sx.fill();
      }
      sx.globalCompositeOperation = 'lighter';
      sx.globalAlpha = mood === 'day' && !raining ? 0.62 : mood === 'sunset' ? 0.9 : 0.12;
      sx.drawImage(glow(mood === 'sunset' ? '#ff9a5a' : '#ffd88a'), W * 0.72 - 260, H * 0.62 - 260, 520, 520);
      skyLayer = sc;
      const [hc, hx] = mk();
      const hill = (yy: number, amp: number, col: string, sp: number) => {
        hx.fillStyle = col; hx.beginPath(); hx.moveTo(0, H);
        for (let px = 0; px <= W; px += 20) hx.lineTo(px, H - yy - Math.sin(px * 0.006 + sp) * amp - Math.sin(px * 0.017 + sp * 2) * amp * 0.4);
        hx.lineTo(W, H); hx.fill();
      };
      hill(H * 0.22, 30, '#2f8f5a', 1); hill(H * 0.13, 22, '#3fb46a', 2.4); hill(H * 0.05, 14, '#5fd17a', 4);
      hillLayer = hc;
    };
    const resize = () => { dpr = Math.min(1.5, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; if (mood) bake(); };
    window.addEventListener('resize', resize);
    // the passing airship can be tapped down too
    const blimp = { x: -260, y: 0, hp: 14, max: 14, hitT: 0, d: BALLOONS.blimp, wob: 0 };
    const behemoth = { x: -400, y: 0, hp: 40, max: 40, hitT: 0, on: false, next: 25 + Math.random() * 35 };
    const zipper = { x: -60, y: 0, yNow: 0, vx: 0, on: false, next: 8 + Math.random() * 10 };
    const skyPref = progress.get().cos.sky;
    const hr = new Date().getHours();
    let mood: 'day' | 'sunset' | 'night' | 'aurora' = skyPref === 'auto' ? (hr >= 7 && hr < 17 ? 'day' : (hr >= 17 && hr < 20) || (hr >= 5 && hr < 7) ? 'sunset' : 'night') : (skyPref as any);
    let raining = mood !== 'aurora' && Math.random() < 0.22;
    const drops = Array.from({ length: 140 }, () => ({ x: Math.random() * 2000, y: Math.random() * 1200, v: 500 + Math.random() * 300 }));
    const flies = Array.from({ length: 26 }, (_, i) => ({ x: Math.random() * 2000, y: Math.random() * 800, p: i }));
    let thunder = 0;
    // The sky now changes every ~15s: time of day and weather crossfade, rain / fireflies / aurora ease in and out.
    const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
    let prevSky: HTMLCanvasElement | null = null, skyFade = 1, nextWx = 10;
    let rainA = raining ? 1 : 0, nightA = mood === 'night' ? 1 : 0, auroraA = mood === 'aurora' ? 1 : 0;
    const MOODS: ('day' | 'sunset' | 'night' | 'aurora')[] = ['day', 'sunset', 'night', 'aurora'];
    // extra weather on top of the rain: snow, fog, drifting leaves or petals, a rainbow after rain, sun rays, meteors. One at a time, fading in and out.
    type Wx = 'none' | 'snow' | 'fog' | 'leaves' | 'petals' | 'rainbow' | 'rays' | 'meteors' | 'wind' | 'gust';
    let wxKind: Wx = 'none', wxTarget: Wx = 'none', wxA = 0;
    const wxParts = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), v: 0.4 + Math.random() * 0.8, p: Math.random() * 6.28, s: 0.6 + Math.random() * 0.9, c: Math.floor(Math.random() * 4) }));
    const meteors: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
    const chooseWx = (wasRaining: boolean) => {
      if (skyPref !== 'auto') { wxTarget = 'none'; return; }
      let opts: Wx[];
      if (raining) opts = ['none', 'wind', 'gust', 'none'];
      else if (wasRaining && (mood === 'day' || mood === 'sunset')) opts = ['rainbow', 'rainbow', 'rays', 'fog'];
      else if (mood === 'night' || mood === 'aurora') opts = ['meteors', 'meteors', 'fog', 'snow', 'none'];
      else if (mood === 'sunset') opts = ['leaves', 'petals', 'rays', 'wind', 'gust', 'none'];
      else opts = ['petals', 'leaves', 'rays', 'fog', 'snow', 'wind', 'gust', 'gust', 'none', 'none'];
      wxTarget = pick(opts);
    };
    const changeSky = () => {
      const nm = skyPref === 'auto' ? pick(MOODS.filter((m) => m !== mood)) : mood;
      const nr = nm !== 'aurora' && (skyPref === 'auto' ? Math.random() < 0.3 : !raining && Math.random() < 0.45);
      if (nm === mood && nr === raining) { if (Math.random() < 0.5) chooseWx(false); return; }
      const was = raining;
      prevSky = skyLayer; mood = nm; raining = nr; skyFade = 0; bake();
      chooseWx(was && !nr);
    };
    resize();
    { const w0 = Math.random(); if (skyPref === 'auto' && w0 < 0.4) { chooseWx(false); wxKind = wxTarget; wxA = 1; } }
    const trailCol = () => ({ white: '#ffffff', rainbow: `hsl(${(t * 300) % 360} 100% 65%)`, fire: '#ff8a2a', electric: '#8affff', gold: '#ffd23a' } as Record<string, string>)[progress.get().cos.trail] ?? '#ffffff';
    let pendingPops = 0;
    let fireworksT = 0;
    let letterT = 0;

    const burst = (px: number, py: number, d: BalloonDef, n = 12) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28, sp = 70 + Math.random() * 200;
        const col = d.visual === 'rainbow' ? ['#ff4a4a', '#ffd23a', '#4aff6a', '#4ab0ff', '#c04aff'][i % 5] : i % 3 === 0 ? d.color2 : d.color;
        ps.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.7, max: 0.7, c: col, s: 3 + Math.random() * 3, k: 1, rot: a });
      }
      rings.push({ x: px, y: py, r: d.size * 0.6, life: 0.25, c: '#ffffff' });
    };
    const scorePop = (px: number, py: number, gold?: boolean) => {
      popsRef.current++;
      pendingPops++;
      setPops(popsRef.current);
      streak++; streakT = 1.1;
      audio.noteStep(Math.min(streak, 18));
      if (streak >= 3) { setCombo({ n: streak, key: Date.now() }); }
      if (gold) { texts.push({ x: px, y: py, s: '+$', life: 1, c: '#ffe066', size: 18 }); audio.play('coin'); }
    };
    const pop = (b: B, sound = true, kids = true) => {
      if (b.dead) return;
      b.dead = true;
      burst(b.x + Math.sin(b.ph) * 10, b.y, b.d, b.d.hp > 1 ? 18 : 12);
      if (sound) audio.play(b.d.hp > 1 ? 'popBig' : 'pop', 0.5);
      scorePop(b.x, b.y, b.gold);
      // layered balloons pop into their children, just like in the game
      const children = kids ? b.d.children.slice(0, 2) : [];
      children.forEach((id, i) => {
        if (bs.length > 70) return;
        bs.push({ x: b.x + (i - (children.length - 1) / 2) * 16, y: b.y + 4, vy: b.vy * 1.15, d: BALLOONS[id], ph: Math.random() * 6, s: b.s, gold: b.gold });
      });
    };
    const lightning = (x1: number, y1: number, x2: number, y2: number, c = '#8affff', w = 3) => {
      const pts = [x1, y1];
      const d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(3, Math.floor(d / 16));
      const nx = -(y2 - y1) / d, ny = (x2 - x1) / d;
      for (let i = 1; i < n; i++) { const k = i / n, o = (Math.random() - 0.5) * 26; pts.push(x1 + (x2 - x1) * k + nx * o, y1 + (y2 - y1) * k + ny * o); }
      pts.push(x2, y2);
      bolts.push({ pts, life: 0.25, c, w });
    };
    const explode = (px: number, py: number, r: number) => {
      for (let i = 0; i < 30; i++) { const a = Math.random() * 6.28, sp = 60 + Math.random() * r * 3; ps.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.6, max: 0.6, c: ['#fff4a0', '#ffd23a', '#ff8a2a', '#ff4a1a'][i % 4], s: 6 + Math.random() * 8, k: 2, rot: 0 }); }
      rings.push({ x: px, y: py, r, life: 0.4, c: '#ffd23a' });
      shake = 10;
    };
    const live = () => bs.filter((b) => !b.dead && b.y < H - 20 && b.y > 0);
    const towerBase = (i: number) => {
      const el = document.querySelectorAll('.title-towers button')[i] as HTMLElement | undefined;
      if (!el) return [W / 2, H * 0.55];
      const r = el.getBoundingClientRect(), cr = cv.getBoundingClientRect();
      // works in rotated portrait too: map through the canvas's own rect
      const rot = matchMedia('(orientation: portrait)').matches;
      if (rot) return [(r.top + r.height / 2), (window.innerWidth - (r.left + r.width / 2))];
      return [r.left + r.width / 2 - cr.left, r.top + r.height / 2 - cr.top];
    };

    /** A burst of random balloons that start floating upwards from a point. */
    const spawnBalloons = (px: number, py: number, n: number, spread = 30) => {
      for (let i = 0; i < n && bs.length < 140; i++) bs.push({ x: px + (Math.random() - 0.5) * spread * 2, y: py + (Math.random() - 0.5) * spread, vy: 40 + Math.random() * 90, d: types[Math.floor(Math.random() * types.length)], ph: Math.random() * 6, s: 0.8 + Math.random() * 0.6 });
    };
    const letterCenter = (i: number): [number, number] => {
      const el = letterRefs.current[i];
      if (!el) return [W / 2, H / 4];
      const rot = matchMedia('(orientation: portrait)').matches, cr = cv.getBoundingClientRect(), r = el.getBoundingClientRect();
      return rot ? [(r.top + r.bottom) / 2, window.innerWidth - (r.left + r.right) / 2] : [(r.left + r.right) / 2 - cr.left, (r.top + r.bottom) / 2 - cr.top];
    };
    /** Clicking a title letter: a random explosion effect pops it into a cloud of rising balloons. */
    letterFxRef.current = (i: number) => {
      const [px, py] = letterCenter(i);
      const kind = ['confetti', 'lightning', 'fire', 'frost', 'coins', 'sparks'][Math.floor(Math.random() * 6)];
      const rnd = (a: number, b: number) => a + Math.random() * (b - a);
      if (kind === 'confetti') {
        const cols = ['#ff4a4a', '#ffd23a', '#4aff6a', '#4ab0ff', '#c04aff', '#ff8ad0'];
        for (let k = 0; k < 46; k++) { const a = Math.random() * 6.28, sp = rnd(80, 340); ps.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, life: 1.4, max: 1.4, c: cols[k % cols.length], s: rnd(3, 6), k: 1, rot: a }); }
        audio.play('popBig');
      } else if (kind === 'lightning') {
        for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.28 + Math.random() * 0.4, d = rnd(80, 150); lightning(px, py, px + Math.cos(a) * d, py + Math.sin(a) * d); }
        explode(px, py, 60); audio.play('zap');
      } else if (kind === 'fire') {
        for (let k = 0; k < 36; k++) { const a = Math.random() * 6.28, sp = rnd(40, 240); ps.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 160, life: 0.9, max: 0.9, c: ['#fff4a0', '#ffb02e', '#ff6a1a', '#d02a0a'][k % 4], s: rnd(9, 18), k: 2, rot: 0 }); }
        rings.push({ x: px, y: py, r: 20, life: 0.4, c: '#ff8a2a' }); audio.play('boom', 0.6);
      } else if (kind === 'frost') {
        for (let k = 0; k < 40; k++) { const a = Math.random() * 6.28, sp = rnd(60, 280); ps.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.1, max: 1.1, c: k % 2 ? '#e8faff' : '#8fd8ff', s: rnd(3, 6), k: 1, rot: a }); }
        rings.push({ x: px, y: py, r: 10, life: 0.5, c: '#bfeaff' }); audio.play('clink');
      } else if (kind === 'coins') {
        for (let k = 0; k < 24; k++) ps.push({ x: px, y: py, vx: rnd(-220, 220), vy: rnd(-380, -120), life: 1.5, max: 1.5, c: '#ffd23a', s: rnd(5, 8), k: 3, rot: Math.random() * 6 });
        audio.play('coin');
      } else {
        for (let k = 0; k < 50; k++) { const a = Math.random() * 6.28, sp = rnd(100, 380); ps.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.8, max: 0.8, c: ['#fff', '#ffe066', '#8affff'][k % 3], s: rnd(5, 10), k: 2, rot: 0 }); }
        rings.push({ x: px, y: py, r: 12, life: 0.35, c: '#ffffff' }); audio.play('popBig');
      }
      shake = Math.max(shake, 6);
      spawnBalloons(px, py, 9 + Math.floor(Math.random() * 8), 28);
    };

    fireworksRef.current = () => { fireworksT = 4.5; progress.track('fireworks'); audio.play('fanfare'); };
    fxRef.current = {
      volley: () => {
        const [tx, ty] = towerBase(0);
        const targets = live().sort(() => Math.random() - 0.5).slice(0, 8);
        targets.forEach((b, i) => setTimeout(() => {
          if (b.dead) return;
          bolts.push({ pts: [tx, ty, b.x, b.y], life: 0.12, c: '#ffd36b', w: 2 });
          pop(b); audio.play('dart');
        }, i * 70));
      },
      blast: () => {
        const l = live();
        const c = l[Math.floor(Math.random() * l.length)];
        const dur = 0.8;
        const px = c ? c.x : W / 2, py = c ? c.y - c.vy * dur : H / 3;
        const [tx, ty] = towerBase(1);
        audio.play('whoosh', 0.8); audio.play('dart', 0.5);
        for (let k = 0; k < 10; k++) ps.push({ x: tx, y: ty - 14, vx: (Math.random() - 0.5) * 80, vy: -60 - Math.random() * 100, life: 0.5, max: 0.5, c: k % 2 ? '#9a9aa8' : '#ffd9a0', s: 4 + Math.random() * 3, k: 1, rot: 0 });
        shells.push({ x0: tx, y0: ty - 14, x1: px, y1: py, t: 0, dur, land: () => {
          explode(px, py, 120);
          audio.play('boomBig');
          for (const b of live()) if (Math.hypot(b.x - px, b.y - py) < 150) pop(b, false, false);
        } });
      },
      storm: () => {
        const [tx, ty] = towerBase(2);
        let cx = tx, cy = ty;
        const l = live();
        const used = new Set<B>();
        for (let j = 0; j < 9; j++) {
          let nb: B | null = null, nd = 1e9;
          for (const b of l) { if (used.has(b)) continue; const d = Math.hypot(b.x - cx, b.y - cy); if (d < nd) { nd = d; nb = b; } }
          if (!nb) break;
          used.add(nb);
          lightning(cx, cy, nb.x, nb.y);
          cx = nb.x; cy = nb.y;
          pop(nb, false, false);
        }
        audio.play('zap');
      },
      laser: () => { beam = { y: H * 0.1, life: 1.1 }; audio.play('laser'); audio.play('rail', 0.6); },
      saws: () => { const [tx, ty] = towerBase(4); sawRing = { x: tx, y: ty, r: 20, life: 1.2 }; audio.play('whoosh'); },
      rockets: () => {
        const [tx, ty] = towerBase(5);
        const targets = live().sort(() => Math.random() - 0.5).slice(0, 7);
        audio.play('whoosh', 0.7);
        targets.forEach((b, i) => setTimeout(() => {
          if (b.dead) return;
          const tx2 = b.x, ty2 = b.y;
          bolts.push({ pts: [tx, ty - 10, tx2, ty2], life: 0.2, c: '#ffb36b', w: 3 });
          for (let k = 0; k < 8; k++) ps.push({ x: tx + (tx2 - tx) * (k / 8), y: ty + (ty2 - ty) * (k / 8), vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 0.5, max: 0.5, c: k % 2 ? '#ffd9a0' : '#9a9aa8', s: 4 + Math.random() * 3, k: 1, rot: 0 });
          explode(tx2, ty2, 46); shake = 4;
          for (const o of live()) if (o !== b && Math.hypot(o.x - tx2, o.y - ty2) < 56) pop(o, false, false);
          pop(b, false, false); audio.play('boom', 0.6);
        }, 120 + i * 130));
      },
    };

    const hitTest = (px: number, py: number, pad = 6) => {
      for (let i = bs.length - 1; i >= 0; i--) {
        const b = bs[i];
        if (b.dead) continue;
        const bx = b.x + Math.sin(b.ph) * 10;
        if (Math.hypot(bx - px, b.y - py) < b.d.size * b.s + pad) return b;
      }
      return null;
    };
    const toLocal = (e: PointerEvent): [number, number] => {
      if (matchMedia('(orientation: portrait)').matches) return [e.clientY, window.innerWidth - e.clientX];
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const onDown = (e: PointerEvent) => {
      audio.init();
      const [px, py] = toLocal(e);
      swiping = true;
      trail = [{ x: px, y: py, life: 0.3 }];
      if (zipper.on && Math.hypot(px - zipper.x, py - zipper.yNow) < 40) {
        zipper.on = false; zipper.next = 18 + Math.random() * 20;
        burst(px, py, BALLOONS.yellow, 24);
        for (let i = 0; i < 24; i++) ps.push({ x: px, y: py, vx: (Math.random() - 0.5) * 300, vy: -150 - Math.random() * 250, life: 1.4, max: 1.4, c: '#ffd23a', s: 6, k: 3, rot: Math.random() * 6 });
        texts.push({ x: px, y: py - 30, s: 'GOLDEN! +50', life: 1.6, c: '#ffe066', size: 26 });
        popsRef.current += 50; pendingPops += 50;
        setPops(popsRef.current);
        audio.play('bonus'); audio.play('coin');
        progress.track('goldens');
        return;
      }
      if (behemoth.on && Math.abs(px - behemoth.x) < 150 && Math.abs(py - behemoth.y) < 60) {
        behemoth.hp--; behemoth.hitT = 0.1; audio.play('clink');
        burst(px, py, BALLOONS.behemoth, 6);
        if (behemoth.hp <= 0) {
          explode(behemoth.x, behemoth.y, 200); explode(behemoth.x - 80, behemoth.y + 20, 120); explode(behemoth.x + 90, behemoth.y - 10, 120);
          audio.play('blimpPop'); audio.play('boomBig');
          texts.push({ x: behemoth.x, y: behemoth.y - 70, s: 'BEHEMOTH DOWN!', life: 2, c: '#d07aff', size: 30 });
          for (let i = 0; i < 10; i++) bs.push({ x: behemoth.x + (Math.random() - 0.5) * 200, y: behemoth.y, vy: 60 + Math.random() * 60, d: BALLOONS[['ceramic', 'rainbow', 'zebra', 'armored'][i % 4]], ph: Math.random() * 6, s: 1.1 });
          progress.track('behemoths');
          scorePop(behemoth.x, behemoth.y);
          behemoth.on = false; behemoth.next = 90 + Math.random() * 60; behemoth.hp = behemoth.max;
        }
        return;
      }
      // airship
      if (Math.abs(px - blimp.x) < 60 && Math.abs(py - blimp.y) < 30) {
        blimp.hp--; blimp.hitT = 0.12; audio.play('clink');
        burst(px, py, blimp.d, 5);
        if (blimp.hp <= 0) {
          explode(blimp.x, blimp.y, 90); audio.play('blimpPop');
          for (let i = 0; i < 4; i++) bs.push({ x: blimp.x + (i - 1.5) * 26, y: blimp.y, vy: 40, d: BALLOONS.ceramic, ph: Math.random() * 6, s: 1 });
          scorePop(blimp.x, blimp.y);
          texts.push({ x: blimp.x, y: blimp.y - 30, s: 'SKYSHIP DOWN!', life: 1.5, c: '#ff6a7a', size: 22 });
          progress.track('skyships');
          blimp.x = -600; blimp.hp = blimp.max;
        }
        return;
      }
      if (scurry.hit(px, py, 10)) { scorePop(px, py); audio.play('pop', 0.5); audio.play('clink', 0.4); return; }
      const an = critters.hit(px, py);
      if (an) {
        scorePop(an.x, an.y); audio.play('popBig'); burst(an.x, an.y, BALLOONS.rainbow, 14);
        spawnBalloons(an.x, an.y, 12 + Math.floor(Math.random() * 14), an.sz * 0.6);
        return;
      }
      const b = hitTest(px, py, 10);
      if (b) pop(b);
      else rings.push({ x: px, y: py, r: 4, life: 0.3, c: 'rgba(255,255,255,0.7)' });
    };
    const onMove = (e: PointerEvent) => {
      if (!swiping) return;
      const [px, py] = toLocal(e);
      trail.push({ x: px, y: py, life: 0.3 });
      if (trail.length > 24) trail.shift();
      if (scurry.hit(px, py, 4)) { scorePop(px, py); audio.play('pop', 0.5); audio.play('clink', 0.4); return; }
      const b = hitTest(px, py, 4);
      if (b) pop(b);
    };
    const onUp = () => { swiping = false; };
    cv.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let skip = false;
    const frame = (now: number) => {
      // a modal covers the scene: draw every other frame
      if (modalRef.current) { skip = !skip; if (skip) { raf = requestAnimationFrame(frame); return; } }
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      streakT -= dt; if (streakT <= 0 && streak) { streak = 0; }
      const sx = shake ? (Math.random() - 0.5) * shake : 0, sy = shake ? (Math.random() - 0.5) * shake : 0;
      shake = Math.max(0, shake - dt * 30);
      x.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr);
      nextWx -= dt; if (nextWx <= 0) { nextWx = 10; changeSky(); }
      const ease = Math.min(1, dt / 2.4);
      rainA += ((raining ? 1 : 0) - rainA) * ease; nightA += ((mood === 'night' ? 1 : 0) - nightA) * ease; auroraA += ((mood === 'aurora' ? 1 : 0) - auroraA) * ease;
      if (skyFade < 1 && prevSky) { x.drawImage(prevSky, 0, 0, W, H); skyFade = Math.min(1, skyFade + dt / 4); x.globalAlpha = skyFade; }
      if (skyLayer) x.drawImage(skyLayer, 0, 0, W, H);
      x.globalAlpha = 1;
      if (auroraA > 0.02) {
        x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = auroraA;
        for (let k = 0; k < 3; k++) {
          const gr = x.createLinearGradient(0, 0, 0, H * 0.6);
          gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, ['rgba(90,255,170,0.22)', 'rgba(120,140,255,0.18)', 'rgba(255,110,220,0.14)'][k]); gr.addColorStop(1, 'rgba(0,0,0,0)');
          x.fillStyle = gr; x.beginPath(); x.moveTo(0, H * 0.1);
          for (let px = 0; px <= W; px += 30) x.lineTo(px, H * (0.12 + k * 0.06) + Math.sin(px * 0.006 + t * 0.6 + k) * 40);
          for (let px = W; px >= 0; px -= 30) x.lineTo(px, H * (0.42 + k * 0.05) + Math.sin(px * 0.005 + t * 0.4 + k * 2) * 50);
          x.fill();
        }
        x.restore();
      }
      if (thunder > 0) { thunder -= dt; x.fillStyle = `rgba(255,255,255,${Math.max(0, thunder) * 1.5})`; x.fillRect(0, 0, W, H); }
      if (rainA > 0.6 && Math.random() < 0.002) { thunder = 0.35; audio.play('boomBig', 0.35); }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      behemoth.next -= dt;
      if (!behemoth.on && behemoth.next <= 0) { behemoth.on = true; behemoth.x = -320; audio.play('wave', 0.6); texts.push({ x: W / 2, y: H * 0.12, s: 'A BEHEMOTH APPROACHES…', life: 2.5, c: '#d07aff', size: 22 }); }
      if (behemoth.on) {
        behemoth.x += dt * 22; behemoth.y = H * 0.34 + Math.sin(t * 0.5) * 10; behemoth.hitT -= dt;
        x.save(); x.globalAlpha = 0.92; x.translate(behemoth.x, behemoth.y); x.scale(1.5, 1.5); x.translate(-behemoth.x, -behemoth.y);
        drawBlimp(x, BALLOONS.behemoth, behemoth.x, behemoth.y, 0, behemoth.hp / behemoth.max, t, false, false);
        x.restore();
        if (behemoth.hitT > 0) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.3; x.drawImage(glow('#ffffff'), behemoth.x - 160, behemoth.y - 80, 320, 160); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
        if (behemoth.hp < behemoth.max) { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(behemoth.x - 80, behemoth.y - 90, 160, 8); x.fillStyle = '#d05aff'; x.fillRect(behemoth.x - 80, behemoth.y - 90, 160 * behemoth.hp / behemoth.max, 8); }
        if (behemoth.x > W + 340) { behemoth.on = false; behemoth.next = 60 + Math.random() * 60; behemoth.hp = behemoth.max; }
      }
      // airship
      blimp.x += dt * 45; blimp.y = H * 0.2 + Math.sin(t * 0.8) * 8;
      if (blimp.x > W + 300) { blimp.x = -300; blimp.hp = blimp.max; }
      blimp.hitT -= dt;
      drawBlimp(x, blimp.d, blimp.x, blimp.y, 0, blimp.hp / blimp.max, t, false, false);
      if (blimp.hitT > 0) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.4; x.drawImage(glow('#ffffff'), blimp.x - 60, blimp.y - 40, 120, 80); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
      if (blimp.hp < blimp.max) { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(blimp.x - 40, blimp.y - 40, 80, 6); x.fillStyle = '#ff4a4a'; x.fillRect(blimp.x - 40, blimp.y - 40, 80 * blimp.hp / blimp.max, 6); }
      if (hillLayer) x.drawImage(hillLayer, 0, 0, W, H);
      zipper.next -= dt;
      if (!zipper.on && zipper.next <= 0) { zipper.on = true; const ltr = Math.random() < 0.5; zipper.x = ltr ? -40 : W + 40; zipper.vx = (ltr ? 1 : -1) * (320 + Math.random() * 160); zipper.y = H * (0.2 + Math.random() * 0.5); audio.play('whistle', 0.5); }
      if (zipper.on) {
        zipper.x += zipper.vx * dt;
        const zy = zipper.y + Math.sin(t * 9) * 18;
        zipper.yNow = zy;
        for (let k = 1; k < 6; k++) { x.globalAlpha = 0.25 / k; x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(zipper.x - Math.sign(zipper.vx) * k * 14, zy, 16 - k, 0, 6.28); x.fill(); }
        x.globalAlpha = 1;
        const spr = balloonSprite(BALLOONS.yellow, false, false, false); const sw = (spr.width / SPR_K) * 1.3;
        x.drawImage(spr, zipper.x - sw / 2, zy - sw / 2, sw, sw);
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.7 + Math.sin(t * 12) * 0.3; x.drawImage(glow('#ffd23a'), zipper.x - sw, zy - sw, sw * 2, sw * 2); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
        if (zipper.x < -80 || zipper.x > W + 80) { zipper.on = false; zipper.next = 15 + Math.random() * 20; }
      }
      // wind gust: a bell-shaped push from one side that blows the balloons part way across the sky
      let gustE = 0;
      if (wxKind === 'gust') {
        if (gustStart < 0) { gustStart = t; gustDir = Math.random() < 0.5 ? 1 : -1; }
        gustE = Math.sin(Math.min(1, Math.max(0, (t - gustStart) / 6)) * Math.PI) * wxA;
      } else gustStart = -1;
      // balloons
      if (bs.length < Math.min(24, W / 34) && Math.random() < 0.1) bs.push({ x: Math.random() * W, y: H + 40, vy: 30 + Math.random() * 50, d: types[Math.floor(Math.random() * types.length)], ph: Math.random() * 6, s: 0.85 + Math.random() * 0.8 });
      for (const b of bs) {
        b.y -= b.vy * dt; b.ph += dt * (2 + rainA * 2);
        if (gustE > 0.001) b.x += gustDir * gustE * 150 * dt;
        const bx = b.x + Math.sin(b.ph) * (10 + rainA * 6);
        const spr = balloonSprite(b.d, b.d.camo ?? false, false, false);
        const sw = (spr.width / SPR_K) * b.s;
        x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 1;
        x.beginPath(); x.moveTo(bx, b.y + b.d.size * b.s); x.quadraticCurveTo(bx + Math.sin(b.ph * 1.3) * 6, b.y + b.d.size * b.s + 14, bx, b.y + b.d.size * b.s + 26); x.stroke();
        if (b.d.visual === 'ghost') x.globalAlpha = 0.55 + Math.sin(t * 5 + b.ph) * 0.25;
        x.drawImage(spr, bx - sw / 2, b.y - sw / 2, sw, sw);
        x.globalAlpha = 1;
        if (b.gold) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.6; x.drawImage(glow('#ffd23a'), bx - sw / 2, b.y - sw / 2, sw, sw); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
        // laser sweep
        if (beam && Math.abs(b.y - beam.y) < b.d.size * b.s) pop(b, false, false);
        if (sawRing && Math.abs(Math.hypot(bx - sawRing.x, b.y - sawRing.y) - sawRing.r) < 18) pop(b, false, false);
      }
      bs = bs.filter((b) => b.y > -60 && !b.dead);
      if (rainA > 0.02) {
        x.strokeStyle = `rgba(200,220,255,${0.45 * rainA})`; x.lineWidth = 1.2; x.beginPath();
        for (const d of drops) { d.y += d.v * dt; d.x -= d.v * 0.15 * dt; if (d.y > H) { d.y = -20; d.x = Math.random() * (W + 200); } x.moveTo(d.x, d.y); x.lineTo(d.x + 3, d.y - 14); }
        x.stroke();
      }
      // extra weather: fade the old one out, then the new one in
      if (wxKind !== wxTarget) { wxA -= dt / 1.4; if (wxA <= 0) { wxA = 0; wxKind = wxTarget; } } else if (wxKind !== 'none') wxA = Math.min(1, wxA + dt / 2.5);
      if (wxKind !== 'none' && wxA > 0.01) {
        const TAUW = Math.PI * 2;
        x.save();
        if (wxKind === 'snow') {
          x.fillStyle = '#ffffff';
          for (const q of wxParts) { const px = ((q.x + Math.sin(t * 0.4 + q.p) * 0.02) * W + t * 6 * q.v) % W, py = ((q.y * H + t * 28 * q.v) % (H + 20)) - 10; x.globalAlpha = 0.85 * wxA; x.beginPath(); x.arc(px < 0 ? px + W : px, py, 1.4 + q.s * 1.8, 0, TAUW); x.fill(); }
        } else if (wxKind === 'fog') {
          for (let i = 0; i < 5; i++) {
            const fx0 = ((t * (8 + i * 3) + i * W * 0.37) % (W + 700)) - 350, fy0 = H * (0.55 + 0.09 * i);
            const g = x.createRadialGradient(fx0, fy0, 10, fx0, fy0, 330); g.addColorStop(0, 'rgba(235,240,255,0.34)'); g.addColorStop(1, 'rgba(235,240,255,0)');
            x.globalAlpha = wxA * 0.8; x.fillStyle = g; x.save(); x.translate(fx0, fy0); x.scale(1, 0.32); x.translate(-fx0, -fy0); x.fillRect(fx0 - 340, fy0 - 340, 680, 680); x.restore();
          }
        } else if (wxKind === 'leaves' || wxKind === 'petals') {
          const cols = wxKind === 'leaves' ? ['#e8742a', '#d9482a', '#f0b232', '#b5622a'] : ['#ffc2dc', '#ffa6c9', '#fff0f6', '#ffd1e6'];
          for (let i = 0; i < 38; i++) {
            const q = wxParts[i], px = ((q.x * W + t * (40 + q.v * 40) + Math.sin(t + q.p) * 30) % (W + 60)) - 30, py = ((q.y * H + t * (30 + q.v * 26)) % (H + 40)) - 20;
            x.globalAlpha = 0.9 * wxA; x.fillStyle = cols[q.c]; x.save(); x.translate(px, py); x.rotate(t * (1 + q.v) + q.p);
            x.scale(1, 0.6 + 0.4 * Math.sin(t * 3 + q.p)); x.beginPath(); x.ellipse(0, 0, 5 * q.s + 2, wxKind === 'leaves' ? 3 * q.s + 1 : 2.4 * q.s + 1, 0, 0, TAUW); x.fill(); x.restore();
          }
        } else if (wxKind === 'rainbow') {
          const rcx = W * 0.5, rcy = H * 0.9, rr = Math.min(W * 0.46, H * 0.85);
          const bands = ['#ff4a4a', '#ff9a3a', '#ffe14a', '#5fe07a', '#4ab0ff', '#6a6aff', '#b06aff'];
          for (let i = 0; i < bands.length; i++) { x.globalAlpha = 0.3 * wxA * (0.85 + 0.15 * Math.sin(t * 0.8)); x.strokeStyle = bands[i]; x.lineWidth = rr * 0.026; x.beginPath(); x.arc(rcx, rcy, rr - i * rr * 0.026, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); }
        } else if (wxKind === 'rays') {
          const sx2 = W * 0.72, sy2 = H * 0.1; x.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 7; i++) {
            const ang = 1.25 + i * 0.16 + Math.sin(t * 0.25 + i) * 0.03; x.globalAlpha = wxA * (0.07 + 0.05 * Math.sin(t * 0.6 + i * 1.7));
            x.fillStyle = '#fff0b0'; x.beginPath(); x.moveTo(sx2, sy2); x.lineTo(sx2 + Math.cos(ang - 0.04) * H * 1.4, sy2 + Math.sin(ang - 0.04) * H * 1.4); x.lineTo(sx2 + Math.cos(ang + 0.04) * H * 1.4, sy2 + Math.sin(ang + 0.04) * H * 1.4); x.closePath(); x.fill();
          }
        } else if (wxKind === 'meteors') {
          if (Math.random() < dt * 1.1 && meteors.length < 5) { const a = 0.45 + Math.random() * 0.25; meteors.push({ x: Math.random() * W * 0.9, y: Math.random() * H * 0.35, vx: Math.cos(a) * 700, vy: Math.sin(a) * 700, life: 0.9 }); }
          x.lineCap = 'round';
          for (const m of meteors) {
            m.life -= dt; m.x += m.vx * dt; m.y += m.vy * dt;
            const g = x.createLinearGradient(m.x, m.y, m.x - m.vx * 0.16, m.y - m.vy * 0.16); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
            x.globalAlpha = Math.min(1, m.life * 2) * wxA; x.strokeStyle = g; x.lineWidth = 2.4; x.beginPath(); x.moveTo(m.x, m.y); x.lineTo(m.x - m.vx * 0.16, m.y - m.vy * 0.16); x.stroke();
          }
          for (let i = meteors.length - 1; i >= 0; i--) if (meteors[i].life <= 0) meteors.splice(i, 1);
        } else if (wxKind === 'gust') {
          x.strokeStyle = '#fff'; x.lineWidth = 2.2; x.lineCap = 'round';
          for (let i = 0; i < 12; i++) {
            const q = wxParts[i], k = (((t - gustStart) * 0.32 * (0.8 + q.v * 0.4) + q.x) % 1), L = 130 * q.s + 40;
            const gx = gustDir > 0 ? k * (W + 400) - 200 : W + 200 - k * (W + 400), gy = H * (0.1 + 0.6 * q.y) + Math.sin(k * 9 + q.p) * 12;
            x.globalAlpha = Math.sin(k * Math.PI) * 0.8 * Math.min(1, gustE * 2.5);
            x.save(); x.translate(gx, gy); x.scale(gustDir, 1);
            x.beginPath(); x.moveTo(-L, 0); x.bezierCurveTo(-L * 0.6, -8, -L * 0.3, 8, 0, -2); x.stroke();
            x.beginPath(); x.arc(0, -9, 8, Math.PI * 0.5, Math.PI * 2.1); x.stroke();
            x.beginPath(); x.arc(0, -9, 3.5, Math.PI * 0.5, Math.PI * 1.9); x.stroke();
            x.restore();
          }
        } else if (wxKind === 'wind') {
          x.strokeStyle = 'rgba(255,255,255,0.4)'; x.lineWidth = 1.6; x.lineCap = 'round';
          for (let i = 0; i < 9; i++) {
            const q = wxParts[i], k = ((t * (0.18 + q.v * 0.12) + q.x) % 1), gx = k * (W + 400) - 200, gy = H * (0.15 + 0.55 * q.y) + Math.sin(k * 9 + q.p) * 10;
            x.globalAlpha = Math.sin(k * Math.PI) * 0.45 * wxA; x.beginPath(); x.moveTo(gx, gy); x.bezierCurveTo(gx + 40, gy - 8, gx + 80, gy + 8, gx + 130 * q.s, gy - 2); x.stroke();
            x.beginPath(); x.arc(gx + 130 * q.s, gy - 6, 6, Math.PI * 0.5, Math.PI * 1.9); x.stroke();
          }
        }
        x.restore();
      }
      if (nightA > 0.02) {
        x.globalCompositeOperation = 'lighter';
        for (const f of flies) { const fx2 = (f.x + Math.sin(t * 0.7 + f.p) * 40) % W, fy = H * 0.55 + (f.y % (H * 0.4)) + Math.cos(t + f.p) * 20; x.globalAlpha = (0.5 + Math.sin(t * 3 + f.p) * 0.5) * nightA; x.drawImage(glow('#d8ff5a'), fx2 - 8, fy - 8, 16, 16); }
        x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      }
      letterT -= dt;
      if (letterT <= 0) {
        letterT = 0.25;
        const rot = matchMedia('(orientation: portrait)').matches, cr = cv.getBoundingClientRect();
        letterRefs.current.forEach((el) => {
          if (!el) return;
          el.classList.toggle('deact', scurry.attacked.size > 0 && [...scurry.attacked].some((k) => letterRefs.current[k] === el && scurry.list.some((q) => q.mode === 'sit' && q.ti === k)));
          const r = el.getBoundingClientRect();
          const lx0 = rot ? r.top : r.left - cr.left, lx1 = rot ? r.bottom : r.right - cr.left;
          const ly0 = rot ? window.innerWidth - r.right : r.top - cr.top, ly1 = rot ? window.innerWidth - r.left : r.bottom - cr.top;
          const li = letterRefs.current.indexOf(el); scurry.targets[li] = { x: (lx0 + lx1) / 2, y: ly0 + (ly1 - ly0) * 0.17 };
          for (const b of bs) {
            const bx = b.x + Math.sin(b.ph) * 10;
            if (bx > lx0 && bx < lx1 && b.y > ly0 && b.y < ly1 && !b.bumped) {
              b.bumped = true;
              if (!el.classList.contains('deact')) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
              audio.noteStep(2 + Math.floor(Math.random() * 6), 0.35, 'sine');
            }
          }
        });
      }
      if (fireworksT > 0) {
        fireworksT -= dt;
        if (Math.random() < dt * 5) {
          const fxp = W * (0.15 + Math.random() * 0.7), fyp = H * (0.12 + Math.random() * 0.35);
          const cols = ['#ff4a6a', '#ffd23a', '#5aff8a', '#5ab8ff', '#d07aff'];
          const c1 = cols[Math.floor(Math.random() * 5)], c2 = cols[Math.floor(Math.random() * 5)];
          for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.28, v = 150 + Math.random() * 120; ps.push({ x: fxp, y: fyp, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.3, max: 1.3, c: i % 2 ? c1 : c2, s: 6, k: 2, rot: 0 }); }
          rings.push({ x: fxp, y: fyp, r: 4, life: 0.4, c: c1 });
          audio.play('firework', 0.7);
        }
      }
      if (pendingPops && Math.random() < dt * 2) { progress.track('pops', pendingPops); pendingPops = 0; }
      // effects
      if (beam) {
        beam.y += dt * H * 0.85; beam.life -= dt;
        x.globalCompositeOperation = 'lighter';
        x.fillStyle = 'rgba(255,58,106,0.35)'; x.fillRect(0, beam.y - 9, W, 18);
        x.fillStyle = '#ff6a9a'; x.fillRect(0, beam.y - 3, W, 6);
        x.fillStyle = '#ffffff'; x.fillRect(0, beam.y - 1, W, 2);
        x.globalCompositeOperation = 'source-over';
        if (beam.life <= 0 || beam.y > H) beam = null;
      }
      if (sawRing) {
        sawRing.r += dt * Math.max(W, H) * 0.8; sawRing.life -= dt;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * 6.28 + t * 4, px = sawRing.x + Math.cos(a) * sawRing.r, py = sawRing.y + Math.sin(a) * sawRing.r;
          x.save(); x.translate(px, py); x.rotate(t * 25); x.fillStyle = '#e0e0e0'; x.beginPath();
          for (let k = 0; k < 12; k++) { const aa = (k / 12) * 6.28, rr = k % 2 ? 12 : 9; x.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
          x.fill(); x.fillStyle = '#555'; x.beginPath(); x.arc(0, 0, 3, 0, 6.28); x.fill(); x.restore();
        }
        if (sawRing.life <= 0) sawRing = null;
      }
      x.globalCompositeOperation = 'lighter';
      for (const bo of bolts) {
        bo.life -= dt; x.globalAlpha = Math.max(0, bo.life * 4);
        for (const [w, c] of [[bo.w * 3, 'rgba(140,255,255,0.3)'], [bo.w, bo.c], [bo.w * 0.4, '#fff']] as [number, string][]) {
          x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(bo.pts[0], bo.pts[1]);
          for (let i = 2; i < bo.pts.length; i += 2) x.lineTo(bo.pts[i], bo.pts[i + 1]);
          x.stroke();
        }
      }
      x.globalAlpha = 1;
      bolts = bolts.filter((bo) => bo.life > 0);
      critters.update(dt, W, H); critters.draw(x, t, H, 0.75 + 0.25 * (1 - rainA * 0.85) * (1 - nightA * 0.45), (1 - nightA) * (1 - rainA));
      scurry.update(dt, W, H); scurry.draw(x, t);
      // swipe trail
      for (const tp of trail) tp.life -= dt;
      trail = trail.filter((tp) => tp.life > 0);
      if (trail.length > 1) {
        x.lineCap = 'round';
        for (let i = 1; i < trail.length; i++) {
          x.globalAlpha = Math.min(1, trail[i].life * 2.5); x.strokeStyle = trailCol(); x.lineWidth = 2 + i * 0.5;
          x.beginPath(); x.moveTo(trail[i - 1].x, trail[i - 1].y); x.lineTo(trail[i].x, trail[i].y); x.stroke();
        }
      }
      x.globalAlpha = 1;
      x.globalCompositeOperation = 'source-over';
      for (const s of shells) {
        s.t += dt;
        const k = Math.min(1, s.t / s.dur), arc = Math.max(140, Math.hypot(s.x1 - s.x0, s.y1 - s.y0) * 0.6);
        const sx = s.x0 + (s.x1 - s.x0) * k, sy = s.y0 + (s.y1 - s.y0) * k - Math.sin(k * Math.PI) * arc;
        if (k < 1) {
          ps.push({ x: sx, y: sy, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20, life: 0.4, max: 0.4, c: '#8a8a98', s: 4, k: 1, rot: 0 });
          x.globalAlpha = 1; x.fillStyle = '#23232e'; x.beginPath(); x.arc(sx, sy, 8, 0, 6.28); x.fill();
          x.fillStyle = '#ff8a2a'; x.beginPath(); x.arc(sx - 2, sy - 2, 3, 0, 6.28); x.fill();
          x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.6; x.drawImage(glow('#ff8a2a'), sx - 16, sy - 16, 32, 32); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
        } else s.land();
      }
      shells = shells.filter((s) => s.t < s.dur);
      for (const p of ps) {
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.k === 3 ? 60 : 220) * dt; p.rot += dt * 8;
        x.globalAlpha = Math.max(0, p.life / p.max);
        if (p.k === 2) { x.globalCompositeOperation = 'lighter'; x.drawImage(glow(p.c), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); x.globalCompositeOperation = 'source-over'; }
        else if (p.k === 3) { x.fillStyle = '#c8901a'; x.beginPath(); x.ellipse(p.x, p.y, p.s, p.s * Math.abs(Math.cos(p.rot)) + 1, 0, 0, 6.28); x.fill(); x.fillStyle = '#ffe07a'; x.beginPath(); x.ellipse(p.x, p.y, p.s * 0.6, (p.s * Math.abs(Math.cos(p.rot)) + 1) * 0.6, 0, 0, 6.28); x.fill(); }
        else { x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.c; x.fillRect(-p.s, -p.s / 2, p.s * 2, p.s); x.restore(); }
      }
      x.globalAlpha = 1;
      ps = ps.filter((p) => p.life > 0);
      for (const r of rings) { r.life -= dt; r.r += dt * 160; x.globalAlpha = Math.max(0, r.life * 3); x.strokeStyle = r.c; x.lineWidth = 3; x.beginPath(); x.arc(r.x, r.y, r.r, 0, 6.28); x.stroke(); }
      x.globalAlpha = 1;
      rings = rings.filter((r) => r.life > 0);
      x.textAlign = 'center'; x.textBaseline = 'middle';
      for (const tx of texts) { tx.life -= dt; tx.y -= 30 * dt; x.globalAlpha = Math.min(1, tx.life * 2); x.font = `${tx.size}px "Lilita One", sans-serif`; x.lineWidth = 4; x.strokeStyle = 'rgba(0,0,0,.6)'; x.strokeText(tx.s, tx.x, tx.y); x.fillStyle = tx.c; x.fillText(tx.s, tx.x, tx.y); }
      x.globalAlpha = 1;
      texts = texts.filter((tx) => tx.life > 0);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      if (pendingPops) progress.track('pops', pendingPops);
      cv.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  // keep a best-pops record
  useEffect(() => {
    if (pops > best) { setBest(pops); try { localStorage.setItem('skyburst-pops', String(pops)); } catch { /* ignore */ } }
  }, [pops, best]);

  const popLetter = (i: number) => {
    audio.init();
    audio.play('popBig');
    audio.noteStep(i + 4, 1, 'square');
    progress.track('letters');
    const now = Date.now();
    letterPopTimes.current[i] = now;
    const recent = Object.values(letterPopTimes.current).filter((v) => now - v < 4000).length;
    if (recent >= WORD.length) { letterPopTimes.current = {}; fireworksRef.current?.(); }
    letterFxRef.current?.(i);
    setPopped((p) => ({ ...p, [i]: Date.now() }));
    window.setTimeout(() => setPopped((p) => { const n = { ...p }; delete n[i]; return n; }), 2000);
  };

  return (
    <div className="title">
      <canvas ref={ref} className="title-bg" />
      <div className="pop-hud">
        <span><b>{pops}</b> popped</span>
        <small>Best {best}</small>
      </div>
      {combo && <div className="combo" key={combo.key}>{combo.n}× combo!</div>}
      <div className="title-inner">
        <div className="logo" onPointerDown={() => { const id = window.setTimeout(() => { togglePerf(); buzz(30); }, 900); const up = () => { clearTimeout(id); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); }; window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); }}>
          <h1 className="logo-word" aria-label={WORD}>
            {WORD.split('').map((ch, i) => {
              const style = cos.letters === 'classic' ? LETTER_STYLES[(i + shift) % LETTER_STYLES.length] : cos.letters;
              return (
                <span key={i} ref={(el) => { letterRefs.current[i] = el; }} className={'bl ' + style + (popped[i] ? ' popped' : '')} style={{ ['--i' as any]: i }} onPointerDown={() => { if (popped[i]) return; if (!scurryRef.current?.killAt(i)) popLetter(i); }} data-ch={ch}>{ch}</span>
              );
            })}
          </h1>
        </div>
        <div className="title-towers">
          {SHOWCASE.map((s) => (
            <button key={s.id} onClick={() => { audio.init(); fxRef.current?.[s.fx](); progress.towerFx(s.id); }} aria-label={s.label} title={s.label}>
              <img src={towerIcon(TOWERS[s.id], 96)} alt="" />
              <span>{s.label}</span>
            </button>
          ))}
        </div>
        <div className="title-buttons" onClickCapture={(e) => { const b = (e.target as HTMLElement).closest?.('.btn') as HTMLElement | null; if (b) { b.classList.remove('wig'); void b.offsetWidth; b.classList.add('wig'); window.setTimeout(() => b.classList.remove('wig'), 460); } }}>
          <div className="tb-row">
          <button className="btn btn-play" onClick={afterBoing(() => { if (!progress.guideSeen()) setModal('guideOffer'); else onPlay(); })}><Ai k="tPlay" />Play</button>
          <button className="btn btn-story" onClick={afterBoing(onStory)}><Ai k="book" />Story</button>
          <button className="btn btn-arcade" onClick={afterBoing(onArcade)}><Ai k="tArcade" />Arcade</button>
          <button className="btn btn-daily" onClick={() => { if (progress.get().daily.done.includes(dailyChallenge().date)) afterBoing(() => onDaily())(); else setModal('wild'); }} title="Today's challenge"><Ai k="tDaily" />
            <span>Daily</span><small>{(() => { const d = dailyChallenge(); const done = progress.get().daily.done.includes(d.date); return done ? 'Done today ✓' : `Map ${d.map + 1} · ${DIFFICULTIES.find((q) => q.id === d.diff)!.name} · ${CARD_BY_ID['rule:' + d.rule]?.name}`; })()}</small>
          </button>
          </div>
          <div className="tb-row">
          <button className="btn btn-chal" onClick={afterBoing(onChallenge)}><Ai k="tChal" /><span>Challenges</span><small>{progress.totalStars()} ★</small></button>
          <button className="btn btn-ghost" onClick={afterBoing(onGuide)}><Ai k="tHow" />How to Play</button>
          <button className="btn btn-ghost" onClick={afterBoing(onAlmanac)}><Ai k="tEnc" />Encyclopedia</button>
          </div>
          <div className="tb-row">
          <button className="btn btn-ghost" onClick={afterBoing(onTd)}><Ai k="tTd" />Tower Defense</button>
          <button className="btn btn-ghost" onClick={afterBoing(onHistory)}><Ai k="tHist" />History</button>
          </div>
        </div>
        <div className="title-toggles">
          <button className="chip tt" onClick={() => { audio.init(); audio.play('click'); setModal('stats'); }} aria-label="Stats"><Ai k="tStats" /><small>Stats</small></button>
          <button className="chip tt" onClick={() => { audio.init(); audio.play('click'); setModal('trophies'); }} aria-label="Trophies"><Ai k="tTrophy" /><small className="tt-two"><span>{Object.keys(progress.get().ach).length} of {TROPHIES.length.toLocaleString()}</span><span>Trophies</span></small></button>
          <button className="chip tt" onClick={() => { audio.init(); audio.play('click'); setModal('menu'); }} aria-label="Settings"><Ai k="gear" /><small>Settings</small></button>
        </div>
        <div className="title-foot">Tap or swipe balloons to pop them · tap a tower to unleash it · tap the Skyship to bring it down</div>
      </div>
      {modal === 'wild' && (() => {
        const d = dailyChallenge(), ids = dailyWildcards(d.date);
        return (
          <div className="modal-back" onClick={() => setModal('')}>
            <div className="modal wild-modal" onClick={(e) => e.stopPropagation()}>
              <button className="icon-btn modal-x" onClick={() => setModal('')} aria-label="Back"><Back size={18} /></button>
              <h2 className="ttl"><Ai k="joker" size={40} />Today's Wildcard</h2>
              <p className="muted">Vote with your run: pick one extra twist for today's Daily, or play it as is. Everyone sees the same three choices.</p>
              <div className="wild-list">
                {ids.map((id, n) => <button key={id} className="btn btn-ghost wild-opt" onClick={() => { setModal(''); afterBoing(() => onDaily(id))(); }}><span className="wild-ai" style={{ ['--ad' as any]: `${wildDelay.current[id] ??= -(0.2 + Math.random() * 3.4)}s` }}><Ai k={(['sparkle', 'shuffle', 'star'] as const)[n % 3]} size={38} /></span><b>{TWIST_BY_ID[id].name}</b><small>{TWIST_BY_ID[id].desc}</small></button>)}
                <button className="btn btn-play" onClick={() => { setModal(''); afterBoing(() => onDaily())(); }}><Ai k="tPlay" size={34} />No Wildcard</button>
              </div>
            </div>
          </div>
        );
      })()}
      {modal === 'trophies' && <TrophyModal onClose={() => setModal('')} update={update} />}
      {modal === 'stats' && <StatsModal onClose={() => setModal('')} />}
      {modal === 'menu' && (
        <div className="modal-back" onClick={() => setModal('')}>
          <div className="modal opt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tm-head"><h2 className="ttl"><Ai k="gear" size={40} />Settings</h2><button className="icon-btn" onClick={() => setModal('')} aria-label="Close">✕</button></div>
            <SettingsPanel data={data} update={update} extra={<>
              <button className="opt-row" onClick={() => { audio.play('click'); setModal('style'); }}><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 100 18c1.3 0 2-.8 2-1.8 0-1-.9-1.4-.9-2.4 0-1 .8-1.6 1.9-1.6H17a4 4 0 004-4c0-4.4-4-8.2-9-8.2z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" /><circle cx="7.5" cy="11" r="1.4" fill="#ff6a7a" /><circle cx="10.5" cy="7" r="1.4" fill="#ffd23a" /><circle cx="15" cy="7.5" r="1.4" fill="#6aff8a" /></svg><span><b>Style</b><small>Pick a look for your balloons and towers</small></span><em>›</em></button>
              <button className="opt-row" onClick={() => { audio.play('click'); setModal('backup'); }}><b className="tt-aa">⇪</b><span><b>Backup and Restore</b><small>Copy a code that saves your progress, or restore one.</small></span></button>
              <ResetGameButton />
            </>} />
          </div>
        </div>
      )}
      {modal === 'backup' && (
        <div className="modal-back" onClick={() => setModal('')}>
          <div className="modal opt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tm-head"><h2 className="ttl"><Ai k="copy" size={40} />Backup</h2><button className="icon-btn" onClick={() => setModal('')} aria-label="Close">✕</button></div>
            <BackupPanel />
          </div>
        </div>
      )}
      {modal === 'style' && <StyleModal onClose={() => setModal('')} />}
      {modal === 'guideOffer' && (
        <div className="modal-back" onClick={() => setModal('')}>
          <div className="modal offer-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="ttl"><Ai k="hello" size={40} />First Time Here?</h2>
            <p>Want a quick tour of how to play first? The guide covers how maps work, every balloon and every tower. You can always open it later from the title screen.</p>
            <div className="menu-col">
              <button className="btn btn-play" onClick={() => { progress.markGuide(); setModal(''); onGuide(); }}><Ai k="help" />Show Me How to Play</button>
              {onPractice && <button className="btn btn-ghost" onClick={() => { progress.markGuide(); setModal(''); onPractice(); }}><Ai k="target" />Try a Practice Round (Not Scored)</button>}
              <button className="btn btn-ghost" onClick={() => { progress.markGuide(); setModal(''); onPlay(); }}><Ai k="skip" />Skip, Let Me Play</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TrophyModal({ onClose, update }: { onClose: () => void; update: (f: (s: Save) => Save) => void }) {
  const p = progress.get();
  const got = ACHIEVEMENTS.filter((a) => p.ach[a.id]).length;
  const recent = ACHIEVEMENTS.filter((a) => p.ach[a.id]).sort((a, b) => p.ach[b.id] - p.ach[a.id]).slice(0, 12);
  const [sel, setSel] = useState(() => recent[0]?.id ?? ACHIEVEMENTS[0].id);
  const selA = ACHIEVEMENTS.find((a) => a.id === sel)!;
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal trophy-modal" onClick={(e) => e.stopPropagation()}>
        <div className="tm-head">
          <h2 className="ttl"><Ai k="trophy" size={40} />Trophies</h2>
          <span>{got} / {ACHIEVEMENTS.length}</span>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="tm-stats">
          <span><b>{p.stats.pops.toLocaleString()}</b> pops</span>
          <span><b>{p.stats.skyships}</b> skyships</span>
          <span><b>{p.stats.wins}</b> maps won</span>
          <span><b>{p.daily.streak}</b> day streak</span>
        </div>
        <div className="tm-detail"><Star size={16} color={p.ach[selA.id] ? '#ffd23a' : 'rgba(255,255,255,0.35)'} /><b>{selA.name}</b><span>{selA.desc}</span>{p.ach[selA.id] ? <em>Earned</em> : null}</div>
        <div className="tm-list">
          {recent.length === 0 && <p className="muted" style={{ padding: 10 }}>Nothing yet. Go pop something.</p>}
          {recent.map((a) => (
            <div key={a.id} className={'tm-item' + (p.ach[a.id] ? ' got' : '') + (sel === a.id ? ' sel' : '')} onClick={() => { audio.play('click', 0.5); setSel(a.id); }}>
              <Star size={22} color={p.ach[a.id] ? '#ffd23a' : 'rgba(255,255,255,0.2)'} />
              <span><b>{a.name}</b><small>{a.desc}</small></span>
            </div>
          ))}
        </div>
        <p className="muted tm-note">Showing your 12 most recent. The full list of every trophy, grouped by mode, is in Encyclopedia → Trophies.</p>
        <div className="st-foot"><ResetStatsBtn label="Reset All Trophies" onConfirm={() => progress.reset(['trophies'])} /><small>Clears every trophy, your lifetime counters (pops, plays, wins) and unlocked styles. High scores, medals, challenge stars and the Stats pages are kept.</small></div>
      </div>
    </div>
  );
}

function StyleModal({ onClose }: { onClose: () => void }) {
  const p = progress.get();
  const labels: Record<string, string> = { towers: 'Tower finish', letters: 'Title letters', trail: 'Swipe trail', sky: 'Title sky' };
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal trophy-modal" onClick={(e) => e.stopPropagation()}>
        <div className="tm-head"><h2 className="ttl"><Ai k="sparkle" size={40} />Style</h2><span>Trophies and mastery stars unlock more · {progress.masteryStars()} ★ mastery</span><button className="icon-btn" onClick={onClose} aria-label="Close">✕</button></div>
        {(Object.keys(COSMETICS) as (keyof typeof COSMETICS)[]).map((k) => (
          <div key={k} className="style-row">
            <h3>{labels[k]}</h3>
            <div className="style-opts">
              {COSMETICS[k].map((c) => {
                const open = progress.unlocked(k, c.id);
                const need = c.stars ? `${c.stars} mastery stars` : c.need ? ACHIEVEMENTS.find((a) => a.id === c.need)?.name : '';
                return (
                  <button key={c.id} className={'style-opt' + (p.cos[k] === c.id ? ' on' : '') + (open ? '' : ' locked')} disabled={!open}
                    onClick={() => { audio.play('click'); progress.setCos(k, c.id); }} title={open ? c.name : c.stars ? `Needs ${need}` : `Earn "${need}"`}>
                    <b>{c.name}</b>{!open && <small>{c.stars ? `Needs ${need}` : <>Earn “{need}”</>}</small>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <p className="muted" style={{ fontSize: 12, margin: '6px 0 0' }}>Sky changes apply next time the title page opens.</p>
      </div>
    </div>
  );
}
