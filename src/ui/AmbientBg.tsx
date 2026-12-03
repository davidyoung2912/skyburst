import React, { useEffect, useRef } from 'react';
import { glow, soft } from '../game/sprites';

export type AmbientKind = 'maps' | 'chal' | 'arcade' | 'almanac';
const TAU = Math.PI * 2;
const BAL = ['#ff6a8a', '#ffd23a', '#6ac8ff', '#9a7aff', '#6affb0', '#ff9a3a'];

interface El { x: number; y: number; v: number; s: number; ph: number; c: string }

/** Quiet animated backdrop for menu screens. Sits behind the content (z-index -1) and never takes input. */
export function AmbientBg({ kind, color = '#ffffff' }: { kind: AmbientKind; color?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const colRef = useRef(color);
  colRef.current = color;
  useEffect(() => {
    const cv = ref.current!, x = cv.getContext('2d')!;
    let W = 0, H = 0, raf = 0, last = performance.now(), t = 0;
    const size = () => { const dpr = Math.min(1.5, window.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, H * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size();
    const ro = new ResizeObserver(size); ro.observe(cv);
    const R = Math.random;
    const mk = (n: number, f: (i: number) => Partial<El>): El[] => Array.from({ length: n }, (_, i) => ({ x: R() * 1200, y: R() * 700, v: 10, s: 1, ph: R() * 6.28, c: '#fff', ...f(i) }));
    const clouds = mk(7, (i) => ({ v: 6 + (i % 4) * 3, s: 90 + R() * 120 }));
    const balloons = mk(kind === 'arcade' ? 9 : 12, (i) => ({ v: 14 + R() * 20, s: 8 + R() * 8, c: BAL[i % BAL.length] }));
    const sparks = mk(kind === 'chal' ? 46 : 30, () => ({ v: 18 + R() * 40, s: 1 + R() * 2.4 }));
    const motes = mk(34, () => ({ v: 4 + R() * 8, s: 1 + R() * 2.5 }));

    const balloon = (b: El, a: number, col: string) => {
      const by = H + 40 - ((b.y * 3 + t * b.v) % (H + 100)), bx = (b.x % W) + Math.sin(t * 0.7 + b.ph) * 14;
      x.globalAlpha = a; x.fillStyle = col; x.beginPath(); x.ellipse(bx, by, b.s, b.s * 1.2, 0, 0, TAU); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.ellipse(bx - b.s * 0.3, by - b.s * 0.4, b.s * 0.28, b.s * 0.4, 0.5, 0, TAU); x.fill();
      x.strokeStyle = col; x.lineWidth = 1; x.beginPath(); x.moveTo(bx, by + b.s * 1.2); x.quadraticCurveTo(bx + Math.sin(t * 2 + b.ph) * 5, by + b.s * 2.2, bx, by + b.s * 3.2); x.stroke();
    };

    const flies = mk(6, (i) => ({ v: 0.25 + R() * 0.35, s: 0.6 + R() * 0.8, c: ['#ff9ad0', '#ffd23a', '#9fd0ff', '#ffffff', '#ff8a3a', '#b8ff9a'][i % 6] }));
    const wing = (px: number, py: number, ang: number, size: number, flap: number, col: string) => {
      x.save(); x.translate(px, py); x.rotate(ang); x.fillStyle = col; const w = 1.2 + flap * 4.4;
      x.beginPath(); x.ellipse(-w * 0.55, -1, w * size, 3.2 * size, -0.4, 0, TAU); x.ellipse(w * 0.55, -1, w * size, 3.2 * size, 0.4, 0, TAU); x.fill(); x.restore();
    };
    const bird = (px: number, py: number, ph: number, sz: number) => {
      const f = Math.sin(t * 9 + ph) * 3.2 * sz; x.beginPath(); x.moveTo(px - 7 * sz, py - f); x.quadraticCurveTo(px - 3 * sz, py - 3 * sz + f * 0.3, px, py); x.quadraticCurveTo(px + 3 * sz, py - 3 * sz + f * 0.3, px + 7 * sz, py - f); x.stroke();
    };
    const draw = () => {
      x.clearRect(0, 0, W, H);
      const c = colRef.current;
      if (kind === 'maps' || kind === 'almanac') {
        // soft drifting clouds, rising balloons, twinkling motes
        for (const cl of clouds) {
          const cx = ((cl.x + t * cl.v) % (W + 500)) - 250, cy = (cl.y % (H * 0.8)) + 10;
          x.globalAlpha = kind === 'maps' ? 0.07 : 0.045;
          x.drawImage(soft('#ffffff'), cx - cl.s, cy - cl.s * 0.4, cl.s * 2, cl.s * 0.8);
        }
        for (const b of balloons) balloon(b, kind === 'maps' ? 0.13 : 0.08, kind === 'almanac' ? '#c9b8ff' : b.c);
        if (kind === 'maps') {
          // a V of birds crossing every so often, a slow hot-air balloon and butterflies
          const bp = ((t + 3) % 22) / 22;
          if (bp < 0.8) {
            const u = bp / 0.8, fx = -80 + u * (W + 160), fy = H * 0.16 + Math.sin(u * 5) * 18;
            x.globalAlpha = 0.28; x.strokeStyle = '#10182e'; x.lineWidth = 1.6; x.lineCap = 'round';
            for (let i = 0; i < 5; i++) bird(fx - Math.abs(i - 2) * 24 - 10, fy + (i - 2) * 11, i * 0.7, 1);
          }
          const hp = ((t * 0.018 + 0.3) % 1), hx = -60 + hp * (W + 120), hy = H * 0.3 + Math.sin(t * 0.4) * 10;
          x.globalAlpha = 0.16; x.fillStyle = c; x.beginPath(); x.ellipse(hx, hy, 15, 18, 0, 0, TAU); x.fill();
          x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(hx, hy - 2, 4, 15, 0, 0, TAU); x.fill();
          x.fillStyle = '#6a4a2a'; x.fillRect(hx - 4, hy + 22, 8, 6); x.strokeStyle = '#6a4a2a'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(hx - 8, hy + 14); x.lineTo(hx - 4, hy + 22); x.moveTo(hx + 8, hy + 14); x.lineTo(hx + 4, hy + 22); x.stroke();
        }
        for (const f of flies) {
          const px = (f.x + Math.sin(t * f.v + f.ph) * 160 + t * 6 * f.s) % (W + 60), py = (f.y % (H * 0.7)) + H * 0.15 + Math.sin(t * f.v * 1.7 + f.ph * 2) * 50;
          const ang = Math.cos(t * f.v + f.ph) * 0.8 + 1.4;
          if (kind === 'maps') { x.globalAlpha = 0.5; wing(px, py, ang, f.s, Math.abs(Math.cos(t * 12 + f.ph)), f.c); }
          else { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5 * Math.max(0.1, Math.sin(t * 1.5 + f.ph * 3)); x.drawImage(glow('#ffe9a0'), px - 9, py - 9, 18, 18); x.restore(); }
        }
        x.save(); x.globalCompositeOperation = 'lighter';
        for (const m of motes) {
          const mx = ((m.x + t * m.v) % (W + 40)) - 20, my = (m.y + Math.sin(t * 0.5 + m.ph) * 18) % H;
          x.globalAlpha = 0.25 + 0.25 * Math.sin(t * 1.2 + m.ph * 3);
          x.drawImage(glow(kind === 'almanac' ? '#ffd98a' : c), mx - m.s * 3, my - m.s * 3, m.s * 6, m.s * 6);
        }
        x.restore();
      } else if (kind === 'arcade') {
        // synthwave floor grid scrolling toward the viewer, stars, neon balloons and the occasional streak
        const hz = H * 0.62;
        x.globalAlpha = 0.5; x.strokeStyle = 'rgba(255,90,255,0.16)'; x.lineWidth = 1;
        for (let i = 0; i < 14; i++) {
          const u = ((i + (t * 0.35) % 1) / 14), yy = hz + (u * u) * (H - hz);
          x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke();
        }
        for (let i = -10; i <= 10; i++) { x.beginPath(); x.moveTo(W / 2 + i * 24, hz); x.lineTo(W / 2 + i * 150, H); x.stroke(); }
        x.globalAlpha = 1;
        for (let i = 0; i < 40; i++) {
          const sx = (i * 211) % W, sy = (i * 97) % hz;
          x.globalAlpha = 0.15 + 0.25 * (Math.sin(t * (0.8 + (i % 5) * 0.3) + i) * 0.5 + 0.5); x.fillStyle = '#fff'; x.fillRect(sx, sy, 1.6, 1.6);
        }
        for (const b of balloons) balloon(b, 0.12, b.c);
        // a little flying saucer cruising across, beaming a soft cone of light
        const up = ((t * 0.035 + 0.2) % 1.3) - 0.15, ux = up * (W + 120) - 60, uy = H * 0.14 + Math.sin(t * 1.3) * 7;
        x.save(); x.globalAlpha = 0.2; x.fillStyle = '#9affea'; x.beginPath(); x.ellipse(ux, uy, 22, 6, 0, 0, TAU); x.fill();
        x.fillStyle = '#d8fff6'; x.beginPath(); x.ellipse(ux, uy - 4, 9, 6, 0, Math.PI, 0); x.fill();
        x.globalCompositeOperation = 'lighter';
        for (let i = -1; i <= 1; i++) { x.globalAlpha = 0.4 + 0.4 * Math.sin(t * 6 + i); x.drawImage(glow('#ffe27a'), ux + i * 12 - 5, uy - 4, 10, 10); }
        const bg = x.createLinearGradient(ux, uy, ux, uy + 140); bg.addColorStop(0, 'rgba(154,255,234,0.10)'); bg.addColorStop(1, 'rgba(154,255,234,0)');
        x.globalAlpha = 1; x.fillStyle = bg; x.beginPath(); x.moveTo(ux - 8, uy + 4); x.lineTo(ux + 8, uy + 4); x.lineTo(ux + 40, uy + 140); x.lineTo(ux - 40, uy + 140); x.closePath(); x.fill();
        x.restore();
        // neon pulse rings popping up like cabinet lights
        for (let i = 0; i < 3; i++) { const k = ((t * 0.22 + i / 3) % 1); x.globalAlpha = (1 - k) * 0.18; x.strokeStyle = ['#ff5aff', '#5affff', '#ffd23a'][i]; x.lineWidth = 2; x.beginPath(); x.arc(W * (0.2 + i * 0.3), H * 0.3 + Math.sin(i * 2) * 60, 10 + k * 70, 0, TAU); x.stroke(); }
        x.globalAlpha = 1;
        const ph = (t % 9) / 1.0;
        if (ph < 1) {
          const sx = W * 0.1 + ph * W * 0.6, sy = H * 0.05 + ph * H * 0.25;
          const g = x.createLinearGradient(sx, sy, sx - 90, sy - 34); g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
          x.globalAlpha = 1; x.strokeStyle = g; x.lineWidth = 2; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx - 90, sy - 34); x.stroke();
        }
      } else {
        // challenge: embers rising, rotating target rings in the corners, a slash of light every few seconds
        x.save(); x.globalCompositeOperation = 'lighter';
        for (const s of sparks) {
          const sx = (s.x + Math.sin(t * 0.8 + s.ph) * 20) % W, sy = H + 10 - ((s.y + t * s.v) % (H + 20));
          x.globalAlpha = 0.35 + 0.35 * Math.sin(t * 3 + s.ph * 4);
          x.drawImage(glow(s.ph > 3.1 ? '#ffb03a' : '#ff6a2a'), sx - s.s * 3, sy - s.s * 3, s.s * 6, s.s * 6);
        }
        x.restore();
        x.strokeStyle = 'rgba(255,170,90,0.10)'; x.lineWidth = 2; x.globalAlpha = 1;
        for (const [cx, cy, sg] of [[W * 0.9, H * 0.18, 1], [W * 0.08, H * 0.85, -1]] as const) {
          for (let r = 0; r < 3; r++) { x.setLineDash([10 + r * 6, 14]); x.lineDashOffset = sg * t * (12 + r * 5); x.beginPath(); x.arc(cx, cy, 36 + r * 26, 0, TAU); x.stroke(); }
          x.setLineDash([]);
        }
        // darts whistling across and landing with a small ring pop
        for (let i = 0; i < 2; i++) {
          const k = ((t * 0.12 + i * 0.5) % 1), ax = k * (W + 100) - 50, ay = H * (0.25 + i * 0.4) + Math.sin(k * 4 + i) * 14 - k * 40;
          x.save(); x.globalAlpha = 0.28; x.translate(ax, ay); x.rotate(-0.15 - k * 0.2); x.fillStyle = '#e8d8c0'; x.fillRect(-18, -1, 22, 2);
          x.fillStyle = '#ff7a3a'; x.beginPath(); x.moveTo(-18, 0); x.lineTo(-24, -4); x.lineTo(-22, 0); x.lineTo(-24, 4); x.closePath(); x.fill();
          x.fillStyle = '#cfd8e8'; x.beginPath(); x.moveTo(4, -1.5); x.lineTo(10, 0); x.lineTo(4, 1.5); x.fill(); x.restore();
        }
        const u = ((t * 0.16) % 1.8) - 0.4, sx = u * (W + 300) - 150;
        x.save(); x.translate(sx, H / 2); x.rotate(-0.5);
        const g = x.createLinearGradient(-60, 0, 60, 0); g.addColorStop(0, 'rgba(255,200,140,0)'); g.addColorStop(0.5, 'rgba(255,200,140,0.07)'); g.addColorStop(1, 'rgba(255,200,140,0)');
        x.fillStyle = g; x.fillRect(-60, -H, 120, H * 2); x.restore();
      }
      x.globalAlpha = 1;
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (document.visibilityState !== 'visible') return;
      t += dt; draw();
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [kind]);
  return <canvas ref={ref} className="amb-bg" aria-hidden="true" />;
}
