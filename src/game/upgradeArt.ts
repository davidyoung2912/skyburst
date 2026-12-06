// Unit-specific hardware for the big (tier 3 and tier 4) upgrades.
// What gets bolted on follows what the upgrade actually does (taken from the stats it changes), is drawn in each
// unit's own colours and varies in shape per unit, so a Needle Turret's Spike Volley and a Bomb Cannon's Cluster Bombs look different.
import { computeStats } from './towers';
import { NO_ROTATE } from './sprites';
import { TowerDef } from './types';

type C = CanvasRenderingContext2D;
type Kind = 'prismTip' | 'piston' | 'hook' | 'crusher' | 'reticle' | 'shield' | 'echo' | 'curse' | 'barrels' | 'drum' | 'heavy' | 'blades' | 'scope' | 'flare' | 'flame' | 'frost' | 'arc' | 'seeker' | 'spike' | 'coin' | 'aura' | 'orbit' | 'ability' | 'plate';
interface Part { kind: Kind; path: number; tier: number; v: number; col?: string }
const DMG_COL: Record<string, string> = { energy: '#7ab8ff', magic: '#cf8aff', freeze: '#bff4ff', explosive: '#ff8a4a', sharp: '#e6e6ee', normal: '#ffffff' };
const PRIORITY: Kind[] = ['prismTip', 'hook', 'crusher', 'reticle', 'shield', 'echo', 'curse', 'spike', 'arc', 'frost', 'flame', 'flare', 'seeker', 'orbit', 'ability', 'coin', 'aura', 'blades', 'barrels', 'scope', 'heavy', 'drum', 'piston', 'plate'];

const PATH_COL = ['#ffd23a', '#5affc8', '#ff6aff'];
const cache = new Map<string, Part[]>();
const hash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

/** Which parts does upgrade (path, tier) add? Derived from the stat change it causes. */
export function partsFor(def: TowerDef, tiers: number[], path: number, tier: number): Part[] {
  const after = tiers.slice(); after[path] = tier;
  const before = tiers.slice(); before[path] = tier - 1;
  const a = computeStats(def, after), b = computeStats(def, before);
  const ks: Kind[] = [];
  if (a.count > b.count || (a.attack === 'radial' && b.attack !== 'radial')) ks.push('barrels');
  if (a.rate < b.rate * 0.88) ks.push('drum');
  if (a.dmg >= b.dmg + 2 || (b.dmg > 0 && a.dmg >= b.dmg * 1.5)) ks.push('heavy');
  if (a.pierce >= b.pierce + 2 || a.bounce > b.bounce + 1) ks.push('blades');
  if (a.camo && !b.camo) ks.push('scope'); else if (a.range > b.range * 1.08 && a.range < 5000) ks.push('scope');
  if (a.splash > b.splash || a.extraRadial > b.extraRadial || a.split > b.split) ks.push('flare');
  if (a.burnDps > b.burnDps) ks.push('flame');
  if (a.slow < b.slow || a.stun > b.stun || a.auraSlow < b.auraSlow) ks.push('frost');
  if (a.chain > b.chain) ks.push('arc');
  if (a.homing && !b.homing) ks.push('seeker');
  if (a.blimpMul > b.blimpMul * 1.3 || a.pct > b.pct) ks.push('spike');
  if (a.income > b.income) ks.push('coin');
  if (a.buffRate > b.buffRate || a.buffDmg > b.buffDmg || a.buffPierce > b.buffPierce || a.buffRange > b.buffRange || a.discount > b.discount || a.degauss > b.degauss || a.grantCamo !== b.grantCamo) ks.push('aura');
  if (a.orbit > b.orbit || a.drones > b.drones) ks.push('orbit');
  if (a.ability !== b.ability && a.ability) ks.push('ability');
  if (a.dmgType !== b.dmgType) ks.push('prismTip');
  if (a.knock > b.knock) ks.push('piston');
  if (a.pullBlimp && !b.pullBlimp) ks.push('hook');
  if (a.ceramicBonus > b.ceramicBonus) ks.push('crusher');
  if (a.mark > b.mark || a.crit > b.crit) ks.push('reticle');
  if (a.pylon > b.pylon || a.vault > b.vault || a.ward > b.ward) ks.push('shield');
  if (a.echoHit > b.echoHit) ks.push('echo');
  if (a.curse > b.curse || (a.strip && !b.strip)) ks.push('curse');
  if (!ks.length) ks.push('plate');
  ks.sort((x, y) => PRIORITY.indexOf(x) - PRIORITY.indexOf(y));
  return ks.slice(0, 3).map((kind) => ({ kind, path, tier, v: hash(def.id + kind + path) % 3, col: DMG_COL[a.dmgType] }));
}

function partsOf(def: TowerDef, tiers: number[]): Part[] {
  const key = def.id + ':' + tiers.join('');
  let r = cache.get(key);
  if (r) return r;
  r = [];
  const best = new Map<Kind, Part>();
  for (let p = 0; p < 3; p++) for (let t = 1; t <= tiers[p]; t++) for (const pt of partsFor(def, tiers, p, t)) { const o = best.get(pt.kind); if (!o || pt.tier >= o.tier) best.set(pt.kind, pt); }
  r = [...best.values()];
  cache.set(key, r);
  return r;
}

const dark = (c: string) => c;
/** a dark metal tinted by the unit's own body colour, so each unit's hardware has its own palette */
function mixDark(hex: string) {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16);
  const f = (v: number) => Math.round(v * 0.32 + 22);
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function tri(x: C, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number) { x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.lineTo(x2, y2); x.closePath(); }

function drawPart(x: C, p: Part, r: number, t: number, look: TowerDef['look'], uid: number) {
  const s = [0.72, 0.86, 1, 1.3][p.tier - 1], pc = PATH_COL[p.path], acc = look.accent, gl = look.glow;
  const metal = mixDark(look.body), hi = '#c4cad8';
  x.save();
  x.scale(s, s);
  switch (p.kind) {
    case 'prismTip': {
      x.save(); x.translate(r * 1.18, 0); x.rotate(t * 0.8); x.fillStyle = p.col ?? '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 1;
      x.beginPath(); x.moveTo(0, -r * 0.24); x.lineTo(r * 0.16, 0); x.lineTo(0, r * 0.24); x.lineTo(-r * 0.16, 0); x.closePath(); x.fill(); x.stroke();
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5; x.beginPath(); x.arc(0, 0, r * 0.3, 0, 6.28); x.fill(); x.restore();
      break;
    }
    case 'piston': {
      for (const sd of [-1, 1]) { x.fillStyle = metal; x.fillRect(-r * 1.1, sd * r * 0.38 - r * 0.1, r * 0.45, r * 0.2); x.strokeStyle = hi; x.lineWidth = 1.2; x.beginPath(); for (let k = 0; k < 5; k++) x.lineTo(-r * 1.1 + k * r * 0.1, sd * r * 0.38 + (k % 2 ? 1 : -1) * 3); x.stroke(); }
      break;
    }
    case 'hook': {
      x.strokeStyle = hi; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.arc(r * 1.15, r * 0.1, r * 0.3, -Math.PI * 0.6, Math.PI * 0.7); x.stroke();
      x.fillStyle = hi; tri(x, r * 1.3, r * 0.5, r * 1.5, r * 0.3, r * 1.2, r * 0.3); x.fill();
      break;
    }
    case 'crusher': {
      x.fillStyle = metal; x.fillRect(r * 0.3, -r * 1.12, r * 0.18, r * 0.5);
      x.fillStyle = '#7a8090'; x.strokeStyle = metal; x.lineWidth = 1.5; x.fillRect(r * 0.05, -r * 1.3, r * 0.7, r * 0.28); x.strokeRect(r * 0.05, -r * 1.3, r * 0.7, r * 0.28);
      break;
    }
    case 'reticle': {
      x.save(); x.translate(r * 0.15, -r * 1.05); x.rotate(t * 0.9); x.strokeStyle = '#ff5a5a'; x.lineWidth = 1.6;
      x.beginPath(); x.arc(0, 0, r * 0.22, 0, 6.28); x.moveTo(-r * 0.34, 0); x.lineTo(r * 0.34, 0); x.moveTo(0, -r * 0.34); x.lineTo(0, r * 0.34); x.stroke(); x.restore();
      break;
    }
    case 'shield': {
      x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = '#8fe8ff'; x.lineWidth = 3; x.globalAlpha = 0.6 + 0.25 * Math.sin(t * 4 + uid);
      x.beginPath(); x.arc(0, 0, r * 1.32, -0.95, 0.95); x.stroke(); x.lineWidth = 1.4; x.beginPath(); x.arc(0, 0, r * 1.42, -0.8, 0.8); x.stroke(); x.restore();
      break;
    }
    case 'echo': {
      x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = gl; x.lineWidth = 1.6;
      for (let k = 0; k < 2; k++) { const ph = (t * 1.4 + k * 0.5) % 1; x.globalAlpha = 0.8 * (1 - ph); x.beginPath(); x.arc(r * 1.15, 0, r * (0.12 + ph * 0.42), 0, 6.28); x.stroke(); }
      x.restore();
      break;
    }
    case 'curse': {
      x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = '#b05aff';
      for (let k = 0; k < 2; k++) { const a = -t * 1.6 + k * 3.14 + uid; const cx = Math.cos(a) * r * 1.15, cy = Math.sin(a) * r * 1.15; x.beginPath(); x.moveTo(cx, cy - r * 0.2); x.lineTo(cx + r * 0.1, cy); x.lineTo(cx, cy + r * 0.2); x.lineTo(cx - r * 0.1, cy); x.closePath(); x.fill(); }
      x.restore();
      break;
    }
    case 'barrels': {
      const th = [0.1, 0.14, 0.08][p.v] * r, n = p.tier >= 4 ? 2 : 1;
      for (let k = 0; k < n; k++) for (const sd of [-1, 1]) {
        const y = sd * r * (0.55 + k * 0.28);
        x.fillStyle = metal; x.fillRect(r * 0.15, y - th, r * (1.0 - k * 0.2), th * 2);
        x.fillStyle = acc; x.fillRect(r * (1.0 - k * 0.2), y - th * 1.2, r * 0.14, th * 2.4);
      }
      break;
    }
    case 'drum': {
      const cx = -r * 0.5, cy = -r * 0.78;
      x.fillStyle = metal; x.beginPath(); x.arc(cx, cy, r * 0.3, 0, 6.28); x.fill();
      x.strokeStyle = pc; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, r * 0.22, 0, 6.28); x.stroke();
      x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(t * 9 + uid) * r * 0.22, cy + Math.sin(t * 9 + uid) * r * 0.22); x.stroke();
      break;
    }
    case 'heavy': {
      const h = [0.3, 0.38, 0.24][p.v] * r;
      x.fillStyle = metal; x.fillRect(r * 0.95, -h, r * 0.38, h * 2);
      x.fillStyle = hi; x.fillRect(r * 0.95, -h, r * 0.38, 2);
      x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = pc; x.globalAlpha = 0.7 + 0.3 * Math.sin(t * 6 + uid); x.fillRect(r * 1.28, -h * 0.55, 3, h * 1.1); x.restore();
      break;
    }
    case 'blades': {
      const n = [2, 3, 4][p.v];
      x.fillStyle = hi; x.strokeStyle = metal; x.lineWidth = 1;
      for (let k = 0; k < n; k++) { const y = (k - (n - 1) / 2) * r * 0.34; tri(x, r * 0.85, y - r * 0.12, r * 1.5, y, r * 0.85, y + r * 0.12); x.fill(); x.stroke(); }
      break;
    }
    case 'scope': {
      x.fillStyle = metal; x.fillRect(-r * 0.2, -r * 0.82, r * 0.95, r * 0.18);
      x.fillStyle = acc; x.fillRect(-r * 0.2, -r * 0.82, r * 0.12, r * 0.18);
      x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = '#9ff4ff'; x.globalAlpha = 0.75 + 0.25 * Math.sin(t * 4 + uid);
      x.beginPath(); x.arc(r * 0.78, -r * 0.73, r * 0.14, 0, 6.28); x.fill(); x.restore();
      break;
    }
    case 'flare': {
      x.save(); x.translate(r * 1.12, 0); x.rotate(t * 1.2);
      x.fillStyle = '#ff9a3a'; x.strokeStyle = '#ffe9a0'; x.lineWidth = 1;
      const n = [5, 6, 8][p.v];
      for (let k = 0; k < n; k++) { x.rotate(6.28 / n); tri(x, r * 0.05, -r * 0.09, r * 0.42, 0, r * 0.05, r * 0.09); x.fill(); }
      x.restore();
      break;
    }
    case 'flame': {
      for (const sd of [-1, 1]) {
        const fx = r * 0.3, fy = sd * r * 0.88, fl = r * (0.34 + 0.12 * Math.sin(t * 14 + sd * 2 + uid));
        x.save(); x.translate(fx, fy); x.rotate(sd * Math.PI / 2 * -1 + Math.PI);
        x.fillStyle = '#ff5a1e'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(fl * 0.4, r * 0.2, fl, 0); x.quadraticCurveTo(fl * 0.4, -r * 0.2, 0, 0); x.fill();
        x.fillStyle = '#ffe27a'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(fl * 0.25, r * 0.1, fl * 0.55, 0); x.quadraticCurveTo(fl * 0.25, -r * 0.1, 0, 0); x.fill();
        x.restore();
      }
      break;
    }
    case 'frost': {
      const pts: [number, number][] = [[r * 0.15, -r * 0.92], [r * 0.55, r * 0.9], [-r * 0.35, r * 0.95]];
      x.fillStyle = '#bfeaff'; x.strokeStyle = '#fff'; x.lineWidth = 1;
      pts.forEach(([cx, cy], i) => { const h = r * (0.26 + 0.05 * Math.sin(t * 3 + i)); x.beginPath(); x.moveTo(cx, cy - h); x.lineTo(cx + h * 0.5, cy); x.lineTo(cx, cy + h); x.lineTo(cx - h * 0.5, cy); x.closePath(); x.fill(); x.stroke(); });
      break;
    }
    case 'arc': {
      x.fillStyle = metal; for (const sd of [-1, 1]) { x.fillRect(r * 0.8, sd * r * 0.3 - 2, r * 0.3, 4); }
      if (Math.sin(t * 25 + uid) > -0.3) {
        x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = '#bfe8ff'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(r * 1.1, -r * 0.3);
        for (let k = 1; k <= 4; k++) x.lineTo(r * 1.1 + (k % 2 ? 1 : -1) * r * 0.1 * Math.sin(t * 40 + k), -r * 0.3 + (k / 4) * r * 0.6);
        x.stroke(); x.restore();
      }
      break;
    }
    case 'seeker': {
      x.fillStyle = gl; x.strokeStyle = metal; x.lineWidth = 1;
      for (const sd of [-1, 1]) { tri(x, -r * 0.95, sd * r * 0.3, -r * 1.35, sd * r * 0.75, -r * 0.55, sd * r * 0.6); x.fill(); x.stroke(); }
      break;
    }
    case 'spike': {
      const g = x.createLinearGradient(r * 0.9, 0, r * 1.75, 0); g.addColorStop(0, '#8a6a10'); g.addColorStop(0.5, '#ffe27a'); g.addColorStop(1, '#fff');
      x.fillStyle = g; tri(x, r * 0.9, -r * 0.2, r * 1.75, 0, r * 0.9, r * 0.2); x.fill();
      break;
    }
    case 'coin': {
      const cx = -r * 0.25, cy = -r * 0.95;
      x.fillStyle = '#c8901a'; x.beginPath(); x.arc(cx, cy, r * 0.26, 0, 6.28); x.fill();
      x.fillStyle = '#ffe27a'; x.beginPath(); x.arc(cx, cy, r * 0.19, 0, 6.28); x.fill();
      x.fillStyle = '#c8901a'; x.fillRect(cx - 1, cy - r * 0.11, 2, r * 0.22);
      break;
    }
    case 'aura': {
      x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = pc; x.globalAlpha = 0.55 + 0.25 * Math.sin(t * 3 + uid); x.lineWidth = 2; x.setLineDash([4, 6]); x.lineDashOffset = -t * 20;
      x.beginPath(); x.arc(0, 0, r * 1.5, 0, 6.28); x.stroke(); x.restore();
      break;
    }
    case 'orbit': {
      x.save(); x.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) { const a = t * 2.2 + k * 2.09 + uid; x.fillStyle = gl; x.beginPath(); x.arc(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35, r * 0.13, 0, 6.28); x.fill(); }
      x.restore();
      break;
    }
    case 'ability': {
      const cy = -r * 1.15, pu = 1 + 0.15 * Math.sin(t * 5 + uid);
      x.save(); x.translate(0, cy); x.scale(pu, pu); x.globalCompositeOperation = 'lighter'; x.fillStyle = '#fff3a0';
      x.beginPath(); x.moveTo(0, -r * 0.3); x.lineTo(r * 0.1, -r * 0.08); x.lineTo(r * 0.3, 0); x.lineTo(r * 0.1, r * 0.08); x.lineTo(0, r * 0.3); x.lineTo(-r * 0.1, r * 0.08); x.lineTo(-r * 0.3, 0); x.lineTo(-r * 0.1, -r * 0.08); x.closePath(); x.fill(); x.restore();
      break;
    }
    case 'plate': {
      x.fillStyle = metal; x.strokeStyle = acc; x.lineWidth = 1.5;
      for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(r * 0.1, sd * r * 0.7); x.lineTo(r * 0.8, sd * r * 0.55); x.lineTo(r * 0.8, sd * r * 0.95); x.lineTo(r * 0.1, sd * r * 1.0); x.closePath(); x.fill(); x.stroke(); }
      break;
    }
  }
  x.restore();
}


/** Signature ambient effect for fully upgraded (tier 4) units: each weapon family gets its own living detail. */
function capstoneAmbient(x: C, def: TowerDef, r: number, t: number, uid: number) {
  const gl = def.look.glow, id = def.id;
  x.save(); x.globalCompositeOperation = 'lighter';
  const dots = (n: number, rad: number, sp: number, sz: number, col: (i: number) => string, wob = 0) => {
    for (let i = 0; i < n; i++) { const a = t * sp + (i / n) * 6.28 + uid; const rr = rad + Math.sin(t * 3 + i) * wob; x.fillStyle = col(i); x.beginPath(); x.arc(Math.cos(a) * rr, Math.sin(a) * rr, sz, 0, 6.28); x.fill(); }
  };
  const rise = (n: number, spread: number, h: number, sz: number, col: string) => {
    for (let i = 0; i < n; i++) { const ph = (t * 0.7 + i / n + uid * 0.13) % 1; x.globalAlpha = 1 - ph; x.fillStyle = col; x.beginPath(); x.arc((Math.sin(i * 7.1 + uid) * spread), -r * 0.6 - ph * h, sz * (1 - ph * 0.5), 0, 6.28); x.fill(); }
    x.globalAlpha = 1;
  };
  switch (id) {
    case 'needle': for (let i = 0; i < 6; i++) { const a = t * 2.4 + i * 1.047 + uid; x.save(); x.rotate(a); x.translate(r * 1.5, 0); x.rotate(Math.PI / 2); x.strokeStyle = '#ffe9a0'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, -4); x.lineTo(0, 4); x.stroke(); x.restore(); } break;
    case 'ballista': case 'gatling': { x.globalAlpha = 0.25 + 0.15 * Math.sin(t * 6 + uid); x.fillStyle = '#ff6a2a'; x.beginPath(); x.ellipse(r * 0.9, 0, r * 0.5, r * 0.28, 0, 0, 6.28); x.fill(); break; }
    case 'longshot': { x.globalAlpha = 0.28; x.strokeStyle = '#ff4a4a'; x.lineWidth = 1; x.beginPath(); x.moveTo(r, 0); x.lineTo(r * 4.5, 0); x.stroke(); x.globalAlpha = 0.9; x.fillStyle = '#ff4a4a'; x.beginPath(); x.arc(r * 4.5 - (t * 40 % 20), 0, 2, 0, 6.28); x.fill(); break; }
    case 'cannon': case 'mortar': case 'drum': case 'quake': case 'breaker': case 'keg': rise(3, r * 0.5, r * 1.4, r * 0.28, 'rgba(160,150,140,0.5)'); break;
    case 'rocket': case 'flame': case 'slick': rise(5, r * 0.7, r * 1.6, r * 0.16, '#ff9a3a'); break;
    case 'frost': case 'mist': case 'cloudnet': dots(6, r * 1.45, 0.9, 1.8, () => '#eaf9ff', r * 0.15); break;
    case 'coil': case 'teslanet': case 'rod': { if (Math.sin(t * 22 + uid) > -0.2) { x.strokeStyle = '#bfe8ff'; x.lineWidth = 1.4; for (let k = 0; k < 2; k++) { const a = t * 3 + k * 3.14 + uid; x.beginPath(); x.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); for (let j = 1; j <= 3; j++) x.lineTo(Math.cos(a + j * 0.18) * r * (0.7 + j * 0.22) + (Math.random() - 0.5) * 5, Math.sin(a + j * 0.18) * r * (0.7 + j * 0.22) + (Math.random() - 0.5) * 5); x.stroke(); } } break; }
    case 'spire': case 'bell': case 'hexmirror': dots(4, r * 1.4, 1.4, 2.6, () => gl, r * 0.2); break;
    case 'prism': case 'lens': case 'paint': dots(5, r * 1.4, 1.1, 2.4, (i) => ['#ff4a6a', '#ffd23a', '#5aff8a', '#4ab8ff', '#c04aff'][i]); break;
    case 'plasma': case 'mist2': dots(3, r * 1.3, -1.6, 3.4, () => '#5affd8', r * 0.15); break;
    case 'rail': case 'uplink': case 'repel': { for (let k = 0; k < 2; k++) { const ph = (t * 1.2 + k * 0.5) % 1; x.globalAlpha = 0.7 * (1 - ph); x.strokeStyle = gl; x.lineWidth = 1.6; x.beginPath(); x.arc(0, 0, r * (1.0 + ph * 0.8), 0, 6.28); x.stroke(); } break; }
    case 'void': case 'well': { for (let i = 0; i < 6; i++) { const ph = (t * 0.8 + i / 6) % 1, a = ph * 9 + i; x.globalAlpha = ph; x.fillStyle = '#b05aff'; x.beginPath(); x.arc(Math.cos(a) * r * 1.6 * (1 - ph), Math.sin(a) * r * 1.6 * (1 - ph), 2, 0, 6.28); x.fill(); } break; }
    case 'saw': case 'glaive': for (let i = 0; i < 4; i++) { const a = t * 6 + i * 1.57 + uid; x.fillStyle = '#fff3c0'; x.beginPath(); x.arc(Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2, 1.8, 0, 6.28); x.fill(); } break;
    case 'mine': case 'forge': case 'vault': for (let i = 0; i < 3; i++) { const ph = (t * 1.1 + i / 3 + uid * 0.2) % 1; x.globalAlpha = Math.sin(ph * Math.PI); x.fillStyle = '#ffe27a'; const a = i * 2.1 + uid; x.fillRect(Math.cos(a) * r * 1.2 - 1, Math.sin(a) * r * 1.2 - 1 - ph * 6, 3, 3); } break;
    case 'hive': for (let i = 0; i < 3; i++) { const a = t * 2.6 + i * 2.09 + uid; x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(Math.cos(a) * r * 1.4, Math.sin(a * 2) * r * 0.7, 2.2, 0, 6.28); x.fill(); } break;
    case 'hangar': case 'watch': case 'beacon': case 'chrono': dots(3, r * 1.45, 1.8, 2.6, () => '#cfe8ff'); break;
    default: dots(3, r * 1.35, 1.2, 2.2, () => gl, r * 0.15);
  }
  x.restore();
}

/** Draw the big-upgrade hardware. Call in head space (after any head rotation): +x is the muzzle for rotating heads. */
export function drawUpgradeArt(x: C, def: TowerDef, size: number, t: number, tiers: number[], uid: number) {
  if (tiers[0] + tiers[1] + tiers[2] === 0) return;
  const r = size * 0.62, rot = !NO_ROTATE.has(def.look.head);
  const parts = partsOf(def, tiers);
  // capstone glow behind the hardware
  for (let p = 0; p < 3; p++) if (tiers[p] >= 3) {
    x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = (tiers[p] >= 4 ? 0.18 : 0.09) + 0.06 * Math.sin(t * 3 + p);
    x.fillStyle = PATH_COL[p]; x.beginPath(); x.arc(0, 0, r * 1.5, 0, 6.28); x.fill(); x.restore();
  }
  if (Math.max(tiers[0], tiers[1], tiers[2]) >= 5) {   // Legend: golden halo and orbiting stars
    x.save(); x.globalCompositeOperation = 'lighter';
    const pulse = 0.28 + 0.1 * Math.sin(t * 4);
    const g = x.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.3); g.addColorStop(0, `rgba(255,224,102,${pulse + 0.25})`); g.addColorStop(1, 'rgba(255,200,40,0)');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, r * 2.3, 0, 6.28); x.fill();
    for (let k = 0; k < 5; k++) {
      const a = t * 1.4 + (k / 5) * 6.28, rr = r * 1.55 + Math.sin(t * 3 + k) * 3;
      x.save(); x.translate(Math.cos(a) * rr, Math.sin(a) * rr); x.rotate(t * 2 + k); x.fillStyle = '#fff3b0';
      x.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? 2 : 5; const b = (i / 8) * 6.28; x.lineTo(Math.cos(b) * q, Math.sin(b) * q); } x.closePath(); x.fill(); x.restore();
    }
    x.restore();
  }
  if (Math.max(tiers[0], tiers[1], tiers[2]) >= 4) capstoneAmbient(x, def, r, t, uid);
  for (const part of parts) {
    if (rot) drawPart(x, part, r, t, def.look, uid);
    else { const K = 4; for (let k = 0; k < K; k++) { x.save(); x.rotate((k / K) * 6.28 + hash(def.id) % 7 * 0.1); drawPart(x, part, r, t, def.look, uid); x.restore(); } }
  }
  void dark;
}
