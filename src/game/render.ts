import { DIRECT_ATTACKS, lineBlocked } from './sight';
import { BALLOONS as BALLOONS_BY_ID, SEEK_COL } from './balloons';
import { drawRaiderBody } from './raiderArt';
import { Game, Tower, Zone } from './engine';
import { STRIKE_BY_ID, strikeRadius } from './ordnance';
import { drawFieldArt, FIELD_BY_ID } from './field';
import { BOARD, H, PAD_R, PATH_W, THEMES, W, railPos, distToPaths, pathPos } from './maps';
import { drawUpgradeArt } from './upgradeArt';
import { balloonSprite, buildBackground, drawBlimp, drawHeart, drawTowerBase, drawTowerHead, glow, NO_ROTATE, soft, SPR_K, withAlpha } from './sprites';
import { TOWERS } from './towers';
import { ghostBoard } from './sharecode';
import { MapLife } from './life';
import { Dressing } from './dressing';

type C = CanvasRenderingContext2D;

interface Amb { x: number; y: number; vx: number; vy: number; life: number; max: number; s: number; c: string; rot: number; }

export interface Ghost { defId: string; x: number; y: number; valid: boolean; snapped?: boolean; }


/** Gradients with constant colours are created once per context and reused (they are positioned by the transform at paint time). */
const gradCache = new WeakMap<object, Map<string, CanvasGradient>>();
function cg(x: C, key: string, make: () => CanvasGradient): CanvasGradient {
  let m = gradCache.get(x); if (!m) { m = new Map(); gradCache.set(x, m); }
  let g = m.get(key);
  if (!g) { g = make(); if (m.size > 300) m.clear(); m.set(key, g); }
  return g;
}


const dotCache = new Map<string, HTMLCanvasElement>();
/** A filled circle stamp: far cheaper to draw by the hundred than a path per particle. */
function dot(color: string): HTMLCanvasElement {
  let c = dotCache.get(color);
  if (!c) {
    c = document.createElement('canvas'); c.width = c.height = 32;
    const cx = c.getContext('2d')!; cx.fillStyle = color; cx.beginPath(); cx.arc(16, 16, 15.5, 0, 6.2832); cx.fill();
    if (dotCache.size > 200) dotCache.clear(); dotCache.set(color, c);
  }
  return c;
}
const textCache = new Map<string, { c: HTMLCanvasElement; ox: number; oy: number; S: number }>();
/** Floating numbers and labels are rendered once into a small sprite (outline and fill) and then stamped. */
function textSprite(x: C, text: string, size: number, color: string, S: number) {
  const align = x.textAlign, base = x.textBaseline;
  const key = text + '|' + size + '|' + color + '|' + align + '|' + base + '|' + S;
  let e = textCache.get(key);
  if (!e) {
    const font = `${size}px "Lilita One", system-ui, sans-serif`;
    const probe = document.createElement('canvas').getContext('2d')!; probe.font = font;
    const tw = probe.measureText(text).width, pad = 6;
    const w = Math.ceil(tw + pad * 2), h = Math.ceil(size * 1.5 + pad * 2);
    const c = document.createElement('canvas'); c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
    const cx = c.getContext('2d')!; cx.scale(S, S); cx.font = font; cx.textAlign = align; cx.textBaseline = base;
    const ox = align === 'center' ? w / 2 : align === 'right' || align === 'end' ? w - pad : pad;
    const oy = base === 'middle' ? h / 2 : base === 'top' || base === 'hanging' ? pad : base === 'bottom' || base === 'ideographic' ? h - pad : pad + size * 1.1;
    cx.lineWidth = 4; cx.lineJoin = 'round'; cx.strokeStyle = 'rgba(0,0,0,0.6)'; cx.strokeText(text, ox, oy);
    cx.fillStyle = color; cx.fillText(text, ox, oy);
    e = { c, ox, oy, S };
    if (textCache.size > 220) textCache.clear();
    textCache.set(key, e);
  }
  return e;
}

export class Renderer {
  private cacheSpots = new Map<string, [number, number]>();
  cv: HTMLCanvasElement;
  x: C;
  k = 1;
  ox = 0;
  oy = 0;
  dpr = 1;
  bg: HTMLCanvasElement | null = null;
  bgKey = '';
  amb: Amb[] = [];
  life = new MapLife();
  dress = new Dressing();
  t = 0;

  constructor(cv: HTMLCanvasElement) {
    this.cv = cv;
    this.x = cv.getContext('2d', { alpha: false, desynchronized: true } as CanvasRenderingContext2DSettings)!;
  }

  /** Adaptive quality: 0 = full (up to 2x pixel ratio), 1 = 1.5x, 2 = 1.25x. Only steps down on devices that are struggling. */
  quality = 0;
  private cssW = 0; private cssH = 0; private kBest = 1;
  setQuality(q: number) {
    q = Math.max(0, Math.min(2, q));
    if (q === this.quality) return;
    this.quality = q; this.lbKey = '';
    if (this.cssW) this.resize(this.cssW, this.cssH);
  }
  private lb: HTMLCanvasElement | null = null; private lbKey = '';
  resize(cssW: number, cssH: number) {
    this.cssW = cssW; this.cssH = cssH;
    const dev = Math.min(2, window.devicePixelRatio || 1);
    this.kBest = Math.min(cssW * dev / W, cssH * dev / H);
    this.dpr = Math.min([2, 1.5, 1.25][this.quality], dev);
    this.cv.width = Math.floor(cssW * this.dpr);
    this.cv.height = Math.floor(cssH * this.dpr);
    this.cv.style.width = cssW + 'px';
    this.cv.style.height = cssH + 'px';
    this.k0 = Math.min(this.cv.width / W, this.cv.height / H);
    this.applyCam();
  }

  /** Camera: pinch zoom and pan over the board. zoom 1 is the whole board; k, ox and oy always hold the effective transform. */
  zoom = 1; private zoomT = 0; private panX = 0; private panY = 0; private k0 = 1;
  private applyCam() {
    const cw = this.cv.width, ch = this.cv.height;
    const k = this.k0 * this.zoom, bw = W * k, bh = H * k;
    let ox = (cw - bw) / 2 + this.panX, oy = (ch - bh) / 2 + this.panY;
    ox = bw > cw ? Math.min(0, Math.max(cw - bw, ox)) : (cw - bw) / 2;
    oy = bh > ch ? Math.min(0, Math.max(ch - bh, oy)) : (ch - bh) / 2;
    this.panX = ox - (cw - bw) / 2; this.panY = oy - (ch - bh) / 2;
    this.k = k; this.ox = ox; this.oy = oy;
  }
  private clientToDev(clientX: number, clientY: number): [number, number] {
    if (window.matchMedia('(orientation: portrait)').matches) return [clientY * this.dpr, (window.innerWidth - clientX) * this.dpr];
    const r = this.cv.getBoundingClientRect();
    return [(clientX - r.left) * this.dpr, (clientY - r.top) * this.dpr];
  }
  /** Zoom so the board point under the given screen position stays under it. */
  zoomAt(z: number, clientX: number, clientY: number) {
    const [wx, wy] = this.toWorld(clientX, clientY), [px, py] = this.clientToDev(clientX, clientY);
    this.zoom = Math.max(1, Math.min(3 * BOARD, z));
    this.zoomT = performance.now();
    this.applyCam();
    this.panX += px - (this.ox + wx * this.k); this.panY += py - (this.oy + wy * this.k);
    this.applyCam();
  }
  panByClient(dx: number, dy: number) {
    if (window.matchMedia('(orientation: portrait)').matches) { this.panX += dy * this.dpr; this.panY -= dx * this.dpr; } else { this.panX += dx * this.dpr; this.panY += dy * this.dpr; }
    this.applyCam();
  }
  resetCam() { this.zoom = 1; this.panX = 0; this.panY = 0; this.applyCam(); }

  toWorld(clientX: number, clientY: number): [number, number] {
    let px: number, py: number;
    if (window.matchMedia('(orientation: portrait)').matches) {
      // the app is rotated 90° in portrait so the game is always landscape
      px = clientY * this.dpr; py = (window.innerWidth - clientX) * this.dpr;
    } else {
      const r = this.cv.getBoundingClientRect();
      px = (clientX - r.left) * this.dpr; py = (clientY - r.top) * this.dpr;
    }
    return [(px - this.ox) / this.k, (py - this.oy) / this.k];
  }

  /** Line-of-sight walls, and (while placing a direct-fire tower) the stretches of track that spot cannot see. */
  private drawSight(g: Game, ghost: Ghost | null) {
    const sight = g.map.sight, x = this.x;
    if (!sight?.length) return;
    const th = THEMES[g.map.theme];
    x.save(); x.lineCap = 'round';
    for (const s of sight) {
      x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = s.w * 2 + 8; x.beginPath(); x.moveTo(s.x0 + 3, s.y0 + 6); x.lineTo(s.x1 + 3, s.y1 + 6); x.stroke();
      x.strokeStyle = '#3a3f4e'; x.lineWidth = s.w * 2 + 2; x.beginPath(); x.moveTo(s.x0, s.y0); x.lineTo(s.x1, s.y1); x.stroke();
      x.strokeStyle = th.accent; x.globalAlpha = 0.8; x.lineWidth = 3; x.beginPath(); x.moveTo(s.x0, s.y0 - 3); x.lineTo(s.x1, s.y1 - 3); x.stroke(); x.globalAlpha = 1;
    }
    if (ghost && DIRECT_ATTACKS.has(TOWERS[ghost.defId].base.attack ?? 'proj')) {
      const r = TOWERS[ghost.defId].base.range ?? 150;
      if (r < 5000) {
        let seen = 0, blind = 0;
        x.fillStyle = 'rgba(255,70,70,0.85)';
        for (const p of g.map.paths) for (let i = 0; i < p.pts.length; i += 12) {
          const px = p.pts[i], py = p.pts[i + 1];
          if (Math.hypot(px - ghost.x, py - ghost.y) > r) continue;
          if (lineBlocked(sight, ghost.x, ghost.y, px, py)) { blind++; x.beginPath(); x.arc(px, py, 4, 0, 6.283); x.fill(); } else seen++;
        }
        if (seen + blind > 0) { x.fillStyle = '#fff'; x.font = 'bold 14px sans-serif'; x.textAlign = 'center'; x.fillText(`Sees ${Math.round((seen / (seen + blind)) * 100)}% of the track in range`, ghost.x, ghost.y - r - 8); }
      }
    }
    x.restore();
  }

  private curG!: Game;
  draw(g: Game, dt: number, ghost: Ghost | null, dragTarget: { x: number; y: number } | null = null) {
    this.curG = g;
    const x = this.x;
    this.t += dt;
    const t = this.t;
    const th = THEMES[g.map.theme];
    // the baked background is rebuilt at finer detail as you zoom in. On a big board that is slow, so it has a lower cap
    // and waits until the pinch has paused (the old image just scales meanwhile) instead of rebuilding mid-gesture.
    const cap = Math.min(2, 3000 / W);
    const bk = Math.min(cap, Math.max(Math.min(0.5, cap), Math.round(this.kBest * Math.ceil(this.zoom * 2) / 2 * 4) / 4));
    const key = g.map.idx + ':' + bk + ':' + g.map.obstacles.length;
    if (this.bgKey !== key && (!this.bg || performance.now() - this.zoomT > 400)) { this.bg = buildBackground(g.map, bk); this.bgKey = key; }

    x.setTransform(1, 0, 0, 1, 0, 0);
    // the map covers the middle; only the borders (letterbox bars and a shake margin) need painting each frame
    {
      const cw = this.cv.width, ch = this.cv.height, M = Math.ceil(14 * this.dpr);
      const bx = this.ox > 2 ? Math.ceil(this.ox) + M : M, by = this.oy > 2 ? Math.ceil(this.oy) + M : M;
      if (this.ox > 2 || this.oy > 2) {
        const lkey = key + ':' + cw + 'x' + ch + ':' + this.k;
        if (!this.lb || this.lbKey !== lkey) {
          // letterbox: the map art extended beyond its edges, dimmed, painted once
          const c = this.lb && this.lb.width === cw && this.lb.height === ch ? this.lb : document.createElement('canvas');
          c.width = cw; c.height = ch; const lx = c.getContext('2d')!;
          lx.fillStyle = shadeBg(th.ground[1]); lx.fillRect(0, 0, cw, ch);
          const cover = Math.max(cw / W, ch / H) * 1.15;
          lx.drawImage(this.bg!, (cw - W * cover) / 2, (ch - H * cover) / 2, W * cover, H * cover);
          lx.fillStyle = 'rgba(6,10,24,0.68)'; lx.fillRect(0, 0, cw, ch);
          this.lb = c; this.lbKey = lkey;
        }
        const lb = this.lb;
        x.drawImage(lb, 0, 0, bx, ch, 0, 0, bx, ch); x.drawImage(lb, cw - bx, 0, bx, ch, cw - bx, 0, bx, ch);
        x.drawImage(lb, bx, 0, cw - 2 * bx, by, bx, 0, cw - 2 * bx, by); x.drawImage(lb, bx, ch - by, cw - 2 * bx, by, bx, ch - by, cw - 2 * bx, by);
      } else {
        x.fillStyle = shadeBg(th.ground[1]);
        x.fillRect(0, 0, bx, ch); x.fillRect(cw - bx, 0, bx, ch); x.fillRect(bx, 0, cw - 2 * bx, by); x.fillRect(bx, ch - by, cw - 2 * bx, by);
      }
    }
    const sh = g.calm ? 0 : g.shake;
    const sx = sh ? (Math.random() - 0.5) * sh : 0, sy = sh ? (Math.random() - 0.5) * sh : 0;
    x.setTransform(this.k, 0, 0, this.k, this.ox + sx * this.k, this.oy + sy * this.k);
    x.save();
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.rect(-4, -4, W + 8, H + 8); x.rect(0, 0, W, H); x.fill('evenodd');
    x.beginPath(); x.rect(0, 0, W, H); x.clip();
    x.drawImage(this.bg!, 0, 0, W, H);

    this.drawWaterAnim(g, t);
    this.life.update(g, dt);
    this.life.drawTrack(x, g);
    this.drawShortcuts(g, t);
    this.drawZones(g, t);
    this.drawChevrons(g, t);
    this.drawSwitches(g, t);
    this.drawRegion(g, t);
    this.drawGadgetsUnder(g, t, !!ghost);
    this.drawEventGround(g, t);
    this.life.drawGround(x, g);
    this.dress.draw(x, g.map, t, Math.min(dt, 0.05));
    this.life.drawLight(x, g, Math.min(dt, 0.05));
    this.drawSight(g, ghost);

    // decals
    for (const d of g.decals) {
      x.globalAlpha = Math.min(1, d.life / d.max * 1.5) * 0.45;
      x.drawImage(soft(d.kind === 0 ? '#1a1008' : '#101830'), d.x - d.r, d.y - d.r, d.r * 2, d.r * 2);
    }
    x.globalAlpha = 1;

    // ice fields
    for (const f of g.fields) this.iceField(f.x, f.y, f.r, Math.min(1, f.life / 0.6, (f.max - f.life) / 0.2 + 0.2), f.seed, t);
    // webs
    for (const n of g.nets) this.web(n.x, n.y, n.ang, Math.min(1, n.life / 0.5), n.pierce);
    // spikes & mines
    for (const s of g.spikes) this.drawSpike(s, t);
    // crawler tanks
    for (const tw of g.towers) if (tw.unit && tw.e.attack === 'crawler') this.tank(tw.unit.x, tw.unit.y, tw.unit.ang, t, tw.tiers);
    // rollers
    for (const ro of g.rollers) this.roller(ro.x, ro.y, ro.r, ro.rot, Math.min(1, ro.life / 0.3));

    // a friend's ghost: faint rings where their towers stood at this round, with a tier pip per upgrade
    if (g.ghost) {
      const gb = ghostBoard(g.ghost, g.round + (g.roundActive ? 0 : 1));
      x.save(); x.lineWidth = 2; x.setLineDash([4, 5]); x.font = '700 11px Nunito, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (const o of gb) {
        x.globalAlpha = 0.55; x.strokeStyle = '#9ad8ff'; x.fillStyle = 'rgba(154,216,255,0.12)';
        x.beginPath(); x.arc(o.x, o.y, 20, 0, 6.283); x.fill(); x.stroke();
        x.globalAlpha = 0.85; x.fillStyle = '#d8f2ff'; x.fillText((TOWERS[o.id]?.name ?? o.id).slice(0, 2).toUpperCase() + (o.tier ? '+' + o.tier : ''), o.x, o.y);
      }
      x.restore();
    }
    // range of selected
    const sel = g.towers.find((tw) => tw.uid === g.selected);
    if (sel && sel.e.range < 5000) this.rangeCircle(sel.x, sel.y, sel.e.range, 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0.6)');
    if (sel && g.previewRange > 0 && g.previewRange < 5000 && Math.abs(g.previewRange - sel.e.range) > 1) this.rangeCircle(sel.x, sel.y, g.previewRange, 'rgba(255,224,102,0.10)', 'rgba(255,224,102,0.9)');
    if (sel && sel.e.range >= 5000) { x.strokeStyle = 'rgba(255,255,255,0.4)'; x.setLineDash([8, 8]); x.lineWidth = 2; x.strokeRect(4, 4, W - 8, H - 8); x.setLineDash([]); }
    if (ghost) {
      const def = TOWERS[ghost.defId];
      const r = def.base.range ?? 150;
      if (r < 5000) this.rangeCircle(ghost.x, ghost.y, r, ghost.valid ? 'rgba(255,255,255,0.12)' : 'rgba(255,40,40,0.2)', ghost.valid ? 'rgba(255,255,255,0.7)' : 'rgba(255,60,60,0.8)');
    }
    for (const tw of g.towers) if (tw.s.taunt > 0) {
      x.save(); x.strokeStyle = 'rgba(255,138,90,0.55)'; x.fillStyle = 'rgba(255,138,90,0.06)'; x.lineWidth = 1.6; x.setLineDash([6, 8]); x.lineDashOffset = t * 14;
      x.beginPath(); x.arc(tw.x, tw.y, tw.e.range, 0, 6.283); x.fill(); x.stroke(); x.restore();
    }
    // chrono fields
    for (const tw of g.towers) if (tw.s.auraSlow < 1) {
      x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.18 + Math.sin(t * 2) * 0.05;
      x.drawImage(soft('#5affff'), tw.x - tw.e.range, tw.y - tw.e.range, tw.e.range * 2, tw.e.range * 2);
      x.globalAlpha = 0.5; x.strokeStyle = '#5affff'; x.lineWidth = 1.5; x.setLineDash([3, 9]); x.lineDashOffset = -t * 20;
      x.beginPath(); x.arc(tw.x, tw.y, tw.e.range, 0, 6.28); x.stroke(); x.setLineDash([]);
      x.restore();
    }

    // moving platforms
    g.map.rails.forEach((rl, i) => {
      const [px, py] = railPos(rl, g.time);
      const occupied = g.towers.some((tw) => tw.rail === i);
      const R0 = PAD_R, R1 = PAD_R - 6;
      x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.ellipse(px + 3, py + 7, R0 + 2, R0 * 0.85, 0, 0, 6.28); x.fill();
      const gr = cg(x, 'sw:' + py + ':' + R0, () => { const q = x.createLinearGradient(0, py - R0, 0, py + R0); q.addColorStop(0, '#c8ccd8'); q.addColorStop(1, '#5a5e6a'); return q; });
      x.fillStyle = gr; x.beginPath(); x.arc(px, py, R0, 0, 6.28); x.fill();
      x.save(); x.beginPath(); x.arc(px, py, R0, 0, 6.28); x.arc(px, py, R1, 0, 6.28, true); x.clip();
      for (let k = -10; k < 10; k++) { x.fillStyle = k % 2 ? '#ffd23a' : '#222'; x.beginPath(); x.moveTo(px + k * 8, py - R0 - 2); x.lineTo(px + k * 8 + 8, py - R0 - 2); x.lineTo(px + k * 8 - 64, py + R0 + 2); x.lineTo(px + k * 8 - 72, py + R0 + 2); x.fill(); }
      x.restore();
      x.fillStyle = 'rgba(255,255,255,0.12)'; x.beginPath(); x.arc(px, py - 3, R1 - 4, Math.PI * 1.1, Math.PI * 1.9); x.lineTo(px, py - 3); x.fill();
      if (!occupied && ghost) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5 + Math.sin(t * 6) * 0.3; x.strokeStyle = '#5aff8a'; x.lineWidth = 3; x.beginPath(); x.arc(px, py, R0 + 4, 0, 6.28); x.stroke(); x.restore(); }
    });
    // towers
    const towers = [...g.towers].sort((a, b) => a.y - b.y);
    for (const tw of towers) this.drawTower(tw, t, tw.uid === g.selected || (!!g.reloc && (tw.uid === g.reloc.picked || tw.uid === g.reloc.crane)));
    if (g.reloc) {
      const x2 = this.x;
      for (const tw of g.towers) {
        if (tw.uid === g.reloc.crane) continue;
        x2.save(); x2.strokeStyle = tw.uid === g.reloc.picked ? '#ffe9b0' : 'rgba(255,210,122,0.55)'; x2.lineWidth = 2; x2.setLineDash([5, 6]); x2.lineDashOffset = -t * 18;
        x2.beginPath(); x2.arc(tw.x, tw.y, tw.s.size + 7, 0, 6.283); x2.stroke(); x2.restore();
      }
    }
    // searchlights
    for (const tw of g.towers) if (tw.e.attack === 'searchlight') this.searchlight(tw.x, tw.y, tw.angle, tw.e.range);

    // balloons (shadows, small balloons, then blimps)
    for (const b of g.balloons) {
      if (b.def.blimp || b.under || b.dig || b.x < -40 || b.x > W + 40 || b.y < -40 || b.y > H + 40) continue;
      // balloons float well above the ground: the shadow slides away from the light, softens and shrinks as they bob upward
      const lift = Math.sin(b.bob) * 2.2, s0 = b.def.size, sw = s0 * (0.82 - lift * 0.02);
      x.globalAlpha = 0.24 - lift * 0.012;
      x.drawImage(soft('#000'), b.x + 9 + lift - sw, b.y + s0 + 17 + lift * 0.5 - sw * 0.42, sw * 2, sw * 0.84);
      x.globalAlpha = 1;
    }
    for (const b of g.balloons) {
      if (b.def.blimp || b.under || b.x < -40 || b.x > W + 40 || b.y < -40 || b.y > H + 40) continue;
      const d = b.def;
      if (b.dig) {
        x.fillStyle = 'rgba(120,90,50,0.85)'; x.beginPath(); x.ellipse(b.x, b.y + d.size * 0.5, d.size * 0.85, d.size * 0.36, 0, 0, 6.28); x.fill();
        x.fillStyle = 'rgba(70,48,26,0.9)'; x.beginPath(); x.ellipse(b.x, b.y + d.size * 0.5, d.size * 0.5, d.size * 0.2, 0, 0, 6.28); x.fill();
        x.fillStyle = 'rgba(160,130,90,0.7)'; for (let k = 0; k < 3; k++) { const ph = (t * 1.6 + k / 3 + b.uid) % 1; x.beginPath(); x.arc(b.x + (k - 1) * 7, b.y + d.size * 0.3 - ph * 12, 2.2 * (1 - ph), 0, 6.28); x.fill(); }
        continue;
      }
      const bob = Math.sin(b.bob) * 3.2;
      const spr = balloonSprite(d, b.camo, b.regen, b.fort);
      const sw = spr.width / SPR_K;
      // hit: knocked back along the shot then springs home
      const hk = b.hitT > 0 ? b.hitT / 0.24 : 0;
      const kb = Math.sin(hk * Math.PI) * d.size * 0.28;
      // spawn-in: children of a pop burst out of the parent's spot, springing up with an elastic overshoot
      const pi = b.popIn, pe = 1 - pi;
      const pEase = 1 - pi * pi * pi;
      const pSc = pi > 0 ? Math.max(0.05, 1 - Math.exp(-pe * 7) * Math.cos(pe * 13)) : 1;
      const pW = pi > 0 ? Math.sin(pe * 17) * Math.exp(-pe * 5) * 0.22 : 0;
      const pOx = pi > 0 ? Math.sin(Math.min(1, pe * 1.4) * Math.PI) * b.kx * d.size * 0.8 * pi + b.sx * (1 - pEase) : 0;
      const pOy = pi > 0 ? -Math.sin(Math.min(1, pe * 1.3) * Math.PI) * d.size * 0.5 + b.sy * (1 - pEase) : 0;
      const bxx = b.x + Math.cos(b.hitA) * kb + pOx;
      const by = b.y + bob - 4 + Math.sin(b.hitA) * kb + pOy;
      // string
      const sway = Math.sin(b.bob * 1.7 + b.uid) * 0.16 + Math.sin(b.bob * 3.1) * 0.05;
      x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 1;
      x.beginPath(); x.moveTo(bxx - sway * d.size, by + d.size + 2);
      x.quadraticCurveTo(bxx + Math.sin(b.bob * 1.3) * 7, by + d.size + 9, bxx + Math.sin(b.bob + 1) * 5, by + d.size + 16); x.stroke();
      if (d.ghostFx) x.globalAlpha = Math.max(0.15, Math.min(0.55, b.life / 2.3 * 0.55));
      else if (d.visual === 'ghost') x.globalAlpha = 0.65 + Math.sin(t * 5 + b.uid) * 0.2;
      else if (d.fake) x.globalAlpha = 0.5 + Math.sin(t * 6 + b.uid) * 0.15;
      else if (b.camo) x.globalAlpha = 0.8;
      // idle wobble: sway from the knot + gentle breathing stretch; hit: springy squash
      const breathe = Math.sin(b.bob * 2.3 + b.uid * 0.7) * 0.06;
      const jig = hk > 0 ? Math.sin((1 - hk) * Math.PI * 3) * 0.32 * hk : 0;
      const sx = (1 + breathe + jig + pW) * pSc, sy = (1 - breathe * 0.8 - jig * 0.85 - pW) * pSc;
      x.save(); x.translate(bxx, by + d.size * 0.9); x.rotate(sway + (hk > 0 ? Math.sin(hk * 9) * 0.12 * hk : 0));
      x.drawImage(spr, -(sw * sx) / 2, -d.size * 0.9 - (sw * sy) / 2 + d.size * 0.12, sw * sx, sw * sy);
      x.restore();
      x.globalAlpha = 1;
      if (g.cbSafe && !d.blimp) { x.save(); x.font = `bold ${Math.max(10, d.size * 0.85)}px 'Lilita One', sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.75)'; x.fillStyle = '#fff'; const ch = d.name.charAt(0).toUpperCase(); x.strokeText(ch, bxx, by + d.size * 0.1); x.fillText(ch, bxx, by + d.size * 0.1); x.restore(); }
      if (pi > 0) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, pi * pi * 1.2); x.drawImage(glow('#ffffff'), bxx - d.size * 1.4, by - d.size * 1.4, d.size * 2.8, d.size * 2.8); x.restore(); }
      if (b.hitT > 0) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.7 * hk; x.drawImage(glow('#ffffff'), bxx - d.size * 1.2, by - d.size * 1.2, d.size * 2.4, d.size * 2.4); x.restore(); }
      if (b.shield > 0 && d.shield) this.bubble(b.x, by, d.size * 1.35, b.shield / d.shield, t);
      if (b.oilT > 0) { x.fillStyle = 'rgba(10,8,6,0.45)'; x.beginPath(); x.ellipse(b.x, by + d.size * 0.55, d.size * 0.7, d.size * 0.3, 0, 0, 6.28); x.fill(); }
      if (b.frozen > 0) this.iceOverlay(b.x, by, d.size);
      else if (b.slowT > 0 && b.slowF < 1) { x.fillStyle = 'rgba(180,255,80,0.55)'; x.beginPath(); x.ellipse(b.x, by + d.size * 0.4, d.size * 0.8, d.size * 0.5, 0, 0, 6.28); x.fill(); x.fillStyle = 'rgba(180,255,80,0.7)'; x.beginPath(); x.arc(b.x - d.size * 0.4, by + d.size * 0.95, 2.5, 0, 6.28); x.fill(); }
      if (b.gold) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.55 + Math.sin(t * 6 + b.uid) * 0.2; x.drawImage(glow('#ffd23a'), b.x - d.size * 1.2, by - d.size * 1.2, d.size * 2.4, d.size * 2.4); x.restore(); x.fillStyle = '#fff7b0'; x.beginPath(); x.arc(b.x + Math.cos(t * 3 + b.uid) * d.size * 0.6, by + Math.sin(t * 3 + b.uid) * d.size * 0.6, 1.8, 0, 6.28); x.fill(); }
      if (b.webT > 0) { x.strokeStyle = 'rgba(240,255,200,0.85)'; x.lineWidth = 1; for (let k = 0; k < 4; k++) { const a = k * 0.8 + 0.3; x.beginPath(); x.moveTo(b.x + Math.cos(a) * d.size * 1.2, by + Math.sin(a) * d.size * 1.2); x.lineTo(b.x - Math.cos(a) * d.size * 1.2, by - Math.sin(a) * d.size * 1.2); x.stroke(); } }
      if (b.exposedT > 0) { x.strokeStyle = 'rgba(255,230,107,0.8)'; x.lineWidth = 1.5; x.setLineDash([3, 3]); x.beginPath(); x.arc(b.x, by, d.size + 4, 0, 6.28); x.stroke(); x.setLineDash([]); }
      if (b.stunT > 0 && b.frozen <= 0 && b.webT <= 0) this.stars(b.x, by - d.size - 6, t);
      if ((d.hp > 1) && b.hp < b.maxHp) this.hpBar(b.x, by - d.size - 8, d.size * 1.6, b.hp / b.maxHp, '#ff5a5a');
      if (b.tr) this.traitBadges(b, by - d.size - (d.hp > 1 && b.hp < b.maxHp ? 18 : 10), t);
      if (d.seek) {
        const sc = SEEK_COL[d.seek] ?? '#fff', pulse = 0.5 + 0.5 * Math.sin(t * 7 + b.uid);
        x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.25 + pulse * 0.4; x.drawImage(glow(sc), b.x - d.size * 1.8, by - d.size * 1.8, d.size * 3.6, d.size * 3.6); x.restore();
        x.strokeStyle = sc; x.lineWidth = 2; x.globalAlpha = 0.35 + pulse * 0.5; x.beginPath(); x.arc(b.x, by, d.size + 4 + pulse * 5, 0, 6.28); x.stroke(); x.globalAlpha = 1;
        let tn: typeof g.towers[number] | null = null, td = 300;
        for (const tw of g.towers) { if (tw.def.cat !== d.seek) continue; const dd = Math.hypot(tw.x - b.x, tw.y - b.y); if (dd < td) { td = dd; tn = tw; } }
        if (tn) { x.save(); x.strokeStyle = sc; x.globalAlpha = 0.5; x.lineWidth = 1.5; x.setLineDash([3, 6]); x.lineDashOffset = -t * 40; x.beginPath(); x.moveTo(b.x, by); x.lineTo(tn.x, tn.y); x.stroke(); x.restore(); }
      }
      if (d.chain || d.domino) {
        const on = Math.sin(t * 22 + b.uid * 1.7) > 0, tc = d.domino ? '#ff5a5a' : (BALLOONS_BY_ID[d.chain![0]]?.color ?? d.color);
        x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = on ? 0.85 : 0.25; x.drawImage(glow(on ? '#ffffff' : tc), b.x - d.size * 1.7, by - d.size * 1.7, d.size * 3.4, d.size * 3.4); x.restore();
        x.strokeStyle = tc; x.lineWidth = 1.6; x.globalAlpha = 0.8; x.setLineDash([2, 3]); x.beginPath(); x.arc(b.x, by, d.size + 6, 0, 6.28); x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
      }
      if (b.markT > 0) { x.save(); x.strokeStyle = 'rgba(255,106,154,0.9)'; x.lineWidth = 2; x.setLineDash([4, 3]); x.lineDashOffset = -t * 20; x.beginPath(); x.arc(b.x, by, d.size + 6, 0, 6.28); x.stroke(); x.restore(); }
      if (b.para > 0) { x.fillStyle = '#7aff4a'; x.strokeStyle = '#1d4a0c'; x.lineWidth = 1; for (let k = 0; k < b.para; k++) { const a = -0.6 + k * 1.2; x.beginPath(); x.arc(b.x + Math.cos(a + 1.2) * d.size * 0.85, by + Math.sin(a + 1.2) * d.size * 0.85, 3.4, 0, 6.28); x.fill(); x.stroke(); } }
      if (d.mimic && b.mimicType) { x.strokeStyle = 'rgba(216,184,255,0.9)'; x.lineWidth = 2.5; x.beginPath(); x.arc(b.x, by, d.size + 5, t * 3, t * 3 + 4.2); x.stroke(); }
      if (d.fake && b.revealed) { x.strokeStyle = 'rgba(255,90,90,0.95)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(b.x - d.size * 0.7, by - d.size * 0.7); x.lineTo(b.x + d.size * 0.7, by + d.size * 0.7); x.moveTo(b.x + d.size * 0.7, by - d.size * 0.7); x.lineTo(b.x - d.size * 0.7, by + d.size * 0.7); x.stroke(); }
      if (b.formShield) { x.strokeStyle = 'rgba(122,232,255,0.85)'; x.lineWidth = 2; x.beginPath(); x.arc(b.x, by, d.size + 5, 0, 6.28); x.stroke(); }
      if (b.mirrorUp) { x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 2; x.beginPath(); x.arc(b.x, by, d.size + 4, 0.3 + t * 2, 2.2 + t * 2); x.stroke(); }
      if (b.shyState === 1) { x.fillStyle = 'rgba(190,140,255,0.35)'; x.beginPath(); x.ellipse(b.x, by + d.size * 0.4, d.size * 0.9, d.size * 0.6, 0, 0, 6.28); x.fill(); }
    }
    // formation links
    x.strokeStyle = 'rgba(122,232,255,0.5)'; x.lineWidth = 1.5;
    for (const b of g.balloons) if ((b.tr & 8) && b.formN > 0) for (const o of g.balloons) if (o.uid > b.uid && (o.tr & 8) && Math.hypot(o.x - b.x, o.y - b.y) < 42) { x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(o.x, o.y); x.stroke(); }
    // magnetic-pair cords
    x.save(); x.strokeStyle = 'rgba(255,106,208,0.75)'; x.lineWidth = 2; x.setLineDash([5, 4]); x.lineDashOffset = -t * 30;
    for (const b of g.balloons) if (b.link && b.uid < b.link) { const o = g.balloons.find((q) => q.uid === b.link); if (o && !o.dead) { x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(o.x, o.y); x.stroke(); } }
    x.restore();
    // cloud-net patches
    for (const c of g.clouds) {
      const k = Math.max(0, Math.min(1, c.life / 0.5, (c.max - c.life) / 0.25 + 0.2));
      x.save(); x.globalAlpha = 0.5 * k;
      for (let i = 0; i < 7; i++) { const a = c.seed + i * 0.9 + t * 0.15 * (i % 2 ? 1 : -1), rr = c.r * (0.25 + (i % 3) * 0.2); x.fillStyle = i % 2 ? '#e8f2ff' : '#ffffff'; x.beginPath(); x.arc(c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr * 0.8, c.r * 0.38, 0, 6.28); x.fill(); }
      x.restore();
    }
    // shield pylon bubbles on ready towers
    for (const p of g.towers) {
      if (p.s.pylon <= 0 || p.stunT > 0) continue;
      for (const tw of g.towers) if (tw !== p && tw.pylCd <= 0 && Math.hypot(tw.x - p.x, tw.y - p.y) < p.e.range) { x.save(); x.strokeStyle = 'rgba(122,208,255,0.55)'; x.lineWidth = 1.6; x.beginPath(); x.arc(tw.x, tw.y, tw.s.size + 7 + Math.sin(t * 3 + tw.uid) * 1.2, 0, 6.28); x.stroke(); x.restore(); }
    }
    // magnet fields
    for (const m of g.magnets) {
      x.save(); x.strokeStyle = 'rgba(255,90,90,0.5)'; x.lineWidth = 2; x.setLineDash([6, 8]); x.lineDashOffset = -t * 30;
      x.beginPath(); x.arc(m.x, m.y, 85 + Math.sin(t * 4) * 4, 0, 6.28); x.stroke(); x.restore();
    }
    // storm auras
    for (const sb of g.storms) {
      const r = (sb.def.storm ?? 230) * 0.8;
      x.save(); x.fillStyle = 'rgba(70,90,150,0.12)'; x.beginPath(); x.arc(sb.x, sb.y, r, 0, 6.28); x.fill();
      x.strokeStyle = 'rgba(150,180,255,0.35)'; x.lineWidth = 2; x.setLineDash([10, 10]); x.lineDashOffset = t * 20; x.stroke(); x.restore();
    }
    // disabled / stormed towers
    for (const tw of g.towers) {
      const rr = tw.s.size + 10;
      if (tw.stunT > 0) {
        if (!tw.haunted) this.drawDisabled(tw, rr, t);
        else { x.save(); x.strokeStyle = '#aef6ff'; x.lineWidth = 2.5; x.globalAlpha = 0.6 + Math.sin(t * 20) * 0.3; x.beginPath(); x.arc(tw.x, tw.y, rr, 0, 6.28); x.stroke(); x.fillStyle = 'rgba(20,30,50,0.35)'; x.fill(); x.restore(); }
      } else if (tw.stormed) {
        x.save(); x.strokeStyle = 'rgba(150,180,255,0.7)'; x.lineWidth = 2; x.beginPath(); x.arc(tw.x, tw.y, rr, t * 3, t * 3 + 2); x.stroke(); x.restore();
      }
    }
    for (const b of g.balloons) {
      if (!b.def.blimp || b.under) continue;
      const d = b.def;
      const hkb = b.hitT > 0 ? b.hitT / 0.16 : 0;
      const bob = Math.sin(b.bob * 0.6) * 4 + Math.sin(hkb * 20) * 2.5 * hkb;
      if (d.visual === 'blimp' && d.id === 'phantom') x.globalAlpha = 0.75 + Math.sin(t * 4) * 0.15;
      drawBlimp(x, d, b.x, b.y + bob, b.ang, b.hp / b.maxHp, t + b.uid, b.camo && d.id !== 'phantom', b.fort);
      x.globalAlpha = 1;
      if (b.hitT > 0) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.28 * hkb; x.drawImage(glow('#ffffff'), b.x - d.size * 1.3, b.y - d.size, d.size * 2.6, d.size * 2); x.restore(); }
      if (b.frozen > 0 || b.slowT > 0) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.35; x.drawImage(glow(b.frozen > 0 ? '#9fe8ff' : '#c8ff5a'), b.x - d.size * 1.4, b.y - d.size, d.size * 2.8, d.size * 2); x.restore(); }
      if (b.mirrorUp && d.id === 'behemoth') { x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 3; x.beginPath(); x.ellipse(b.x, b.y, d.size * 1.4, d.size * 0.8, b.ang, 0, 6.28); x.stroke(); }
      if (d.id === 'behemoth' && b.phase > 0) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.25 + 0.1 * b.phase + Math.sin(t * 6) * 0.08; x.drawImage(glow(['#d05aff', '#ff6a3a', '#7a9aff', '#ffffff'][b.phase]), b.x - d.size * 1.6, b.y - d.size * 1.2, d.size * 3.2, d.size * 2.4); x.restore(); }
      const bossCol = d.id === 'behemoth' ? '#d05aff' : d.mini ? (d.warden ? '#2affc8' : d.hoard ? '#ffd23a' : d.storm ? '#8aa8ff' : '#ffe14a') : '#ff4a4a';
      this.hpBar(b.x, b.y - d.size * 0.85 - 10, d.size * 1.8, b.hp / b.maxHp, bossCol);
      if (b.tr) this.traitBadges(b, b.y - d.size * 0.85 - 20, t);
    }

    this.drawGadgetsOver(g, t);
    if (g.selBalloon >= 0) {
      const sb = g.balloons.find((q) => q.uid === g.selBalloon && !q.dead);
      if (sb) {
        const rr = sb.def.size * (sb.def.blimp ? 1.5 : 1.25) + 8 + Math.sin(t * 6) * 1.5;
        x.save(); x.translate(sb.x, sb.y); x.strokeStyle = '#ffe066'; x.lineWidth = 3; x.setLineDash([7, 6]); x.lineDashOffset = -t * 30;
        x.beginPath(); x.arc(0, 0, rr, 0, 6.28); x.stroke(); x.setLineDash([]); x.globalAlpha = 0.18; x.fillStyle = '#ffe066'; x.fill(); x.restore();
      }
    }

    // tesla-net fence glow
    for (const a of g.towers) {
      if (a.s.attack !== 'net') continue;
      for (const o of g.towers) {
        if (o === a || o.s.attack !== 'net' || o.uid < a.uid) continue;
        const dx = o.x - a.x, dy = o.y - a.y, L2 = dx * dx + dy * dy;
        if (L2 > (a.e.range + o.e.range) ** 2 * 0.55) continue;
        x.save(); x.strokeStyle = 'rgba(122,255,255,0.35)'; x.lineWidth = 2; x.setLineDash([4, 6]); x.lineDashOffset = -t * 40;
        x.beginPath(); x.moveTo(a.x, a.y - 8); x.lineTo(o.x, o.y - 8); x.stroke(); x.restore();
      }
    }
    // gravity well / slick zones
    for (const a of g.towers) {
      if (a.stunT > 0) continue;
      if (a.s.attack === 'well') {
        x.save(); x.fillStyle = 'rgba(100,50,190,0.10)'; x.beginPath(); x.arc(a.x, a.y, a.e.range, 0, 6.28); x.fill();
        x.strokeStyle = 'rgba(176,122,255,0.4)'; x.lineWidth = 2; x.setLineDash([8, 8]); x.lineDashOffset = t * 24; x.stroke(); x.restore();
      } else if (a.s.attack === 'slick') {
        x.save(); x.fillStyle = 'rgba(15,12,10,0.28)'; x.beginPath(); x.arc(a.x, a.y, a.e.range, 0, 6.28); x.fill(); x.strokeStyle = 'rgba(255,138,42,0.35)'; x.lineWidth = 1.5; x.stroke(); x.restore();
      }
    }

    // harpoon tethers
    for (const th of g.tethers) {
      const tw = th.tw, b = th.b;
      const mx = (tw.x + b.x) / 2, my = (tw.y + b.y) / 2 + 10 * (1 - th.t / th.dur);
      x.strokeStyle = '#3a2a1a'; x.lineWidth = 3; x.beginPath(); x.moveTo(tw.x, tw.y); x.quadraticCurveTo(mx, my, b.x, b.y); x.stroke();
      x.strokeStyle = '#d8c090'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(tw.x, tw.y); x.quadraticCurveTo(mx, my, b.x, b.y); x.stroke();
      this.drawProj('harpoon', b.x - Math.cos(Math.atan2(b.y - tw.y, b.x - tw.x)) * 8, b.y - Math.sin(Math.atan2(b.y - tw.y, b.x - tw.x)) * 8, Math.atan2(b.y - tw.y, b.x - tw.x), 9, 1, t);
    }
    // lock-on beams
    x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    for (const tw of g.towers) {
      if (tw.e.attack !== 'lockbeam') continue;
      const cols = ['#ff3a6a', '#ffb02e', '#ffe24a', '#5aff6a', '#3ab0ff', '#b04aff'];
      tw.locks.forEach((l, i) => {
        const b = g.balloons.find((q) => q.uid === l.uid);
        if (!b) return;
        const w = 3 + Math.min(10, l.ramp * 0.6) + Math.sin(t * 40 + i) * 1;
        const col = tw.locks.length >= 4 ? cols[i % 6] : tw.def.look.glow;
        const sx = tw.x + Math.cos(tw.angle) * 14, sy = tw.y + Math.sin(tw.angle) * 14;
        x.strokeStyle = withAlpha(col, 0.3); x.lineWidth = w * 2.8; line(x, sx, sy, b.x, b.y);
        x.strokeStyle = col; x.lineWidth = w; line(x, sx, sy, b.x, b.y);
        x.strokeStyle = '#fff'; x.lineWidth = w * 0.35; line(x, sx, sy, b.x, b.y);
        x.drawImage(glow(col), b.x - w * 3, b.y - w * 3, w * 6, w * 6);
        if (Math.random() < 0.5) g.part(b.x, b.y, (Math.random() - 0.5) * 200, (Math.random() - 0.5) * 200, 0.2, 2, 0, col, 3, 0, 3, true);
      });
    }
    x.restore();
    // lobbed shells
    for (const l of g.lobs) {
      const k = l.t / l.dur;
      const px = l.x0 + (l.x1 - l.x0) * k, py = l.y0 + (l.y1 - l.y0) * k;
      const h = Math.sin(k * Math.PI) * 160;
      x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.ellipse(px, py, 7 - h * 0.02, 3.5, 0, 0, 6.28); x.fill();
      x.strokeStyle = withAlpha('#ff4a4a', 0.4 * k); x.lineWidth = 2; x.beginPath(); x.arc(l.x1, l.y1, l.tw.e.splash * (1.2 - k * 0.5), 0, 6.28); x.stroke();
      const s = 6 + h * 0.03;
      if (l.kind === 'snow') { x.save(); x.globalCompositeOperation = 'lighter'; x.drawImage(glow('#9fe8ff'), px - s * 2.5, py - h - s * 2.5, s * 5, s * 5); x.restore(); x.fillStyle = '#f0fcff'; x.beginPath(); x.arc(px, py - h, s, 0, 6.28); x.fill(); continue; }
      x.fillStyle = '#3a3a2a'; x.beginPath(); x.arc(px, py - h, s, 0, 6.28); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.4)'; x.beginPath(); x.arc(px - s * 0.3, py - h - s * 0.3, s * 0.35, 0, 6.28); x.fill();
    }
    // pending strikes: reticles
    for (const s of g.strikes) {
      if (s.t >= s.delay) continue;
      const k = s.t / s.delay;
      x.save(); x.translate(s.x, s.y); x.rotate(t * 3);
      x.strokeStyle = s.big > 1 ? '#ff6a2a' : '#fff07a'; x.lineWidth = 2; x.globalAlpha = 0.5 + k * 0.5;
      const r = 40 * (1.5 - k);
      x.beginPath(); x.arc(0, 0, r, 0, 6.28); x.stroke();
      for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(r - 8, 0); x.lineTo(r + 8, 0); x.stroke(); }
      x.restore();
      x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = k * 0.6;
      x.fillStyle = s.big > 1 ? '#ff8a2a' : '#fff07a'; x.fillRect(s.x - 2 - k * 4, -20, 4 + k * 8, s.y + 20); x.restore();
      if (s.big > 1) {
        // meteor falling
        const my = -80 + (s.y + 80) * k, mx = s.x - 200 * (1 - k);
        x.save(); x.globalCompositeOperation = 'lighter';
        x.drawImage(glow('#ff8a2a'), mx - 40, my - 40, 80, 80);
        x.drawImage(glow('#fff4a0'), mx - 16, my - 16, 32, 32);
        x.restore();
        g.part(mx, my, 0, 0, 0.4, 14, 4, '#ff6a1a', 4, 0, 0, true);
      }
    }

    // ── field units (summons + engineering) ──
    for (const f of g.ops) this.drawOp(x, f, t, g);
    if (g.obj) this.drawObjective(x, g, t);
    // ── strike zones + aim ──
    for (const z of g.zones) this.drawZone(x, z, t, g);
    if (g.aim) this.drawAim(x, g, t);

    // projectiles
    for (const p of g.projs) {
      if (p.skips !== undefined && p.max) {
        const k = 1 - Math.max(0, p.life) / p.max, hgt = Math.sin(k * Math.PI) * (p.max > 0.3 ? 30 : 18);
        x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.ellipse(p.x, p.y + 4, 7, 3.5, 0, 0, 6.28); x.fill();
        this.drawProj(p.kind, p.x, p.y - hgt, p.rot, p.size, p.life, t);
      } else {
        // a soft ground shadow just below-right of the shot sells that it flies above the ground
        const sr = Math.max(2.2, Math.min(7, (p.size || 6) * 0.42));
        x.fillStyle = 'rgba(0,0,0,0.2)'; x.beginPath(); x.ellipse(p.x + 2.5, p.y + 6, sr, sr * 0.5, 0, 0, 6.28); x.fill();
        this.drawProj(p.kind, p.x, p.y, p.rot, p.size, p.life, t);
      }
    }
    // orbit blades & drones
    for (const tw of g.towers) {
      const s = tw.e;
      if (s.orbit > 0) {
        const primary = s.attack === 'orbit';
        const R = primary ? s.range * 0.8 : 46;
        if (primary) { x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = 6; x.beginPath(); x.arc(tw.x, tw.y, R, 0, 6.28); x.stroke(); }
        for (let i = 0; i < s.orbit; i++) {
          const a = tw.orbitA + (i / s.orbit) * Math.PI * 2;
          const bx = tw.x + Math.cos(a) * R, by = tw.y + Math.sin(a) * R;
          if (tw.def.id !== 'flame') { const br = primary ? 12 + tw.tiers[0] * 1.2 : 6; x.fillStyle = 'rgba(0,0,0,0.2)'; x.beginPath(); x.ellipse(bx + 4, by + (primary ? 11 : 9), br, br * 0.45, 0, 0, 6.28); x.fill(); }
          if (primary) {
            x.strokeStyle = '#666'; x.lineWidth = 3; x.beginPath(); x.moveTo(tw.x, tw.y); x.lineTo(bx, by); x.stroke();
            this.sawBlade(bx, by, 13 + tw.tiers[0] * 1.5, t * 25, tw.tiers[0] >= 3 ? '#bff4ff' : '#d0d0d0', s.burnDps > 0);
          } else if (tw.def.id === 'flame') {
            x.save(); x.globalCompositeOperation = 'lighter';
            x.drawImage(glow('#ff8a2a'), bx - 24, by - 24, 48, 48); x.drawImage(glow('#fff4a0'), bx - 9, by - 9, 18, 18); x.restore();
            if (Math.random() < 0.5) g.part(bx, by, 0, -20, 0.4, 8, 2, '#ff6a1a', 4, -30, 1, true);
          } else this.drawProj('glaive', bx, by, t * 20, 8, 1, t);
        }
      }
      if (s.drones > 0) for (let i = 0; i < Math.min(s.drones, tw.drones.length); i++) this.drone(tw.drones[i].x, tw.drones[i].y, tw.drones[i].a, t + i, tw.tiers[1]);
      if (s.attack === 'hawk') for (let i = 0; i < Math.min(s.count, tw.drones.length); i++) this.hawk(tw.drones[i].x, tw.drones[i].y, tw.drones[i].a, t * (tw.drones[i].st === 1 ? 0.3 : 1) + i, tw.drones[i].st ?? 0, s.burnDps > 0);
    }

    // vortices
    for (const v of g.vortices) {
      const k = v.life / v.max;
      x.save(); x.translate(v.x, v.y);
      x.globalCompositeOperation = 'lighter';
      x.globalAlpha = k;
      x.drawImage(glow('#a040ff'), -v.r * 1.3, -v.r * 1.3, v.r * 2.6, v.r * 2.6);
      x.rotate(-t * 8);
      for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.strokeStyle = i % 2 ? '#ff7ae8' : '#c03cff'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, v.r * (0.3 + (1 - k) * 0.5), 0, 2); x.stroke(); }
      x.globalCompositeOperation = 'source-over';
      x.fillStyle = `rgba(0,0,0,${0.8 * k})`; x.beginPath(); x.arc(0, 0, v.r * 0.22 * k + 3, 0, 6.28); x.fill();
      x.restore();
    }

    // beams
    x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    for (const b of g.beams) {
      const k = b.life / b.max;
      const w = b.w * (b.kind === 'rail' ? (0.3 + k) : k);
      x.globalAlpha = Math.min(1, k * 1.5);
      x.strokeStyle = withAlpha(b.color, 0.35); x.lineWidth = w * 2.6; line(x, b.x1, b.y1, b.x2, b.y2);
      x.strokeStyle = b.color; x.lineWidth = w; line(x, b.x1, b.y1, b.x2, b.y2);
      x.strokeStyle = '#ffffff'; x.lineWidth = w * 0.35; line(x, b.x1, b.y1, b.x2, b.y2);
      if (b.kind !== 'tracer') { x.drawImage(glow(b.color), b.x1 - w * 2, b.y1 - w * 2, w * 4, w * 4); }
      if (b.kind === 'orbital') { x.drawImage(glow(b.color), b.x2 - w * 4, b.y2 - w * 4, w * 8, w * 8); }
    }
    // lightning
    for (const b of g.bolts) {
      const k = b.life / b.max;
      x.globalAlpha = k;
      for (const [w, c] of [[b.w * 3, withAlpha(b.color, 0.3)], [b.w, b.color], [b.w * 0.4, '#ffffff']] as [number, string][]) {
        x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(b.pts[0], b.pts[1]);
        for (let i = 2; i < b.pts.length; i += 2) x.lineTo(b.pts[i] + (Math.random() - 0.5) * 2, b.pts[i + 1] + (Math.random() - 0.5) * 2);
        x.stroke();
      }
    }
    x.restore();

    // particles
    this.drawParticles(g);

    // rings
    for (const r of g.rings) {
      const k = 1 - r.life / r.max;
      const rad = r.r0 + (r.r1 - r.r0) * easeOut(k);
      x.save(); if (r.add) x.globalCompositeOperation = 'lighter';
      x.globalAlpha = 1 - k; x.strokeStyle = r.color; x.lineWidth = r.w * (1 - k * 0.6);
      x.beginPath(); x.arc(r.x, r.y, rad, 0, 6.28); x.stroke(); x.restore();
    }

    // snap points around the finger while dragging
    if (ghost && dragTarget) {
      const def0 = TOWERS[ghost.defId];
      const cx = Math.round((dragTarget.x - 15) / 30), cy = Math.round((dragTarget.y - 15) / 30);
      for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) {
        const px = (cx + dx) * 30 + 15, py = (cy + dy) * 30 + 15;
        const d = Math.hypot(px - dragTarget.x, py - dragTarget.y);
        if (d > 95 || !g.canPlace(def0, px, py)) continue;
        x.globalAlpha = 0.65 * (1 - d / 95);
        x.fillStyle = '#ffffff'; x.beginPath(); x.arc(px, py, 2.6, 0, 6.28); x.fill();
      }
      x.globalAlpha = 1;
    }
    // ghost tower
    if (ghost) {
      if (ghost.snapped && ghost.valid) {
        const s0 = (TOWERS[ghost.defId].base.size ?? 22) + 8;
        x.save(); x.translate(ghost.x, ghost.y); x.strokeStyle = '#5aff8a'; x.lineWidth = 3;
        for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(s0, s0 - 9); x.lineTo(s0, s0); x.lineTo(s0 - 9, s0); x.stroke(); }
        x.restore();
      }
      const def = TOWERS[ghost.defId];
      x.save(); x.globalAlpha = ghost.valid ? 0.85 : 0.5; x.translate(ghost.x, ghost.y);
      drawTowerBase(x, def, def.base.size ?? 22, t, [0, 0, 0]);
      x.rotate(NO_ROTATE.has(def.look.head) ? 0 : -Math.PI / 2);
      drawTowerHead(x, def, def.base.size ?? 22, t, 0, [0, 0, 0], def.base.count ?? 1, 0);
      x.restore();
      if (!ghost.valid) { x.strokeStyle = '#ff3a3a'; x.lineWidth = 3; x.beginPath(); x.moveTo(ghost.x - 10, ghost.y - 10); x.lineTo(ghost.x + 10, ghost.y + 10); x.moveTo(ghost.x + 10, ghost.y - 10); x.lineTo(ghost.x - 10, ghost.y + 10); x.stroke(); }
    }

    // hint marker
    if (g.hintMark) {
      const hm = g.hintMark, pulse = (t * 1.4) % 1;
      x.save(); x.lineWidth = 4; x.strokeStyle = '#ffe066'; x.fillStyle = 'rgba(255,224,102,0.12)';
      x.beginPath(); x.arc(hm.x, hm.y, 30 + pulse * 18, 0, 6.28); x.globalAlpha = 1 - pulse; x.stroke();
      x.globalAlpha = 1; x.beginPath(); x.arc(hm.x, hm.y, 32, 0, 6.28); x.fill(); x.setLineDash([8, 6]); x.lineDashOffset = -t * 30; x.stroke(); x.setLineDash([]);
      const by = hm.y - 58 + Math.sin(t * 5) * 4;
      x.font = '800 13px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      const wlab = x.measureText(hm.label).width + 20;
      x.fillStyle = '#ffe066'; x.beginPath(); x.roundRect(hm.x - wlab / 2, by - 12, wlab, 24, 12); x.fill();
      x.beginPath(); x.moveTo(hm.x - 7, by + 11); x.lineTo(hm.x + 7, by + 11); x.lineTo(hm.x, by + 20); x.fill();
      x.fillStyle = '#3a2400'; x.fillText(hm.label, hm.x, by + 1);
      x.restore();
    }

    // floating text
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const tx of g.texts) {
      const k = tx.life / tx.max;
      x.globalAlpha = Math.min(1, k * 2);
      const ts = textSprite(x, tx.text, tx.size, tx.color, Math.max(1, Math.round(this.k * 4) / 4));
      x.drawImage(ts.c, tx.x - ts.ox, tx.y - ts.oy, ts.c.width / ts.S, ts.c.height / ts.S);
    }
    x.globalAlpha = 1;

    this.life.drawAir(x, g);
    this.ambient(g, dt);

    // global overlays
    if (g.timeStopT > 0) { x.fillStyle = `rgba(90,255,255,${Math.min(0.18, g.timeStopT * 0.1)})`; x.fillRect(0, 0, W, H); }
    if (g.blizzardT > 0) { x.fillStyle = `rgba(220,245,255,${Math.min(0.28, g.blizzardT * 0.12)})`; x.fillRect(0, 0, W, H); }
    this.drawWeather(g, dt);
    this.drawEvents(g, dt);
    this.drawPolish(g, dt, t);
    x.restore();
  }


  private evA: Record<string, number> = {};
  /** Ground-level event art: flooded track, meteor reticles and craters. */
  private drawEventGround(g: Game, t: number) {
    const x = this.x;
    if (g.evFlood) {
      const P = g.map.paths[0], a = Math.floor(g.evFlood.a / 2), b = Math.floor(g.evFlood.b / 2);
      x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
      this.strokePts(P.pts, a, b); x.strokeStyle = 'rgba(40,120,230,0.55)'; x.lineWidth = PATH_W + 12; x.stroke();
      this.strokePts(P.pts, a, b); x.strokeStyle = 'rgba(150,215,255,0.5)'; x.lineWidth = PATH_W - 14; x.setLineDash([6, 12]); x.lineDashOffset = -t * 28; x.stroke(); x.setLineDash([]);
      x.restore();
    }
    for (const c of g.craters) {
      x.save(); x.fillStyle = '#140c08'; x.beginPath(); x.arc(c.x, c.y, c.r, 0, 6.28); x.fill();
      x.strokeStyle = '#6a4a30'; x.lineWidth = 4; x.stroke();
      x.fillStyle = 'rgba(255,120,40,0.35)'; x.beginPath(); x.arc(c.x, c.y, c.r * 0.55, 0, 6.28); x.fill();
      x.restore();
    }
    for (const m of g.meteors) {
      const k = Math.min(1, m.t / m.delay);
      x.save();
      x.strokeStyle = `rgba(255,70,50,${0.4 + 0.4 * Math.sin(t * 14)})`; x.lineWidth = 3; x.setLineDash([6, 5]);
      x.beginPath(); x.arc(m.x, m.y, 58, 0, 6.28); x.stroke(); x.setLineDash([]);
      x.beginPath(); x.arc(m.x, m.y, 58 * (1 - k), 0, 6.28); x.stroke();
      const fy = m.y - (1 - k) * (1 - k) * 520, fx = m.x - (1 - k) * (1 - k) * 160;
      x.globalCompositeOperation = 'lighter';
      x.drawImage(glow('#ff8a3a'), fx - 38, fy - 38, 76, 76);
      x.strokeStyle = 'rgba(255,160,70,0.8)'; x.lineWidth = 5; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx - 70, fy - 220 * 0.4); x.stroke();
      x.restore();
    }
  }

  /** Full-screen atmosphere for the active world events. */
  /** Round-dynamics art: storm cell, golden balloon, parachute drops, rescue balloon, glitch warning, boss lane warning, hero power ring. */
  private drawMoments(g: Game, x: CanvasRenderingContext2D, t: number) {
    if (!g.momentsOn) return;
    const st = g.storm;
    if (st) {
      const fade = Math.min(1, st.life / 2, (st.max - st.life) / 2 + 0.2), col = st.good ? '#6ad8ff' : '#b07aff';
      x.save(); x.translate(st.x, st.y);
      x.globalAlpha = 0.28 * fade; x.fillStyle = col; x.beginPath(); x.arc(0, 0, st.r, 0, 6.283); x.fill();
      x.globalAlpha = 0.7 * fade; x.strokeStyle = col; x.lineWidth = 3; x.setLineDash([10, 8]); x.lineDashOffset = -t * 20; x.beginPath(); x.arc(0, 0, st.r, 0, 6.283); x.stroke(); x.setLineDash([]);
      x.globalAlpha = 0.9 * fade; x.fillStyle = '#fff'; x.font = '800 13px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 3;
      const lb = st.good ? 'TAILWIND: FASTER' : 'STATIC: SLOWER'; x.strokeText(lb, 0, 0); x.fillText(lb, 0, 0);
      x.restore();
    }
    for (const m of g.moments) {
      x.save(); x.translate(m.x, m.y);
      if (m.kind === 'golden') {
        const bob = Math.sin(t * 5) * 3; x.translate(0, bob); if (m.hp === 2) { x.scale(1.4, 1.4); x.rotate(Math.sin(t * 9) * 0.08); }
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5 + Math.sin(t * 8) * 0.2; x.drawImage(glow(m.hp === 2 ? '#ff6aff' : '#ffd23a'), -56, -56, 112, 112);
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
        x.strokeStyle = '#d8c070'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, 20); x.quadraticCurveTo(6, 32, -2, 42); x.stroke();
        const gr = x.createRadialGradient(-6, -8, 2, 0, 0, 24); gr.addColorStop(0, '#fffbd0'); gr.addColorStop(0.5, '#ffd23a'); gr.addColorStop(1, '#c8901a');
        x.fillStyle = gr; x.beginPath(); x.ellipse(0, 0, 18, 22, 0, 0, 6.283); x.fill(); x.strokeStyle = 'rgba(120,70,0,.7)'; x.lineWidth = 2; x.stroke();
        x.fillStyle = '#fff'; x.font = '900 15px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', 0, 1);
        const ang = (g.moments.length ? 1 : 0) * t * 6; for (let k = 0; k < 3; k++) { const a = ang + k * 2.1; x.fillStyle = '#fff8c0'; x.globalAlpha = 0.8; x.fillRect(Math.cos(a) * 30 - 1.5, Math.sin(a) * 30 - 1.5, 3, 3); }
      } else if (m.kind === 'drop') {
        const k = Math.min(1, m.life / 1.5), sway = Math.sin(t * 2.4 + m.uid) * 0.12; x.globalAlpha = k; x.rotate(sway);
        x.fillStyle = '#ff6a5a'; x.beginPath(); x.moveTo(-26, -14); x.quadraticCurveTo(0, -52, 26, -14); x.closePath(); x.fill(); x.strokeStyle = '#7a2218'; x.lineWidth = 2; x.stroke();
        x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-9, -14); x.quadraticCurveTo(0, -48, 9, -14); x.closePath(); x.globalAlpha = k * 0.85; x.fill(); x.globalAlpha = k;
        x.strokeStyle = '#444'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-24, -13); x.lineTo(-10, 8); x.moveTo(24, -13); x.lineTo(10, 8); x.moveTo(0, -14); x.lineTo(0, 8); x.stroke();
        x.fillStyle = '#7a5226'; x.fillRect(-11, 8, 22, 18); x.strokeStyle = '#3e2810'; x.strokeRect(-11, 8, 22, 18); x.strokeStyle = '#ffd23a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-11, 8); x.lineTo(11, 26); x.moveTo(11, 8); x.lineTo(-11, 26); x.stroke();
        x.rotate(-sway); x.globalAlpha = 0.5 * k; x.strokeStyle = '#fff'; x.lineWidth = 2; x.setLineDash([4, 5]); x.beginPath(); x.arc(0, 0, 38, 0, 6.283 * (m.life / m.max)); x.stroke(); x.setLineDash([]);
      } else if (m.kind === 'rescue') {
        const bob = Math.sin(t * 4 + m.uid) * 2; x.translate(0, bob - 14);
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.45; x.drawImage(glow('#ff9ac0'), -40, -40, 80, 80); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
        x.strokeStyle = '#ddd'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, 14); x.quadraticCurveTo(5, 24, -1, 32); x.stroke();
        const gr = x.createRadialGradient(-5, -6, 2, 0, 0, 17); gr.addColorStop(0, '#fff0f6'); gr.addColorStop(0.6, '#ff8ab4'); gr.addColorStop(1, '#d04a80');
        x.fillStyle = gr; x.beginPath(); x.ellipse(0, 0, 13, 16, 0, 0, 6.283); x.fill(); x.strokeStyle = 'rgba(100,20,60,.7)'; x.lineWidth = 1.8; x.stroke();
        x.fillStyle = '#fff'; x.font = '900 13px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♥', 0, 1);
        for (let k = 0; k < 3; k++) { x.fillStyle = k < m.hp ? '#ff5a8a' : 'rgba(255,255,255,.25)'; x.beginPath(); x.arc(-8 + k * 8, -26, 3, 0, 6.283); x.fill(); }
      } else if (m.kind === 'hero') {
        const f = m.life / m.max, pulse = 1 + Math.sin(t * 10) * 0.08;
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5; x.drawImage(glow('#ffd23a'), -70, -70, 140, 140); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
        x.strokeStyle = '#ffd23a'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 40 * pulse, -Math.PI / 2, -Math.PI / 2 + 6.283 * f); x.stroke();
        x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 46 * pulse, 0, 6.283); x.stroke();
        x.fillStyle = '#fff'; x.font = '900 12px Nunito, sans-serif'; x.textAlign = 'center'; x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = 3; x.strokeText('TAP!', 0, -54); x.fillText('TAP!', 0, -54);
      }
      x.restore();
    }
    // meteor reticles
    for (const m of g.rocks) {
      const f = 1 - m.t / m.max, pulse = 0.5 + Math.sin(t * 14) * 0.5;
      x.save(); x.translate(m.x, m.y);
      x.globalAlpha = 0.18 + f * 0.25; x.fillStyle = '#ff4a2a'; x.beginPath(); x.arc(0, 0, 70, 0, 6.283); x.fill();
      x.globalAlpha = 0.9; x.strokeStyle = '#ff5a3a'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 70, -Math.PI / 2, -Math.PI / 2 + 6.283 * f); x.stroke();
      x.lineWidth = 2; x.globalAlpha = 0.6 + pulse * 0.3; x.beginPath(); x.moveTo(-14, 0); x.lineTo(14, 0); x.moveTo(0, -14); x.lineTo(0, 14); x.stroke();
      const fall = Math.max(0, m.t) / m.max; if (fall < 0.4) { x.globalAlpha = 1; x.fillStyle = '#ffb060'; x.beginPath(); x.arc(0, -fall * 420, 9, 0, 6.283); x.fill(); x.globalAlpha = 0.5; x.fillRect(-3, -fall * 420 - 40, 6, 40); }
      x.restore();
    }
    // speed lane
    if (g.flare) {
      const P = g.map.paths[0], fl = g.flare, a = Math.min(1, fl.t / 1.5);
      x.save(); x.globalAlpha = a * 0.85; x.lineCap = 'round';
      for (let k = 0; k <= 12; k++) { const d = fl.d0 + (fl.d1 - fl.d0) * k / 12; const o = new Float32Array(3); pathPos(P.pts, d, o); x.fillStyle = k % 2 ? '#7affd0' : '#c8fff0'; x.globalAlpha = a * (0.35 + 0.35 * Math.sin(t * 8 - k)); x.beginPath(); x.arc(o[0], o[1], 16, 0, 6.283); x.fill(); }
      x.restore();
    }
    // chain orbs
    if (g.chain) {
      const c = g.chain;
      c.pts.forEach((p, i) => {
        if (i < c.next) return;
        const cur = i === c.next, r = 22 + (cur ? Math.sin(t * 9) * 3 : 0);
        x.save(); x.translate(p.x, p.y); x.globalAlpha = cur ? 1 : 0.55;
        x.globalCompositeOperation = 'lighter'; x.drawImage(glow('#8fe8ff'), -50, -50, 100, 100); x.globalCompositeOperation = 'source-over';
        x.fillStyle = cur ? '#2a7aa8' : '#1c4a68'; x.strokeStyle = '#8fe8ff'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, r, 0, 6.283); x.fill(); x.stroke();
        x.fillStyle = '#fff'; x.font = '900 20px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), 0, 1);
        x.restore();
      });
    }
    // sleepy tower
    if (g.mood) { const tw = g.towers.find((q) => q.uid === g.mood!.uid); if (tw) { x.save(); x.translate(tw.x, tw.y); x.fillStyle = '#fff'; x.font = '900 13px Nunito, sans-serif'; x.textAlign = 'center'; x.strokeStyle = 'rgba(20,40,90,.9)'; x.lineWidth = 3; x.strokeText('ZZZ  TAP', 0, -tw.s.size - 24 - Math.sin(t * 3) * 3); x.fillText('ZZZ  TAP', 0, -tw.s.size - 24 - Math.sin(t * 3) * 3); x.restore(); } }
    // escort flag
    if (g.escortLine >= 0) { const o = new Float32Array(3); pathPos(g.map.paths[0].pts, g.escortAt, o); x.save(); x.translate(o[0], o[1]); x.strokeStyle = '#ff5a5a'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 10); x.lineTo(0, -30); x.stroke(); x.fillStyle = '#ff5a5a'; x.beginPath(); x.moveTo(0, -30); x.lineTo(22, -22); x.lineTo(0, -14); x.fill(); x.restore(); }
    // crowns on bounty and escort balloons
    if (g.bountyLine >= 0 || g.escortLine >= 0) for (const b of g.balloons) {
      if (b.dead) continue;
      const bounty = b.line === g.bountyLine, esc = b.line === g.escortLine; if (!bounty && !esc) continue;
      x.save(); x.translate(b.x, b.y - b.def.size - 12 + Math.sin(t * 6) * 2); x.fillStyle = bounty ? '#ffd23a' : '#9ad8ff'; x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = 2;
      if (bounty) { x.beginPath(); x.moveTo(-10, 6); x.lineTo(-10, -4); x.lineTo(-5, 0); x.lineTo(0, -8); x.lineTo(5, 0); x.lineTo(10, -4); x.lineTo(10, 6); x.closePath(); x.fill(); x.stroke(); }
      else { x.beginPath(); x.moveTo(0, -9); x.lineTo(9, -5); x.lineTo(8, 4); x.lineTo(0, 9); x.lineTo(-8, 4); x.lineTo(-9, -5); x.closePath(); x.fill(); x.stroke(); }
      x.restore();
    }
    const gl = g.glitch;
    if (gl) {
      const tw = g.towers.find((q) => q.uid === gl.uid);
      if (tw) {
        const blink = Math.sin(t * 16) > 0; x.save(); x.translate(tw.x, tw.y);
        x.strokeStyle = blink ? '#ff9a2a' : '#ffe0b0'; x.lineWidth = 3; x.setLineDash([6, 5]); x.beginPath(); x.arc(0, 0, tw.s.size + 12, 0, 6.283); x.stroke(); x.setLineDash([]);
        x.strokeStyle = '#ff9a2a'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, tw.s.size + 18, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.max(0, Math.min(1, gl.t / (4.5 * g.warnMul)))); x.stroke();
        x.fillStyle = '#fff'; x.font = '900 12px Nunito, sans-serif'; x.textAlign = 'center'; x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = 3; x.strokeText('GLITCH! TAP', 0, -tw.s.size - 26); x.fillText('GLITCH! TAP', 0, -tw.s.size - 26);
        x.restore();
      }
    }
    const bw = g.bossWarn;
    if (bw) {
      const px = Math.max(34, Math.min(W - 34, bw.x)), py = Math.max(34, Math.min(H - 34, bw.y)), pulse = 0.5 + Math.sin(t * 9) * 0.5;
      x.save(); x.translate(px, py);
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.3 + pulse * 0.3; x.drawImage(glow('#ff3a3a'), -60, -60, 120, 120); x.globalCompositeOperation = 'source-over';
      x.globalAlpha = 1; x.strokeStyle = '#ff4a4a'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 26 + pulse * 6, 0, 6.283); x.stroke();
      x.fillStyle = '#fff'; x.font = '900 22px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = 'rgba(120,0,0,.9)'; x.lineWidth = 4;
      x.strokeText(String(Math.ceil(bw.t)), 0, 1); x.fillText(String(Math.ceil(bw.t)), 0, 1);
      x.font = '800 11px Nunito, sans-serif'; x.lineWidth = 3; x.strokeText('BOSS', 0, 42); x.fillText('BOSS', 0, 42);
      x.restore();
    }
  }

  private drawEvents(g: Game, dt: number) {
    const x = this.x, t = this.t;
    const ids = ['fog', 'heat', 'rain', 'tailwind', 'eclipse', 'aurora', 'surge', 'static', 'rust', 'tremor', 'lucky', 'goldfever', 'quake', 'mutation', 'stampede', 'meteor', 'flood', 'haunting', 'sandstorm'];
    let any = false;
    for (const id of ids) {
      const on = g.evSet.has(id) ? 1 : 0, a0 = this.evA[id] ?? 0;
      const a = a0 + (on - a0) * Math.min(1, dt * 3);
      this.evA[id] = a < 0.004 && !on ? 0 : a;
      if (this.evA[id] > 0.01) any = true;
    }
    if (!any) return;
    const A = (id: string) => this.evA[id] ?? 0;
    if (A('fog') > 0.01) {
      x.fillStyle = `rgba(214,224,236,${0.26 * A('fog')})`; x.fillRect(0, 0, W, H);
      x.save(); x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 7; i++) { const fx = ((t * 14 + i * 230) % (W + 500)) - 250, fy = 90 + (i * 97) % (H - 120); x.globalAlpha = 0.28 * A('fog'); x.drawImage(glow('#e6eef8'), fx - 220, fy - 120, 440, 240); }
      x.restore();
    }
    if (A('heat') > 0.01) {
      x.fillStyle = `rgba(255,120,40,${0.12 * A('heat')})`; x.fillRect(0, 0, W, H);
      x.save(); x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) { const fx = (i * 157 + Math.sin(t + i) * 30) % W; x.globalAlpha = (0.18 + 0.08 * Math.sin(t * 2 + i)) * A('heat'); x.drawImage(glow('#ff8a3a'), fx - 90, H - 140, 180, 200); }
      x.restore();
    }
    if (A('rain') > 0.01) {
      x.fillStyle = `rgba(30,50,96,${0.2 * A('rain')})`; x.fillRect(0, 0, W, H);
      x.strokeStyle = `rgba(170,200,255,${0.5 * A('rain')})`; x.lineWidth = 1.5; x.beginPath();
      for (let i = 0; i < 110; i++) { const rx = (i * 131) % (W + 100), ry = ((t * 760 + i * 71) % (H + 60)) - 30; x.moveTo(rx, ry); x.lineTo(rx - 7, ry + 20); }
      x.stroke();
    }
    if (A('tailwind') > 0.01) {
      x.strokeStyle = `rgba(190,255,225,${0.5 * A('tailwind')})`; x.lineWidth = 2; x.beginPath();
      for (let i = 0; i < 40; i++) { const sy = (i * 53) % H, sx = ((t * 900 + i * 211) % (W + 400)) - 200; x.moveTo(sx, sy); x.lineTo(sx + 90 + (i % 4) * 25, sy + 2); }
      x.stroke();
    }
    if (A('eclipse') > 0.01) {
      x.fillStyle = `rgba(14,4,30,${0.5 * A('eclipse')})`; x.fillRect(0, 0, W, H);
      x.save(); x.globalAlpha = A('eclipse'); const mx = W / 2, my = 74;
      x.globalCompositeOperation = 'lighter'; x.drawImage(glow('#ff9a4a'), mx - 80, my - 80, 160, 160);
      x.globalCompositeOperation = 'source-over'; x.fillStyle = '#05020c'; x.beginPath(); x.arc(mx, my, 30, 0, 6.28); x.fill();
      x.strokeStyle = '#ffb060'; x.lineWidth = 3; x.beginPath(); x.arc(mx, my, 31, -0.6, 2.2); x.stroke();
      x.restore();
    }
    if (A('aurora') > 0.01) {
      x.save(); x.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        const col = ['90,255,190', '170,110,255', '90,200,255'][k];
        const gr = x.createLinearGradient(0, 0, 0, 260); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.5, `rgba(${col},${0.3 * A('aurora')})`); gr.addColorStop(1, `rgba(${col},0)`);
        x.fillStyle = gr; x.beginPath(); x.moveTo(0, 0);
        for (let px = 0; px <= W; px += 60) x.lineTo(px, 40 + k * 55 + Math.sin(t * 0.8 + px * 0.006 + k * 1.7) * 40);
        x.lineTo(W, 300 + k * 40); for (let px = W; px >= 0; px -= 60) x.lineTo(px, 160 + k * 55 + Math.sin(t * 0.7 + px * 0.005 + k) * 50);
        x.closePath(); x.fill();
      }
      x.restore();
    }
    if (A('surge') > 0.01) {
      x.save(); x.globalCompositeOperation = 'lighter';
      for (const tw of g.towers) { x.globalAlpha = (0.45 + 0.2 * Math.sin(t * 9 + tw.uid)) * A('surge'); x.drawImage(glow('#ffe14a'), tw.x - 44, tw.y - 44, 88, 88); }
      x.restore();
    }
    if (A('static') > 0.01) {
      x.fillStyle = `rgba(30,34,60,${0.16 * A('static')})`; x.fillRect(0, 0, W, H);
      if (Math.sin(t * 23) > 0.93) { x.fillStyle = `rgba(255,255,210,${0.08 * A('static')})`; x.fillRect(0, 0, W, H); }
    }
    if (A('rust') > 0.01) {
      x.fillStyle = `rgba(190,100,40,${0.09 * A('rust')})`; x.fillRect(0, 0, W, H);
      const old = [...g.towers].sort((a, b) => a.uid - b.uid).slice(0, Math.max(1, Math.ceil(g.towers.length * 0.4)));
      x.save(); for (const tw of old) { x.fillStyle = `rgba(190,90,30,${0.22 * A('rust')})`; x.beginPath(); x.arc(tw.x, tw.y, tw.s.size + 4, 0, 6.28); x.fill(); } x.restore();
    }
    if (A('tremor') > 0.01) { x.fillStyle = `rgba(120,255,176,${0.05 * A('tremor')})`; x.fillRect(0, 0, W, H); }
    for (const id of ['lucky', 'goldfever'] as const) {
      const a = A(id); if (a < 0.01) continue;
      const col = id === 'lucky' ? '120,255,150' : '255,214,60';
      const gr = x.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(1, `rgba(${col},${0.28 * a})`);
      x.fillStyle = gr; x.fillRect(0, 0, W, H);
      x.save(); x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) { const sx = (i * 113 + (id === 'lucky' ? 0 : 40)) % W, sy = ((t * 38 + i * 97) % (H + 40)) - 20; x.globalAlpha = (0.4 + 0.4 * Math.sin(t * 5 + i)) * a; x.drawImage(glow(id === 'lucky' ? '#8aff9a' : '#ffd23a'), sx - 9, sy - 9, 18, 18); }
      x.restore();
    }
    if (A('quake') > 0.01) { x.fillStyle = `rgba(110,80,50,${0.08 * A('quake')})`; x.fillRect(0, 0, W, H); }
  }

  private nightA = 0; private sandA = 0;
  private drawWeather(g: Game, dt: number) {
    const x = this.x, t = this.t;
    this.nightA += ((g.nightOn ? 1 : 0) - this.nightA) * Math.min(1, dt * 2.5);
    this.sandA += ((g.sandOn ? 1 : 0) - this.sandA) * Math.min(1, dt * 2.5);
    if (this.nightA > 0.01) {
      x.fillStyle = `rgba(6,10,44,${0.38 * this.nightA})`; x.fillRect(0, 0, W, H);
      x.save(); x.globalCompositeOperation = 'lighter';
      for (const tw of g.towers) { x.globalAlpha = 0.22 * this.nightA; x.drawImage(glow('#ffe9a0'), tw.x - 46, tw.y - 46, 92, 92); }
      for (let i = 0; i < 26; i++) { const sx = (i * 197) % W, sy = (i * 83) % (H * 0.9); x.globalAlpha = (0.25 + 0.25 * Math.sin(t * 2 + i)) * this.nightA; x.fillStyle = '#fff'; x.fillRect(sx, sy, 2, 2); }
      x.restore();
    }
    if (this.sandA > 0.01) {
      x.fillStyle = `rgba(214,170,98,${0.3 * this.sandA})`; x.fillRect(0, 0, W, H);
      x.save(); x.strokeStyle = `rgba(240,210,150,${0.45 * this.sandA})`; x.lineWidth = 2;
      for (let i = 0; i < 46; i++) {
        const sy = (i * 61) % H, off = ((t * 520 + i * 173) % (W + 300)) - 150;
        x.beginPath(); x.moveTo(off, sy + Math.sin(t * 3 + i) * 8); x.lineTo(off + 70 + (i % 5) * 14, sy + Math.sin(t * 3 + i) * 8 + 6); x.stroke();
      }
      x.restore();
    }
  }

  /** Ground-level gadgets: pads, hills, cracks, wells, portals, bridges. */
  private drawGadgetsUnder(g: Game, t: number, placing: boolean) {
    const x = this.x, G = g.map.gadgets, P0 = g.map.paths[0];
    for (const h of G.hills) {
      x.save();
      const gr = cg(x, 'hill:' + h.x + ':' + h.y + ':' + h.r, () => { const q = x.createRadialGradient(h.x - h.r * 0.25, h.y - h.r * 0.35, h.r * 0.1, h.x, h.y, h.r); q.addColorStop(0, 'rgba(255,255,255,0.28)'); q.addColorStop(0.7, 'rgba(0,0,0,0.0)'); q.addColorStop(1, 'rgba(0,0,0,0.22)'); return q; });
      x.fillStyle = 'rgba(210,190,120,0.30)'; x.beginPath(); x.arc(h.x, h.y, h.r, 0, 6.28); x.fill();
      x.fillStyle = gr; x.beginPath(); x.arc(h.x, h.y, h.r, 0, 6.28); x.fill();
      x.strokeStyle = 'rgba(255,240,180,0.55)'; x.lineWidth = 2; x.setLineDash([4, 6]);
      for (const k of [0.62, 0.32]) { x.beginPath(); x.arc(h.x, h.y, h.r * k, 0, 6.28); x.stroke(); }
      x.setLineDash([]);
      x.fillStyle = 'rgba(255,240,180,0.9)'; x.font = '800 11px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('▲ HIGH GROUND', h.x, h.y + h.r * 0.78);
      x.restore();
    }
    for (const f of G.fragile) {
      x.save(); x.fillStyle = 'rgba(90,60,30,0.22)'; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.28); x.fill();
      x.strokeStyle = 'rgba(40,24,10,0.65)'; x.lineWidth = 2; x.lineJoin = 'round';
      for (let k = 0; k < 7; k++) { const a = k * 0.9 + f.x; x.beginPath(); x.moveTo(f.x, f.y); x.lineTo(f.x + Math.cos(a) * f.r * 0.5, f.y + Math.sin(a) * f.r * 0.5); x.lineTo(f.x + Math.cos(a + 0.4) * f.r * 0.92, f.y + Math.sin(a + 0.4) * f.r * 0.92); x.stroke(); }
      x.restore();
    }
    for (const rb of g.rubble) {
      x.save(); x.fillStyle = '#18100a'; x.beginPath(); x.arc(rb.x, rb.y, rb.r, 0, 6.28); x.fill();
      x.fillStyle = '#6a5a48'; for (let k = 0; k < 8; k++) { const a = k * 0.8, d = rb.r * (0.55 + (k % 3) * 0.15); x.beginPath(); x.arc(rb.x + Math.cos(a) * d, rb.y + Math.sin(a) * d, 5 + (k % 3) * 2, 0, 6.28); x.fill(); }
      x.restore();
    }
    for (const w of G.wells) {
      x.save(); x.globalCompositeOperation = 'lighter';
      x.globalAlpha = 0.25 + Math.sin(t * 2) * 0.05; x.drawImage(glow('#9a6aff'), w.x - w.r, w.y - w.r, w.r * 2, w.r * 2);
      x.strokeStyle = '#c9a8ff'; x.lineWidth = 2;
      for (let k = 0; k < 3; k++) { const ph = ((t * 0.5 + k / 3) % 1); x.globalAlpha = (1 - ph) * 0.7; x.beginPath(); x.arc(w.x, w.y, w.r * (1 - ph) * 0.9 + 6, 0, 6.28); x.stroke(); }
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
      x.fillStyle = '#05030c'; x.beginPath(); x.arc(w.x, w.y, 14, 0, 6.28); x.fill();
      x.strokeStyle = '#d9c0ff'; x.lineWidth = 2; x.beginPath(); x.arc(w.x, w.y, 14, t * 3, t * 3 + 4); x.stroke();
      x.restore();
    }
    if (G.junction) {
      const j = G.junction, a = g.map.paths[j.l0], b = g.map.paths[j.l1];
      const ia = Math.floor(j.d0 / 2) * 2, ib = Math.floor(j.d1 / 2) * 2;
      const ax = a.pts[ia], ay = a.pts[ia + 1], bx = b.pts[ib], by = b.pts[ib + 1];
      x.save(); x.lineCap = 'round';
      x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = 12; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
      x.strokeStyle = 'rgba(255,214,120,0.55)'; x.lineWidth = 6; x.setLineDash([2, 12]); x.lineDashOffset = -t * 16; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); x.setLineDash([]);
      for (const [px, py] of [[ax, ay], [bx, by]]) { x.fillStyle = '#ffd678'; x.beginPath(); x.arc(px, py, 7, 0, 6.28); x.fill(); x.fillStyle = '#5a3a10'; x.beginPath(); x.arc(px, py, 3.5, 0, 6.28); x.fill(); }
      x.restore();
    }
    G.bridges.forEach((br, i) => {
      const P0 = g.map.paths[br.lane] ?? g.map.paths[0];
      const a = Math.floor(br.a / 2), b = Math.floor(br.b / 2);
      const broken = g.bridgeBroken[i], up = g.bridgeUp[i] > 0;
      x.save(); x.lineCap = 'butt'; x.lineJoin = 'round';
      if (broken || up) {
        this.strokePts(P0.pts, a + 6, b - 6); x.strokeStyle = 'rgba(8,6,16,0.6)'; x.lineWidth = PATH_W - 4; x.stroke();
        x.setLineDash([8, 10]); this.strokePts(P0.pts, a + 6, b - 6); x.strokeStyle = `rgba(255,120,80,${0.4 + Math.sin(t * 5) * 0.25})`; x.lineWidth = 2; x.stroke(); x.setLineDash([]);
      } else {
        this.strokePts(P0.pts, a, b); x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = PATH_W + 12; x.stroke();
        this.strokePts(P0.pts, a, b); x.strokeStyle = '#3e2814'; x.lineWidth = PATH_W + 6; x.stroke();
        this.strokePts(P0.pts, a, b); x.strokeStyle = '#a8784a'; x.lineWidth = PATH_W - 2; x.stroke();
        x.strokeStyle = 'rgba(70,40,20,0.6)'; x.lineWidth = 2;
        for (let k = a; k < b - 1; k += 5) { const px = P0.pts[k * 2], py = P0.pts[k * 2 + 1], ang = Math.atan2(P0.pts[k * 2 + 3] - py, P0.pts[k * 2 + 2] - px) + Math.PI / 2; x.beginPath(); x.moveTo(px + Math.cos(ang) * PATH_W / 2, py + Math.sin(ang) * PATH_W / 2); x.lineTo(px - Math.cos(ang) * PATH_W / 2, py - Math.sin(ang) * PATH_W / 2); x.stroke(); }
      }
      for (const k of [a, b - 1]) {
        const px = P0.pts[k * 2], py = P0.pts[k * 2 + 1], ang = Math.atan2(P0.pts[k * 2 + 3] - py, P0.pts[k * 2 + 2] - px) + Math.PI / 2;
        for (const sd of [-1, 1]) { x.fillStyle = '#2c2018'; x.beginPath(); x.arc(px + Math.cos(ang) * sd * (PATH_W / 2 + 4), py + Math.sin(ang) * sd * (PATH_W / 2 + 4), 5, 0, 6.28); x.fill(); }
      }
      x.restore();
    });
    const cols = { range: ['#7ad0ff', 'RANGE'], rate: ['#ffb44a', 'RATE'], cash: ['#7bffb0', '$'] } as const;
    for (const pd of G.pads) {
      const [c, lab] = cols[pd.bonus];
      const free = !g.towers.some((tw) => Math.hypot(tw.x - pd.x, tw.y - pd.y) < 12);
      x.save();
      x.fillStyle = 'rgba(0,0,0,0.28)'; x.beginPath(); x.ellipse(pd.x + 2, pd.y + 4, PAD_R - 5, PAD_R - 8, 0, 0, 6.28); x.fill();
      x.fillStyle = 'rgba(30,36,52,0.75)'; x.beginPath(); x.arc(pd.x, pd.y, PAD_R - 6, 0, 6.28); x.fill();
      x.strokeStyle = c; x.lineWidth = 3; x.globalAlpha = free ? 0.65 + Math.sin(t * 3 + pd.x) * 0.25 + (placing ? 0.15 : 0) : 0.35;
      x.beginPath(); x.arc(pd.x, pd.y, PAD_R - 6, 0, 6.28); x.stroke();
      if (free) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.28 + (placing ? 0.15 : 0); x.drawImage(glow(c), pd.x - PAD_R, pd.y - PAD_R, PAD_R * 2, PAD_R * 2); x.globalCompositeOperation = 'source-over'; }
      x.globalAlpha = free ? 0.95 : 0.4; x.fillStyle = c; x.font = '800 9px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(lab, pd.x, pd.y + 1);
      x.restore();
    }
    G.portals.forEach((q, i) => {
      const P0 = g.map.paths[q.lane] ?? g.map.paths[0];
      const c = q.loop ? '#ff8ae0' : '#6ad8ff';
      for (const [d, tag] of [[q.a, 'in'], [q.b, 'out']] as [number, string][]) {
        const k = Math.floor(d / 2) * 2, px = P0.pts[k], py = P0.pts[k + 1];
        x.save(); x.translate(px, py);
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.45; x.drawImage(glow(c), -PATH_W, -PATH_W, PATH_W * 2, PATH_W * 2);
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
        x.fillStyle = tag === 'in' ? 'rgba(6,4,20,0.85)' : 'rgba(255,255,255,0.12)'; x.beginPath(); x.arc(0, 0, PATH_W * 0.42, 0, 6.28); x.fill();
        x.strokeStyle = c; x.lineWidth = 3;
        for (let r = 0; r < 3; r++) { x.globalAlpha = 0.85 - r * 0.2; const sp = t * (tag === 'in' ? 3 : -3) + r; x.beginPath(); x.arc(0, 0, PATH_W * (0.42 - r * 0.1), sp, sp + 4.2); x.stroke(); }
        x.globalAlpha = 1; x.fillStyle = '#fff'; x.font = '800 11px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(String.fromCharCode(65 + i) + (q.loop ? '↺' : ''), 0, 1);
        x.restore();
      }
    });
  }

  /** Gadgets drawn above balloons: tunnel roofs, levers, cannons, crates, ghosts. */
  private drawGadgetsOver(g: Game, t: number) {
    const x = this.x, G = g.map.gadgets, P0 = g.map.paths[0], th = THEMES[g.map.theme];
    for (const tn of G.tunnels) {
      const P0 = g.map.paths[tn.lane] ?? g.map.paths[0];
      const a = Math.floor(tn.a / 2), b = Math.floor(tn.b / 2);
      x.save(); x.lineCap = 'butt'; x.lineJoin = 'round';
      this.strokePts(P0.pts, a, b); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = PATH_W + 22; x.stroke();
      this.strokePts(P0.pts, a, b); x.strokeStyle = th.ground[0]; x.lineWidth = PATH_W + 14; x.stroke();
      this.strokePts(P0.pts, a, b); x.strokeStyle = 'rgba(255,255,255,0.10)'; x.lineWidth = PATH_W - 6; x.stroke();
      for (const [k, dirn] of [[a, 1], [b - 1, -1]] as [number, number][]) {
        const px = P0.pts[k * 2], py = P0.pts[k * 2 + 1], k2 = Math.min(P0.pts.length / 2 - 2, k + 1);
        const ang = Math.atan2(P0.pts[k2 * 2 + 1] - py, P0.pts[k2 * 2] - px) + (dirn < 0 ? Math.PI : 0);
        x.save(); x.translate(px, py); x.rotate(ang);
        x.fillStyle = '#6a6a74'; x.beginPath(); x.roundRect(-8, -PATH_W / 2 - 8, 14, PATH_W + 16, 5); x.fill();
        x.fillStyle = '#05040a'; x.beginPath(); x.roundRect(-5, -PATH_W / 2 + 2, 14, PATH_W - 4, 8); x.fill();
        x.strokeStyle = '#9a9aa6'; x.lineWidth = 2; x.beginPath(); x.roundRect(-8, -PATH_W / 2 - 8, 14, PATH_W + 16, 5); x.stroke();
        x.restore();
      }
      x.restore();
    }
    G.levers.forEach((l, i) => {
      x.save(); x.translate(l.x, l.y);
      x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.ellipse(2, 8, 18, 8, 0, 0, 6.28); x.fill();
      x.fillStyle = '#3a3a48'; x.beginPath(); x.roundRect(-16, -2, 32, 14, 5); x.fill();
      x.fillStyle = '#5a5a6c'; x.beginPath(); x.roundRect(-16, -2, 32, 5, 3); x.fill();
      const mode = l.kind === 'branch' ? g.leverMode[i] : (g.bridgeUp[l.ref] > 0 ? 2 : 0);
      x.rotate([0, -0.7, 0.7][mode] ?? 0); x.strokeStyle = '#c8ccd8'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 2); x.lineTo(0, -22); x.stroke();
      x.fillStyle = l.kind === 'branch' ? ['#ffe066', '#6ad8ff', '#ff9a5a'][mode] : (g.leverCd[i] > 0 ? '#777' : '#ff5a5a');
      x.beginPath(); x.arc(0, -24, 7, 0, 6.28); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 1.5; x.stroke();
      x.restore();
      x.save(); x.fillStyle = '#fff'; x.font = '800 9px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 3;
      const lab = l.kind === 'branch' ? ['AUTO', 'SIDE', 'MAIN'][g.leverMode[i]] : (g.leverCd[i] > 0 ? Math.ceil(g.leverCd[i]) + 's' : g.bridgeBroken[l.ref] ? 'FIX' : 'RAISE');
      x.strokeText(lab, l.x, l.y + 21); x.fillText(lab, l.x, l.y + 21); x.restore();
    });
    G.cannons.forEach((c, i) => {
      const ready = g.cannonCd[i] <= 0;
      let ang = -Math.PI / 2, best = 1e9;
      for (const b of g.balloons) { const d = Math.hypot(b.x - c.x, b.y - c.y); if (!b.dead && !b.under && d < best && d < 340) { best = d; ang = Math.atan2(b.y - c.y, b.x - c.x); } }
      x.save(); x.translate(c.x, c.y);
      x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.ellipse(2, 8, 24, 10, 0, 0, 6.28); x.fill();
      x.fillStyle = '#4a3a2a'; x.beginPath(); x.arc(0, 0, 21, 0, 6.28); x.fill();
      x.strokeStyle = '#8a6a48'; x.lineWidth = 3; x.stroke();
      x.rotate(ang);
      const kick = (g.cannonFlash[i] ?? 0) > 0 ? g.cannonFlash[i] * 6 : 0;
      x.fillStyle = '#23262e'; x.beginPath(); x.roundRect(-6 - kick, -7, 36, 14, 4); x.fill();
      x.fillStyle = '#3a3e4a'; x.fillRect(-6 - kick, -7, 36, 4);
      x.restore();
      x.save(); x.translate(c.x, c.y);
      if (ready) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.35 + Math.sin(t * 5) * 0.2; x.drawImage(glow('#ffd27a'), -34, -34, 68, 68); }
      else { x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 27, -Math.PI / 2, -Math.PI / 2 + (1 - g.cannonCd[i] / 14) * 6.28); x.stroke(); }
      x.restore();
    });
    for (const c of g.crates) {
      const k = Math.min(1, c.life / 2), bob = Math.sin(t * 4 + c.uid) * 3;
      const col = c.kind === 'cash' ? '#ffd23a' : c.kind === 'frenzy' ? '#ff9a3a' : '#ff7a9a';
      x.save(); x.translate(c.x, c.y + bob);
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = k * (0.4 + Math.sin(t * 6) * 0.15); x.drawImage(glow(col), -36, -36, 72, 72);
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = k;
      x.fillStyle = '#7a5226'; x.fillRect(-14, -12, 28, 24); x.strokeStyle = '#3e2810'; x.lineWidth = 2; x.strokeRect(-14, -12, 28, 24);
      x.strokeStyle = col; x.lineWidth = 3; x.beginPath(); x.moveTo(-14, -12); x.lineTo(14, 12); x.moveTo(14, -12); x.lineTo(-14, 12); x.stroke();
      x.fillStyle = '#fff'; x.font = '800 12px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 3;
      const ic = c.kind === 'cash' ? '$' : c.kind === 'frenzy' ? '⚡' : '♥'; x.strokeText(ic, 0, 0); x.fillText(ic, 0, 0);
      x.restore();
    }
    this.drawMoments(g, x, t);
    for (const f of g.fruit) {
      const bob = Math.sin(t * 4 + f.uid) * 2, left = f.life / f.max, warn = f.life < 3 && Math.floor(t * 6) % 2 === 0;
      x.save(); x.translate(f.x, f.y + bob);
      x.globalAlpha = warn ? 0.45 : 1;
      x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.ellipse(0, 12, 12, 4, 0, 0, 6.283); x.fill();
      x.fillStyle = '#c8741a'; x.fillRect(-11, -8, 22, 18); x.fillStyle = '#ffa63a'; x.fillRect(-11, -8, 22, 6); x.strokeStyle = '#6a3a0a'; x.lineWidth = 2; x.strokeRect(-11, -8, 22, 18);
      x.fillStyle = '#fff'; x.font = '800 12px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 3; x.strokeText('$', 0, 2); x.fillText('$', 0, 2);
      x.globalAlpha = 0.9; x.strokeStyle = left > 0.3 ? '#7bffb0' : '#ff8a5a'; x.lineWidth = 3; x.beginPath(); x.arc(0, 1, 17, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.max(0, left)); x.stroke();
      x.restore();
    }
    for (const r of g.raiders) {
      const d = r.def, hop = Math.abs(Math.sin(t * (d.id === 'sprinter' ? 14 : 7) + r.uid)) * (r.latched ? 2 : 5);
      x.save(); x.translate(r.x, r.y);
      // every raider gets a rotating dashed ring and a ground shadow so none can be mistaken for a balloon
      x.globalAlpha = 0.45; x.fillStyle = '#000'; x.beginPath(); x.ellipse(0, 20 * d.scale * 1.3, 15 * d.scale * 1.3, 4.5, 0, 0, 6.28); x.fill(); x.globalAlpha = 1;
      x.save(); x.rotate(t * 1.2); x.setLineDash([6, 5]); x.strokeStyle = r.latched ? '#ff5a3a' : '#ffd23a'; x.lineWidth = 2; x.globalAlpha = 0.85; x.beginPath(); x.arc(0, 0, 30 * d.scale * 1.15, 0, 6.28); x.stroke(); x.restore();
      x.translate(0, -hop); x.scale(d.scale * 1.3, d.scale * 1.3);
      x.globalAlpha = d.faint ? 0.55 + Math.sin(t * 3 + r.uid) * 0.15 : 1;
      this.drawRaiderBody(x, r, t);
      x.globalAlpha = 1;
      x.restore();
      x.save(); x.translate(r.x, r.y - 36 * d.scale * 1.3 - hop);
      for (let k = 0; k < r.max; k++) { x.fillStyle = k < r.hp ? '#ffe066' : 'rgba(0,0,0,.45)'; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 1; x.beginPath(); x.rect((k - r.max / 2) * 8 + 1, 0, 6, 6); x.fill(); x.stroke(); }
      if (d.kind === 'bomb' && r.latched) { x.fillStyle = '#fff'; x.font = '900 16px Nunito, sans-serif'; x.textAlign = 'center'; x.strokeStyle = '#000'; x.lineWidth = 4; const n = String(Math.max(0, Math.ceil(7 - r.t))); x.strokeText(n, 0, -6); x.fillText(n, 0, -6); }
      x.restore();
      if (r.latched) { x.save(); x.fillStyle = '#fff'; x.font = '800 10px Nunito, sans-serif'; x.textAlign = 'center'; x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 3; x.strokeText('TAP!', r.tower.x, r.tower.y + r.tower.s.size + 14); x.fillText('TAP!', r.tower.x, r.tower.y + r.tower.s.size + 14); x.restore(); }
    }
    for (const tw of g.towers) {
      if (!tw.haunted) continue;
      const gy = tw.y - tw.s.size - 14 + Math.sin(t * 3 + tw.uid) * 4;
      x.save(); x.globalAlpha = 0.85; x.translate(tw.x, gy);
      x.fillStyle = '#e8e0ff'; x.beginPath(); x.arc(0, 0, 13, Math.PI, 0); x.lineTo(13, 14);
      for (let k = 0; k < 4; k++) x.lineTo(13 - (k + 0.5) * 6.5, 10 + (k % 2 ? 0 : 5));
      x.lineTo(-13, 14); x.closePath(); x.fill();
      x.fillStyle = '#2a2050'; x.beginPath(); x.arc(-4.5, -1, 2.6, 0, 6.28); x.arc(4.5, -1, 2.6, 0, 6.28); x.fill(); x.beginPath(); x.ellipse(0, 6, 3, 4, 0, 0, 6.28); x.fill();
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.35; x.drawImage(glow('#b8a0ff'), -30, -30, 60, 60);
      x.restore();
      x.save(); x.fillStyle = '#fff'; x.font = '800 10px Nunito, sans-serif'; x.textAlign = 'center'; x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 3;
      x.strokeText('TAP!', tw.x, tw.y + tw.s.size + 14); x.fillText('TAP!', tw.x, tw.y + tw.s.size + 14); x.restore();
    }
  }

  /** Raider art: twelve different creatures, none of them balloon-shaped (no oval body, no string). Drawn in a ±20 unit box. */
  private drawRaiderBody(x: CanvasRenderingContext2D, r: { uid: number; def: { id: string; color: string }; flash: number; ph: number; t: number }, t: number) { drawRaiderBody(x, r, t); }

  private strokePts(pts: Float32Array, a: number, b: number) {
    const x = this.x;
    x.beginPath(); x.moveTo(pts[a * 2], pts[a * 2 + 1]);
    for (let i = a + 2; i < b; i += 2) x.lineTo(pts[i * 2], pts[i * 2 + 1]);
    x.lineTo(pts[(b - 1) * 2], pts[(b - 1) * 2 + 1]);
  }

  /** Drawbridge shortcuts: a chasm until the bridge lowers, then a plank road. */
  private drawShortcuts(g: Game, t: number) {
    const x = this.x;
    const th = THEMES[g.map.theme];
    g.map.paths.forEach((p, bi) => {
      if (p.mode !== 'shortcut' || !p.divergent) return;
      const [a, b] = p.divergent;
      const open = g.branchOpen(bi);
      x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
      // ends of the shortcut, stepped in so they start at the main track's edge rather than its centre
      const edge = Math.ceil((PATH_W / 2 + 6) / 2);
      const s0 = a + edge, s1 = b - edge;
      if (!open) {
        if (s1 - s0 > 8) {
          this.strokePts(p.pts, s0, s1); x.strokeStyle = 'rgba(10,8,20,0.38)'; x.lineWidth = PATH_W - 6; x.stroke();
          x.setLineDash([10, 10]); x.lineDashOffset = -t * 10;
          this.strokePts(p.pts, s0 + 6, s1 - 6); x.strokeStyle = `rgba(255,210,58,${0.45 + Math.sin(t * 3) * 0.25})`; x.lineWidth = 2.5; x.stroke();
          x.setLineDash([]);
          // raised drawbridge leaves standing up at both ends, waiting to drop
          for (const [i, dirn] of [[s0, 1], [s1, -1]] as [number, number][]) {
            const j = Math.min(p.pts.length / 2 - 2, Math.max(1, i));
            const px = p.pts[j * 2], py = p.pts[j * 2 + 1];
            const ang = Math.atan2(p.pts[j * 2 + 3] - p.pts[j * 2 + 1] , p.pts[j * 2 + 2] - p.pts[j * 2]) + (dirn < 0 ? Math.PI : 0);
            const lift = 0.35 + Math.sin(t * 2) * 0.03;          // foreshortened: leaf is tipped up
            x.save(); x.translate(px, py); x.rotate(ang);
            x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(4, -PATH_W / 2 + 4, 30 * lift + 6, PATH_W);
            x.fillStyle = '#4a2e18'; x.fillRect(-2, -PATH_W / 2 - 3, 34 * lift + 4, PATH_W + 6);
            x.fillStyle = '#a8784a'; x.fillRect(0, -PATH_W / 2, 34 * lift, PATH_W);
            x.strokeStyle = 'rgba(70,40,20,0.7)'; x.lineWidth = 1.5;
            for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(0, -PATH_W / 2 + (PATH_W / 4) * k); x.lineTo(34 * lift, -PATH_W / 2 + (PATH_W / 4) * k); x.stroke(); }
            // posts + chains
            for (const sd of [-1, 1]) {
              x.fillStyle = '#3a3a44'; x.fillRect(-6, sd * (PATH_W / 2 + 6) - 4, 8, 8);
              x.strokeStyle = '#c8ccd8'; x.lineWidth = 1.5; x.setLineDash([2, 2]);
              x.beginPath(); x.moveTo(-2, sd * (PATH_W / 2 + 6)); x.lineTo(34 * lift, sd * (PATH_W / 2 - 2)); x.stroke(); x.setLineDash([]);
            }
            x.restore();
          }
        }
      } else {
        this.strokePts(p.pts, a, b); x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = PATH_W + 14; x.stroke();
        this.strokePts(p.pts, a, b); x.strokeStyle = '#4a2e18'; x.lineWidth = PATH_W + 8; x.stroke();
        this.strokePts(p.pts, a, b); x.strokeStyle = '#a8784a'; x.lineWidth = PATH_W; x.stroke();
        x.strokeStyle = 'rgba(70,40,20,0.6)'; x.lineWidth = 2;
        for (let i = a; i < b - 1; i += 6) {
          const px = p.pts[i * 2], py = p.pts[i * 2 + 1], ang = Math.atan2(p.pts[i * 2 + 3] - py, p.pts[i * 2 + 2] - px) + Math.PI / 2;
          x.beginPath(); x.moveTo(px + Math.cos(ang) * PATH_W / 2, py + Math.sin(ang) * PATH_W / 2); x.lineTo(px - Math.cos(ang) * PATH_W / 2, py - Math.sin(ang) * PATH_W / 2); x.stroke();
        }
        void th;
      }
      x.restore();
    });
  }

  /** Boost conveyors (animated chevrons) and sticky mud (bubbling). */
  private drawZones(g: Game, t: number) {
    const x = this.x;
    for (const z of g.map.zones) {
      const pts = z.pts;
      if (pts.length < 4) continue;
      x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i][0], pts[i][1]);
      if (z.kind === 1) {
        x.strokeStyle = 'rgba(20,40,70,0.75)'; x.lineWidth = PATH_W - 4; x.stroke();
        x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(42,230,255,0.35)'; x.lineWidth = PATH_W - 8; x.stroke();
        const off = Math.floor((((t * 60) % 16) + 16) % 16);   // t can be slightly negative on the first frame
        for (let i = off; i < pts.length - 3; i += 16) {
          const [px, py] = pts[i], a = Math.atan2(pts[i + 2][1] - py, pts[i + 2][0] - px);
          x.save(); x.translate(px, py); x.rotate(a); x.strokeStyle = '#8affff'; x.lineWidth = 3.5;
          x.beginPath(); x.moveTo(-5, -11); x.lineTo(4, 0); x.lineTo(-5, 11); x.stroke(); x.restore();
        }
      } else {
        x.strokeStyle = 'rgba(70,46,20,0.85)'; x.lineWidth = PATH_W - 4; x.stroke();
        x.strokeStyle = 'rgba(110,76,36,0.8)'; x.lineWidth = PATH_W - 16; x.stroke();
        for (let i = 3; i < pts.length; i += 9) {
          const ph = (t * 1.5 + i * 0.37) % 1;
          const [px, py] = pts[i];
          const ox = Math.sin(i * 1.7) * 12, oy = Math.cos(i * 2.3) * 12;
          x.strokeStyle = `rgba(160,120,70,${1 - ph})`; x.lineWidth = 1.5;
          x.beginPath(); x.arc(px + ox, py + oy, 2 + ph * 5, 0, 6.28); x.stroke();
        }
      }
      x.restore();
    }
  }

  /** Switch tracks: a barrier closes the inactive route; a lamp shows time to the next flip. */
  private drawSwitches(g: Game, t: number) {
    const x = this.x;
    const st = g.switchState();
    const frac = (g.time % 6) / 6;
    g.map.paths.forEach((p, bi) => {
      if (p.mode !== 'switch' || !p.divergent || p.parent === undefined) return;
      const parent = g.map.paths[p.parent];
      const a = p.divergent[0];
      // put each gate just past where the two routes have fully separated (not on the shared junction)
      let gi = a;
      const lim = Math.min(parent.pts.length, p.pts.length) / 2 - 2;
      while (gi < lim && Math.hypot(parent.pts[gi * 2] - p.pts[gi * 2], parent.pts[gi * 2 + 1] - p.pts[gi * 2 + 1]) < PATH_W * 1.25) gi++;
      gi = Math.min(lim, gi + 4);
      const gates: [Float32Array, number, boolean][] = [[parent.pts, gi, st === 0], [p.pts, gi, st === 1]];
      for (const [pts, i, openRoute] of gates) {
        if (i * 2 + 3 >= pts.length) continue;
        const px = pts[i * 2], py = pts[i * 2 + 1];
        const ang = Math.atan2(pts[i * 2 + 3] - py, pts[i * 2 + 2] - px) + Math.PI / 2;
        x.save(); x.translate(px, py); x.rotate(ang);
        const swing = openRoute ? 1.45 : 0;
        const armL = PATH_W + 8;
        // far post (the boom rests on it when closed)
        x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(PATH_W / 2 + 1, -4, 9, 10);
        x.fillStyle = '#4a4e5a'; x.fillRect(PATH_W / 2, -5, 8, 10);
        // pivot post
        x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.arc(-PATH_W / 2 - 4, 3, 8, 0, 6.28); x.fill();
        x.fillStyle = '#3a3e4a'; x.beginPath(); x.arc(-PATH_W / 2 - 5, 0, 8, 0, 6.28); x.fill();
        x.save(); x.translate(-PATH_W / 2 - 5, 0); x.rotate(-swing);
        x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(2, 1, armL, 7);
        for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? '#ffffff' : '#e83a3a'; x.fillRect(k * armL / 6, -4, armL / 6, 8); }
        x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 1; x.strokeRect(0, -4, armL, 8);
        x.restore();
        x.fillStyle = openRoute ? '#3aff6a' : '#ff3a3a';
        x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.7; x.drawImage(glow(openRoute ? '#3aff6a' : '#ff3a3a'), -PATH_W / 2 - 17, -12, 24, 24); x.restore();
        x.beginPath(); x.arc(-PATH_W / 2 - 5, 0, 4, 0, 6.28); x.fill();
        x.restore();
      }
      // countdown dial at the split
      // countdown dial beside the split, on open ground (computed once per map)
      const key = 'dial' + g.map.idx + ':' + bi;
      let spot = this.cacheSpots.get(key);
      if (!spot) {
        const fx = parent.pts[a * 2], fy = parent.pts[a * 2 + 1];
        let best: [number, number] = [fx, fy - 46], bestD = -1;
        for (let k = 0; k < 16; k++) {
          const ang = (k / 16) * 6.28, cx = fx + Math.cos(ang) * (PATH_W / 2 + 26), cy = fy + Math.sin(ang) * (PATH_W / 2 + 26);
          if (cx < 20 || cy < 20 || cx > W - 20 || cy > H - 20) continue;
          let dmin = 1e9;
          for (const q of g.map.paths) for (let i = 0; i < q.pts.length; i += 6) { const dx = q.pts[i] - cx, dy = q.pts[i + 1] - cy; dmin = Math.min(dmin, dx * dx + dy * dy); }
          if (dmin > bestD) { bestD = dmin; best = [cx, cy]; }
        }
        spot = best; this.cacheSpots.set(key, spot);
      }
      x.save(); x.translate(spot[0], spot[1]);
      x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.arc(2, 3, 15, 0, 6.28); x.fill();
      x.fillStyle = 'rgba(10,14,30,0.88)'; x.beginPath(); x.arc(0, 0, 15, 0, 6.28); x.fill();
      x.strokeStyle = 'rgba(255,255,255,0.2)'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 11, 0, 6.28); x.stroke();
      x.strokeStyle = '#ffd23a'; x.lineWidth = 3.5; x.beginPath(); x.arc(0, 0, 11, -Math.PI / 2, -Math.PI / 2 + frac * 6.28); x.stroke();
      x.fillStyle = '#fff'; x.save(); x.rotate(st ? 0.6 : -0.6); x.beginPath(); x.moveTo(-4, 4); x.lineTo(0, -6); x.lineTo(4, 4); x.fill(); x.restore();
      x.restore();
      void bi; void t;
    });
  }

  /** Grow maps: uncharted fog beyond the edge. Shrink maps: the themed hazard closing in. */
  private drawRegion(g: Game, t: number) {
    const m = g.map;
    if (!m.region) return;
    const x = this.x;
    const [ix, iy] = g.inset;
    const haz = ['#2a6ad8', '#c8501a', '#d8a050', '#e8f4ff', '#2a4a1a', '#1aa8d8', '#a040ff', '#ff4a1a', '#ff3ad8', '#05030f'][m.theme];
    const col = m.region === 'grow' ? '#0a0d1a' : haz;
    const edge = (inX: number, inY: number) => {
      const pts: [number, number][] = [];
      const wob = (k: number) => Math.sin(k * 0.05 + t * 1.6) * 6 + Math.sin(k * 0.13 - t * 2.3) * 3;
      for (let px = inX; px <= W - inX; px += 12) pts.push([px, inY + wob(px)]);
      for (let py = inY; py <= H - inY; py += 12) pts.push([W - inX + wob(py + 500), py]);
      for (let px = W - inX; px >= inX; px -= 12) pts.push([px, H - inY + wob(px + 900)]);
      for (let py = H - inY; py >= inY; py -= 12) pts.push([inX + wob(py + 1300), py]);
      return pts;
    };
    if (ix > 1 || iy > 1) {
      const pts = edge(ix, iy);
      if (pts.length < 3) return;
      x.save();
      x.beginPath(); x.rect(-20, -20, W + 40, H + 40);
      x.moveTo(pts[0][0], pts[0][1]); for (const [px, py] of pts) x.lineTo(px, py); x.closePath();
      x.fillStyle = withAlpha(col, m.region === 'grow' ? 0.72 : m.theme === 3 ? 0.6 : 0.55);
      x.fill('evenodd');
      x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const [px, py] of pts) x.lineTo(px, py); x.closePath();
      if (m.region === 'shrink') {
        x.globalCompositeOperation = 'lighter'; x.strokeStyle = withAlpha(haz, 0.7); x.lineWidth = 5; x.stroke();
        x.globalCompositeOperation = 'source-over'; x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 1.5; x.stroke();
        if (Math.random() < 0.6) { const q = pts[Math.floor(Math.random() * pts.length)]; const [px, py] = q ?? pts[0]; g.part(px, py, (Math.random() - 0.5) * 30, -20 - Math.random() * 30, 1, 5, 1, haz, 4, 0, 0, true); }
      } else {
        x.strokeStyle = 'rgba(160,180,230,0.35)'; x.lineWidth = 8; x.stroke();
        for (let k = 0; k < 6; k++) { const q = pts[Math.abs(Math.floor(t * 8) * 7 + k * 31) % pts.length]; if (!q) continue; const [px, py] = q; x.globalAlpha = 0.25; x.drawImage(soft('#c8d0f0'), px - 40, py - 40, 80, 80); }
        x.globalAlpha = 1;
      }
      x.restore();
    }
    if (g.nextInset) {
      const [nx, ny] = g.nextInset;
      x.save(); x.setLineDash([12, 8]); x.lineDashOffset = -t * 30; x.lineWidth = 3;
      x.strokeStyle = nx > ix ? `rgba(255,70,70,${0.6 + Math.sin(t * 6) * 0.3})` : 'rgba(90,255,138,0.8)';
      x.strokeRect(nx, ny, W - nx * 2, H - ny * 2); x.restore();
    }
  }

  private rangeCircle(cx: number, cy: number, r: number, fill: string, stroke: string) {
    const x = this.x;
    x.fillStyle = fill; x.beginPath(); x.arc(cx, cy, r, 0, 6.28); x.fill();
    x.strokeStyle = stroke; x.lineWidth = 2; x.setLineDash([10, 6]); x.lineDashOffset = -this.t * 15;
    x.stroke(); x.setLineDash([]);
  }

  private drawWaterAnim(g: Game, t: number) {
    const x = this.x;
    const lava = g.map.theme === 7;
    for (const w of g.map.water) {
      x.save(); x.translate(w.x, w.y); x.rotate(w.rot);
      x.beginPath(); x.ellipse(0, 0, w.rx, w.ry, 0, 0, 6.28); x.clip();
      x.strokeStyle = lava ? 'rgba(255,230,120,0.5)' : 'rgba(255,255,255,0.35)'; x.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const yy = -w.ry + ((i * w.ry * 0.5 + t * 12) % (w.ry * 2));
        x.beginPath();
        for (let xx = -w.rx; xx <= w.rx; xx += 8) x.lineTo(xx, yy + Math.sin(xx * 0.08 + t * 2 + i) * 3);
        x.stroke();
      }
      if (lava) {
        x.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) { const bx = Math.sin(t * 0.7 + i * 2) * w.rx * 0.6, by = Math.cos(t * 0.5 + i * 3) * w.ry * 0.5; x.globalAlpha = 0.5 + Math.sin(t * 3 + i) * 0.3; x.drawImage(glow('#ffd04a'), bx - 20, by - 20, 40, 40); }
      }
      x.restore();
    }
  }

  private drawChevrons(g: Game, t: number) {
    const x = this.x;
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    const chev = (px: number, py: number, a: number, alpha: number, col: string) => {
      x.save(); x.translate(px, py); x.rotate(a); x.globalAlpha = alpha;
      x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 8; x.beginPath(); x.moveTo(-6, -10); x.lineTo(4, 0); x.lineTo(-6, 10); x.stroke();
      x.strokeStyle = col; x.lineWidth = 4.5; x.beginPath(); x.moveTo(-6, -10); x.lineTo(4, 0); x.lineTo(-6, 10); x.stroke();
      x.restore();
    };
    const onScreen = (p: ArrayLike<number>, i: number) => p[i] >= 0 && p[i + 1] >= 0 && p[i] <= W && p[i + 1] <= H;
    const seen = new Set<string>();
    g.map.paths.forEach((p, pi) => {
      const pts = p.pts;
      let i = 0; while (i < pts.length - 2 && !onScreen(pts, i)) i += 2;
      let j = pts.length - 2; while (j > 2 && !onScreen(pts, j)) j -= 2;
      const inKey = Math.round(pts[i]) + ',' + Math.round(pts[i + 1]), outKey = Math.round(pts[j]) + ',' + Math.round(pts[j + 1]);
      const doIn = !seen.has(inKey) && g.map.entries.includes(pi);
      const doOut = !seen.has(outKey) && j < pts.length - 2;   // only routes that actually leave the screen
      seen.add(inKey); seen.add(outKey);
      for (let k = 0; k < 3; k++) {
        const d = ((((t * 60 + k * 40) % 120) + 120) % 120) + 40;
        const fade = 0.85 * Math.sin(((d - 40) / 120) * Math.PI);
        if (doIn) {
          const idx = i + Math.floor(d / 2) * 2;
          if (idx + 3 < pts.length) chev(pts[idx], pts[idx + 1], Math.atan2(pts[idx + 3] - pts[idx + 1], pts[idx + 2] - pts[idx]), fade, '#5aff8a');
        }
        if (doOut) {
          // flows toward the exit: far → near as d grows
          const idx = j - Math.floor((200 - d) / 2) * 2;
          if (idx - 2 > 0) chev(pts[idx], pts[idx + 1], Math.atan2(pts[idx + 1] - pts[idx - 1], pts[idx] - pts[idx - 2]), fade, '#ff4a4a');
        }
      }
    });
    x.restore();
  }


  /** Status effect drawn under a disabled tower: tinted glow, spinning broken ring, crackling arcs and a countdown. */
  private drawDisabled(tw: Tower, rr: number, t: number) {
    const x = this.x, col = tw.stunCol, k = tw.stunMax > 0 ? Math.min(1, tw.stunT / tw.stunMax) : 1;
    x.save(); x.translate(tw.x, tw.y);
    x.fillStyle = 'rgba(14,18,34,0.42)'; x.beginPath(); x.arc(0, 0, rr, 0, 6.28); x.fill();
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.35 + 0.2 * Math.sin(t * 14);
    x.drawImage(glow(col), -rr * 1.6, -rr * 1.6, rr * 3.2, rr * 3.2);
    x.globalAlpha = 0.9; x.strokeStyle = col; x.lineWidth = 2.5; x.setLineDash([9, 7]); x.lineDashOffset = -t * 50;
    x.beginPath(); x.arc(0, 0, rr, 0, 6.28); x.stroke(); x.setLineDash([]);
    // crackling arcs
    x.lineWidth = 1.8; x.strokeStyle = '#ffffff';
    for (let i = 0; i < 3; i++) {
      if (Math.sin(t * 31 + i * 2.1 + tw.uid) < 0.1) continue;
      const a0 = t * 2.4 + i * 2.09, a1 = a0 + 0.9, mx = Math.cos((a0 + a1) / 2) * (rr + 7 * Math.sin(t * 40 + i)), my = Math.sin((a0 + a1) / 2) * (rr + 7 * Math.sin(t * 40 + i));
      x.beginPath(); x.moveTo(Math.cos(a0) * rr, Math.sin(a0) * rr); x.lineTo(mx, my); x.lineTo(Math.cos(a1) * rr, Math.sin(a1) * rr); x.stroke();
    }
    // countdown arc + bolt badge
    if (tw.stunMax > 0) { x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.strokeStyle = col; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.arc(0, 0, rr + 6, -Math.PI / 2, -Math.PI / 2 + k * 6.283); x.stroke(); }
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    const by = -rr - 16 + Math.sin(t * 6) * 2;
    x.fillStyle = 'rgba(10,14,30,0.85)'; x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); x.arc(0, by, 9, 0, 6.28); x.fill(); x.stroke();
    x.fillStyle = col; x.beginPath(); x.moveTo(1.5, by - 6); x.lineTo(-4, by + 1); x.lineTo(-0.5, by + 1); x.lineTo(-1.5, by + 6); x.lineTo(4, by - 1.5); x.lineTo(0.5, by - 1.5); x.closePath(); x.fill();
    x.restore();
  }
  private drawTower(tw: Tower, t: number, selected: boolean) {
    const x = this.x;
    const size = tw.s.size;
    x.save(); x.translate(tw.x, tw.y);
    if (selected) {
      x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5 + Math.sin(t * 5) * 0.2;
      x.drawImage(glow('#ffffff'), -size * 1.7, -size * 1.7, size * 3.4, size * 3.4); x.restore();
    }
    const age = this.t - 0;
    void age;
    // fire animation, flavoured per category (a = 1 at the shot, easing to 0)
    const a = tw.anim, ph = 1 - a, wob = Math.sin(ph * Math.PI * 2.6) * a;
    const rot = !NO_ROTATE.has(tw.def.look.head);
    let bsx = 1, bsy = 1, hx = 0, hs = 1, jx = 0, jy = 0, spin = 0;
    switch (tw.def.cat) {
      case 'ranged': bsx = 1 + wob * 0.08; bsy = 1 - wob * 0.08; hx = -a * a * size * 0.32; break;              // sharp kick-back
      case 'siege': bsx = 1 + wob * 0.2; bsy = 1 - wob * 0.18; hx = -a * size * 0.22; jy = -Math.max(0, wob) * 4; break; // heavy thump
      case 'arcane': hs = 1 + Math.sin(ph * Math.PI) * 0.18 * (a > 0 ? 1 : 0); jy = -Math.sin(ph * Math.PI) * 5 * (a > 0 ? 1 : 0); spin = wob * 0.25; break; // float up & swell
      case 'tech': jx = (Math.random() - 0.5) * 3 * a; jy = (Math.random() - 0.5) * 3 * a; hx = -a * size * 0.18; hs = 1 + a * 0.06; break; // mechanical shudder
      case 'area': bsx = bsy = 1 + Math.sin(ph * Math.PI) * 0.16 * (a > 0 ? 1 : 0); spin = wob * 0.5; break;     // whole-body pulse + twist
      case 'support': jy = -Math.abs(Math.sin(ph * Math.PI * 2)) * 6 * a; bsx = 1 + wob * 0.1; bsy = 1 - wob * 0.1; break; // happy hop
    }
    const dis = tw.stunT > 0 && !tw.haunted;
    if (dis) { jx += (Math.random() - 0.5) * 2.4; jy += (Math.random() - 0.5) * 2.4; x.globalAlpha = Math.sin(t * 45 + tw.uid) > -0.2 ? 0.62 : 0.3; }
    { const sum = tw.tiers.reduce((p, c) => p + c, 0); const rec = this.tierSum.get(tw.uid); if (!rec) this.tierSum.set(tw.uid, { s: sum, t: -9 }); else if (sum > rec.s) { rec.s = sum; rec.t = t; }
      const hopT = t - (this.tierSum.get(tw.uid)?.t ?? -9); if (hopT >= 0 && hopT < 0.7) { const k = hopT / 0.7; jy -= Math.abs(Math.sin(k * Math.PI * 2)) * 11 * (1 - k); bsx *= 1 + Math.sin(k * Math.PI * 4) * 0.06 * (1 - k); }
      if (a <= 0 && !dis) bsy *= 1 + Math.sin(t * 2 + tw.uid * 1.7) * 0.012; }
    x.translate(jx, jy);
    if (a > 0 && tw.def.cat === 'arcane') { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a * 0.6; const rr = size * (1.2 + ph * 1.4); x.drawImage(glow(tw.def.look.glow), -rr, -rr, rr * 2, rr * 2); x.restore(); }
    if (a > 0 && (tw.def.cat === 'siege' || tw.def.cat === 'area')) { x.save(); x.globalAlpha = a * 0.5; x.strokeStyle = tw.def.cat === 'siege' ? 'rgba(255,240,210,0.9)' : tw.def.look.glow; x.lineWidth = 3 * a; x.beginPath(); x.ellipse(0, size * 0.55, size * (0.8 + ph * 0.9), size * (0.35 + ph * 0.4), 0, 0, 6.28); x.stroke(); x.restore(); }
    x.save(); x.translate(0, size * 0.5); x.scale(bsx, bsy); x.translate(0, -size * 0.5);
    drawTowerBase(x, tw.def, size, t, tw.tiers);
    x.save();
    if (rot) x.rotate(tw.angle + spin); else x.rotate(spin);
    if (rot) x.translate(hx, 0);
    if (hs !== 1) x.scale(hs, hs);
    drawTowerHead(x, tw.def, size, t, tw.recoil, tw.tiers, tw.e.count, tw.flash);
    drawUpgradeArt(x, tw.def, size, t, tw.tiers, tw.uid);
    if (a > 0.55 && rot && tw.def.cat !== 'support') { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = (a - 0.55) * 2; const g2 = size * 0.9; x.drawImage(glow(tw.def.look.glow), size * 0.7 - g2 / 2, -g2 / 2, g2, g2); x.restore(); }
    x.restore();
    x.restore();
    if (tw.def.id.startsWith('hero_')) {   // hero: gold ring and level badge
      x.save(); x.strokeStyle = '#ffd23a'; x.lineWidth = 3; x.globalAlpha = 0.7 + 0.2 * Math.sin(t * 3); x.beginPath(); x.arc(0, size * 0.1, size * 1.05, 0, 6.28); x.stroke();
      x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(size * 0.85, -size * 0.85, 11, 0, 6.28); x.fill(); x.fillStyle = '#4a2a00'; x.font = 'bold 13px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(tw.level), size * 0.85, -size * 0.85 + 1); x.restore();
    }
    // tier pips
    const cols = ['#ffd23a', '#5affc8', '#ff6aff'];
    for (let p = 0; p < 3; p++) {
      for (let i = 0; i < tw.tiers[p]; i++) {
        const px = (p - 1) * 11, py = size * 0.95 - i * 5.5 + 4;
        x.fillStyle = 'rgba(0,0,0,0.7)'; x.fillRect(px - 4.5, py - 2, 9, 5);
        x.fillStyle = cols[p]; x.fillRect(px - 3.5, py - 1, 7, 3);
      }
    }
    if (this.curG.upgradable(tw)) this.drawBuyGlow(size, t, tw.uid);
    if (tw.barrageT > 0 || tw.overT > 0) {
      x.save(); x.globalCompositeOperation = 'lighter'; x.rotate(t * 6);
      x.strokeStyle = tw.overT > 0 ? '#ffe66b' : '#ff5a36'; x.lineWidth = 2;
      for (let i = 0; i < 3; i++) { x.rotate(2.09); x.beginPath(); x.arc(0, 0, size + 6, 0, 1); x.stroke(); }
      x.restore();
    }
    if (tw.s.ability && tw.abilityCd <= 0) {
      x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.6 + Math.sin(t * 6) * 0.3;
      x.drawImage(glow('#fff07a'), size * 0.5, -size * 1.3, 16, 16); x.restore();
    }
    x.restore();
  }

  /** A moving green glow around a tower while it has an affordable upgrade. */



  // ── polish: birds, light, banners, combo ──
  private birds: { x: number; y: number; vx: number; vy: number; fly: number; wait: number; ph: number; col: string }[] = [];
  private tierSum = new Map<number, { s: number; t: number }>();
  private light: HTMLCanvasElement | null = null;
  private drawPolish(g: Game, dt: number, t: number) {
    const x = this.x;
    // birds: perch on the grass, scatter when something blows up nearby
    if (!g.calm && this.birds.length < 5) { const gx = 40 + Math.random() * (W - 80), gy = 40 + Math.random() * (H - 80); if (distToPaths(g.map, gx, gy) > 70) this.birds.push({ x: gx, y: gy, vx: 0, vy: 0, fly: 0, wait: Math.random() * 6, ph: Math.random() * 6, col: ['#8a6a4a', '#5a7a9a', '#9a4a4a', '#6a6a6a'][this.birds.length % 4] }); }
    const lb = g.lastBlast as any;
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const b = this.birds[i];
      if (b.wait > 0) { b.wait -= dt; continue; }
      if (!b.fly && (g.time - lb.t < 0.2 && Math.hypot(b.x - lb.x, b.y - lb.y) < 220 || g.shake > 6 && Math.random() < 0.05)) { b.fly = 1; const a = Math.atan2(b.y - lb.y, b.x - lb.x); b.vx = Math.cos(a) * 260 + (Math.random() - 0.5) * 80; b.vy = Math.sin(a) * 200 - 120; }
      if (b.fly) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 30 * dt; if (b.x < -40 || b.x > W + 40 || b.y < -40) { this.birds.splice(i, 1); continue; } }
      x.save(); x.translate(b.x, b.y);
      if (!b.fly) { x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(0, 4, 6, 2.5, 0, 0, 6.28); x.fill(); const pk = Math.max(0, Math.sin(t * 2 + b.ph)) > 0.9 ? 3 : 0; x.fillStyle = b.col; x.beginPath(); x.ellipse(0, 0, 5.5, 4, 0, 0, 6.28); x.fill(); x.beginPath(); x.arc(5, -3 + pk, 3, 0, 6.28); x.fill(); x.fillStyle = '#ffb02e'; x.beginPath(); x.moveTo(8, -3 + pk); x.lineTo(11, -2 + pk); x.lineTo(8, -1 + pk); x.fill(); }
      else { x.fillStyle = 'rgba(0,0,0,.14)'; x.beginPath(); x.ellipse(4, 16, 6, 2.2, 0, 0, 6.28); x.fill(); x.rotate(Math.atan2(b.vy, b.vx)); x.fillStyle = b.col; x.beginPath(); x.ellipse(0, 0, 6, 3, 0, 0, 6.28); x.fill(); const fl = Math.sin(t * 28 + b.ph) * 7; x.beginPath(); x.moveTo(-1, 0); x.lineTo(-4, -fl - 3); x.lineTo(3, 0); x.moveTo(-1, 0); x.lineTo(-4, fl + 3); x.lineTo(3, 0); x.fill(); }
      x.restore();
    }
    // soft vignette + slow light sweep
    if (!this.light) { const c = document.createElement('canvas'); c.width = 256; c.height = 154; const cx = c.getContext('2d')!; const v = cx.createRadialGradient(128, 77, 60, 128, 77, 170); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,10,30,.42)'); cx.fillStyle = v; cx.fillRect(0, 0, 256, 154); this.light = c; }
    x.drawImage(this.light, 0, 0, W, H);
    if (!g.calm) { x.save(); x.globalCompositeOperation = 'lighter'; const sw = ((t * 28) % (W + 600)) - 300; const lg = cg(x, 'sweep', () => { const q = x.createLinearGradient(-160, 0, 160, 0); q.addColorStop(0, 'rgba(255,244,200,0)'); q.addColorStop(0.5, 'rgba(255,244,200,0.05)'); q.addColorStop(1, 'rgba(255,244,200,0)'); return q; }); x.fillStyle = lg; x.save(); x.translate(sw, 0); x.transform(1, 0, -0.35, 1, 0, 0); x.fillRect(-160, 0, 320, H); x.restore(); x.restore(); }
    // boss warning: pulsing red edges
    if (g.bossT > 0) { const a = Math.min(1, g.bossT) * (0.35 + 0.25 * Math.sin(t * 9)); const rg = x.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95); rg.addColorStop(0, 'rgba(255,40,40,0)'); rg.addColorStop(1, `rgba(255,40,40,${a})`); x.fillStyle = rg; x.fillRect(0, 0, W, H); }
    // round banner sweep
    if (g.bannerT > 0) {
      const u = 1 - g.bannerT / 2.2; const ease = (k: number) => 1 - Math.pow(1 - k, 3); const inK = ease(Math.min(1, u / 0.18)), outK = u > 0.8 ? ease((u - 0.8) / 0.2) : 0;
      const bx = (inK - 1) * W - outK * W; const by = H * 0.3;
      x.save(); x.translate(bx, by); x.fillStyle = 'rgba(8,12,30,.78)'; x.fillRect(0, -44, W, 100); x.fillStyle = g.bannerCol; x.fillRect(0, -44, W, 4); x.fillRect(0, 52, W, 4);
      x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = "46px 'Lilita One', sans-serif"; x.shadowColor = g.bannerCol; x.shadowBlur = 18; x.fillText(g.bannerText, W / 2, 10); x.shadowBlur = 0;
      if (g.bannerSub) { x.fillStyle = g.bannerCol; x.font = "20px 'Lilita One', sans-serif"; x.fillText(g.bannerSub, W / 2, 40); }
      x.restore();
    }
    // combo counter
    if (g.combo >= 4) { const k = Math.min(1, g.comboT / 0.9); x.save(); x.globalAlpha = Math.min(1, k * 1.4); x.textAlign = 'right'; const sc = 1 + Math.max(0, g.comboT - 0.8) * 2.5; x.translate(W - 24, 120); x.scale(sc, sc); x.fillStyle = '#ffe066'; x.strokeStyle = '#6a3a00'; x.lineWidth = 5; x.font = "40px 'Lilita One', sans-serif"; x.strokeText('x' + g.combo, 0, 0); x.fillText('x' + g.combo, 0, 0); x.font = "14px 'Lilita One', sans-serif"; x.fillStyle = '#fff'; x.fillText('COMBO', 0, 18); x.restore(); }
  }

  private drawOp(x: CanvasRenderingContext2D, f: any, t: number, g: Game) {
    const d = FIELD_BY_ID[f.id]; const tier = g.fieldTier[f.id] ?? 0;
    const fly = f.id === 'recon';
    x.save();
    if (tier >= 1 && d.r > 0) { x.strokeStyle = withAlpha(d.color, 0.16 + 0.05 * tier); x.lineWidth = 1.5; x.setLineDash([5, 7]); x.lineDashOffset = -t * 12; x.beginPath(); x.arc(f.x, f.y, d.r * (['decoy', 'recon', 'golem', 'tarpit'].includes(f.id) && tier >= 1 ? 1.25 : 1), 0, 6.28); x.stroke(); x.setLineDash([]); }
    if (tier >= 3) { x.globalCompositeOperation = 'lighter'; x.drawImage(glow(d.color), f.x - 44, f.y - 44, 88, 88); x.globalCompositeOperation = 'source-over'; }
    x.translate(f.x, f.y + (fly ? -16 : 0));
    const mob = ['jeep', 'cart', 'hound', 'golem'].includes(f.id);
    if (mob) { if (f.id === 'jeep' || f.id === 'cart' || f.id === 'hound') x.scale(f.dir < 0 ? -1 : 1, 1); }
    const born = Math.min(1, (g.time - f.born) / 0.35); x.scale((0.5 + born * 0.5) * 1.3, (0.5 + born * 0.5) * 1.3); x.globalAlpha = born;
    const face = f.id === 'jeep' ? (f.dir < 0 ? Math.PI - f.face : f.face) : 0;
    drawFieldArt(x, f.id, t + f.uid, tier, face);
    x.restore();
    if (f.id === 'barricade' && f.hp < f.maxHp) { x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(f.x - 20, f.y + 22, 40, 5); x.fillStyle = f.hp / f.maxHp > 0.4 ? '#7aff9a' : '#ff5a5a'; x.fillRect(f.x - 19, f.y + 23, 38 * Math.max(0, f.hp / f.maxHp), 3); }
    if (f.id === 'spikes') { x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(f.x - 20, f.y + 18, 40, 4); x.fillStyle = '#e8ecf4'; x.fillRect(f.x - 19, f.y + 19, 38 * Math.min(1, f.charges / 64), 2); }
    for (let i = 0; i < tier; i++) { x.fillStyle = '#ffd23a'; x.strokeStyle = '#6a4a00'; x.lineWidth = 1; x.beginPath(); x.arc(f.x - (tier - 1) * 5 + i * 10, f.y + 32, 3.2, 0, 6.28); x.fill(); x.stroke(); }
  }

  private drawObjective(x: CanvasRenderingContext2D, g: Game, t: number) {
    const o = g.obj!;
    const bar = (cx: number, cy: number, w: number, k: number, col: string) => {
      x.fillStyle = 'rgba(0,0,0,.65)'; x.fillRect(cx - w / 2 - 1, cy - 1, w + 2, 7);
      x.fillStyle = col; x.fillRect(cx - w / 2, cy, w * Math.max(0, Math.min(1, k)), 5);
    };
    for (const b of o.beacons) {
      const k = o.hp / o.max, col = k > 0.6 ? '#7ae8ff' : k > 0.3 ? '#ffd23a' : '#ff6a5a';
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.4), fl = b.flash;
      x.save(); x.translate(b.x, b.y); x.scale(1.2, 1.2);
      // ground ring + glow
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5 + fl * 0.4;
      x.drawImage(glow(col), -52, -52 + 6, 104, 104);
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
      x.strokeStyle = withAlpha(col, 0.55 + 0.25 * pulse); x.lineWidth = 2.5; x.setLineDash([6, 6]); x.lineDashOffset = -t * 16;
      x.beginPath(); x.ellipse(0, 10, 30 + pulse * 2, 12 + pulse, 0, 0, 6.28); x.stroke(); x.setLineDash([]);
      // plinth
      x.fillStyle = '#39405a'; x.strokeStyle = '#161a2a'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(-17, 12); x.lineTo(-12, 3); x.lineTo(12, 3); x.lineTo(17, 12); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#4c5578'; x.fillRect(-11, 3, 22, 3);
      // crystal (floats and slowly bobs)
      const by = -14 + Math.sin(t * 2) * 2.5;
      x.translate(0, by);
      const gr = cg(x, 'cry:' + col + (fl > 0.3 ? 1 : 0), () => { const q = x.createLinearGradient(-9, -22, 9, 18); q.addColorStop(0, fl > 0.3 ? '#ffffff' : '#e8fcff'); q.addColorStop(0.5, col); q.addColorStop(1, '#2a4a7a'); return q; });
      x.fillStyle = gr; x.strokeStyle = withAlpha('#ffffff', 0.7); x.lineWidth = 1.5;
      x.beginPath(); x.moveTo(0, -24); x.lineTo(11, -4); x.lineTo(0, 20); x.lineTo(-11, -4); x.closePath(); x.fill(); x.stroke();
      x.beginPath(); x.moveTo(0, -24); x.lineTo(0, 20); x.moveTo(-11, -4); x.lineTo(11, -4); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1; x.stroke();
      if (!g.calm) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.3 + pulse * 0.25; x.drawImage(glow('#ffffff'), -22, -26, 44, 44); }
      x.restore();
      bar(b.x, b.y - 60, 54, k, col);
    }
    const c = o.cart;
    if (c) {
      const born = Math.min(1, (g.time - c.born) / 0.4);
      x.save(); x.translate(c.x, c.y); x.globalAlpha = born;
      x.scale(Math.cos(c.ang) < -0.2 ? -1.25 : 1.25, 1.25); // upright, facing the way it travels
      const bounce = Math.sin(t * 14) * 0.9; x.translate(0, bounce);
      const hurt = c.hit > 0;
      // shadow
      x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(0, 11, 17, 5, 0, 0, 6.28); x.fill();
      // wagon body
      x.fillStyle = hurt ? '#ff9a7a' : '#a8703a'; x.strokeStyle = '#3a2410'; x.lineWidth = 2;
      x.beginPath(); x.roundRect(-15, -9, 30, 16, 3); x.fill(); x.stroke();
      x.fillStyle = hurt ? '#ffc0a0' : '#c58a4a'; x.fillRect(-13, -7, 26, 4);
      // cargo crates and a banner
      x.fillStyle = '#7cc86a'; x.fillRect(-10, -15, 9, 7); x.strokeRect(-10, -15, 9, 7);
      x.fillStyle = '#ffd23a'; x.fillRect(2, -13, 8, 5); x.strokeRect(2, -13, 8, 5);
      x.strokeStyle = '#3a2410'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(13, -9); x.lineTo(13, -24); x.stroke();
      x.fillStyle = '#ff5a5a'; x.beginPath(); x.moveTo(13, -24); x.lineTo(24 + Math.sin(t * 8) * 1.5, -20); x.lineTo(13, -16); x.closePath(); x.fill();
      // wheels
      for (const wx of [-9, 9]) {
        x.save(); x.translate(wx, 8); x.rotate(t * 6); x.fillStyle = '#2a2a34'; x.strokeStyle = '#c8ccd8'; x.lineWidth = 1.5;
        x.beginPath(); x.arc(0, 0, 5.5, 0, 6.28); x.fill(); x.stroke();
        x.beginPath(); x.moveTo(-5, 0); x.lineTo(5, 0); x.moveTo(0, -5); x.lineTo(0, 5); x.stroke(); x.restore();
      }
      x.restore();
      bar(c.x, c.y - 42, 40, c.hp / c.maxHp, c.hp / c.maxHp > 0.5 ? '#7aff9a' : c.hp / c.maxHp > 0.25 ? '#ffd23a' : '#ff5a5a');
    }
  }

  private drawAim(x: CanvasRenderingContext2D, g: Game, t: number) {
    const a = g.aim!;
    if (a.dep) {
      const fd = FIELD_BY_ID[a.id]; const c = g.deployCheck(a.id, a.x, a.y); const col = c.ok ? '#7aff9a' : '#ff6a6a'; const ft = g.fieldTier[a.id] ?? 0;
      x.save(); if (fd.r > 0) { x.fillStyle = withAlpha(col, 0.1); x.strokeStyle = withAlpha(col, 0.7); x.lineWidth = 2; x.setLineDash([10, 8]); x.lineDashOffset = -t * 30; x.beginPath(); x.arc(c.x, c.y, fd.r * (ft >= 1 && ['decoy', 'recon', 'golem', 'tarpit'].includes(a.id) ? 1.25 : 1), 0, 6.28); x.fill(); x.stroke(); x.setLineDash([]); }
      x.translate(c.x, c.y + (a.id === 'recon' ? -16 : 0)); x.globalAlpha = 0.85; drawFieldArt(x, a.id, t, ft, 0); x.restore();
      x.save(); x.strokeStyle = col; x.lineWidth = 3; x.beginPath(); x.arc(c.x, c.y, 30 + Math.sin(t * 6) * 2, 0, 6.28); x.stroke(); x.restore();
      if (!c.ok) { x.save(); x.fillStyle = '#ffb0b0'; x.font = 'bold 14px sans-serif'; x.textAlign = 'center'; x.fillText(c.why, c.x, c.y - 42); x.restore(); }
      return;
    }
    const d = STRIKE_BY_ID[a.id]; const tier = g.strikeTier[a.id] ?? 0;
    const R = d.mode === 'area' ? strikeRadius(d, tier) : d.r * (tier >= 1 ? 1.2 : 1);
    x.save();
    x.fillStyle = withAlpha(d.color, 0.14); x.strokeStyle = withAlpha(d.color2, 0.9); x.lineWidth = 3; x.setLineDash([12, 8]); x.lineDashOffset = -t * 40;
    if (d.mode === 'area') { x.beginPath(); x.arc(a.x, a.y, R, 0, 6.28); x.fill(); x.stroke(); x.setLineDash([]); x.save(); x.translate(a.x, a.y); x.rotate(t * 1.4); x.strokeStyle = withAlpha(d.color2, 0.8); x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(R * 0.82, 0); x.lineTo(R * 0.98 + Math.sin(t * 5) * 4, 0); x.stroke(); } x.restore(); x.strokeStyle = withAlpha(d.color2, 0.9); x.beginPath(); x.arc(a.x, a.y, 5, 0, 6.28); x.fillStyle = d.color2; x.fill(); x.beginPath(); x.moveTo(a.x - 16, a.y); x.lineTo(a.x + 16, a.y); x.moveTo(a.x, a.y - 16); x.lineTo(a.x, a.y + 16); x.stroke(); }
    else if (d.mode === 'sweepH') { x.fillRect(0, a.y - R, W, R * 2); x.strokeRect(0, a.y - R, W, R * 2); x.setLineDash([]); x.fillStyle = withAlpha(d.color2, 0.85); for (let i = 0; i < 6; i++) { const ax = ((t * 220 + i * 200) % W); x.beginPath(); x.moveTo(ax, a.y - 12); x.lineTo(ax + 22, a.y); x.lineTo(ax, a.y + 12); x.closePath(); x.fill(); } }
    else if (d.mode === 'sweepV') { x.fillRect(a.x - R, 0, R * 2, H); x.strokeRect(a.x - R, 0, R * 2, H); x.setLineDash([]); x.fillStyle = withAlpha(d.color2, 0.85); for (let i = 0; i < 5; i++) { const ay = ((t * 180 + i * 160) % H); x.beginPath(); x.moveTo(a.x - 12, ay); x.lineTo(a.x, ay + 22); x.lineTo(a.x + 12, ay); x.closePath(); x.fill(); } }
    x.restore();
  }

  private drawZone(x: CanvasRenderingContext2D, z: Zone, t: number, g: Game) {
    const d = STRIKE_BY_ID[z.id]; const k = Math.min(1, z.t / z.dur), fade = Math.max(0, Math.min(1, (z.dur - z.t) / 0.5));
    x.save();
    const disc = (col: string, a: number, r = z.r) => { x.fillStyle = withAlpha(col, a); x.beginPath(); x.arc(z.x, z.y, Math.max(0, r), 0, 6.28); x.fill(); };
    const rim = (col: string, a: number, w = 3, r = z.r, dash?: number[]) => { x.strokeStyle = withAlpha(col, a); x.lineWidth = w; if (dash) x.setLineDash(dash); x.beginPath(); x.arc(z.x, z.y, Math.max(0, r), 0, 6.28); x.stroke(); x.setLineDash([]); };
    switch (z.kind) {
      case 'napalm': disc('#ff4a1a', 0.22 * fade); x.globalCompositeOperation = 'lighter'; disc('#ff9a2a', 0.12 * fade, z.r * 0.8); rim('#ffc83a', 0.7 * fade, 3, z.r, [10, 8]); break;
      case 'cryo': disc('#bff4ff', 0.25 * fade); rim('#ffffff', 0.8 * fade, 3); break;
      case 'rewind': {
        disc('#7a3aff', 0.16 * fade); rim('#b06aff', 0.9 * fade, 4, z.r, [14, 10]);
        for (let i = 0; i < 3; i++) { const a = -t * 3 + i * 2.09; x.strokeStyle = withAlpha('#7affea', 0.8 * fade); x.lineWidth = 3; x.beginPath(); x.arc(z.x, z.y, z.r * 0.6, a, a + 0.9); x.stroke(); const ax = z.x + Math.cos(a) * z.r * 0.6, ay = z.y + Math.sin(a) * z.r * 0.6; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + Math.cos(a + 1.2) * 12, ay + Math.sin(a + 1.2) * 12); x.stroke(); }
        break;
      }
      case 'stasis': { disc('#cff6ff', 0.18 * fade); rim('#ffffff', 0.85 * fade, 3); x.strokeStyle = withAlpha('#ffffff', 0.5 * fade); x.lineWidth = 2; x.beginPath(); x.arc(z.x - z.r * 0.3, z.y - z.r * 0.3, z.r * 0.6, 3.6, 4.6); x.stroke(); break; }
      case 'singularity': {
        const g2 = x.createRadialGradient(z.x, z.y, 4, z.x, z.y, z.r); g2.addColorStop(0, withAlpha('#05010c', 0.95 * fade)); g2.addColorStop(0.25, withAlpha('#2a0a5a', 0.6 * fade)); g2.addColorStop(1, withAlpha('#8a3aff', 0));
        x.fillStyle = g2; x.beginPath(); x.arc(z.x, z.y, z.r, 0, 6.28); x.fill();
        for (let i = 0; i < 3; i++) { x.strokeStyle = withAlpha(i % 2 ? '#e0b0ff' : '#8a3aff', 0.7 * fade); x.lineWidth = 3; x.beginPath(); for (let a = 0; a < 4.6; a += 0.2) { const rr = 12 + a * z.r * 0.17; const aa = a - t * 4 + i * 2.09; x.lineTo(z.x + Math.cos(aa) * rr, z.y + Math.sin(aa) * rr); } x.stroke(); }
        break;
      }
      case 'emp': rim('#9af0ff', 0.7 * (1 - k), 3, z.r * (0.3 + k * 0.7)); disc('#4ad8ff', 0.1 * (1 - k)); break;
      case 'thunder': disc('#9ad0ff', 0.12 * (1 - k)); break;
      case 'pinata': { const cols = ['#ff6ac8', '#ffe066', '#4ad8ff', '#7aff9a']; for (let i = 0; i < 24; i++) { const a = i * 0.26 + z.id.length, rr = z.r * (0.2 + k * 0.9) * (0.5 + (i % 5) * 0.12); x.fillStyle = withAlpha(cols[i % 4], 1 - k); x.save(); x.translate(z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr + k * k * 50); x.rotate(t * 5 + i); x.fillRect(-3, -2, 6, 4); x.restore(); } break; }
      case 'shove': for (let i = 0; i < 3; i++) rim('#ffffff', 0.7 * (1 - k), 4, z.r * (0.4 + k * 0.8 + i * 0.12)); break;
      case 'carpet': case 'sunbeam': {
        const h = z.kind === 'carpet'; x.globalCompositeOperation = 'lighter';
        const run = (kk: number, delay: number) => {
          const u = (z.t - delay) / 1.3; if (u < 0 || u > 1) return; const pos = h ? -40 + (W + 80) * (kk ? 1 - u : u) : -30 + (H + 60) * (kk ? 1 - u : u);
          if (h) {
            x.save(); x.translate(pos, z.y - z.r - 40); x.scale(kk ? -1 : 1, 1); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#d8dce8'; x.strokeStyle = '#2a2c36'; x.lineWidth = 2;
            x.beginPath(); x.moveTo(-34, 0); x.lineTo(22, -8); x.lineTo(40, 0); x.lineTo(22, 8); x.closePath(); x.fill(); x.stroke(); x.fillStyle = d.color; x.beginPath(); x.moveTo(-4, -4); x.lineTo(-18, -26); x.lineTo(-6, -26); x.lineTo(10, -4); x.fill(); x.beginPath(); x.moveTo(-4, 4); x.lineTo(-18, 26); x.lineTo(-6, 26); x.lineTo(10, 4); x.fill(); x.restore();
            x.fillStyle = withAlpha(d.color, 0.25); x.fillRect(Math.min(pos, kk ? W : 0), z.y - z.r, Math.abs(pos - (kk ? W : 0)), z.r * 2);
          } else {
            x.fillStyle = withAlpha('#fff3a0', 0.18); x.fillRect(z.x - z.r, Math.min(pos, kk ? H : 0), z.r * 2, Math.abs(pos - (kk ? H : 0)));
            x.fillStyle = withAlpha('#ff8a3a', 0.9); x.fillRect(z.x - z.r, pos - 5, z.r * 2, 10); x.fillStyle = '#fff'; x.fillRect(z.x - z.r, pos - 2, z.r * 2, 4);
          }
        };
        run(0, 0); if (z.tier >= 3) run(1, 0.35); break;
      }
      case 'nuke': { x.globalCompositeOperation = 'lighter'; const a = z.t < 0.25 ? 1 : Math.max(0, 1 - (z.t - 0.25) / 1.5); x.fillStyle = withAlpha('#fff6c0', a * 0.9); x.fillRect(0, 0, W, H); const r = Math.min(W, H) * 0.9 * Math.min(1, z.t * 1.6); x.fillStyle = withAlpha('#ff8a2a', a * 0.6); x.beginPath(); x.arc(z.x, z.y, r, 0, 6.28); x.fill(); rim('#ffd23a', a, 10, r); break; }
      case 'whiteout': { const a = Math.sin(Math.min(1, k) * Math.PI); x.fillStyle = withAlpha('#dff8ff', a * 0.4); x.fillRect(0, 0, W, H); for (let i = 0; i < 30; i++) { const sx = ((i * 97 + t * 400) % (W + 100)) - 50, sy = ((i * 61 + t * 160 + i * i) % (H + 40)); x.fillStyle = withAlpha('#ffffff', a); x.fillRect(sx, sy, 3, 3); } break; }
      case 'meteors': if (z.list) for (const m of z.list) {
        if (m.t < 0) continue; const u = Math.max(0, 1 - (m.t - z.t) / 0.9);
        if (u <= 0) continue; x.strokeStyle = withAlpha('#ff6a2a', 0.4 + u * 0.5); x.lineWidth = 2; x.beginPath(); x.arc(m.x, m.y, 70 * (1.4 - u * 0.4), 0, 6.28); x.stroke();
        const mx = m.x - 240 * (1 - u), my = m.y - 520 * (1 - u); x.globalCompositeOperation = 'lighter'; x.drawImage(glow('#ff8a2a'), mx - 38, my - 38, 76, 76); x.drawImage(glow('#fff4a0'), mx - 14, my - 14, 28, 28); x.globalCompositeOperation = 'source-over';
        g.part(mx, my, 0, 0, 0.3, 12, 3, '#ff6a1a', 4, 0, 0, true);
      } break;
    }
    x.restore();
  }

  private drawBuyGlow(size: number, t: number, uid: number) {
    const x = this.x, rr = size + 11, a0 = t * 2.6 + uid;
    x.save(); x.globalCompositeOperation = 'lighter';
    x.globalAlpha = 0.28 + 0.12 * Math.sin(t * 4 + uid);
    x.drawImage(glow('#5aff9a'), -rr * 1.35, -rr * 1.35, rr * 2.7, rr * 2.7);
    // a wide faint stroke under the bright one stands in for a blur: shadowBlur re-blurs every frame, per tower, and was the slowest thing on the board
    x.lineCap = 'round'; x.strokeStyle = '#3dff8a'; x.globalAlpha = 0.22; x.lineWidth = 8;
    x.beginPath(); x.arc(0, 0, rr, a0, a0 + 1.5); x.stroke(); x.beginPath(); x.arc(0, 0, rr, a0 + Math.PI, a0 + Math.PI + 1.1); x.stroke();
    x.strokeStyle = '#9dffc4'; x.globalAlpha = 0.95;
    x.lineWidth = 3.2; x.beginPath(); x.arc(0, 0, rr, a0, a0 + 1.5); x.stroke();
    x.lineWidth = 2.2; x.beginPath(); x.arc(0, 0, rr, a0 + Math.PI, a0 + Math.PI + 1.1); x.stroke();
    x.globalAlpha = 0.35; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, rr, 0, 6.28); x.stroke();
    x.restore();
  }
  /** Path-coloured hardware that grows with every purchased tier: studs (gold), side pods (teal), crest crystals (magenta). */
  private drawUpgradeKit(tw: Tower, size: number, t: number, cols: string[]) {
    const x = this.x;
    for (let p = 0; p < 3; p++) {
      const n = Math.min(2, tw.tiers[p]); if (!n) continue;   // tiers 3-4 get unit-specific hardware instead (upgradeArt.ts)
      const c = cols[p];
      x.save();
      if (p === 0) {          // studs riveted round the base rim, plus a bright rim at tier 3+
        if (n >= 3) { x.strokeStyle = c; x.globalAlpha = 0.85; x.lineWidth = n >= 4 ? 3 : 2; x.beginPath(); x.arc(0, 2, size * 1.04, 0, 6.28); x.stroke(); x.globalAlpha = 1; }
        for (let i = 0; i < n * 2; i++) { const a = Math.PI * 0.15 + (i / (n * 2)) * Math.PI * 0.7 + Math.PI; x.fillStyle = '#3a2a08'; x.beginPath(); x.arc(Math.cos(a) * size * 1.04, 2 + Math.sin(a) * size * 1.04, 3.1, 0, 6.28); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(Math.cos(a) * size * 1.04, 2 + Math.sin(a) * size * 1.04, 2, 0, 6.28); x.fill(); }
      } else if (p === 1) {   // glowing side pods
        for (let i = 0; i < n; i++) {
          const side = i % 2 ? 1 : -1, px = side * (size * 1.08 + (i >> 1) * 6), py = -size * 0.2 + (i >> 1) * 9;
          x.fillStyle = '#10302c'; x.beginPath(); x.roundRect(px - 4.5, py - 6, 9, 12, 3); x.fill();
          x.fillStyle = c; x.globalAlpha = 0.7 + 0.3 * Math.sin(t * 5 + i); x.beginPath(); x.arc(px, py, 2.6, 0, 6.28); x.fill(); x.globalAlpha = 1;
        }
      } else {                // crest of crystals above the head
        for (let i = 0; i < n; i++) {
          const k = n === 1 ? 0 : (i / (n - 1) - 0.5), cx = k * size * 1.3, cy = -size * 1.02 - (1 - Math.abs(k) * 1.4) * 5, h = 7 + (n >= 3 ? 2 : 0);
          x.fillStyle = c; x.strokeStyle = '#fff'; x.lineWidth = 1; x.globalAlpha = 0.95;
          x.beginPath(); x.moveTo(cx, cy - h); x.lineTo(cx + 4, cy); x.lineTo(cx, cy + h * 0.45); x.lineTo(cx - 4, cy); x.closePath(); x.fill(); x.stroke();
        }
      }
      if (false as boolean) {           // (halo replaced by the capstone glow in upgradeArt)
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.7; x.strokeStyle = c; x.lineWidth = 2; x.setLineDash([5, 9]); x.lineDashOffset = -t * (30 + p * 12) * (p === 1 ? -1 : 1);
        x.beginPath(); x.arc(0, 0, size + 15 + p * 3, 0, 6.28); x.stroke(); x.setLineDash([]);
      }
      x.restore();
    }
  }

  private drawSpike(s: { x: number; y: number; kind: string; rot: number; life: number; max: number; pierce: number; seed: number }, t: number) {
    const x = this.x;
    x.save(); x.translate(s.x, s.y);
    const fade = Math.min(1, s.life / 2);
    x.globalAlpha = fade;
    if (s.kind === 'mine') {
      x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.ellipse(2, 3, 9, 5, 0, 0, 6.28); x.fill();
      const gr = cg(x, 'mine', () => { const q = x.createRadialGradient(-2, -2, 1, 0, 0, 8); q.addColorStop(0, '#8a8a6a'); q.addColorStop(1, '#2a2a1a'); return q; });
      x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 7.5, 0, 6.28); x.fill();
      x.fillStyle = '#555'; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; x.fillRect(Math.cos(a) * 7 - 1.5, Math.sin(a) * 7 - 1.5, 3, 3); }
      const on = Math.sin(t * 8 + s.seed * 10) > 0.3;
      x.fillStyle = on ? '#ff3a3a' : '#5a1010'; x.beginPath(); x.arc(0, 0, 2.5, 0, 6.28); x.fill();
      if (on) { x.globalCompositeOperation = 'lighter'; x.drawImage(glow('#ff3a3a'), -8, -8, 16, 16); }
    } else {
      x.rotate(s.rot);
      const n = Math.max(3, Math.min(7, Math.ceil(s.pierce / 3)));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.28 + s.seed, d = i === 0 ? 0 : 5;
        x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.rotate(a * 2);
        x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.moveTo(1, 5); x.lineTo(5, 7); x.lineTo(1, 9); x.fill();
        x.fillStyle = '#d8dce4'; x.beginPath(); x.moveTo(0, -6); x.lineTo(4, 3); x.lineTo(-4, 3); x.closePath(); x.fill();
        x.fillStyle = '#7a7e8a'; x.beginPath(); x.moveTo(0, -6); x.lineTo(4, 3); x.lineTo(0, 3); x.closePath(); x.fill();
        x.restore();
      }
    }
    x.restore();
  }

  private sawBlade(cx: number, cy: number, r: number, a: number, col: string, hot: boolean) {
    const x = this.x;
    x.save(); x.translate(cx, cy); x.rotate(a);
    if (hot) { x.save(); x.globalCompositeOperation = 'lighter'; x.drawImage(glow('#ff6a1a'), -r * 1.8, -r * 1.8, r * 3.6, r * 3.6); x.restore(); }
    x.fillStyle = col; x.beginPath();
    for (let i = 0; i < 16; i++) { const aa = (i / 16) * 6.28; const rr = i % 2 ? r : r * 0.78; x.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
    x.closePath(); x.fill();
    x.fillStyle = '#555'; x.beginPath(); x.arc(0, 0, r * 0.3, 0, 6.28); x.fill();
    x.globalAlpha = 0.35; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, r * 0.65, 0, 2); x.stroke();
    x.restore();
  }

  private drone(px: number, py: number, a: number, t: number, wtier: number) {
    const x = this.x;
    x.fillStyle = 'rgba(0,0,0,0.2)'; x.beginPath(); x.ellipse(px + 8, py + 16, 9, 4, 0, 0, 6.28); x.fill();
    x.save(); x.translate(px, py); x.rotate(a);
    x.strokeStyle = '#2a3040'; x.lineWidth = 2;
    for (const [dx, dy] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) {
      x.beginPath(); x.moveTo(0, 0); x.lineTo(dx, dy); x.stroke();
      x.fillStyle = 'rgba(200,220,255,0.35)'; x.beginPath(); x.arc(dx, dy, 4.5, 0, 6.28); x.fill();
      x.strokeStyle = 'rgba(255,255,255,0.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(dx + Math.cos(t * 40) * 4, dy + Math.sin(t * 40) * 4); x.lineTo(dx - Math.cos(t * 40) * 4, dy - Math.sin(t * 40) * 4); x.stroke(); x.strokeStyle = '#2a3040'; x.lineWidth = 2;
    }
    x.fillStyle = wtier >= 3 ? '#3a1a2a' : '#4a5260'; x.beginPath(); x.ellipse(0, 0, 6, 4, 0, 0, 6.28); x.fill();
    x.fillStyle = wtier >= 3 ? '#ff3a6a' : '#7affa0'; x.beginPath(); x.arc(3, 0, 1.8, 0, 6.28); x.fill();
    x.restore();
  }

  private drawProj(kind: string, px: number, py: number, rot: number, size: number, life: number, t: number) {
    const x = this.x;
    x.save(); x.translate(px, py); x.rotate(rot);
    switch (kind) {
      case 'needle': case 'arrow': case 'shard': case 'tack': case 'iceshard': {
        const len = kind === 'shard' ? 6 : kind === 'tack' ? 7 : 12;
        if (kind === 'iceshard') { x.globalCompositeOperation = 'lighter'; x.drawImage(glow('#9fe8ff'), -10, -10, 20, 20); }
        x.strokeStyle = 'rgba(255,255,255,0.25)'; x.lineWidth = 2; line(x, -len * 2, 0, -len * 0.5, 0);
        x.fillStyle = kind === 'arrow' ? '#8a5a2a' : kind === 'iceshard' ? '#bff4ff' : '#9aa0aa'; x.fillRect(-len * 0.6, -1.2, len, 2.4);
        x.fillStyle = kind === 'iceshard' ? '#ffffff' : '#e8ecf4'; x.beginPath(); x.moveTo(len * 0.4, -2.5); x.lineTo(len * 0.9, 0); x.lineTo(len * 0.4, 2.5); x.fill();
        if (kind === 'arrow' || kind === 'needle') { x.fillStyle = kind === 'arrow' ? '#ff5a5a' : '#ffd36b'; x.beginPath(); x.moveTo(-len * 0.6, 0); x.lineTo(-len * 0.9, -3); x.lineTo(-len * 0.4, 0); x.lineTo(-len * 0.9, 3); x.fill(); }
        break;
      }
      case 'harpoon': {
        x.fillStyle = '#6a4a2a'; x.fillRect(-16, -1.8, 20, 3.6);
        x.fillStyle = '#c8ccd8'; x.beginPath(); x.moveTo(4, -5); x.lineTo(14, 0); x.lineTo(4, 5); x.lineTo(7, 0); x.fill();
        x.strokeStyle = '#c8ccd8'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(6, -4); x.lineTo(2, -7); x.moveTo(6, 4); x.lineTo(2, 7); x.stroke();
        break;
      }
      case 'wisp': {
        x.rotate(-rot);
        x.globalCompositeOperation = 'lighter';
        x.drawImage(glow('#c070ff'), -22, -22, 44, 44);
        x.drawImage(glow('#ffffff'), -7, -7, 14, 14);
        for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.09; x.drawImage(glow('#ff9aff'), Math.cos(a) * 10 - 4, Math.sin(a) * 10 - 4, 8, 8); }
        break;
      }
      case 'hammer': {
        x.globalCompositeOperation = 'lighter'; x.drawImage(glow('#ff7a2a'), -20, -20, 40, 40); x.globalCompositeOperation = 'source-over';
        x.fillStyle = '#6a4a2a'; x.fillRect(-2, -2, 16, 4);
        x.fillStyle = '#5a5a66'; x.fillRect(-8, -7, 10, 14);
        x.fillStyle = '#ff9a4a'; x.fillRect(-8, -7, 3, 14);
        break;
      }
      case 'bolt': {
        x.strokeStyle = 'rgba(255,240,200,0.3)'; x.lineWidth = 4; line(x, -40, 0, -10, 0);
        x.fillStyle = '#8a5a2b'; x.fillRect(-14, -2, 22, 4);
        x.fillStyle = '#d9d0c0'; x.beginPath(); x.moveTo(8, -5); x.lineTo(18, 0); x.lineTo(8, 5); x.fill();
        x.fillStyle = '#c03a3a'; x.beginPath(); x.moveTo(-14, 0); x.lineTo(-19, -5); x.lineTo(-10, 0); x.lineTo(-19, 5); x.fill();
        break;
      }
      case 'bullet': case 'dronebullet': {
        x.globalCompositeOperation = 'lighter';
        const c = kind === 'bullet' ? '#ffd36b' : '#7affa0';
        x.strokeStyle = withAlpha(c, 0.4); x.lineWidth = 4; line(x, -16, 0, 2, 0);
        x.strokeStyle = '#ffffff'; x.lineWidth = 1.5; line(x, -10, 0, 3, 0);
        break;
      }
      case 'glaive': case 'saw': {
        const r = kind === 'saw' ? 8 : 9;
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.6; x.drawImage(glow('#9fe8ff'), -r * 2, -r * 2, r * 4, r * 4); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
        x.fillStyle = '#e0f8ff';
        for (let i = 0; i < 3; i++) { x.rotate(2.094); x.beginPath(); x.moveTo(0, -2); x.quadraticCurveTo(r * 0.7, -r * 0.6, r * 1.1, 0); x.lineTo(0, 2); x.fill(); }
        x.fillStyle = '#3a6b8a'; x.beginPath(); x.arc(0, 0, 2.5, 0, 6.28); x.fill();
        break;
      }
      case 'bomb': case 'bomblet': {
        const r = kind === 'bomb' ? 7 : 4;
        x.rotate(-rot);
        const gr = cg(x, 'bomb:' + Math.round(r * 10), () => { const q = x.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r); q.addColorStop(0, '#6a6a7a'); q.addColorStop(1, '#111'); return q; });
        x.fillStyle = gr; x.beginPath(); x.arc(0, 0, r, 0, 6.28); x.fill();
        x.strokeStyle = '#c8a060'; x.lineWidth = 1.5; line(x, r * 0.5, -r * 0.5, r, -r * 1.1);
        x.globalCompositeOperation = 'lighter'; x.drawImage(glow('#ffd23a'), r - 5, -r * 1.1 - 5, 10, 10);
        break;
      }
      case 'rocket': case 'minirocket': {
        const s = kind === 'rocket' ? 1 : 0.6;
        x.scale(s, s);
        x.globalCompositeOperation = 'lighter'; x.drawImage(glow('#ff9a3a'), -24, -9, 18, 18); x.globalCompositeOperation = 'source-over';
        x.fillStyle = '#ddd'; x.fillRect(-8, -2.5, 14, 5);
        x.fillStyle = '#ff3a3a'; x.beginPath(); x.moveTo(6, -2.5); x.lineTo(11, 0); x.lineTo(6, 2.5); x.fill();
        x.fillStyle = '#555'; x.beginPath(); x.moveTo(-8, -2.5); x.lineTo(-11, -5); x.lineTo(-5, -2.5); x.moveTo(-8, 2.5); x.lineTo(-11, 5); x.lineTo(-5, 2.5); x.fill();
        break;
      }
      case 'orb': case 'plasma': case 'plasmalet': {
        const c = kind === 'orb' ? '#d080ff' : '#5affd8';
        const r = kind === 'plasma' ? 10 : kind === 'plasmalet' ? 5 : 7;
        x.globalCompositeOperation = 'lighter';
        x.drawImage(glow(c), -r * 2.4, -r * 2.4, r * 4.8, r * 4.8);
        x.drawImage(glow('#ffffff'), -r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
        x.rotate(t * 10);
        x.strokeStyle = withAlpha('#ffffff', 0.6); x.lineWidth = 1.2; x.beginPath(); x.arc(0, 0, r * 0.9, 0, 2); x.stroke();
        break;
      }
      case 'flame': {
        const k = Math.max(0, life) / 0.4;
        const r = 8 + (1 - k) * 12;
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, k * 2);
        x.drawImage(glow(k > 0.5 ? '#ffd23a' : '#ff5a1a'), -r, -r, r * 2, r * 2);
        break;
      }
      case 'glue': {
        x.fillStyle = '#c8ff5a'; x.beginPath(); x.ellipse(0, 0, 6, 4.5, 0, 0, 6.28); x.fill();
        x.fillStyle = 'rgba(255,255,255,0.6)'; x.beginPath(); x.arc(-1, -1.5, 1.6, 0, 6.28); x.fill();
        x.fillStyle = 'rgba(200,255,90,0.5)'; x.beginPath(); x.arc(-8, 0, 3, 0, 6.28); x.fill();
        break;
      }
      case 'gust': {
        x.globalCompositeOperation = 'lighter';
        x.rotate(t * 12);
        for (let i = 0; i < 3; i++) { x.rotate(2.09); x.strokeStyle = 'rgba(220,245,255,0.7)'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 10 + i * 4, 0, 1.6); x.stroke(); }
        x.drawImage(glow('rgba(220,245,255,0.6)'), -20, -20, 40, 40);
        break;
      }
      case 'mine': case 'spike': {
        x.fillStyle = '#ccc'; x.beginPath(); x.arc(0, 0, 4, 0, 6.28); x.fill();
        break;
      }
      default: {
        x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, size * 0.4, 0, 6.28); x.fill();
      }
    }
    x.restore();
  }

  private iceField(cx: number, cy: number, r: number, a: number, seed: number, t: number) {
    const x = this.x;
    x.save(); x.globalAlpha = a;
    const g = x.createRadialGradient(cx, cy, 2, cx, cy, r);
    g.addColorStop(0, 'rgba(240,252,255,0.85)'); g.addColorStop(0.7, 'rgba(160,220,255,0.6)'); g.addColorStop(1, 'rgba(160,220,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.28); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 1.2;
    for (let i = 0; i < 7; i++) {
      const ang = seed * 10 + i * 0.9, rr = r * (0.3 + ((i * 37) % 10) / 16);
      const px = cx + Math.cos(ang) * rr, py = cy + Math.sin(ang) * rr * 0.8;
      x.fillStyle = '#e8faff';
      x.beginPath(); x.moveTo(px, py - 7); x.lineTo(px + 3, py); x.lineTo(px, py + 2); x.lineTo(px - 3, py); x.closePath(); x.fill();
    }
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = a * (0.25 + Math.sin(t * 3 + seed * 9) * 0.1);
    x.drawImage(glow('#9fe8ff'), cx - r, cy - r, r * 2, r * 2);
    x.restore();
  }
  private web(cx: number, cy: number, ang: number, a: number, pierce: number) {
    const x = this.x;
    x.save(); x.translate(cx, cy); x.rotate(ang + Math.PI / 2); x.globalAlpha = a;
    const hw = PATH_W / 2 + 6;
    x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-hw, 3); x.lineTo(hw, 3); x.stroke();
    x.strokeStyle = '#eaffc0'; x.lineWidth = 1.4;
    for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(-hw, i * 3); x.quadraticCurveTo(0, i * 3 + 4, hw, i * 3); x.stroke(); }
    for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * hw / 3.2, -8); x.lineTo(i * hw / 3.2 + 2, 8); x.stroke(); }
    x.fillStyle = '#c8ff5a'; for (const sx of [-hw, hw]) { x.beginPath(); x.arc(sx, 0, 4, 0, 6.28); x.fill(); }
    if (pierce > 0) { x.fillStyle = 'rgba(200,255,90,0.5)'; x.beginPath(); x.arc(0, 2, 3, 0, 6.28); x.fill(); }
    x.restore();
  }
  private tank(cx: number, cy: number, ang: number, t: number, tiers: number[]) {
    const x = this.x;
    x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.ellipse(cx + 3, cy + 5, 15, 10, 0, 0, 6.28); x.fill();
    x.save(); x.translate(cx, cy); x.rotate(ang);
    x.fillStyle = '#2a2a1a'; x.fillRect(-13, -11, 26, 6); x.fillRect(-13, 5, 26, 6);
    x.fillStyle = '#5a5a3a'; for (let i = 0; i < 6; i++) { const o = ((i * 5 + t * 40) % 26) - 13; x.fillRect(o, -11, 2, 6); x.fillRect(o, 5, 2, 6); }
    const g = cg(x, 'belt', () => { const q = x.createLinearGradient(0, -7, 0, 7); q.addColorStop(0, '#9a9a5a'); q.addColorStop(1, '#4a4a2a'); return q; });
    x.fillStyle = g; x.fillRect(-11, -7, 22, 14);
    x.fillStyle = '#3a3a20'; x.beginPath(); x.arc(-2, 0, 6, 0, 6.28); x.fill();
    x.fillStyle = tiers[0] >= 3 ? '#ffd23a' : '#7a7a4a'; x.fillRect(-14, -3, 5, 6);
    const on = Math.sin(t * 8) > 0;
    x.fillStyle = on ? '#ff3a3a' : '#5a1010'; x.beginPath(); x.arc(7, 0, 2.2, 0, 6.28); x.fill();
    if (on) { x.globalCompositeOperation = 'lighter'; x.drawImage(glow('#ff3a3a'), -1, -8, 16, 16); }
    x.restore();
  }
  private roller(cx: number, cy: number, r: number, rot: number, a: number) {
    const x = this.x;
    x.save(); x.globalAlpha = a;
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.ellipse(cx + 4, cy + r * 0.7, r, r * 0.4, 0, 0, 6.28); x.fill();
    x.globalCompositeOperation = 'lighter';
    x.drawImage(glow('#2ab8ff'), cx - r * 2.4, cy - r * 2.4, r * 4.8, r * 4.8);
    x.drawImage(glow('#5affd8'), cx - r * 1.4, cy - r * 1.4, r * 2.8, r * 2.8);
    x.drawImage(glow('#ffffff'), cx - r * 0.6, cy - r * 0.6, r * 1.2, r * 1.2);
    x.translate(cx, cy); x.rotate(rot);
    x.strokeStyle = 'rgba(220,255,250,0.8)'; x.lineWidth = 2;
    for (let i = 0; i < 3; i++) { x.rotate(2.09); x.beginPath(); x.arc(0, 0, r * 0.75, 0, 1.4); x.stroke(); }
    x.restore();
  }
  private hawk(cx: number, cy: number, a: number, t: number, st: number, fire: boolean) {
    const x = this.x;
    x.fillStyle = 'rgba(0,0,0,0.18)'; x.beginPath(); x.ellipse(cx + 10, cy + 22, 8, 3, 0, 0, 6.28); x.fill();
    x.save(); x.translate(cx, cy); x.rotate(a);
    if (fire) { x.save(); x.globalCompositeOperation = 'lighter'; x.drawImage(glow('#ff8a2a'), -18, -18, 36, 36); x.restore(); }
    const flap = st === 1 ? 0.25 : 0.5 + Math.sin(t * 14) * 0.5;
    x.fillStyle = fire ? '#c8501a' : '#7a4a22';
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(2, 0); x.quadraticCurveTo(-2, s * 14 * flap, -8, s * (16 * flap + 2)); x.lineTo(-4, s * 3); x.closePath(); x.fill(); }
    x.fillStyle = fire ? '#ffb03a' : '#9a6a3a'; x.beginPath(); x.ellipse(0, 0, 8, 3.5, 0, 0, 6.28); x.fill();
    x.beginPath(); x.moveTo(-7, 0); x.lineTo(-13, -3.5); x.lineTo(-13, 3.5); x.fill();
    x.fillStyle = '#f0e8d8'; x.beginPath(); x.arc(6, 0, 2.8, 0, 6.28); x.fill();
    x.fillStyle = '#ffd23a'; x.beginPath(); x.moveTo(8.5, -1); x.lineTo(11, 0); x.lineTo(8.5, 1); x.fill();
    x.restore();
  }
  private searchlight(cx: number, cy: number, a: number, r: number) {
    const x = this.x;
    x.save(); x.globalCompositeOperation = 'lighter';
    const g = x.createRadialGradient(cx, cy, 4, cx, cy, r);
    g.addColorStop(0, 'rgba(255,250,220,0.5)'); g.addColorStop(1, 'rgba(255,240,200,0)');
    x.fillStyle = g;
    x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, r, a - 0.38, a + 0.38); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,240,170,0.3)'; x.lineWidth = 1.5; x.stroke();
    x.restore();
  }

  private drawParticles(g: Game) {
    const x = this.x;
    // normal pass
    for (const p of g.particles) {
      if (p.add) continue;
      if (p.x < -40 || p.y < -40 || p.x > W + 40 || p.y > H + 40) continue;   // off the map: nothing to see
      const k = p.life / p.max;
      const s = p.size1 + (p.size - p.size1) * k;
      x.globalAlpha = Math.min(1, k * 1.6);
      switch (p.kind) {
        case 0: x.drawImage(dot(p.color), p.x - s, p.y - s, s * 2, s * 2); break;
        case 1: x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.color; x.fillRect(-s, -s * 0.5, s * 2, s); x.restore(); break;
        case 2: x.drawImage(soft(p.color), p.x - s, p.y - s, s * 2, s * 2); break;
        case 3: x.strokeStyle = p.color; x.lineWidth = s; line(x, p.x, p.y, p.x - p.vx * 0.03, p.y - p.vy * 0.03); break;
        case 5: x.strokeStyle = p.color; x.lineWidth = 2; x.beginPath(); x.arc(p.x, p.y, s, 0, 6.28); x.stroke(); break;
        case 6: {
          x.fillStyle = '#c8901a'; x.beginPath(); x.ellipse(p.x, p.y, s, s * Math.abs(Math.cos(p.life * 8)) + 1, 0, 0, 6.28); x.fill();
          x.fillStyle = '#ffe07a'; x.beginPath(); x.ellipse(p.x, p.y, s * 0.7, (s * Math.abs(Math.cos(p.life * 8)) + 1) * 0.7, 0, 0, 6.28); x.fill();
          break;
        }
        case 8: x.fillStyle = p.color; drawHeart(x, p.x, p.y, s); break;
        case 9: x.fillStyle = p.color; x.fillRect(p.x - s / 2, p.y - s / 6, s, s / 3); x.fillRect(p.x - s / 6, p.y - s / 2, s / 3, s); break;
        case 11: { // latex shard: curled triangle with a highlight edge
          x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.color;
          x.beginPath(); x.moveTo(-s, s * 0.35); x.quadraticCurveTo(0, -s * 0.9, s, s * 0.1); x.lineTo(-s * 0.1, s * 0.6); x.closePath(); x.fill();
          x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-s * 0.8, s * 0.2); x.quadraticCurveTo(0, -s * 0.7, s * 0.8, 0); x.stroke();
          x.restore(); break;
        }
        case 15: { // ice / glass crystal: faceted diamond
          x.save(); x.translate(p.x, p.y); x.rotate(p.rot);
          x.fillStyle = p.color; x.beginPath(); x.moveTo(0, -s * 1.3); x.lineTo(s * 0.7, 0); x.lineTo(0, s * 1.3); x.lineTo(-s * 0.7, 0); x.closePath(); x.fill();
          x.fillStyle = 'rgba(255,255,255,0.65)'; x.beginPath(); x.moveTo(0, -s * 1.3); x.lineTo(s * 0.7, 0); x.lineTo(0, 0); x.closePath(); x.fill();
          x.restore(); break;
        }
        default: break;
      }
    }
    x.globalAlpha = 1;
    x.save(); x.globalCompositeOperation = 'lighter';
    for (const p of g.particles) {
      if (!p.add) continue;
      if (p.x < -40 || p.y < -40 || p.x > W + 40 || p.y > H + 40) continue;
      const k = p.life / p.max;
      const s = p.size1 + (p.size - p.size1) * k;
      x.globalAlpha = Math.min(1, k * 1.6) * 0.8;
      switch (p.kind) {
        case 0: x.drawImage(dot(p.color), p.x - s, p.y - s, s * 2, s * 2); break;
        case 1: x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.color; x.fillRect(-s, -s * 0.3, s * 2, s * 0.6); x.restore(); break;
        case 3: x.strokeStyle = p.color; x.lineWidth = s; line(x, p.x, p.y, p.x - p.vx * 0.04, p.y - p.vy * 0.04); break;
        case 4: x.drawImage(glow(p.color), p.x - s, p.y - s, s * 2, s * 2); break;
        case 7: x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.strokeStyle = p.color; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, s, 0, 2.2); x.stroke(); x.restore(); break;
        case 9: x.fillStyle = p.color; x.fillRect(p.x - s / 2, p.y - s / 6, s, s / 3); x.fillRect(p.x - s / 6, p.y - s / 2, s / 3, s); break;
        case 12: { // spark streak aligned to velocity, with hot core
          const L = 0.05; x.lineCap = 'round';
          x.strokeStyle = p.color; x.lineWidth = s * 1.6; line(x, p.x, p.y, p.x - p.vx * L, p.y - p.vy * L);
          x.strokeStyle = '#ffffff'; x.lineWidth = s * 0.6; line(x, p.x, p.y, p.x - p.vx * L * 0.5, p.y - p.vy * L * 0.5);
          x.lineCap = 'butt'; break;
        }
        case 13: { // ember: glowing dot with bright core
          x.drawImage(glow(p.color), p.x - s * 2, p.y - s * 2, s * 4, s * 4);
          x.fillStyle = '#fff2c0'; x.beginPath(); x.arc(p.x, p.y, s * 0.4, 0, 6.28); x.fill(); break;
        }
        case 14: { // four-point sparkle star
          x.save(); x.translate(p.x, p.y); x.rotate(p.rot);
          x.drawImage(glow(p.color), -s * 1.4, -s * 1.4, s * 2.8, s * 2.8);
          x.fillStyle = '#ffffff'; x.beginPath();
          x.moveTo(0, -s * 1.5); x.quadraticCurveTo(s * 0.12, -s * 0.12, s * 1.5, 0); x.quadraticCurveTo(s * 0.12, s * 0.12, 0, s * 1.5);
          x.quadraticCurveTo(-s * 0.12, s * 0.12, -s * 1.5, 0); x.quadraticCurveTo(-s * 0.12, -s * 0.12, 0, -s * 1.5); x.fill();
          x.restore(); break;
        }
        default: x.drawImage(glow(p.color), p.x - s, p.y - s, s * 2, s * 2);
      }
    }
    x.restore();
    // kind 5 white flash for pops (normal blend)
    for (const p of g.particles) {
      if (p.kind !== 5 || p.add) continue;
    }
  }

  private ambient(g: Game, dt: number) {
    const x = this.x;
    const th = THEMES[g.map.theme];
    const want = { leaves: 14, autumn: 30, sand: 40, snow: 90, fireflies: 30, spray: 16, sparkle: 40, embers: 60, neon: 20, stars: 30 }[th.ambient];
    while (this.amb.length < want) {
      const a: Amb = { x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, life: 3 + Math.random() * 5, max: 0, s: 2, c: '#fff', rot: Math.random() * 6 };
      switch (th.ambient) {
        case 'leaves': a.vx = 30; a.vy = 15; a.s = 4; a.c = '#7ad84a'; a.x = -10 + Math.random() * W; break;
        case 'autumn': a.vx = 40 + Math.random() * 30; a.vy = 25; a.s = 4; a.c = ['#ff6a2a', '#ffb02e', '#c83a1a'][Math.floor(Math.random() * 3)]; break;
        case 'sand': a.vx = 120 + Math.random() * 80; a.vy = 5; a.s = 1.5; a.c = 'rgba(255,240,200,0.6)'; break;
        case 'snow': a.vx = -15 + Math.random() * 10; a.vy = 30 + Math.random() * 30; a.s = 1 + Math.random() * 2.5; a.c = '#ffffff'; break;
        case 'fireflies': a.vx = (Math.random() - 0.5) * 20; a.vy = (Math.random() - 0.5) * 20; a.s = 5; a.c = '#d8ff5a'; break;
        case 'spray': a.vx = 10; a.vy = -10; a.s = 3; a.c = 'rgba(255,255,255,0.6)'; a.y = H - Math.random() * 110; break;
        case 'sparkle': a.vx = 0; a.vy = -6; a.s = 5; a.c = Math.random() < 0.5 ? '#ff7ae8' : '#9ab0ff'; break;
        case 'embers': a.vx = (Math.random() - 0.5) * 20; a.vy = -30 - Math.random() * 40; a.s = 3; a.c = Math.random() < 0.5 ? '#ff6a1a' : '#ffb03a'; a.y = H * Math.random() + 50; break;
        case 'neon': a.vx = 0; a.vy = -10; a.s = 3; a.c = ['#ff3ad8', '#2affff', '#ffd23a'][Math.floor(Math.random() * 3)]; break;
        case 'stars': a.vx = -6; a.vy = 2; a.s = 3; a.c = Math.random() < 0.3 ? '#ffd23a' : '#ffffff'; break;
      }
      a.max = a.life;
      this.amb.push(a);
    }
    for (const a of this.amb) {
      a.life -= dt; a.rot += dt * 2;
      a.x += (a.vx + (th.ambient === 'fireflies' ? Math.sin(this.t * 2 + a.max * 10) * 15 : 0)) * dt;
      a.y += (a.vy + (th.ambient === 'leaves' || th.ambient === 'autumn' ? Math.sin(this.t * 3 + a.max * 7) * 20 : 0)) * dt;
      const k = a.life / a.max;
      const alpha = Math.sin(k * Math.PI);
      if (th.ambient === 'leaves' || th.ambient === 'autumn') {
        x.save(); x.translate(a.x, a.y); x.rotate(a.rot); x.globalAlpha = alpha; x.fillStyle = a.c;
        x.beginPath(); x.ellipse(0, 0, a.s, a.s * 0.5 * Math.abs(Math.cos(a.rot)) + 0.5, 0, 0, 6.28); x.fill(); x.restore();
      } else if (th.ambient === 'snow' || th.ambient === 'sand' || th.ambient === 'spray') {
        x.globalAlpha = alpha; x.fillStyle = a.c; x.beginPath(); x.arc(a.x, a.y, a.s, 0, 6.28); x.fill();
      } else {
        x.save(); x.globalCompositeOperation = 'lighter';
        x.globalAlpha = alpha * (th.ambient === 'stars' ? (0.5 + Math.sin(this.t * 6 + a.max * 9) * 0.5) : 0.9);
        x.drawImage(glow(a.c), a.x - a.s * 2, a.y - a.s * 2, a.s * 4, a.s * 4);
        x.restore();
      }
    }
    x.globalAlpha = 1;
    this.amb = this.amb.filter((a) => a.life > 0 && a.x > -30 && a.x < W + 30 && a.y > -30 && a.y < H + 30);
  }

  private traitBadges(b: { tr: number; x: number }, y: number, t: number) {
    const x = this.x;
    const list: [number, string, string][] = [[1, '#ffe14a', 'S'], [2, '#6aff8a', 'H'], [4, '#ff7ab8', 'B'], [8, '#7ae8ff', 'F'], [16, '#c09aff', 'Y']];
    const on = list.filter(([f]) => b.tr & f);
    on.forEach(([, col, ch], i) => {
      const cx = b.x + (i - (on.length - 1) / 2) * 11, cy = y + Math.sin(t * 5 + i) * 1;
      x.fillStyle = col; x.beginPath(); x.arc(cx, cy, 5, 0, 6.28); x.fill();
      x.fillStyle = '#10131f'; x.font = '800 7px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, cx, cy + 0.5);
    });
  }

  private hpBar(cx: number, cy: number, w: number, frac: number, col: string) {
    const x = this.x;
    x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(cx - w / 2 - 1, cy - 1, w + 2, 6);
    x.fillStyle = col; x.fillRect(cx - w / 2, cy, w * Math.max(0, frac), 4);
    x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(cx - w / 2, cy, w * Math.max(0, frac), 1.5);
  }
  private bubble(cx: number, cy: number, r: number, frac: number, t: number) {
    const x = this.x;
    x.save(); x.globalCompositeOperation = 'lighter';
    x.globalAlpha = 0.25 + frac * 0.35;
    x.strokeStyle = '#9fe8ff'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, r, 0, 6.28); x.stroke();
    x.globalAlpha = 0.15 * frac; x.drawImage(glow('#9fe8ff'), cx - r, cy - r, r * 2, r * 2);
    x.globalAlpha = 0.6 * frac; x.strokeStyle = '#ffffff'; x.beginPath(); x.arc(cx, cy, r - 2, t * 2, t * 2 + 0.8); x.stroke();
    x.restore();
  }
  private iceOverlay(cx: number, cy: number, r: number) {
    const x = this.x;
    x.save(); x.globalAlpha = 0.6;
    x.fillStyle = 'rgba(200,240,255,0.55)';
    x.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; const rr = i % 2 ? r * 1.15 : r * 0.9; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 1.2; x.stroke();
    x.restore();
  }
  private stars(cx: number, cy: number, t: number) {
    const x = this.x;
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + (i * 6.28) / 3;
      x.fillStyle = '#ffe066'; x.beginPath(); x.arc(cx + Math.cos(a) * 9, cy + Math.sin(a) * 3, 2.2, 0, 6.28); x.fill();
    }
  }
}

function line(x: C, x1: number, y1: number, x2: number, y2: number) { x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); }
function easeOut(k: number) { return 1 - (1 - k) * (1 - k); }
function shadeBg(c: string) { return c; }
export { PATH_W };
