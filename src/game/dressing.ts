// Purely cosmetic scenery: flat ground decals baked into the map art, plus a light animated layer.
// Nothing here is interactive, blocks building, or reads or writes any game state.
import { distToPaths, H, THEMES, W, rng } from './maps';
import { glow, soft } from './sprites';
import type { MapDef } from './types';

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** Scatter points on open ground: away from the track and out of the water, deterministic per map. */
export function scenerySpots(m: MapDef, n: number, minPath = 52, salt = 777): { x: number; y: number; r: number; k: number }[] {
  const R = rng(m.seed + salt), out: { x: number; y: number; r: number; k: number }[] = [];
  const inWater = (px: number, py: number) => m.water.some((w) => { const c = Math.cos(-w.rot), s = Math.sin(-w.rot), dx = px - w.x, dy = py - w.y; const u = (dx * c - dy * s) / (w.rx + 6), v = (dx * s + dy * c) / (w.ry + 6); return u * u + v * v < 1; });
  for (let tries = 0; tries < n * 14 && out.length < n; tries++) {
    const px = 24 + R() * (W - 48), py = 24 + R() * (H - 48);
    if (distToPaths(m, px, py) < minPath || inWater(px, py)) continue;
    out.push({ x: px, y: py, r: R(), k: Math.floor(R() * 4) });
  }
  return out;
}

/** Flat story decals painted once into the background canvas. */
export function bakeScenery(x: C, m: MapDef) {
  const th = THEMES[m.theme], sp = scenerySpots(m, 70);
  x.save();
  for (const s of sp) {
    x.save(); x.translate(s.x, s.y); x.rotate(s.r * TAU);
    const a = 0.5 + s.r * 0.35;
    switch (m.theme) {
      case 0: // meadow: flower clusters and pale stepping stones
        if (s.k < 2) for (let i = 0; i < 7; i++) { x.globalAlpha = 0.95; x.fillStyle = ['#fff', '#ffe066', '#ff8ad0', '#b49aff'][(i + s.k) % 4]; x.beginPath(); x.arc((i % 3 - 1) * 5 + s.r * 3, Math.floor(i / 3) * 5 - 4, 2.4, 0, TAU); x.fill(); x.fillStyle = '#ffd23a'; x.beginPath(); x.arc((i % 3 - 1) * 5 + s.r * 3, Math.floor(i / 3) * 5 - 4, 0.9, 0, TAU); x.fill(); }
        else for (let i = 0; i < 3; i++) { x.globalAlpha = 0.55; x.fillStyle = '#d6d2c0'; x.beginPath(); x.ellipse(i * 11 - 11, Math.sin(i * 2 + s.r) * 4, 5, 3.4, 0.3, 0, TAU); x.fill(); }
        break;
      case 1: // autumn: leaf piles and a toadstool ring
        if (s.k < 2) for (let i = 0; i < 12; i++) { x.globalAlpha = 0.85; x.fillStyle = ['#ff5a1a', '#ffb02e', '#c83a1a', '#ffd23a'][i % 4]; x.save(); x.translate(Math.cos(i * 1.7) * 9, Math.sin(i * 2.3) * 6); x.rotate(i); x.beginPath(); x.ellipse(0, 0, 4.2, 2.3, 0, 0, TAU); x.fill(); x.restore(); }
        else for (let i = 0; i < 7; i++) { const a2 = (i / 7) * TAU; x.globalAlpha = 0.9; x.fillStyle = '#f4ece0'; x.fillRect(Math.cos(a2) * 13 - 1, Math.sin(a2) * 8, 2, 4); x.fillStyle = '#d8402a'; x.beginPath(); x.ellipse(Math.cos(a2) * 13, Math.sin(a2) * 8, 3.4, 2.3, 0, Math.PI, TAU); x.fill(); }
        break;
      case 2: // dunes: wind ripples, tracks and old bones
        if (s.k < 2) { x.globalAlpha = 0.4; x.strokeStyle = '#a8803a'; x.lineWidth = 1.6; for (let j = 0; j < 3; j++) { x.beginPath(); x.arc(0, j * 6, 20 + j * 4, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); } }
        else { x.globalAlpha = 0.7; x.strokeStyle = '#f4ecd0'; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(-9, 0); x.lineTo(9, 1); x.moveTo(-9, -2.5); x.arc(-10, -3, 2, 0, TAU); x.moveTo(11, 1); x.arc(11, 2.4, 2, 0, TAU); x.stroke(); }
        break;
      case 3: // tundra: ice cracks, drifts and frozen puddles
        if (s.k < 2) { x.globalAlpha = 0.5; x.fillStyle = '#cfeaff'; x.beginPath(); x.ellipse(0, 0, 16 + s.r * 8, 8 + s.r * 4, 0, 0, TAU); x.fill(); x.globalAlpha = 0.6; x.strokeStyle = '#ffffff'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-10, -2); x.lineTo(-2, 1); x.lineTo(4, -3); x.lineTo(11, 2); x.stroke(); }
        else { x.globalAlpha = 0.85; x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(0, 0, 22, 7, 0.1, 0, TAU); x.fill(); x.globalAlpha = 0.3; x.fillStyle = '#9ac0e8'; x.beginPath(); x.ellipse(2, 3, 18, 3.4, 0.1, 0, TAU); x.fill(); }
        break;
      case 4: // swamp: lily pads, moss and bubbles
        if (s.k < 2) for (let i = 0; i < 3; i++) { x.globalAlpha = 0.8; x.fillStyle = '#4f8a3a'; x.beginPath(); x.arc(i * 12 - 12, Math.sin(i * 3) * 5, 6, 0.3, TAU - 0.3); x.lineTo(i * 12 - 12, Math.sin(i * 3) * 5); x.fill(); if (i === 1) { x.fillStyle = '#ff9ad0'; x.beginPath(); x.arc(0, 0, 2.2, 0, TAU); x.fill(); } }
        else { x.globalAlpha = 0.4; x.fillStyle = '#7ac84a'; x.beginPath(); x.ellipse(0, 0, 18, 9, 0, 0, TAU); x.fill(); x.fillStyle = '#9aff5a'; for (let i = 0; i < 5; i++) { x.globalAlpha = 0.5; x.beginPath(); x.arc(Math.cos(i * 2) * 9, Math.sin(i * 3) * 4, 1.6, 0, TAU); x.fill(); } }
        break;
      case 5: // coast: shells, starfish and tide lines
        if (s.k === 0) { x.globalAlpha = 0.9; x.fillStyle = '#ff7a5a'; x.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? 3 : 8, an = (i / 10) * TAU - Math.PI / 2; x.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } x.fill(); }
        else if (s.k === 1) { x.globalAlpha = 0.9; x.fillStyle = '#fbe8d8'; x.beginPath(); x.ellipse(0, 0, 6, 5, 0, 0, TAU); x.fill(); x.strokeStyle = '#d8a890'; x.lineWidth = 1; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(0, 4); x.lineTo(i * 2.2, -4); x.stroke(); } }
        else { x.globalAlpha = 0.28; x.strokeStyle = '#8a6a3a'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-24, 0); x.bezierCurveTo(-10, -6, 10, 6, 24, 0); x.stroke(); }
        break;
      case 6: // caverns: crystal shards and glow moss
        x.globalCompositeOperation = 'lighter';
        if (s.k < 2) { x.globalAlpha = 0.35; x.drawImage(glow('#b85aff'), -22, -22, 44, 44); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 0.95; for (let i = 0; i < 3; i++) { x.fillStyle = ['#c890ff', '#8a6aff', '#e8b8ff'][i]; x.beginPath(); x.moveTo(i * 6 - 6, 2); x.lineTo(i * 6 - 7, -8 - i * 3); x.lineTo(i * 6 - 3, -1); x.fill(); } }
        else { x.globalAlpha = 0.25; x.drawImage(glow('#5affc8'), -16, -16, 32, 32); }
        break;
      case 7: // magma: ember cracks and ash piles
        if (s.k < 2) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.75; x.strokeStyle = '#ff7a2a'; x.lineWidth = 2; x.beginPath(); x.moveTo(-12, 0); x.lineTo(-4, -3); x.lineTo(2, 2); x.lineTo(12, -2); x.stroke(); x.globalAlpha = 0.25; x.drawImage(glow('#ff5a1a'), -18, -18, 36, 36); }
        else { x.globalAlpha = 0.45; x.fillStyle = '#6a5a56'; x.beginPath(); x.ellipse(0, 0, 14, 6, 0, 0, TAU); x.fill(); x.globalAlpha = 0.5; x.fillStyle = '#2a2220'; x.beginPath(); x.ellipse(-3, -1, 8, 3, 0, 0, TAU); x.fill(); }
        break;
      case 8: // neon city: road marks, manholes and neon puddles
        if (s.k === 0) { x.globalAlpha = 0.45; x.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) x.fillRect(-18 + i * 13, -1.5, 8, 3); }
        else if (s.k === 1) { x.globalAlpha = 0.6; x.strokeStyle = '#4a4e6a'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 7, 0, TAU); x.stroke(); x.globalAlpha = 0.35; for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(-5, i * 3); x.lineTo(5, i * 3); x.stroke(); } }
        else { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.28; x.drawImage(glow(s.k === 2 ? '#2affff' : '#ff3aa8'), -20, -12, 40, 24); x.globalAlpha = 0.5; x.fillStyle = s.k === 2 ? '#2affff' : '#ff3aa8'; x.beginPath(); x.ellipse(0, 0, 11, 4, 0, 0, TAU); x.fill(); }
        break;
      default: // astral: rune circles and star dust
        x.globalCompositeOperation = 'lighter';
        if (s.k < 2) { x.globalAlpha = 0.35; x.strokeStyle = '#a8a0ff'; x.lineWidth = 1.4; x.beginPath(); x.arc(0, 0, 14, 0, TAU); x.stroke(); x.beginPath(); x.arc(0, 0, 9, 0, TAU); x.stroke(); for (let i = 0; i < 6; i++) { const an = (i / 6) * TAU; x.fillRect(Math.cos(an) * 14 - 1, Math.sin(an) * 14 - 1, 2, 2); } }
        else { x.globalAlpha = 0.5; x.fillStyle = '#fff'; for (let i = 0; i < 6; i++) x.fillRect(Math.cos(i * 2.1) * 12, Math.sin(i * 3.3) * 9, 1.6, 1.6); }
        break;
    }
    x.restore(); void a; void th;
  }
  x.restore();
}

/** Light animated layer drawn over the ground (under towers and balloons). */
export class Dressing {
  private mapIdx = -1;
  private tufts: { x: number; y: number; h: number; ph: number }[] = [];
  private glints: { x: number; y: number; ph: number; s: number }[] = [];
  private blimp = { x: -300, y: 200, v: 18, next: 25 };
  private sync(m: MapDef) {
    if (this.mapIdx === m.idx) return;
    this.mapIdx = m.idx;
    this.tufts = scenerySpots(m, 46, 40, 991).map((s) => ({ x: s.x, y: s.y, h: 7 + s.r * 8, ph: s.r * 20 }));
    this.glints = scenerySpots(m, 34, 30, 313).map((s) => ({ x: s.x, y: s.y, ph: s.r * 30, s: 1.5 + s.k * 0.7 }));
    this.blimp = { x: -300, y: 120 + (m.seed % 400), v: 16 + (m.seed % 9), next: 20 + (m.seed % 30) };
  }
  draw(x: C, m: MapDef, t: number, dt: number) {
    this.sync(m);
    const th = m.theme;
    x.save();
    // swaying plants (grass / reeds / crystal fronds)
    if (th === 0 || th === 1 || th === 4) {
      x.lineCap = 'round'; x.lineWidth = 1.7; x.globalAlpha = 0.85;
      x.strokeStyle = th === 0 ? '#8ae060' : th === 1 ? '#d8a040' : '#6a9a48';
      for (const g of this.tufts) {
        const sw = Math.sin(t * 1.6 + g.ph + g.x * 0.01) * 3.5;
        x.beginPath(); x.moveTo(g.x - 3, g.y); x.quadraticCurveTo(g.x - 3 + sw * 0.4, g.y - g.h * 0.6, g.x - 3 + sw, g.y - g.h);
        x.moveTo(g.x, g.y); x.quadraticCurveTo(g.x + sw * 0.5, g.y - g.h * 0.7, g.x + sw * 1.2, g.y - g.h * 1.15);
        x.moveTo(g.x + 3, g.y); x.quadraticCurveTo(g.x + 3 + sw * 0.4, g.y - g.h * 0.5, g.x + 3 + sw * 0.9, g.y - g.h * 0.85); x.stroke();
      }
    }
    // themed twinkles
    x.globalCompositeOperation = 'lighter';
    for (const g of this.glints) {
      const k = Math.sin(t * (1.1 + g.s * 0.25) + g.ph) * 0.5 + 0.5;
      switch (th) {
        case 2: case 3: case 5: { // sand / snow / wet-sand glitter
          const a = Math.pow(k, 6) * 0.9; if (a < 0.05) break;
          x.globalAlpha = a; x.fillStyle = '#ffffff'; x.fillRect(g.x - g.s, g.y - 0.5, g.s * 2, 1); x.fillRect(g.x - 0.5, g.y - g.s, 1, g.s * 2); break; }
        case 6: x.globalAlpha = Math.pow(k, 3) * 0.6; x.drawImage(glow('#c890ff'), g.x - 9, g.y - 9, 18, 18); break;
        case 7: { // lava pops: a bubble rises and bursts
          const u = (t * 0.35 + g.ph) % 1; if (u > 0.5) break;
          x.globalAlpha = 0.7 * (1 - u * 2); x.strokeStyle = '#ffb04a'; x.lineWidth = 1.5; x.beginPath(); x.arc(g.x, g.y - u * 10, 2 + u * 8, 0, TAU); x.stroke(); break; }
        case 8: { // window-light style flicker on neon puddles
          const f = Math.sin(t * 9 + g.ph * 7) > 0.88 ? 0.7 : 0.12 + k * 0.18; x.globalAlpha = f; x.fillStyle = g.s > 2.2 ? '#ff3aa8' : '#2affff'; x.fillRect(g.x - 1, g.y - 1, 3, 2); break; }
        case 9: x.globalAlpha = Math.pow(k, 4) * 0.9; x.fillStyle = '#ffffff'; x.fillRect(g.x - 1, g.y - 1, 2, 2); x.globalAlpha *= 0.4; x.drawImage(glow('#a8a0ff'), g.x - 8, g.y - 8, 16, 16); break;
        case 4: { // swamp bubbles
          const u = (t * 0.25 + g.ph) % 1; x.globalAlpha = 0.5 * Math.sin(u * Math.PI); x.strokeStyle = '#c8ff9a'; x.lineWidth = 1; x.beginPath(); x.arc(g.x, g.y - u * 12, 1.5 + g.s * 0.6, 0, TAU); x.stroke(); break; }
        default: { // meadow / woods: drifting pollen and seeds
          const u = (t * 0.06 + g.ph) % 1; x.globalAlpha = 0.5 * Math.sin(u * Math.PI); x.fillStyle = th === 0 ? '#fffbd0' : '#ffd890'; x.beginPath(); x.arc((g.x + u * 60) % W, g.y - u * 30 + Math.sin(t + g.ph) * 4, 1.4, 0, TAU); x.fill(); }
      }
    }
    x.restore();
    // a slow time-of-day wash: gentle golden hour to cool evening and back (never darker than a light veil)
    {
      const ph = (Math.sin(t * 0.035) + 1) / 2;
      x.save();
      x.globalCompositeOperation = 'soft-light'; x.globalAlpha = 0.16;
      x.fillStyle = `rgb(${Math.round(255 - ph * 90)},${Math.round(190 + ph * 10)},${Math.round(120 + ph * 135)})`;
      x.fillRect(0, 0, W, H); x.restore();
    }
    // an airship far overhead throws a soft shadow across the map now and then
    const b = this.blimp;
    b.next -= dt;
    if (b.next <= 0 && b.x < -250) { b.x = -250; b.next = 50 + (m.seed % 40); }
    if (b.x > -260) {
      b.x += b.v * dt;
      if (b.x > W + 260) b.x = -300;
      else {
        x.save(); x.globalAlpha = 0.13; x.translate(b.x, b.y + Math.sin(t * 0.2) * 20); x.rotate(0.12);
        x.drawImage(soft('#05081a'), -150, -45, 300, 90);
        x.restore();
      }
    }
  }
}
