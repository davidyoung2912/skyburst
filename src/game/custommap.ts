import { CUSTOM_BASE, FeatureId, MapDef, MapGadgets, Obstacle, PathInfo, WaterBody } from './types';
import { CURVE, H, PATH_W, THEMES, W, divergentRange, rng, setCustomResolver, smooth } from './maps';
import { analyze, fitness } from './mapscore';

export type Pt2 = [number, number];
/** A piece of track furniture placed on a lane: its centre (world px) and how long it is along the road. */
export interface Seg { lane: number; x: number; y: number; len: number }
/** Iteration 2: track parts and map-wide switches. Everything is optional so v1 maps keep loading. */
export interface Parts {
  tunnels: Seg[]; bridges: Seg[]; belts: (Seg & { kind: 1 | 2 })[];
  portals: { lane: number; p: Pt2; q: Pt2 }[];
  pads: { x: number; y: number; bonus: 'range' | 'rate' | 'cash' }[];
  hills: { x: number; y: number; r: number }[]; fragile: { x: number; y: number; r: number }[];
  cannons: { x: number; y: number }[]; wells: { x: number; y: number }[]; levers: { x: number; y: number; kind: 'bridge' | 'branch' }[];
  rails: { x0: number; y0: number; x1: number; y1: number }[];
  junction: { la: number; lb: number; a: Pt2; b: Pt2 } | null;
  region: 'grow' | 'shrink' | null;
  night: boolean; crates: boolean; haunt: boolean; sand: boolean;
}
export const emptyParts = (): Parts => ({ tunnels: [], bridges: [], belts: [], portals: [], pads: [], hills: [], fragile: [], cannons: [], wells: [], levers: [], rails: [], junction: null, region: null, night: false, crates: false, haunt: false, sand: false });
export const PART_CAPS = { tunnels: 3, bridges: 3, belts: 4, portals: 3, pads: 24, hills: 4, fragile: 5, cannons: 3, wells: 3, levers: 3, rails: 4 };
/** An alternative route: it leaves lane `lane` at s, runs through `pts`, and rejoins the lane at e. */
export interface Detour { lane: number; mode: 'alt' | 'switch' | 'shortcut'; s: Pt2; e: Pt2; pts: Pt2[] }
export const MAX_DETOURS = 2;
export const RAIL = { min: 120, max: 320 };
export const SEG_LEN = { tunnel: 130, bridge: 130, belt: 100 };
/** Placement rules per spot part: footprint radius and the least clearance from any track (px). */
export const SPOT = { pad: { r: 28, min: 54 }, hill: { r: 62, min: 88 }, fragile: { r: 46, min: 68 }, cannon: { r: 26, min: 62 }, well: { r: 70, min: 68 }, lever: { r: 22, min: 50 } } as const;
export const MIN_PADS = 6;
export interface Decor { x: number; y: number; r: number; kind: string; v: number }

/** What a player authors: intent only. Everything else is rebuilt from it (see compileCustomMap). */
export interface CustomMap {
  v: 1;
  id: number;
  name: string;
  theme: number;
  /** 0 Beginner .. 3 Expert */
  tier: number;
  seed: number;
  /** 1-3 tracks as corner points in world px; first and last sit on a board edge */
  lanes: [number, number][][];
  water: { x: number; y: number; rx: number; ry: number; rot: number }[];
  created: number;
  edited: number;
  tested?: boolean;
  /** iteration 2: track parts */
  parts?: Parts;
  /** iteration 3: alternative routes (forks) */
  detours?: Detour[];
  /** hand-placed scenery; when absent the scenery is scattered from the seed */
  decor?: Decor[];
}

export const TIER_NAMES = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
/** The built-in map number each tier behaves like for balloon health, events and wave size. */
export const TIER_DEPTH = [5, 18, 32, 46];
export const MAX_MAPS = 30;
export const MAX_WATER = 4;
export const MAX_LANES = 3;
/** Pond names per style, shown in the editor (names only; the art is the style's own water). */
export const WATER_LABEL = ['Pond', 'Pond', 'Oasis', 'Ice pond', 'Bog', 'Lagoon', 'Crystal pool', 'Lava pool', 'Coolant pool', 'Void pool'];
const OUT = 80;

const KEY = 'skyburst-maps-v1';
let maps: CustomMap[] | null = null;
const subs = new Set<() => void>();
export const onMapsChanged = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

const num = (v: unknown, lo: number, hi: number, d = lo) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);

/** Defensive copy of anything coming from storage or a pasted code: ranges clamped, junk dropped, null when unusable. */
export function sanitize(raw: any): CustomMap | null {
  try {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.lanes) || !raw.lanes.length) return null;
    const lanes: [number, number][][] = [];
    for (const l of raw.lanes.slice(0, MAX_LANES)) {
      if (!Array.isArray(l) || l.length < 2 || l.length > 400) return null;
      const pts: [number, number][] = [];
      for (const p of l) { if (!Array.isArray(p)) return null; pts.push([Math.round(num(p[0], -OUT, W + OUT)), Math.round(num(p[1], -OUT, H + OUT))]); }
      lanes.push(pts);
    }
    const water: CustomMap['water'] = [];
    for (const w of (Array.isArray(raw.water) ? raw.water : []).slice(0, MAX_WATER)) {
      water.push({ x: Math.round(num(w?.x, 0, W)), y: Math.round(num(w?.y, 0, H)), rx: Math.round(num(w?.rx, 24, 150, 60)), ry: Math.round(num(w?.ry, 20, 110, 40)), rot: num(w?.rot, -7, 7, 0) });
    }
    const nl = lanes.length;
    const arr = (v: unknown, cap: number): any[] => (Array.isArray(v) ? v.slice(0, cap) : []);
    const xy = (o: any) => ({ x: Math.round(num(o?.x, 0, W)), y: Math.round(num(o?.y, 0, H)) });
    const seg = (o: any, len: number): Seg => ({ lane: Math.round(num(o?.lane, 0, nl - 1)), ...xy(o), len });
    const rp = raw.parts;
    let parts: Parts | undefined;
    if (rp && typeof rp === 'object') {
      parts = {
        tunnels: arr(rp.tunnels, PART_CAPS.tunnels).map((o) => seg(o, SEG_LEN.tunnel)), bridges: arr(rp.bridges, PART_CAPS.bridges).map((o) => seg(o, SEG_LEN.bridge)),
        belts: arr(rp.belts, PART_CAPS.belts).map((o) => ({ ...seg(o, SEG_LEN.belt), kind: (o?.kind === 2 ? 2 : 1) as 1 | 2 })),
        portals: arr(rp.portals, PART_CAPS.portals).map((o) => ({ lane: Math.round(num(o?.lane, 0, nl - 1)), p: [Math.round(num(o?.p?.[0], 0, W)), Math.round(num(o?.p?.[1], 0, H))] as Pt2, q: [Math.round(num(o?.q?.[0], 0, W)), Math.round(num(o?.q?.[1], 0, H))] as Pt2 })),
        pads: arr(rp.pads, PART_CAPS.pads).map((o) => ({ ...xy(o), bonus: (['range', 'rate', 'cash'].includes(o?.bonus) ? o.bonus : 'range') as 'range' })),
        hills: arr(rp.hills, PART_CAPS.hills).map((o) => ({ ...xy(o), r: SPOT.hill.r })), fragile: arr(rp.fragile, PART_CAPS.fragile).map((o) => ({ ...xy(o), r: SPOT.fragile.r })),
        cannons: arr(rp.cannons, PART_CAPS.cannons).map(xy), wells: arr(rp.wells, PART_CAPS.wells).map(xy), levers: arr(rp.levers, PART_CAPS.levers).map((o) => ({ ...xy(o), kind: (o?.kind === 'branch' ? 'branch' : 'bridge') as 'bridge' })),
        rails: arr(rp.rails, PART_CAPS.rails).map((o) => ({ x0: Math.round(num(o?.x0, 0, W)), y0: Math.round(num(o?.y0, 0, H)), x1: Math.round(num(o?.x1, 0, W)), y1: Math.round(num(o?.y1, 0, H)) })),
        junction: rp.junction && Array.isArray(rp.junction.a) && Array.isArray(rp.junction.b) ? { la: Math.round(num(rp.junction.la, 0, nl - 1)), lb: Math.round(num(rp.junction.lb, 0, nl - 1)), a: [Math.round(num(rp.junction.a[0], 0, W)), Math.round(num(rp.junction.a[1], 0, H))] as Pt2, b: [Math.round(num(rp.junction.b[0], 0, W)), Math.round(num(rp.junction.b[1], 0, H))] as Pt2 } : null,
        region: rp.region === 'grow' || rp.region === 'shrink' ? rp.region : null,
        night: !!rp.night, crates: !!rp.crates, haunt: !!rp.haunt, sand: !!rp.sand,
      };
    }
    const detours: Detour[] | undefined = Array.isArray(raw.detours) ? raw.detours.slice(0, MAX_DETOURS).map((o: any) => {
      const p2 = (q: any): Pt2 => [Math.round(num(q?.[0], -OUT, W + OUT)), Math.round(num(q?.[1], -OUT, H + OUT))];
      return { lane: Math.round(num(o?.lane, 0, nl - 1)), mode: (['alt', 'switch', 'shortcut'].includes(o?.mode) ? o.mode : 'alt') as 'alt', s: p2(o?.s), e: p2(o?.e), pts: arr(o?.pts, 60).map(p2) };
    }) : undefined;
    const decor: Decor[] | undefined = Array.isArray(raw.decor) ? raw.decor.slice(0, 80).map((o: any) => ({ ...xy(o), r: Math.round(num(o?.r, 8, 50, 20)), kind: String(o?.kind ?? '').slice(0, 20), v: num(o?.v, 0, 1, 0.5) })).filter((o: Decor) => THEMES[Math.round(num(raw.theme, 0, 9, 0))].deco.includes(o.kind)) : undefined;
    return { v: 1, parts, decor, detours, id: Math.round(num(raw.id, CUSTOM_BASE, 1e9, CUSTOM_BASE)), name: String(raw.name ?? 'My map').slice(0, 28) || 'My map', theme: Math.round(num(raw.theme, 0, 9, 0)), tier: Math.round(num(raw.tier, 0, 3, 1)), seed: Math.round(num(raw.seed, 0, 2 ** 31, 1)), lanes, water, created: num(raw.created, 0, 1e15, Date.now()), edited: num(raw.edited, 0, 1e15, Date.now()), tested: !!raw.tested };
  } catch { return null; }
}

function read(): CustomMap[] {
  if (maps) return maps;
  maps = [];
  try { const s = localStorage.getItem(KEY); if (s) { const j = JSON.parse(s); for (const r of Array.isArray(j?.maps) ? j.maps : []) { const m = sanitize(r); if (m) maps.push(m); } nextId = Math.max(CUSTOM_BASE, num(j?.next, CUSTOM_BASE, 1e9, CUSTOM_BASE), ...maps.map((m) => m.id + 1)); } } catch { /* storage unavailable */ }
  return maps;
}
let nextId = CUSTOM_BASE;
function write() {
  if ((window as any).__wiped) return;
  try { localStorage.setItem(KEY, JSON.stringify({ v: 1, next: nextId, maps })); } catch { /* quota or private mode */ }
  subs.forEach((f) => f());
}

export const listCustom = (): CustomMap[] => read().slice().sort((a, b) => b.edited - a.edited);
/** Unsaved edits that are being play-tested. Only the game and the editor see these; the saved library (listCustom) never does, so a test cannot save a map by itself. */
const stash = new Map<number, CustomMap>();
export function stashCustom(m: CustomMap) { const c = sanitize({ ...m, edited: Date.now() })!; stash.set(c.id, c); dropCompiled(c.id); nextId = Math.max(nextId, c.id + 1); }
export function clearStash(id: number) { stash.delete(id); dropCompiled(id); }
/** The map as it was last saved (ignores a test stash). */
export const getSavedSpec = (id: number): CustomMap | undefined => read().find((m) => m.id === id);
export const getCustomSpec = (id: number): CustomMap | undefined => stash.get(id) ?? read().find((m) => m.id === id);
export const customCount = () => read().length;
export function newId(): number { read(); return nextId++; }
/** Save or replace a map; returns false when the library is full. */
export function saveCustom(m: CustomMap): boolean {
  read();
  const i = maps!.findIndex((x) => x.id === m.id);
  if (i < 0 && maps!.length >= MAX_MAPS) return false;
  const c = sanitize({ ...m, edited: Date.now() })!;
  stash.delete(c.id);
  if (i >= 0) maps![i] = c; else maps!.push(c);
  dropCompiled(c.id);
  nextId = Math.max(nextId, c.id + 1);
  write();
  return true;
}
export function deleteCustom(id: number) { stash.delete(id); read(); maps = maps!.filter((m) => m.id !== id); dropCompiled(id); write(); }
export function duplicateCustom(id: number): number | null {
  const m = getSavedSpec(id); if (!m || customCount() >= MAX_MAPS) return null;
  const nid = newId(); saveCustom({ ...m, id: nid, name: (m.name + ' copy').slice(0, 28), created: Date.now(), tested: false }); return nid;
}
export const backupMapsRaw = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

// ───────────── compile ─────────────
/** Distance (px) along a lane of the sample nearest to a point. The lane is sampled every 2 px, so the float index is the distance. */
export function projectOn(pts: Float32Array, x: number, y: number): number {
  let best = 1e18, bi = 0;
  for (let i = 0; i < pts.length; i += 2) { const dx = pts[i] - x, dy = pts[i + 1] - y, d = dx * dx + dy * dy; if (d < best) { best = d; bi = i; } }
  return bi;
}
const pathAt = (pts: Float32Array, d: number): [number, number] => { const i = Math.max(0, Math.min(pts.length - 2, Math.round(d / 2) * 2)); return [pts[i], pts[i + 1]]; };

const compiled = new Map<string, MapDef>();
function dropCompiled(id: number) { for (const k of compiled.keys()) if (k.startsWith(id + ':')) compiled.delete(k); }

/** Which edge a point sits on and the point 80px outside it (balloons enter and leave off-screen, like generated tracks). */
function lead(p: [number, number]): [number, number] {
  const d = [p[0], W - p[0], p[1], H - p[1]];
  const e = d.indexOf(Math.min(...d));
  return e === 0 ? [-OUT, p[1]] : e === 1 ? [W + OUT, p[1]] : e === 2 ? [p[0], -OUT] : [p[0], H + OUT];
}

/** Footprints of everything that must stay free of scenery (so decor never covers a pad or a lever). */
export function spotCircles(parts: Parts | undefined): { x: number; y: number; r: number }[] {
  if (!parts) return [];
  return [...parts.pads.map((o) => ({ ...o, r: SPOT.pad.r })), ...parts.hills, ...parts.fragile, ...parts.cannons.map((o) => ({ ...o, r: SPOT.cannon.r })), ...parts.wells.map((o) => ({ ...o, r: SPOT.well.r })), ...parts.levers.map((o) => ({ ...o, r: SPOT.lever.r }))];
}

const nearTrack = (paths: { pts: Float32Array }[], x: number, y: number, pad: number) => {
  for (const p of paths) for (let i = 0; i < p.pts.length; i += 8) { const dx = p.pts[i] - x, dy = p.pts[i + 1] - y; if (dx * dx + dy * dy < pad * pad) return true; }
  return false;
};

/** Seeded scenery scatter, same rules as the generator: clear of track, water and each other. */
export function scatterDecor(spec: CustomMap, paths: { pts: Float32Array }[], water: WaterBody[]): Decor[] {
  const depth = TIER_DEPTH[spec.tier] ?? 18;
  const R = rng(spec.seed * 7919 + spec.id);
  const spots = spotCircles(spec.parts);
  const out: Decor[] = [];
  const density = 14 + Math.floor((depth / 49) * 16);
  const deco = THEMES[spec.theme].deco;
  for (let i = 0; i < 600 && out.length < density; i++) {
    const x = Math.round(20 + R() * (W - 40)), y = Math.round(20 + R() * (H - 40));
    const kind = deco[Math.floor(R() * deco.length)];
    const r = Math.round(kind === 'building' ? 30 + R() * 12 : kind === 'flowers' || kind === 'shell' || kind === 'crystalSmall' || kind === 'reeds' || kind === 'bones' ? 12 : 18 + R() * 10);   // whole pixels, so the editor's rules agree with the scatter
    if (nearTrack(paths, x, y, r + PATH_W / 2 + 6)) continue;
    if (water.some((w) => Math.hypot(w.x - x, w.y - y) < Math.max(w.rx, w.ry) + r)) continue;
    if (spots.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + 6)) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + 8)) continue;
    out.push({ x, y, r, kind, v: Math.round(R() * 100) / 100 });
  }
  return out;
}

/** A lane as the game sees it: corners rounded by the style's curve, with the off-screen lead-in and lead-out. */
export function lanePath(l: [number, number][], theme: number): PathInfo {
  const all: [number, number][] = [lead(l[0]), ...l, lead(l[l.length - 1])];
  const raw = all.filter((p, i) => i === 0 || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 1);   // no zero-length segments
  const pts = smooth(raw, CURVE[theme]);
  return { pts, len: (pts.length / 2 - 1) * 2, raw, branches: [] };
}

// ───────────── detours (forks) ─────────────
type Poly = [number, number][];
/** Nearest point on a polyline: segment index, parameter along it and the point. */
export function nearestOnPoly(l: Poly, p: Pt2): { k: number; t: number; pt: Pt2; d: number } {
  let best = { k: 0, t: 0, pt: l[0], d: 1e18 };
  for (let k = 0; k + 1 < l.length; k++) {
    const [ax, ay] = l[k], [bx, by] = l[k + 1], dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / L2));
    const pt: Pt2 = [ax + dx * t, ay + dy * t], d = Math.hypot(pt[0] - p[0], pt[1] - p[1]);
    if (d < best.d) best = { k, t, pt, d };
  }
  return best;
}
/** The corner list of the route a detour makes: the lane up to s, the detour, then the lane again from e. Null when s and e are out of order. */
export function branchRaw(l: Poly, d: Detour): Poly | null {
  const a = nearestOnPoly(l, d.s), b = nearestOnPoly(l, d.e);
  if (b.k < a.k || (b.k === a.k && b.t <= a.t)) return null;
  return [...l.slice(0, a.k + 1), a.pt, ...d.pts, b.pt, ...l.slice(b.k + 1)];
}
const pmemo = new WeakMap<object, WeakMap<object, { theme: number; ps: PathInfo[] }>>();
const NO_DETOURS: Detour[] = [];
/** Every route balloons can take: the lanes first (they are the entrances), then each detour as a path of its own. */
export function pathsOf(spec: { lanes: Poly[]; theme: number; detours?: Detour[] }): PathInfo[] {
  const ds = spec.detours ?? NO_DETOURS;
  let inner = pmemo.get(spec.lanes); if (!inner) { inner = new WeakMap(); pmemo.set(spec.lanes, inner); }
  const hit = inner.get(ds); if (hit && hit.theme === spec.theme) return hit.ps;
  const ps = spec.lanes.map((l) => lanePath(l, spec.theme));
  ds.forEach((d) => {
    const parent = spec.lanes[d.lane] && ps[d.lane]; const raw = parent ? branchRaw(spec.lanes[d.lane], d) : null;
    if (!parent || !raw) return;
    const bp = lanePath(raw, spec.theme), div = divergentRange(parent.pts, bp.pts);
    ps.push({ ...bp, parent: d.lane, forkAt: Math.max(0, (div[0] - 6) * 2), mode: d.mode, openFrac: d.mode === 'shortcut' ? 0.4 : 0, divergent: div });
    parent.branches!.push(ps.length - 1);
  });
  inner.set(ds, { theme: spec.theme, ps });
  return ps;
}

// ───────────── crossings ─────────────
export interface Crossing { x: number; y: number; over: { lane: number; d: number }; under: { lane: number; d: number }; angle: number }
export const X_OVER = 130, X_UNDER = 110;
/** Where roads cross: two stretches that meet at an angle and are far apart along the road. Lanes only (a detour cannot cross anything). */
export function findCrossings(lanes: PathInfo[]): Crossing[] {
  const out: Crossing[] = [];
  const seg = lanes.map((P) => { const s: [number, number][] = []; for (let i = 0; i < P.pts.length; i += 10) s.push([P.pts[i], P.pts[i + 1]]); s.push([P.pts[P.pts.length - 2], P.pts[P.pts.length - 1]]); return s; });
  for (let a = 0; a < lanes.length; a++) for (let b = a; b < lanes.length; b++) {
    const A = seg[a], B = seg[b];
    for (let i = 0; i + 1 < A.length; i++) for (let j = a === b ? i + 22 : 0; j + 1 < B.length; j++) {
      const [x1, y1] = A[i], [x2, y2] = A[i + 1], [x3, y3] = B[j], [x4, y4] = B[j + 1];
      const den = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3); if (Math.abs(den) < 1e-6) continue;
      const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / den, u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / den;
      if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      const x = x1 + t * (x2 - x1), y = y1 + t * (y2 - y1);
      if (out.some((c) => Math.hypot(c.x - x, c.y - y) < 40)) continue;
      const h1 = Math.atan2(y2 - y1, x2 - x1), h2 = Math.atan2(y4 - y3, x4 - x3);
      let ang = Math.abs(h1 - h2) % Math.PI; if (ang > Math.PI / 2) ang = Math.PI - ang;
      const da = (i + t) * 10, db = (j + u) * 10;
      const aOver = a === b ? false : false;   // lanes: the higher lane crosses over; one lane crossing itself: the later part crosses over
      void aOver;
      const A0 = { lane: a, d: da }, B0 = { lane: b, d: db };
      const overB = a === b ? db > da : b > a;
      out.push({ x, y, over: overB ? B0 : A0, under: overB ? A0 : B0, angle: ang });
    }
  }
  return out;
}

export function compileCustomMap(spec: CustomMap): MapDef {
  const key = spec.id + ':' + spec.edited;
  const hit = compiled.get(key);
  if (hit) return hit;
  const depth = TIER_DEPTH[spec.tier] ?? 18;
  const paths = pathsOf(spec);
  const entries = spec.lanes.map((_, i) => i);
  const water: WaterBody[] = spec.water.map((w) => ({ ...w }));
  const parts = spec.parts ?? emptyParts();
  const obstacles: Obstacle[] = (spec.decor ?? scatterDecor(spec, paths, water)).map((o) => ({ ...o }));
  obstacles.sort((a, b) => a.y - b.y);
  const gadgets: MapGadgets = { portals: [], tunnels: [], bridges: [], junction: null, pads: [], hills: [], fragile: [], levers: [], cannons: [], wells: [], night: false, crates: false, haunt: false, sand: false };
  const G = gadgets, features: FeatureId[] = entries.length > 1 ? ['lanes'] : [];
  const nl = entries.length;
  const at = (lane: number, x: number, y: number) => projectOn(paths[Math.min(lane, nl - 1)].pts, x, y);   // distance along the lane
  const span = (o: Seg) => { const d = at(o.lane, o.x, o.y), L = paths[Math.min(o.lane, nl - 1)].len; return { lane: Math.min(o.lane, nl - 1), a: Math.max(0, d - o.len / 2), b: Math.min(L, d + o.len / 2) }; };
  for (const o of parts.tunnels) G.tunnels.push(span(o));
  for (const o of parts.bridges) G.bridges.push(span(o));
  for (const o of parts.portals) { const lane = Math.min(o.lane, nl - 1), a = at(lane, o.p[0], o.p[1]), b = at(lane, o.q[0], o.q[1]); G.portals.push({ lane, a, b, loop: b < a }); }
  const zones: MapDef['zones'] = [];
  for (const o of parts.belts) {
    const sp = span(o), pts: [number, number][] = [], P = paths[sp.lane].pts;
    for (let i = Math.floor(sp.a / 2); i <= Math.min(P.length / 2 - 1, Math.floor(sp.b / 2)); i++) pts.push([P[i * 2], P[i * 2 + 1]]);
    if (pts.length > 4) zones.push({ pts, kind: o.kind });
  }
  if (zones.length) for (const p of paths) {
    const mask = new Uint8Array(p.pts.length / 2);
    for (const zn of zones) for (let i = 0; i < mask.length; i++) {
      const x = p.pts[i * 2], y = p.pts[i * 2 + 1];
      for (let k = 0; k < zn.pts.length; k += 3) { const dx = zn.pts[k][0] - x, dy = zn.pts[k][1] - y; if (dx * dx + dy * dy < 16) { mask[i] = zn.kind; break; } }
    }
    p.zone = mask;
  }
  G.hills = parts.hills.map((o) => ({ ...o })); G.fragile = parts.fragile.map((o) => ({ ...o }));
  G.cannons = parts.cannons.map((o) => ({ ...o })); G.wells = parts.wells.map((o) => ({ x: o.x, y: o.y, r: 120 }));
  if (parts.pads.length >= MIN_PADS) {   // with pads, towers can only stand on pads: hills and fragile ground become pads too, as in built-in maps
    G.pads = parts.pads.map((o) => ({ ...o }));
    for (const h of G.hills) G.pads.push({ x: h.x, y: h.y, bonus: 'cash' });
    for (const f of G.fragile) G.pads.push({ x: f.x, y: f.y, bonus: 'rate' });
  }
  const xs = findCrossings(paths.slice(0, nl));   // crossings: the upper road becomes a bridge, the lower one runs through a short tunnel
  for (const c of xs) { G.bridges.push({ lane: c.over.lane, a: Math.max(0, c.over.d - X_OVER / 2), b: c.over.d + X_OVER / 2 }); G.tunnels.push({ lane: c.under.lane, a: Math.max(0, c.under.d - X_UNDER / 2), b: c.under.d + X_UNDER / 2 }); }
  const rails: MapDef['rails'] = parts.rails.map((o, i) => { const len = Math.hypot(o.x1 - o.x0, o.y1 - o.y0); return { ...o, period: 6 + (len / 320) * 5 + (i % 3) * 0.7, phase: (i * 2.1 + 0.7) % 6.28 }; });
  const j = parts.junction; if (j && nl > 1) G.junction = { l0: Math.min(j.la, nl - 1), d0: at(j.la, j.a[0], j.a[1]), l1: Math.min(j.lb, nl - 1), d1: at(j.lb, j.b[0], j.b[1]) };
  G.levers = parts.levers.flatMap((o): MapDef['gadgets']['levers'] => {
    if (o.kind === 'branch') { const bi = paths.findIndex((p, i) => i >= nl && p.parent !== undefined); if (bi < 0) return []; let best = bi, bd = 1e9; paths.forEach((p, i) => { if (i < nl) return; const q = pathAt(paths[p.parent!].pts, p.forkAt ?? 0); const d = Math.hypot(q[0] - o.x, q[1] - o.y); if (d < bd) { bd = d; best = i; } }); return [{ x: o.x, y: o.y, kind: 'branch' as const, ref: best }]; }
    if (!G.bridges.length) return [];
    let bi = 0, bd = 1e9; G.bridges.forEach((b, i) => { const q = pathAt(paths[b.lane].pts, (b.a + b.b) / 2); const d = Math.hypot(q[0] - o.x, q[1] - o.y); if (d < bd) { bd = d; bi = i; } });
    return [{ x: o.x, y: o.y, kind: 'bridge' as const, ref: bi }];
  });
  if (false as boolean) G.levers = parts.levers.map((o) => { let bi = 0, bd = 1e9; G.bridges.forEach((b, i) => { const q = pathAt(paths[b.lane].pts, (b.a + b.b) / 2); const d = Math.hypot(q[0] - o.x, q[1] - o.y); if (d < bd) { bd = d; bi = i; } }); return { x: o.x, y: o.y, kind: 'bridge' as const, ref: bi }; });
  G.night = parts.night; G.crates = parts.crates; G.haunt = parts.haunt; G.sand = parts.sand;
  const add = (f: FeatureId, ok: boolean) => { if (ok && !features.includes(f)) features.push(f); };
  add('portal', G.portals.some((q) => !q.loop)); add('loopback', G.portals.some((q) => q.loop)); add('tunnel', G.tunnels.length > 0);
  add('bridge', G.bridges.length > 0); add('pads', G.pads.length > 0); add('hills', G.hills.length > 0); add('fragile', G.fragile.length > 0);
  add('night', G.night); add('levers', G.levers.length > 0); add('cannons', G.cannons.length > 0); add('crates', G.crates); add('gravity', G.wells.length > 0);
  add('haunt', G.haunt); add('sand', G.sand); add('conveyor', zones.length > 0); add('junction', !!G.junction); add('platforms', rails.length > 0);
  for (const p of paths) if (p.parent !== undefined) add(p.mode === 'alt' ? 'fork' : (p.mode as FeatureId), true);
  if (parts.region) add(parts.region, true);
  const an = analyze(paths, water, W, H, PATH_W, entries);
  const m: MapDef = {
    idx: spec.id, depth, custom: true, rev: spec.edited, name: spec.name, theme: spec.theme, seed: spec.seed, paths, entries, obstacles, water,
    rails, zones, region: parts.region, features, gadgets, difficultyLabel: TIER_NAMES[spec.tier] ?? 'Intermediate', analysis: an, score: fitness(an, depth),
  };
  for (const k of compiled.keys()) if (k.startsWith(spec.id + ':')) compiled.delete(k);
  compiled.set(key, m);
  return m;
}

/** Compile a stored map by id (cached until the next edit). */
export function customMapById(id: number): MapDef | undefined {
  const s = getCustomSpec(id);
  return s ? compileCustomMap(s) : undefined;
}
setCustomResolver(customMapById);
