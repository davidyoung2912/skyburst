import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BALLOON_LIST, BALLOONS } from '../game/balloons';
import { getMap, LARGE_MAPS } from '../game/maps';
import { Scurry } from './scurry';
import { balloonSprite, SPR_K, towerIcon } from '../game/sprites';
import { TOWER_LIST } from '../game/towers';
import { audio } from '../game/audio';
import { progress } from './progress';
import { thumbAsync } from './MapSelect';

/** Everything the menus would otherwise build the first time you open them. */
const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => window.setTimeout(r, 0)));

interface Step { w: number; msg: string; run: (tick: (w: number) => void) => Promise<void> | void }
const WT = { tower: 0.15, balloon: 0.15, map: 0.2, big: 0.5, thumb: 2 };   // map layouts now come from premaps.json, so the previews are what is left to wait for   // the thumbnails are the slowest thing on a phone, so they carry real weight
function buildSteps(): { steps: Step[]; total: number } {
  const steps: Step[] = [];
  let total = 2;
  steps.push({ w: 2, msg: 'Warming up', run: async (t) => { try { await (document as any).fonts?.ready; } catch { /* ignore */ } t(2); } });
  total += TOWER_LIST.length * WT.tower;
  steps.push({ w: TOWER_LIST.length * WT.tower, msg: 'Loading towers', run: async (t) => {
    for (let i = 0; i < TOWER_LIST.length; i++) { towerIcon(TOWER_LIST[i], 96); towerIcon(TOWER_LIST[i], 72); t(WT.tower); if (i % 5 === 4) await nextFrame(); }
  } });
  total += BALLOON_LIST.length * WT.balloon;
  steps.push({ w: BALLOON_LIST.length * WT.balloon, msg: 'Loading balloons', run: async (t) => {
    for (let i = 0; i < BALLOON_LIST.length; i++) { balloonSprite(BALLOON_LIST[i], false, false, false); t(WT.balloon); if (i % 5 === 4) await nextFrame(); }
  } });
  // map layouts are built here (they are what made the title stutter when deferred); only the preview pictures wait for the background
  const maps = Array.from({ length: 50 }, (_, i) => i);
  total += maps.length * WT.map;
  steps.push({ w: maps.length * WT.map, msg: 'Loading maps', run: async (t) => {
    for (const id of maps) { getMap(id); t(WT.map); await nextFrame(); }
  } });
  const big = LARGE_MAPS.map((l) => l.id);
  total += big.length * WT.big;
  steps.push({ w: big.length * WT.big, msg: 'Building large maps', run: async (t) => {
    for (const id of big) { getMap(id); t(WT.big); await nextFrame(); }
  } });
  // every world's previews are painted here, so switching worlds in Map Select never waits for a picture
  const first = [...Array.from({ length: 50 }, (_, i) => i), ...big];
  total += first.length * WT.thumb;
  steps.push({ w: first.length * WT.thumb, msg: 'Painting map previews', run: async (t) => {
    // a few at a time: drawing is quick, the slow part is the JPEG encode, which overlaps
    const one = (id: number) => new Promise<void>((r) => { const to = window.setTimeout(r, 4000); thumbAsync(id, () => { clearTimeout(to); r(); }); }).then(() => t(WT.thumb));
    for (let i = 0; i < first.length; i += 4) { await Promise.all(first.slice(i, i + 4).map(one)); await nextFrame(); }
  } });
  return { steps, total };
}


/** Random balloons rise from the bottom like the title screen and can be tapped. They are plain DOM with transform animations only, so the browser keeps them floating on its own thread while the main thread is busy building maps. */
const POOL = ['red', 'blue', 'green', 'yellow', 'pink', 'black', 'white', 'purple', 'lead', 'zebra', 'rainbow', 'ceramic', 'glass', 'ghost', 'armored', 'speedster', 'shield', 'gilded', 'ember', 'spark', 'glacier', 'wraith', 'magnet', 'bomber', 'mirror', 'thief', 'jelly', 'crystal', 'fuse', 'domino'];
const N_BAL = 15;
interface Sprite { id: string; color: string; src: string; w: number }
interface Rb { sp: number; x: number; dur: number; delay: number; scale: number; popped: boolean; key: number; sway: number }
function makeSprites(): Sprite[] {
  return POOL.filter((id) => BALLOONS[id]).map((id) => { const d = BALLOONS[id]; const spr = balloonSprite(d, false, false, false); return { id, color: d.color, src: spr.toDataURL(), w: spr.width / SPR_K }; });
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const newRb = (sprites: number, first: boolean, key = 0): Rb => ({ sp: Math.floor(Math.random() * sprites), x: rnd(4, 92), dur: rnd(40, 100), delay: first ? rnd(0, 5) : 0, scale: rnd(0.85, 1.65), popped: false, key, sway: -rnd(0, 2.6) });
const PARTS = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.283, d = 34 + (i % 3) * 16; return { dx: Math.round(Math.cos(a) * d), dy: Math.round(Math.sin(a) * d) }; });

const Balloons = React.memo(function Balloons({ sprites, onPop }: { sprites: Sprite[]; onPop: () => void }) {
  const [bs, setBs] = useState<Rb[]>(() => Array.from({ length: N_BAL }, (_, i) => newRb(sprites.length, true, i)));
  const box = useRef<HTMLDivElement>(null);
  const [rise, setRise] = useState(700);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const scurry = useRef<Scurry>(new Scurry(3, 2));
  // raiders scurry across the loading screen between the balloons; they live on their own little canvas
  useEffect(() => {
    const cv = cvRef.current, bx = box.current; if (!cv || !bx) return;
    const x = cv.getContext('2d')!;
    const dpr = Math.min(1.5, devicePixelRatio || 1), W = bx.clientWidth, H = bx.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
    let raf = 0, last = performance.now(), t = 0;
    const loop = (now: number) => { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; x.clearRect(0, 0, W, H); scurry.current.update(dt, W, H); scurry.current.draw(x, t); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => { const h = box.current?.clientHeight; if (h) setRise(h + 220); }, []);
  const pop = (i: number) => {
    setBs((a) => a.map((b, k) => (k === i && !b.popped ? { ...b, popped: true } : b)));
    onPop();
  };
  const again = (i: number) => setBs((a) => a.map((b, k) => (k === i ? newRb(sprites.length, false, b.key + N_BAL) : b)));
  // taps are hit-tested here against the balloons' live on-screen boxes with a generous margin, so a tap that lands near a moving balloon still pops it
  const down = useRef(false);
  const hit = (e: React.PointerEvent, swipe: boolean) => {
    // raiders first: they run along the ground of the same layer
    if (box.current) {
      const rect = box.current.getBoundingClientRect(), rot = window.matchMedia('(orientation: portrait)').matches;
      const px = rot ? e.clientY : e.clientX - rect.left, py = rot ? window.innerWidth - e.clientX : e.clientY - rect.top;
      if (scurry.current.hit(px, py, swipe ? 4 : 10)) { onPop(); return; }
    }
    const els = box.current?.querySelectorAll<HTMLElement>('.ld-rb:not(.popped)'); if (!els) return;
    // a tap can be handled late while maps are being built, by which time the balloon has drifted on: the margin grows with the delay
    // same rule as the title page: a circle around the balloon's body plus a small margin (10 for a tap, 4 for a swipe). A tiny allowance for a late-handled tap.
    const lag = Math.max(0, Math.min(1500, performance.now() - e.timeStamp)), pad = (swipe ? 4 : 10) + Math.min(10, lag * 0.02);
    let best = -1, bd = 1e9;
    els.forEach((el) => {
      const im = el.querySelector('img'); if (!im) return;
      const r = im.getBoundingClientRect(), rad = r.width / 3.2;   // sprite box is 3.2x the balloon's radius
      const d = Math.hypot(e.clientX - (r.left + r.right) / 2, e.clientY - ((r.top + r.bottom) / 2 - rad * 0.12));
      if (d < rad + pad && d < bd) { bd = d; best = Number(el.dataset.i); }
    });
    if (best >= 0) pop(best);
  };
  const tapDown = (e: React.PointerEvent) => { e.preventDefault(); down.current = true; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* ignore */ } hit(e, false); };
  const tapMove = (e: React.PointerEvent) => { if (down.current) hit(e, true); };   // swipe through balloons to slash them
  const tapUp = () => { down.current = false; };
  return (
    <div className="ld-rise" ref={box} aria-hidden="true" onPointerDown={tapDown} onPointerMove={tapMove} onPointerUp={tapUp} onPointerCancel={tapUp} style={{ ['--rise' as any]: '-' + rise + 'px' }}>
      <canvas ref={cvRef} className="ld-scurry" />
      {bs.map((b, i) => {
        const sp = sprites[b.sp], w = sp.w * b.scale;
        return (
          <div key={b.key} data-i={i} className={'ld-rb' + (b.popped ? ' popped' : '')} style={{ left: b.x + '%', width: w + 20, marginLeft: -(w + 20) / 2, animationDuration: (rise / b.dur) + 's', animationDelay: b.delay + 's' }}
            onAnimationEnd={(e) => { if (e.target === e.currentTarget) again(i); }}>
            <div className="ld-sway" style={{ animationDelay: b.sway + 's' }}>
              <img src={sp.src} alt="" width={w} height={w} draggable={false} />
              {b.popped && PARTS.map((p, j) => <i key={j} className="ld-sp" style={{ ['--dx' as any]: p.dx + 'px', ['--dy' as any]: p.dy + 'px', background: j % 3 === 0 ? '#ffd23a' : j % 3 === 1 ? '#fff' : sp.color }} />)}
              {b.popped && <i className="ld-ring2" />}
            </div>
          </div>
        );
      })}
    </div>
  );
});

const STYLES = ['rainbow', 'zebra', 'ghost', 'lead', 'ceramic', 'camo', 'glass', 'gold'];   // the same balloon-material letters as the title page

export function Loader({ onDone }: { onDone: () => void }) {
  const [pct, setPct] = useState(0);
  const [msg, setMsg] = useState('Warming up');
  const [leaving, setLeaving] = useState(false);
  const [shown, setShown] = useState(false);
  const [sprites, setSprites] = useState<Sprite[] | null>(null);
  const [pops, setPops] = useState(0);
  const [best] = useState(() => { try { return Number(localStorage.getItem('skyburst-pops') || 0); } catch { return 0; } });
  const popsRef = useRef(0);
  const endRef = useRef(0);
  // between real progress reports the bar keeps creeping toward the end of the current step, so it never looks stuck
  useEffect(() => { const id = window.setInterval(() => setPct((p) => (p < endRef.current - 0.8 ? Math.min(99, p + Math.max(0.15, (endRef.current - p) * 0.04)) : p)), 120); return () => clearInterval(id); }, []);
  const onPop = useCallback(() => { audio.init(); audio.play('pop', 0.7); popsRef.current++; setPops(popsRef.current); }, []);
  useEffect(() => {
    let dead = false;
    const t0 = performance.now();
    (async () => {
      // 0. the title lettering first: wait (briefly) for its font so it never flashes in a fallback face
      try { await Promise.race([(document as any).fonts?.load('48px "Lilita One"'), new Promise((r) => window.setTimeout(r, 900))]); } catch { /* ignore */ }
      if (dead) return;
      setShown(true);
      await nextFrame();
      // 1. draw the balloon art, decode it, and only then let the balloons start rising, so they never stutter into view
      try {
        const sp = makeSprites();
        await Promise.all(sp.map((b) => { const im = new Image(); im.src = b.src; return im.decode ? im.decode().catch(() => undefined) : Promise.resolve(); }));
        if (dead) return;
        setSprites(sp);
        await nextFrame(); await nextFrame();
        await new Promise((r) => window.setTimeout(r, 600));   // let them get going before any heavy work starts
      } catch { /* the loader still works without the balloons */ }
      // 2. the heavy work
      const { steps, total } = buildSteps();
      let done = 0;
      const tick = (w: number) => { done += w; const v = Math.min(99, (done / total) * 100); setPct((p) => Math.max(p, v)); };
      for (const st of steps) {
        if (dead) return;
        setMsg(st.msg);
        endRef.current = Math.min(99, ((done + st.w) / total) * 100);
        await nextFrame();
        const ts = performance.now();
        try { await st.run(tick); } catch { /* a step failing must never block the game */ }
        ((window as any).__ld ??= []).push([st.msg, Math.round(performance.now() - ts)]);
      }
      setPct(100); setMsg('Ready!');
      const wait = Math.max(0, 2800 - (performance.now() - t0));
      await new Promise((r) => window.setTimeout(r, wait));
      if (dead) return;
      setLeaving(true);
      window.setTimeout(() => { if (!dead) onDone(); }, 450);
    })();
    return () => { dead = true; };
  }, [onDone]);
  // pops made while loading count toward the same totals as the title screen
  useEffect(() => () => {
    const n = popsRef.current;
    if (!n) return;
    try { progress.track('pops', n); if (n > Number(localStorage.getItem('skyburst-pops') || 0)) localStorage.setItem('skyburst-pops', String(n)); } catch { /* ignore */ }
  }, []);
  return (
    <div className={'loader' + (leaving ? ' leaving' : '') + (shown ? ' shown' : '')} role="status" aria-live="polite" aria-label="Loading Skyburst">
      {sprites && <Balloons sprites={sprites} onPop={onPop} />}
      <h1 className="logo-word ld-logo" aria-hidden="true">
        {'SKYBURST'.split('').map((ch, i) => <span key={i} className={'bl ' + STYLES[i % STYLES.length]} style={{ ['--i' as any]: i }}>{ch}</span>)}
      </h1>
      <div className="ld-msg"><span>{msg}</span>{msg !== 'Ready!' && <i className="ld-dots"><b>.</b><b>.</b><b>.</b></i>}</div>
      <div className="ld-bar" aria-hidden="true"><div className="ld-fill" style={{ transform: `scaleX(${pct / 100})` }} /></div>
      <div className="ld-pct">{Math.round(pct)}%</div>
      <div className="ld-foot">Tap or swipe balloons to pop them</div>
      {pops > 0 && <div className="pop-hud ld-hud"><span><b>{pops}</b> popped</span><small>Best {Math.max(best, pops)}</small></div>}
    </div>
  );
}
