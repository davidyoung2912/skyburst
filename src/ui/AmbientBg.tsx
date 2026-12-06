import React, { useEffect, useRef } from 'react';
import { glow, soft } from '../game/sprites';

export type AmbientKind = 'maps' | 'chal' | 'arcade' | 'almanac' | 'guide' | 'td' | 'history' | 'story';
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
    const isM = kind === 'maps' || kind === 'story';
    const draw = () => {
      x.clearRect(0, 0, W, H);
      const c = colRef.current;
      if (isM || kind === 'almanac' || kind === 'guide' || kind === 'td' || kind === 'history') {
        // soft drifting clouds, rising balloons, twinkling motes
        for (const cl of clouds) {
          const cx = ((cl.x + t * cl.v) % (W + 500)) - 250, cy = (cl.y % (H * 0.8)) + 10;
          x.globalAlpha = isM ? 0.07 : 0.045;
          x.drawImage(soft('#ffffff'), cx - cl.s, cy - cl.s * 0.4, cl.s * 2, cl.s * 0.8);
        }
        for (const b of balloons) balloon(b, isM ? 0.13 : 0.08, isM ? b.c : '#c9b8ff');
        if (isM) {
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
          if (isM) { x.globalAlpha = 0.5; wing(px, py, ang, f.s, Math.abs(Math.cos(t * 12 + f.ph)), f.c); }
          else { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5 * Math.max(0.1, Math.sin(t * 1.5 + f.ph * 3)); x.drawImage(glow('#ffe9a0'), px - 9, py - 9, 18, 18); x.restore(); }
        }
        x.save(); x.globalCompositeOperation = 'lighter';
        for (const m of motes) {
          const mx = ((m.x + t * m.v) % (W + 40)) - 20, my = (m.y + Math.sin(t * 0.5 + m.ph) * 18) % H;
          x.globalAlpha = 0.25 + 0.25 * Math.sin(t * 1.2 + m.ph * 3);
          x.drawImage(glow(isM ? c : '#ffd98a'), mx - m.s * 3, my - m.s * 3, m.s * 6, m.s * 6);
        }
        x.restore();
        if (!isM) {
          const hh = (n: number) => { const v = Math.sin(n * 91.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
          x.save(); x.textAlign = 'center'; x.textBaseline = 'middle';
          if (kind === 'guide') {
            // How to Play: taps ripple out, question and exclamation marks float up, a little balloon is led along a dotted route
            for (let k = 0; k < 3; k++) {
              const P = 5 + k * 1.1, cyc = Math.floor((t + k * 1.9) / P), u = ((t + k * 1.9) % P) / P, sd = cyc * 3.7 + k * 9.1;
              if (u < 0.5) { const px = W * (0.1 + 0.8 * hh(sd)), py = H * (0.25 + 0.6 * hh(sd + 1)), rk = u / 0.5;
                x.globalAlpha = (1 - rk) * 0.3; x.strokeStyle = '#ffd98a'; x.lineWidth = 2.5; x.beginPath(); x.arc(px, py, 6 + rk * 38, 0, TAU); x.stroke();
                x.globalAlpha = (1 - rk) * 0.35; x.fillStyle = '#ffd98a'; x.beginPath(); x.arc(px, py, 5 * (1 - rk * 0.5), 0, TAU); x.fill(); }
            }
            x.font = '700 30px "Lilita One", Nunito, sans-serif';
            for (let i = 0; i < 7; i++) { const gx = W * (0.08 + 0.84 * ((i * 0.137 + 0.05) % 1)) + Math.sin(t * 0.6 + i) * 14, gy = H + 30 - ((i * 211 + t * (16 + (i % 3) * 6)) % (H + 80));
              x.globalAlpha = 0.13 + 0.07 * Math.sin(t * 1.4 + i); x.fillStyle = i % 2 ? '#ffd98a' : '#9fd0ff'; x.save(); x.translate(gx, gy); x.rotate(Math.sin(t * 0.8 + i) * 0.25); x.fillText(i % 3 === 0 ? '!' : '?', 0, 0); x.restore(); }
            const rt = (t * 0.07) % 1, rx = (u2: number) => u2 * (W + 80) - 40, ry = (u2: number) => H * 0.78 + Math.sin(u2 * 9) * H * 0.05;
            x.globalAlpha = 0.14; x.strokeStyle = '#ffffff'; x.lineWidth = 2; x.setLineDash([2, 10]); x.lineCap = 'round'; x.beginPath();
            for (let i = 0; i <= 60; i++) { const q = i / 60; i ? x.lineTo(rx(q), ry(q)) : x.moveTo(rx(q), ry(q)); } x.stroke(); x.setLineDash([]);
            balloon({ x: rx(rt), y: 0, v: 0, s: 9, ph: 1, c: '#ff6a8a' } as El, 0, '#ff6a8a'); x.globalAlpha = 0.45; x.fillStyle = '#ff6a8a'; x.beginPath(); x.ellipse(rx(rt), ry(rt) - 10, 8, 10, 0, 0, TAU); x.fill();
            x.strokeStyle = '#ff6a8a'; x.lineWidth = 1; x.beginPath(); x.moveTo(rx(rt), ry(rt)); x.lineTo(rx(rt) + Math.sin(t * 3) * 3, ry(rt) + 10); x.stroke();
            const tx = W * 0.5, ty = H * 0.9; x.globalAlpha = 0.16; x.strokeStyle = '#ffd98a'; x.lineWidth = 1.6; x.beginPath(); x.arc(tx, ty, 80 + Math.sin(t * 2) * 3, 0, TAU); x.stroke();
            x.fillStyle = '#ffd98a'; x.beginPath(); x.arc(tx, ty, 9, 0, TAU); x.fill();
            if (Math.hypot(rx(rt) - tx, ry(rt) - ty) < 150) { x.globalAlpha = 0.4; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(tx, ty); x.lineTo(rx(rt), ry(rt) - 8); x.stroke(); }
          } else if (kind === 'td') {
            // Tower Defense: a drifting blueprint grid, towers with pulsing range rings turning to track balloons on a winding path
            x.globalAlpha = 0.06; x.strokeStyle = '#9fd0ff'; x.lineWidth = 1;
            const gs = 48, go = (t * 6) % gs; x.beginPath();
            for (let gx = -gs + go; gx < W + gs; gx += gs) { x.moveTo(gx, 0); x.lineTo(gx, H); } for (let gy = -gs + go; gy < H + gs; gy += gs) { x.moveTo(0, gy); x.lineTo(W, gy); } x.stroke();
            const pathY = (u2: number) => H * 0.5 + Math.sin(u2 * 7) * H * 0.12 + Math.sin(u2 * 2.3) * H * 0.08, pathX = (u2: number) => u2 * (W + 60) - 30;
            x.globalAlpha = 0.1; x.strokeStyle = '#c9b8ff'; x.lineWidth = 16; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath();
            for (let i = 0; i <= 80; i++) { const q = i / 80; i ? x.lineTo(pathX(q), pathY(q)) : x.moveTo(pathX(q), pathY(q)); } x.stroke();
            const towers: [number, number, string][] = [[0.22, -0.2, '#ffd23a'], [0.52, 0.22, '#6affb0'], [0.8, -0.18, '#ff8a6a']];
            const ens = [0, 1, 2, 3].map((i) => ((t * 0.045 + i * 0.27) % 1));
            towers.forEach(([qx, off, col], ti) => {
              const tx = W * qx, ty = pathY(qx) + H * off, rr = 120 + Math.sin(t * 1.5 + ti) * 6;
              x.globalAlpha = 0.09; x.strokeStyle = col; x.lineWidth = 1.5; x.beginPath(); x.arc(tx, ty, rr, 0, TAU); x.stroke();
              let best = -1, bd = 1e9; ens.forEach((e, ei) => { const d = Math.hypot(pathX(e) - tx, pathY(e) - ty); if (d < rr && d < bd) { bd = d; best = ei; } });
              const ang = best >= 0 ? Math.atan2(pathY(ens[best]) - ty, pathX(ens[best]) - tx) : t * 0.6 + ti;
              x.globalAlpha = 0.28; x.fillStyle = col; x.beginPath(); x.arc(tx, ty, 12, 0, TAU); x.fill();
              x.save(); x.translate(tx, ty); x.rotate(ang); x.fillRect(0, -2.5, 20, 5); x.restore();
              if (best >= 0) { const ph = (t * 3 + ti) % 1; x.globalAlpha = 0.5; x.beginPath(); x.arc(tx + (pathX(ens[best]) - tx) * ph, ty + (pathY(ens[best]) - ty) * ph, 2.6, 0, TAU); x.fill(); }
            });
            ens.forEach((e, ei) => { x.globalAlpha = 0.4; x.fillStyle = BAL[ei % BAL.length]; x.beginPath(); x.ellipse(pathX(e), pathY(e) - 6, 7, 8.5, 0, 0, TAU); x.fill(); });
          } else if (kind === 'history') {
            // History: years drift past like a timeline, a film strip scrolls along the bottom and a clock hand sweeps
            x.font = '700 34px "Lilita One", Nunito, sans-serif';
            const YRS = ['1978', '1984', '1990', '2002', '2008', '2013', '2020', '2026'];
            YRS.forEach((yr, i) => { const gx = W + 80 - ((t * (14 + (i % 4) * 5) + i * 190) % (W + 260)), gy = H * (0.18 + 0.7 * hh(i * 3.3));
              x.globalAlpha = 0.09 + 0.04 * Math.sin(t + i); x.fillStyle = '#f1d9a8'; x.fillText(yr, gx, gy); });
            x.globalAlpha = 0.07; x.fillStyle = '#f1d9a8'; const fo = (t * 20) % 44; x.fillRect(0, H - 28, W, 22);
            x.globalAlpha = 0.12; x.fillStyle = '#10182e'; for (let fx = -44 + fo; fx < W + 44; fx += 44) { x.fillRect(fx, H - 24, 14, 6); x.fillRect(fx, H - 14, 14, 6); }
            const cx2 = W * 0.9, cy2 = H * 0.2; x.globalAlpha = 0.14; x.strokeStyle = '#f1d9a8'; x.lineWidth = 2.5; x.beginPath(); x.arc(cx2, cy2, 40, 0, TAU); x.stroke();
            for (let i = 0; i < 12; i++) { const a3 = (i / 12) * TAU; x.beginPath(); x.moveTo(cx2 + Math.cos(a3) * 34, cy2 + Math.sin(a3) * 34); x.lineTo(cx2 + Math.cos(a3) * 38, cy2 + Math.sin(a3) * 38); x.stroke(); }
            x.globalAlpha = 0.28; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx2, cy2); x.lineTo(cx2 + Math.cos(t * 0.8 - 1.57) * 30, cy2 + Math.sin(t * 0.8 - 1.57) * 30); x.stroke();
            x.beginPath(); x.moveTo(cx2, cy2); x.lineTo(cx2 + Math.cos(t * 0.067 - 1.57) * 20, cy2 + Math.sin(t * 0.067 - 1.57) * 20); x.stroke();
          } else {
            // Encyclopedia: loose pages tumble down, a magnifying glass sweeps across and sparkles wink
            for (let i = 0; i < 8; i++) {
              const gx = (W * ((i * 0.131 + 0.06) % 1)) + Math.sin(t * 0.7 + i) * 30, gy = ((i * 173 + t * (22 + (i % 3) * 8)) % (H + 80)) - 40, fl = Math.cos(t * (1.2 + i * 0.1) + i);
              x.globalAlpha = 0.11; x.fillStyle = '#f6efe0'; x.save(); x.translate(gx, gy); x.rotate(Math.sin(t * 0.5 + i) * 0.6); x.scale(Math.max(0.12, Math.abs(fl)), 1);
              x.fillRect(-9, -12, 18, 24); x.fillStyle = '#10182e'; x.globalAlpha = 0.14; for (let ln = 0; ln < 4; ln++) x.fillRect(-6, -8 + ln * 5, 12, 1.4); x.restore();
            }
            const mu = ((t * 0.045) % 1.4) - 0.2, mx2 = mu * (W + 200) - 100, my2 = H * 0.5 + Math.sin(t * 0.9) * H * 0.18;
            x.globalAlpha = 0.18; x.strokeStyle = '#ffd98a'; x.lineWidth = 4; x.beginPath(); x.arc(mx2, my2, 26, 0, TAU); x.stroke();
            x.lineCap = 'round'; x.beginPath(); x.moveTo(mx2 + 18, my2 + 18); x.lineTo(mx2 + 42, my2 + 42); x.stroke();
            x.globalAlpha = 0.1; x.fillStyle = '#ffd98a'; x.beginPath(); x.arc(mx2, my2, 24, 0, TAU); x.fill();
            for (let i = 0; i < 6; i++) { const sx3 = W * hh(i * 5.7 + Math.floor(t / 3) * 0.1), sy3 = H * hh(i * 2.9 + 1 + Math.floor(t / 3) * 0.1), ph = (t % 3) / 3;
              x.globalAlpha = Math.sin(ph * Math.PI) * 0.3; x.fillStyle = '#fff6d0'; x.beginPath(); x.moveTo(sx3, sy3 - 8); x.lineTo(sx3 + 2, sy3 - 2); x.lineTo(sx3 + 8, sy3); x.lineTo(sx3 + 2, sy3 + 2); x.lineTo(sx3, sy3 + 8); x.lineTo(sx3 - 2, sy3 + 2); x.lineTo(sx3 - 8, sy3); x.lineTo(sx3 - 2, sy3 - 2); x.closePath(); x.fill(); }
          }
          x.restore();
        }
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
        // rockets launch from low on the page at different angles, leave a glowing trail, then burst into sparks
        const hsh = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
        x.save(); x.lineCap = 'round';
        for (let k = 0; k < 5; k++) {
          const P = 6.5 + k * 0.9, cyc = Math.floor((t + k * 2.3) / P), u = ((t + k * 2.3) % P) / P, seed = cyc * 7.13 + k * 31.7;
          const sx0 = W * (0.06 + 0.88 * hsh(seed)), sy0 = H * (0.9 + 0.1 * hsh(seed + 1)), ang = (hsh(seed + 2) - 0.5) * 1.1, reach = H * (0.64 + 0.26 * hsh(seed + 3));
          const dx = Math.sin(ang), dy = -Math.cos(ang), col = ['#ff6a8a', '#ffd23a', '#6ac8ff', '#9affea', '#c79aff'][Math.floor(hsh(seed + 4) * 5)];
          const FL = 0.3;
          if (u < FL) {
            const e = 1 - Math.pow(1 - u / FL, 2), px = sx0 + dx * reach * e, py = sy0 + dy * reach * e;
            x.globalAlpha = 0.5; x.strokeStyle = col; x.lineWidth = 2;
            for (let j = 1; j <= 8; j++) { const ee = Math.max(0, e - j * 0.025); x.globalAlpha = 0.32 * (1 - j / 9); x.beginPath(); x.arc(sx0 + dx * reach * ee, sy0 + dy * reach * ee, 2.4 - j * 0.15, 0, TAU); x.stroke(); }
            x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.7; x.drawImage(glow('#ffb03a'), px - dx * 9 - 9, py - dy * 9 - 9, 18, 18); x.globalCompositeOperation = 'source-over';
            x.save(); x.translate(px, py); x.rotate(ang); x.globalAlpha = 0.55; x.fillStyle = '#e8ecff'; x.beginPath(); x.moveTo(0, -9); x.lineTo(3.2, -2); x.lineTo(3.2, 6); x.lineTo(-3.2, 6); x.lineTo(-3.2, -2); x.closePath(); x.fill();
            x.fillStyle = col; x.beginPath(); x.moveTo(-3.2, 6); x.lineTo(-7, 9); x.lineTo(-3.2, 2); x.moveTo(3.2, 6); x.lineTo(7, 9); x.lineTo(3.2, 2); x.fill(); x.restore();
          } else if (u < FL + 0.22) {
            const b = (u - FL) / 0.22, bx = sx0 + dx * reach, by = sy0 + dy * reach;
            x.globalCompositeOperation = 'lighter';
            for (let j = 0; j < 16; j++) {
              const a2 = (j / 16) * TAU + hsh(seed + j) * 0.3, r = 8 + 54 * (1 - Math.pow(1 - b, 2)) * (0.6 + 0.4 * hsh(seed + 9 + j));
              x.globalAlpha = (1 - b) * 0.6; x.drawImage(glow(j % 3 === 0 ? '#ffffff' : col), bx + Math.cos(a2) * r - 5, by + Math.sin(a2) * r + b * b * 18 - 5, 10, 10);
            }
            x.globalCompositeOperation = 'source-over';
          }
        }
        x.restore();
        // a row of retro invaders marching across, stepping down at the edge
        const INV = ['00100000100', '00010001000', '00111111100', '01101110110', '11111111111', '10111111101', '10100000101', '00011011000'];
        const frame = Math.floor(t * 2) % 2, cell = 3, span = W + 260, lead = (t * 22) % span;
        x.save(); x.fillStyle = '#9affea'; x.globalAlpha = 0.13;
        for (let n = 0; n < 6; n++) {
          const ix = lead - 130 + n * 46 - 40, iy = H * 0.3 + Math.floor(t / 14) % 2 * 18 + (frame ? 2 : 0);
          for (let r = 0; r < 8; r++) for (let c2 = 0; c2 < 11; c2++) if (INV[r][c2] === '1') x.fillRect(ix + c2 * cell + (frame && (r === 3 || r > 5) ? (c2 < 5 ? -1 : 1) : 0), iy + r * cell, cell - 0.4, cell - 0.4);
        }
        x.restore();
        // a ringed planet with a little moon orbiting it
        { const px = W * 0.9, py = H * 0.28, pr = 24; x.save(); x.globalAlpha = 0.2;
          const pg = x.createRadialGradient(px - 8, py - 8, 3, px, py, pr); pg.addColorStop(0, '#ffd9a0'); pg.addColorStop(1, '#a35a8a'); x.fillStyle = pg; x.beginPath(); x.arc(px, py, pr, 0, TAU); x.fill();
          x.strokeStyle = '#ffe9c4'; x.lineWidth = 3; x.beginPath(); x.ellipse(px, py, pr * 1.8, pr * 0.5, -0.4, 0, TAU); x.stroke();
          const ma = t * 0.9; x.globalAlpha = 0.28; x.fillStyle = '#e8ecff'; x.beginPath(); x.arc(px + Math.cos(ma) * pr * 2.3, py + Math.sin(ma) * pr * 0.9, 4, 0, TAU); x.fill(); x.restore(); }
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
        // target practice: a bullseye pops up, an arrow thunks into it, the rings ripple, then it fades
        const hh = (n: number) => { const v = Math.sin(n * 91.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
        for (let k = 0; k < 3; k++) {
          const P = 7 + k * 1.3, off = k * 2.6, cyc = Math.floor((t + off) / P), u2 = ((t + off) % P) / P, sd = cyc * 5.31 + k * 13.1;
          const bx = W * (0.08 + 0.84 * hh(sd)), by = H * (0.22 + 0.58 * hh(sd + 1)), br = 26 + 14 * hh(sd + 2), fromL = hh(sd + 3) < 0.5;
          const grow = Math.min(1, u2 / 0.1), fade = u2 > 0.78 ? Math.max(0, (1 - u2) / 0.22) : 1, sc = grow * (2 - grow);
          x.save(); x.translate(bx, by); x.globalAlpha = 0.22 * fade;
          for (let r = 4; r >= 1; r--) { x.fillStyle = r % 2 ? '#ff6a4a' : '#fff1e0'; x.beginPath(); x.arc(0, 0, br * sc * r / 4, 0, TAU); x.fill(); }
          x.restore();
          const fl = Math.min(1, Math.max(0, (u2 - 0.12) / 0.12));
          if (u2 > 0.12) {
            const sx0 = fromL ? -40 : W + 40, pos = (f: number) => { const e = f * f; return [sx0 + (bx - sx0) * e, H * 0.9 + (by - H * 0.9) * e - Math.sin(f * Math.PI) * 60]; };
            const [ax, ay] = pos(fl), [px1, py1] = pos(Math.min(1, fl + 0.02)), [px0, py0] = pos(Math.min(0.98, fl));
            const wob = fl >= 1 ? Math.sin((u2 - 0.24) * 70) * Math.max(0, 1 - (u2 - 0.24) / 0.1) * 0.12 : 0;
            const ang = Math.atan2(fl >= 1 ? py1 - py0 + (by - ay) * 0 + 0.0001 : py1 - ay, fl >= 1 ? px1 - px0 : px1 - ax) + wob;
            x.save(); x.globalAlpha = 0.5 * fade; x.translate(ax, ay); x.rotate(ang);
            x.fillStyle = '#e8d8c0'; x.fillRect(-26, -1, 26, 2); x.fillStyle = '#ff7a3a'; x.beginPath(); x.moveTo(-26, 0); x.lineTo(-32, -4); x.lineTo(-29, 0); x.lineTo(-32, 4); x.closePath(); x.fill();
            x.fillStyle = '#cfd8e8'; x.beginPath(); x.moveTo(0, -1.8); x.lineTo(7, 0); x.lineTo(0, 1.8); x.fill(); x.restore();
          }
          if (u2 > 0.24 && u2 < 0.5) { const rk = (u2 - 0.24) / 0.26; x.save(); x.globalAlpha = (1 - rk) * 0.4 * fade; x.strokeStyle = '#ffd23a'; x.lineWidth = 2; x.beginPath(); x.arc(bx, by, br * (0.3 + rk * 1.4), 0, TAU); x.stroke(); x.restore(); }
        }
        // a radar sweep turning inside the upper corner rings
        { const rx = W * 0.9, ry = H * 0.18, ra = t * 1.3; x.save(); x.translate(rx, ry); x.rotate(ra);
          const rg = x.createLinearGradient(0, 0, 100, 0); rg.addColorStop(0, 'rgba(255,190,120,0.22)'); rg.addColorStop(1, 'rgba(255,190,120,0)');
          x.fillStyle = rg; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 100, -0.5, 0); x.closePath(); x.fill();
          x.strokeStyle = 'rgba(255,200,140,0.3)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, 0); x.lineTo(100, 0); x.stroke(); x.restore(); }
        // a crosshair drifting about, closing in on a lock then flashing
        { const cx2 = W * (0.5 + 0.38 * Math.sin(t * 0.21)), cy2 = H * (0.5 + 0.3 * Math.sin(t * 0.33 + 1)), ck = (t % 4.5) / 4.5, lr = 46 - Math.min(1, ck / 0.8) * 30;
          x.save(); x.translate(cx2, cy2); x.strokeStyle = ck > 0.8 ? 'rgba(255,90,70,0.55)' : 'rgba(255,200,140,0.28)'; x.lineWidth = 1.8;
          x.beginPath(); x.arc(0, 0, lr, 0, TAU); x.stroke();
          x.beginPath(); x.moveTo(-lr - 10, 0); x.lineTo(-lr + 8, 0); x.moveTo(lr - 8, 0); x.lineTo(lr + 10, 0); x.moveTo(0, -lr - 10); x.lineTo(0, -lr + 8); x.moveTo(0, lr - 8); x.lineTo(0, lr + 10); x.stroke();
          if (ck > 0.85 && ck < 0.95) { x.globalAlpha = 1 - (ck - 0.85) / 0.1; x.fillStyle = 'rgba(255,120,80,0.35)'; x.beginPath(); x.arc(0, 0, 22, 0, TAU); x.fill(); }
          x.restore(); }
        // gold stars drifting up and twinkling, like stars being earned
        x.save(); x.fillStyle = '#ffd23a';
        for (let i = 0; i < 14; i++) {
          const sx2 = (i * 173.3 + Math.sin(t * 0.5 + i) * 18) % W, sy2 = H + 20 - ((i * 97 + t * (14 + (i % 4) * 5)) % (H + 40)), sr = 5 + (i % 3) * 2.5;
          x.globalAlpha = 0.1 + 0.16 * (Math.sin(t * 2.2 + i * 1.7) * 0.5 + 0.5); x.save(); x.translate(sx2, sy2); x.rotate(t * 0.6 + i);
          x.beginPath(); for (let j = 0; j < 10; j++) { const rr = j % 2 ? sr * 0.45 : sr, a3 = (j / 10) * TAU - Math.PI / 2; x.lineTo(Math.cos(a3) * rr, Math.sin(a3) * rr); } x.closePath(); x.fill(); x.restore();
        }
        x.restore();
        const u = ((t * 0.16) % 1.8) - 0.4, sx = u * (W + 300) - 150;
        x.save(); x.translate(sx, H / 2); x.rotate(-0.5);
        const g = x.createLinearGradient(-60, 0, 60, 0); g.addColorStop(0, 'rgba(255,200,140,0)'); g.addColorStop(0.5, 'rgba(255,200,140,0.07)'); g.addColorStop(1, 'rgba(255,200,140,0)');
        x.fillStyle = g; x.fillRect(-60, -H, 120, H * 2); x.restore();
      }
            if (kind === 'story') {
        const hh = (n: number) => { const v = Math.sin(n * 91.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
        // ominous red glow low on the horizon
        const rg = x.createRadialGradient(W * 0.5, H * 1.05, 10, W * 0.5, H * 1.05, H * 0.8);
        rg.addColorStop(0, 'rgba(255,70,110,0.16)'); rg.addColorStop(1, 'rgba(255,70,110,0)');
        x.globalAlpha = 0.6 + 0.4 * Math.sin(t * 0.6); x.fillStyle = rg; x.fillRect(0, 0, W, H);
        // storm clouds scudding past, with an occasional lightning flicker
        for (let i = 0; i < 4; i++) {
          const cx = ((i * 331 + t * (10 + i * 4)) % (W + 600)) - 300, cy = H * (0.08 + 0.14 * i) + Math.sin(t * 0.3 + i) * 8;
          x.globalAlpha = 0.16; x.drawImage(soft('#3a2048'), cx - 170, cy - 50, 340, 100);
        }
        const lp = (t % 13) / 13;
        if (lp < 0.03) { x.globalAlpha = (0.03 - lp) * 3; x.fillStyle = '#ffd0e0'; x.fillRect(0, 0, W, H); }
        // Lord Windbag: a big red balloon with a crown, drifting slowly and looking smug
        const wp = ((t * 0.012 + 0.2) % 1), wx = W * 0.1 + wp * W * 0.8, wy = H * 0.22 + Math.sin(t * 0.5) * 16, wr = Math.min(46, W * 0.07);
        x.globalAlpha = 0.2; x.fillStyle = '#ff4a6a'; x.beginPath(); x.ellipse(wx, wy, wr, wr * 1.2, 0, 0, TAU); x.fill();
        x.fillStyle = '#ffffff'; x.globalAlpha = 0.12; x.beginPath(); x.ellipse(wx - wr * 0.3, wy - wr * 0.4, wr * 0.22, wr * 0.4, 0.5, 0, TAU); x.fill();
        x.globalAlpha = 0.28; x.fillStyle = '#ffd23a'; x.beginPath();
        const cy0 = wy - wr * 1.15; x.moveTo(wx - wr * 0.5, cy0); x.lineTo(wx - wr * 0.5, cy0 - wr * 0.4); x.lineTo(wx - wr * 0.25, cy0 - wr * 0.2); x.lineTo(wx, cy0 - wr * 0.5); x.lineTo(wx + wr * 0.25, cy0 - wr * 0.2); x.lineTo(wx + wr * 0.5, cy0 - wr * 0.4); x.lineTo(wx + wr * 0.5, cy0); x.closePath(); x.fill();
        x.globalAlpha = 0.3; x.fillStyle = '#2a0a18'; x.beginPath(); x.ellipse(wx - wr * 0.3, wy - wr * 0.05, wr * 0.1, wr * 0.07, 0.3, 0, TAU); x.ellipse(wx + wr * 0.3, wy - wr * 0.05, wr * 0.1, wr * 0.07, -0.3, 0, TAU); x.fill();
        x.strokeStyle = '#ff4a6a'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(wx, wy + wr * 1.2); x.quadraticCurveTo(wx + Math.sin(t * 2) * 8, wy + wr * 2, wx, wy + wr * 2.8); x.stroke();
        // darts flying up and across now and then (the player's side of the story)
        for (let i = 0; i < 3; i++) {
          const dp = ((t * 0.12 + i * 0.37) % 1.3), dx = W * (0.15 + 0.3 * i) + dp * 150, dy = H * 1.05 - dp * H * 0.9 * (0.7 + 0.15 * i);
          if (dp < 1) { x.globalAlpha = 0.3 * (1 - dp); x.save(); x.translate(dx, dy); x.rotate(Math.atan2(-H * 0.9, 150) + Math.PI / 2 + 0.2); x.fillStyle = '#ffffff'; x.fillRect(-1, -9, 2, 14); x.fillStyle = '#ff6a8a'; x.beginPath(); x.moveTo(0, -13); x.lineTo(3, -8); x.lineTo(-3, -8); x.fill(); x.restore(); }
        }
        // chapter ambience: a rotating cast of tiny themed drifters (leaves, embers, sand, snow, bubbles, crystals, neon, stars)
        const themes = [
          { c: '#9fe070', dx: 18, dy: 22, sh: 'leaf' }, { c: '#ff8a3a', dx: 6, dy: -26, sh: 'dot' }, { c: '#e8c07a', dx: 70, dy: 4, sh: 'dash' },
          { c: '#e8f6ff', dx: -8, dy: 26, sh: 'dot' }, { c: '#9ae0a0', dx: 0, dy: -18, sh: 'ring' }, { c: '#8ad0ff', dx: 22, dy: 8, sh: 'dash' },
          { c: '#c9a0ff', dx: 0, dy: -8, sh: 'gem' }, { c: '#ff5a2a', dx: 4, dy: -34, sh: 'dot' }, { c: '#40f0ff', dx: 0, dy: 40, sh: 'dash' }, { c: '#ffffff', dx: 5, dy: -6, sh: 'star' },
        ];
        const slot = Math.abs(Math.floor(t / 8) | 0) % themes.length, nxt = (slot + 1) % themes.length, ph = (t % 8) / 8;
        for (let k = 0; k < 2; k++) {
          const th = k ? themes[nxt] : themes[slot];
          const fade = k ? Math.min(1, ph * 5) * (ph > 0.8 ? 1 : 0) : 1 - Math.max(0, (ph - 0.8) * 5);
          if (fade <= 0) continue;
          for (let i = 0; i < 22; i++) {
            const r1 = hh(i + k * 50), r2 = hh(i * 3 + 7 + k * 50), sp = 0.5 + r1;
            const px = ((r1 * W + t * th.dx * sp) % (W + 40) + W + 40) % (W + 40) - 20, py = ((r2 * H + t * th.dy * sp) % (H + 40) + H + 40) % (H + 40) - 20;
            x.globalAlpha = 0.34 * fade; x.fillStyle = th.c; x.strokeStyle = th.c; x.lineWidth = 1;
            x.save(); x.translate(px + Math.sin(t + i) * 6, py); x.rotate(t * 0.7 + i);
            if (th.sh === 'leaf') { x.beginPath(); x.ellipse(0, 0, 5, 2.4, 0, 0, TAU); x.fill(); }
            else if (th.sh === 'dash') { x.fillRect(-7 * sp, -0.7, 14 * sp, 1.4); }
            else if (th.sh === 'ring') { x.beginPath(); x.arc(0, 0, 3 + r1 * 4, 0, TAU); x.stroke(); }
            else if (th.sh === 'gem') { x.beginPath(); x.moveTo(0, -5); x.lineTo(3.5, 0); x.lineTo(0, 5); x.lineTo(-3.5, 0); x.closePath(); x.fill(); }
            else if (th.sh === 'star') { x.globalAlpha *= 0.5 + 0.5 * Math.sin(t * 3 + i); x.beginPath(); x.arc(0, 0, 1.6, 0, TAU); x.fill(); }
            else { x.beginPath(); x.arc(0, 0, 1.6 + r1 * 1.8, 0, TAU); x.fill(); }
            x.restore();
          }
        }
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
