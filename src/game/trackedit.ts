import { CURVE, H, PATH_W, W, smooth } from './maps';
import { RAIL, CustomMap, Parts, PART_CAPS, MIN_PADS, SPOT, SEG_LEN, Seg, lanePath, projectOn, spotCircles, findCrossings, pathsOf, MAX_DETOURS, X_OVER } from './custommap';

export type Pt = [number, number];
export const EDGE_SNAP = 60;
export const CLEAR = PATH_W + 10;           // minimum gap between two stretches of track
// calibrated on the 50 built-in maps: on-screen track length runs about 1,050 (10th percentile) to 2,950 (90th)
export const MIN_LEN = 900, SOFT_LEN = 1400, MAX_LEN = 6000;
export const MARGIN = 30;

export const polyLen = (p: Pt[]) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };

/** Ramer-Douglas-Peucker: keep only the points that bend the line by more than eps px. */
export function simplify(pts: Pt[], eps: number): Pt[] {
  if (pts.length < 3) return pts.slice();
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let dm = 0, im = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const L = Math.hypot(bx - ax, by - ay) || 1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / L;
      if (d > dm) { dm = d; im = i; }
    }
    if (im >= 0 && dm > eps) { keep[im] = 1; stack.push([a, im], [im, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** The board edge a point is closest to: 0 left, 1 right, 2 top, 3 bottom, and how far away it is. */
export function nearestEdge(p: Pt): { edge: number; d: number } {
  const d = [p[0], W - p[0], p[1], H - p[1]];
  const m = Math.min(...d);
  return { edge: d.indexOf(m), d: m };
}
export function snapToEdge(p: Pt): Pt {
  const { edge } = nearestEdge(p);
  const cl = (v: number, hi: number) => Math.max(PATH_W, Math.min(hi - PATH_W, v));
  return edge === 0 ? [0, cl(p[1], H)] : edge === 1 ? [W, cl(p[1], H)] : edge === 2 ? [cl(p[0], W), 0] : [cl(p[0], W), H];
}

/** Drop the corners too close to the next one, round to whole pixels. */
function tidy(p: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < p.length; i++) {
    const q: Pt = [Math.round(p[i][0]), Math.round(p[i][1])];
    const last = out[out.length - 1];
    if (last && Math.hypot(q[0] - last[0], q[1] - last[1]) < 28 && i < p.length - 1) continue;
    if (last && i === p.length - 1 && Math.hypot(q[0] - last[0], q[1] - last[1]) < 28) out.pop();
    out.push(q);
  }
  return out;
}


/** Even spacing along a polyline (arc length), keeping both ends exactly. */
export function resample(p: Pt[], step: number): Pt[] {
  if (p.length < 2) return p.slice();
  const out: Pt[] = [p[0]]; let carry = 0;
  for (let i = 1; i < p.length; i++) {
    let [ax, ay] = p[i - 1]; const [bx, by] = p[i];
    let d = Math.hypot(bx - ax, by - ay);
    while (carry + d >= step) {
      const t = (step - carry) / d; ax += (bx - ax) * t; ay += (by - ay) * t; out.push([ax, ay]); d = Math.hypot(bx - ax, by - ay); carry = 0;
    }
    carry += d;
  }
  const L = p[p.length - 1], l = out[out.length - 1];
  if (Math.hypot(L[0] - l[0], L[1] - l[1]) > step * 0.35) out.push([L[0], L[1]]); else out[out.length - 1] = [L[0], L[1]];
  return out;
}
/** Triangular low-pass along the line; the two end points never move. */
export function lowpass(p: Pt[], radius: number, passes: number): Pt[] {
  let a = p.map((q): Pt => [q[0], q[1]]);
  for (let k = 0; k < passes; k++) {
    const b = a.map((q): Pt => [q[0], q[1]]);
    for (let i = 1; i < a.length - 1; i++) {
      let sx = 0, sy = 0, sw = 0;
      for (let j = -radius; j <= radius; j++) {
        const q = a[Math.max(0, Math.min(a.length - 1, i + j))], w = radius + 1 - Math.abs(j);
        sx += q[0] * w; sy += q[1] * w; sw += w;
      }
      b[i] = [sx / sw, sy / sw];
    }
    a = b;
  }
  return a;
}
/** A finger-drawn stroke is shaky. Even it out and ease it a little (about 40 px of reach, two passes) before it is reduced to corners. */
export function smoothStroke(raw: Pt[]): Pt[] {
  if (raw.length < 5) return raw;
  return lowpass(resample(raw, 10), 4, 2);
}

export type StrokeResult = { ok: true; pts: Pt[] } | { ok: false; why: string };
/** Turn a raw freehand stroke (world px) into a lane: simplified, ends anchored on board edges. */
export function strokeToLane(raw: Pt[]): StrokeResult {
  if (raw.length < 4) return { ok: false, why: 'Too short: drag a line across the board.' };
  const pts = tidy(simplify(smoothStroke(raw), 10));
  if (pts.length < 2) return { ok: false, why: 'Too short: drag a line across the board.' };
  // each end: near an edge it snaps there; anywhere else the track runs straight on, the way it was heading, to the board edge
  const anchor = (end: Pt, from: Pt): Pt => {
    if (nearestEdge(end).d <= EDGE_SNAP) return snapToEdge(end);
    let dx = end[0] - from[0], dy = end[1] - from[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    let t = Infinity;
    if (dx > 1e-6) t = Math.min(t, (W - end[0]) / dx); else if (dx < -1e-6) t = Math.min(t, -end[0] / dx);
    if (dy > 1e-6) t = Math.min(t, (H - end[1]) / dy); else if (dy < -1e-6) t = Math.min(t, -end[1] / dy);
    const hit: Pt = Number.isFinite(t) ? [end[0] + dx * t, end[1] + dy * t] : end;
    return Math.hypot(hit[0] - end[0], hit[1] - end[1]) <= 520 ? snapToEdge(hit) : snapToEdge(end);
  };
  const first = pts[0], last = pts[pts.length - 1];
  const a = anchor(first, pts[1]), z = anchor(last, pts[pts.length - 2]);
  const out: Pt[] = nearestEdge(first).d <= EDGE_SNAP ? [a, ...pts.slice(1)] : [a, ...pts];
  if (nearestEdge(last).d <= EDGE_SNAP) out[out.length - 1] = z; else out.push(z);
  return { ok: true, pts: tidy(out) };
}

export interface Issue { level: 'error' | 'warn'; text: string; at?: Pt; fix?: string }
const FIXES: [RegExp, string][] = [
  [/Draw at least one track/, 'Use the Track tool: drag a line across the board. Ends that stop short run on to the edge.'],
  [/too short \(/, 'Make the route longer: add 2 or 3 bends (a zig-zag or a U-turn) so it covers more of the board. About 1,400 px plays best. Drag a corner outward with Move, or Erase the track and redraw it.'],
  [/short \(/, 'Optional: add a bend or two so towers have more time to pop balloons.'],
  [/very long/, 'Straighten a few bends, or split the route into two tracks.'],
  [/start and end are too close/, 'End the track at least 300 px from where it starts: on a different edge, or farther along the same edge.'],
  [/a corner is too close to the board edge/, 'Use Move and drag the circled corner at least 30 px in from the edge.'],
  [/turns too sharply/, 'Use Move to drag the circled corner outward so the bend is wider, or Erase the track and draw that turn with a gentler curve.'],
  [/touches itself|Tracks \d+ and \d+ touch/, 'Keep the roads at least 65 px apart, or make them cross at close to a right angle (a bridge and tunnel are added for you). Use Move on the circled spot.'],
  [/shallow an angle/, 'Move a corner so the two roads meet at close to a right angle (at least 55 degrees).'],
  [/crossing is too close to the start or end/, 'Move the crossing at least 150 px away from every track end.'],
  [/Too many crossings/, 'Redraw so the roads cross at most 3 times.'],
  [/crossings sit too close/, 'Space crossings at least 260 px apart along the road.'],
  [/Too many detours/, 'Erase a detour: up to 2 are allowed.'],
  [/must leave its track/, 'Draw the detour in the direction balloons travel: start on the track, loop away from it, and rejoin it farther along.'],
  [/detour is too short/, 'Draw it out and around: the middle should swing well away from the road (65 px or more).'],
  [/detour runs too close to the board edge/, 'Keep the detour at least 30 px inside the board edge.'],
  [/detour runs too close to a track/, 'Swing the middle of the detour at least 65 px away from every road. Only its two ends may touch the track.'],
  [/^Pond \d+ overlaps/, 'Drag the pond off the road, or Erase it.'],
  [/Pads: place at least/, 'Add pads until you have 6, or Erase them all.'],
  [/lever works a bridge/, 'Add a bridge from Parts, or Erase the lever.'],
  [/fork lever steers/, 'Draw a detour first, or Erase the lever.'],
  [/cannot be combined with pads/, 'Erase the pads, or set Board to "stays the same".'],
  [/junction needs two tracks/, 'Draw a second track, or Erase the junction.'],
  [/Too many /, 'Erase one: this kind of part has a limit.'],
  [/Scenery/, 'Erase that scenery, or move the part to a clear spot.'],
  [/A (tunnel|bridge|conveyor|mud patch|portal|platform rail|junction|pad|hill|cannon|gravity well|lever)|Fragile ground/, 'Erase the circled part and place it again on a clear spot. Tunnels, bridges and belts go on a straight stretch, away from corners and track ends.'],
];
/** Pair an issue with a plain-language way to fix it. */
export function advise(i: Issue): Issue {
  if (i.fix || i.level === 'warn' && /Pads are on/.test(i.text)) return i;
  const f = FIXES.find(([re]) => re.test(i.text));
  return f ? { ...i, fix: f[1] } : i;
}

/** Smoothed polyline of a lane as the game will see it (without the off-screen lead-in). */
export function laneCurve(l: Pt[], theme: number): Float32Array { return smooth(l, CURVE[theme]); }

function sampleEvery(c: Float32Array, step: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < c.length; i += step * 1) out.push([c[i], c[i + 1]]);
  return out;
}

/** Hard rules (errors block saving) and advice (warnings). */
export const MIN_X_ANGLE = 0.96, MAX_CROSS = 3, X_END = 150;
export function validate(spec: Pick<CustomMap, 'lanes' | 'water' | 'theme'> & Partial<Pick<CustomMap, 'parts' | 'decor' | 'detours'>>): Issue[] {
  const out: Issue[] = [];
  const { lanes, water, theme } = spec;
  if (!lanes.length) { out.push(advise({ level: 'error', text: 'Draw at least one track from one board edge to another.' })); return out; }
  const curves = lanes.map((l) => laneCurve(l, theme));
  const samples = curves.map((c) => { const s: Pt[] = []; for (let i = 0; i < c.length; i += 10) s.push([c[i], c[i + 1]]); return s; });   // one every ~10px
  // crossings: two stretches may meet where they cross cleanly; the game puts a bridge over and a tunnel under
  const xs = findCrossings(curves.map((c) => ({ pts: c }) as any));
  const okX = xs.filter((c) => c.angle >= MIN_X_ANGLE);
  const nearX = (x: number, y: number) => okX.some((c) => Math.hypot(c.x - x, c.y - y) < X_OVER * 0.5 + CLEAR);
  xs.forEach((c) => {
    if (c.angle < MIN_X_ANGLE) out.push({ level: 'error', text: 'Two roads cross at too shallow an angle. Cross them closer to a right angle.', at: [c.x, c.y] });
    for (const e of [c.over, c.under]) { const L = curves[e.lane].length - 2; if (e.d < X_END || L - e.d < X_END) { out.push({ level: 'error', text: 'A crossing is too close to the start or end of a track.', at: [c.x, c.y] }); break; } }
  });
  if (okX.length > MAX_CROSS) out.push({ level: 'error', text: `Too many crossings (${okX.length} of ${MAX_CROSS}).`, at: [okX[MAX_CROSS].x, okX[MAX_CROSS].y] });
  for (let i = 0; i < okX.length; i++) for (let j = i + 1; j < okX.length; j++) if (okX[i].over.lane === okX[j].over.lane && Math.abs(okX[i].over.d - okX[j].over.d) < 260) out.push({ level: 'error', text: 'Two crossings sit too close together along a road.', at: [okX[j].x, okX[j].y] });
  lanes.forEach((l, li) => {
    const len = (curves[li].length / 2 - 1) * 2;
    const tag = lanes.length > 1 ? `Track ${li + 1}: ` : '';
    if (len < MIN_LEN) out.push({ level: 'error', text: `${tag}too short (${Math.round(len)} of ${MIN_LEN} px). Add bends so balloons travel farther.`, at: l[0] });
    else if (len < SOFT_LEN) out.push({ level: 'warn', text: `${tag}short (${Math.round(len)} px). Longer tracks give towers more time to pop.`, at: l[0] });
    else if (len > MAX_LEN) out.push({ level: 'warn', text: `${tag}very long (${Math.round(len)} px).`, at: l[0] });
    const a = l[0], z = l[l.length - 1];
    if (Math.hypot(a[0] - z[0], a[1] - z[1]) < 300) out.push({ level: 'error', text: `${tag}start and end are too close together.`, at: z });
    for (let i = 1; i < l.length - 1; i++) {
      const [x, y] = l[i];
      if (x < MARGIN || x > W - MARGIN || y < MARGIN || y > H - MARGIN) { out.push({ level: 'error', text: `${tag}a corner is too close to the board edge.`, at: [x, y] }); break; }
    }
    // tight corners: heading change between successive 16px chords
    const c = curves[li];
    for (let i = 16; i + 16 < c.length; i += 8) {
      const h1 = Math.atan2(c[i + 1] - c[i - 15], c[i] - c[i - 16]), h2 = Math.atan2(c[i + 17] - c[i + 1], c[i + 16] - c[i]);
      let d = Math.abs(h2 - h1); if (d > Math.PI) d = 2 * Math.PI - d;
      if (d > 0.9) { out.push({ level: 'error', text: `${tag}a corner turns too sharply. Move its corner point to widen the bend.`, at: [c[i], c[i + 1]] }); break; }
    }
    // self clearance: far apart along the road but close in space
    const s = samples[li];
    let hit = false;
    for (let i = 0; i < s.length && !hit; i++) for (let j = i + 21; j < s.length; j++) {
      if (Math.hypot(s[i][0] - s[j][0], s[i][1] - s[j][1]) < CLEAR && !(nearX(s[i][0], s[i][1]) && nearX(s[j][0], s[j][1]))) { out.push({ level: 'error', text: `${tag}the track touches itself. Cross it at a clear angle, or keep the stretches ${CLEAR} px apart.`, at: s[i] }); hit = true; break; }
    }
  });
  // lanes keep their distance from each other
  for (let a = 0; a < lanes.length; a++) for (let b = a + 1; b < lanes.length; b++) {
    let hit = false;
    for (const p of samples[a]) { for (const q of samples[b]) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < CLEAR && !(nearX(p[0], p[1]) && nearX(q[0], q[1]))) { out.push({ level: 'error', text: `Tracks ${a + 1} and ${b + 1} touch. Keep them ${CLEAR} px apart.`, at: p }); hit = true; break; } if (hit) break; }
  }
  // detours
  const ds = spec.detours ?? [];
  if (ds.length > MAX_DETOURS) out.push({ level: 'error', text: `Too many detours (${ds.length} of ${MAX_DETOURS}).` });
  if (ds.length) {
    const ps = pathsOf({ lanes, theme, detours: ds });
    const made = ps.slice(lanes.length);
    if (made.length < ds.length) out.push({ level: 'error', text: 'A detour must leave its track before it rejoins it.', at: ds[0].s });
    made.forEach((b) => {
      const [d0, d1] = b.divergent!; const n = d1 - d0;
      if (n * 2 < 220) out.push({ level: 'error', text: 'A detour is too short. Make it bulge farther from the track.', at: [b.pts[d0 * 2], b.pts[d0 * 2 + 1]] });
      let bad = false;
      for (let i = d0 + 55; i < d1 - 55 && !bad; i += 5) {
        const x = b.pts[i * 2], y = b.pts[i * 2 + 1];
        if (x < MARGIN || x > W - MARGIN || y < MARGIN || y > H - MARGIN) { out.push({ level: 'error', text: 'A detour runs too close to the board edge.', at: [x, y] }); break; }
        for (let li = 0; li < lanes.length && !bad; li++) for (let k = 0; k < samples[li].length; k++) if (Math.hypot(samples[li][k][0] - x, samples[li][k][1] - y) < CLEAR) { out.push({ level: 'error', text: 'A detour runs too close to a track. Keep it ' + CLEAR + ' px away except at its ends.', at: [x, y] }); bad = true; break; }
      }
    });
  }
  // water clear of every track
  water.forEach((w, wi) => {
    const co = Math.cos(w.rot), si = Math.sin(w.rot);
    let bad = false;
    for (let k = 0; k < 24 && !bad; k++) {
      const t = (k / 24) * Math.PI * 2, ex = w.rx * Math.cos(t), ey = w.ry * Math.sin(t);
      const x = w.x + ex * co - ey * si, y = w.y + ex * si + ey * co;
      for (const s of samples) for (const q of s) if (Math.hypot(q[0] - x, q[1] - y) < PATH_W / 2 + 6) { bad = true; break; }
    }
    if (bad) out.push({ level: 'error', text: `Pond ${wi + 1} overlaps a track.`, at: [w.x, w.y] });
  });
  out.push(...partsIssues(spec));
  return out.map(advise);
}

/** Would an ellipse at this spot be clear of the tracks? (used to refuse a drop before it happens) */
export function waterClear(w: { x: number; y: number; rx: number; ry: number; rot: number }, lanes: Pt[][], theme: number): boolean {
  const co = Math.cos(w.rot), si = Math.sin(w.rot);
  const cs = lanes.map((l) => laneCurve(l, theme));
  for (let k = 0; k < 24; k++) {
    const t = (k / 24) * Math.PI * 2, ex = w.rx * Math.cos(t), ey = w.ry * Math.sin(t);
    const x = w.x + ex * co - ey * si, y = w.y + ex * si + ey * co;
    if (x < 8 || x > W - 8 || y < 8 || y > H - 8) return false;
    for (const c of cs) for (let i = 0; i < c.length; i += 8) if (Math.hypot(c[i] - x, c[i + 1] - y) < PATH_W / 2 + 6) return false;
  }
  for (const c of cs) for (let i = 0; i < c.length; i += 8) {
    const dx = c[i] - w.x, dy = c[i + 1] - w.y;
    const u = (dx * co + dy * si) / w.rx, v = (-dx * si + dy * co) / w.ry;
    if (u * u + v * v < 1) return false;
  }
  return true;
}

/** Distance from a point to the nearest lane (px) and which lane. */
export function nearestLane(p: Pt, lanes: Pt[][], theme: number): { lane: number; d: number } {
  let best = { lane: -1, d: 1e9 };
  lanes.forEach((l, li) => { const c = laneCurve(l, theme); for (let i = 0; i < c.length; i += 6) { const d = Math.hypot(c[i] - p[0], c[i + 1] - p[1]); if (d < best.d) best = { lane: li, d }; } });
  return best;
}


// ───────────── track parts ─────────────
export type SegKind = 'tunnel' | 'bridge' | 'belt';
type Lanes = Pick<CustomMap, 'lanes' | 'theme'> & Partial<Pick<CustomMap, 'water' | 'parts' | 'decor' | 'detours'>>;
const lpMemo = new WeakMap<object, { theme: number; ps: ReturnType<typeof lanePath>[] }>();
const lanePts = (spec: Pick<CustomMap, 'lanes' | 'theme'>) => { const h = lpMemo.get(spec.lanes); if (h && h.theme === spec.theme) return h.ps; const ps = spec.lanes.map((l) => lanePath(l, spec.theme)); lpMemo.set(spec.lanes, { theme: spec.theme, ps }); return ps; };

/** Where along lane `lane` a point falls, snapped onto the road. */
export function snapToLane(spec: Pick<CustomMap, 'lanes' | 'theme'>, p: Pt, within = 44): { lane: number; d: number; at: Pt } | null {
  const ps = lanePts(spec);
  let best: { lane: number; d: number; at: Pt; dist: number } | null = null;
  ps.forEach((P, lane) => { const d = projectOn(P.pts, p[0], p[1]); const q: Pt = [P.pts[d], P.pts[d + 1]]; const dist = Math.hypot(q[0] - p[0], q[1] - p[1]); if (dist < within && (!best || dist < best.dist)) best = { lane, d, at: q, dist }; });
  return best;
}
const onBoard = (x: number, y: number, m: number) => x > m && x < W - m && y > m && y < H - m;

/** Every distance-based part on a lane as a [a, b] window, so new parts can avoid the others. */
function windows(spec: Lanes, ps: ReturnType<typeof lanePts>, skip?: { kind: string; i: number }) {
  const w: { lane: number; a: number; b: number; what: string }[] = [];
  const parts = spec.parts; if (!parts) return w;
  const seg = (arr: Seg[], what: string) => arr.forEach((o, i) => { if (skip?.kind === what && skip.i === i) return; const d = projectOn(ps[Math.min(o.lane, ps.length - 1)].pts, o.x, o.y); w.push({ lane: Math.min(o.lane, ps.length - 1), a: d - o.len / 2, b: d + o.len / 2, what }); });
  seg(parts.tunnels, 'tunnel'); seg(parts.bridges, 'bridge'); seg(parts.belts, 'belt');
  parts.portals.forEach((o, i) => { if (skip?.kind === 'portal' && skip.i === i) return; const P = ps[Math.min(o.lane, ps.length - 1)].pts; const a = projectOn(P, o.p[0], o.p[1]), b = projectOn(P, o.q[0], o.q[1]); w.push({ lane: Math.min(o.lane, ps.length - 1), a, b: a + 70, what: 'portal' }, { lane: Math.min(o.lane, ps.length - 1), a: b - 10, b: b + 10, what: 'portal' }); });
  return w;
}

/** Why a tunnel, bridge or belt cannot sit here, or null when it can. A part sits on a straight stretch, clear of the ends and of other parts. */
export function segCheck(spec: Lanes, kind: SegKind, o: Seg, skip?: { kind: string; i: number }): string | null {
  const ps = lanePts(spec), P = ps[o.lane]; if (!P) return 'No such track.';
  const d = projectOn(P.pts, o.x, o.y), a = d - o.len / 2, b = d + o.len / 2;
  if (Math.hypot(P.pts[d] - o.x, P.pts[d + 1] - o.y) > 14) return 'The track moved away from this part. Erase it and place it again.';
  if (a < 150 || b > P.len - 150) return 'Too close to the end of the track.';
  if (!onBoard(P.pts[d], P.pts[d + 1], 40)) return 'Too close to the board edge.';
  const hd = (i: number) => Math.atan2(P.pts[i + 5] - P.pts[i + 1], P.pts[i + 4] - P.pts[i]);
  const h0 = hd(Math.round(a / 2) * 2);
  for (let i = Math.round(a / 2) * 2; i <= b; i += 10) { let dh = Math.abs(hd(i) - h0); if (dh > Math.PI) dh = 2 * Math.PI - dh; if (dh > 0.12) return `A ${kind} needs a straight stretch of ${o.len} px.`; }
  if (windows(spec, ps, skip).some((w) => w.lane === o.lane && a < w.b + 30 && b > w.a - 30)) return 'Too close to another track part.';
  return null;
}

/** Why a portal pair cannot be placed, or null. The entry sits before the exit for a portal, after it for a loop back. */
export function portalCheck(spec: Lanes, lane: number, p: Pt, q: Pt, skip?: { kind: string; i: number }): string | null {
  const ps = lanePts(spec), P = ps[lane]; if (!P) return 'No such track.';
  const a = projectOn(P.pts, p[0], p[1]), b = projectOn(P.pts, q[0], q[1]);
  if (Math.hypot(P.pts[a] - p[0], P.pts[a + 1] - p[1]) > 14 || Math.hypot(P.pts[b] - q[0], P.pts[b + 1] - q[1]) > 14) return 'The track moved away from this portal. Erase it and place it again.';
  if (Math.abs(a - b) < 200) return 'Entry and exit are too close together.';
  for (const d of [a, b]) { if (d < 150 || d > P.len - 150) return 'Too close to the end of the track.'; if (!onBoard(P.pts[d], P.pts[d + 1], 40)) return 'Too close to the board edge.'; }
  const ws = windows(spec, ps, skip);
  if (ws.some((w) => w.lane === lane && ((a < w.b + 20 && a + 70 > w.a - 20) || (b < w.b + 20 && b > w.a - 20)))) return 'Too close to another track part.';
  return null;
}

export type SpotKind = keyof typeof SPOT;
const spotList = (parts: Parts) => {
  const out: { kind: string; i: number; x: number; y: number; r: number }[] = [];
  parts.pads.forEach((o, i) => out.push({ kind: 'pad', i, x: o.x, y: o.y, r: SPOT.pad.r })); parts.hills.forEach((o, i) => out.push({ kind: 'hill', i, x: o.x, y: o.y, r: o.r }));
  parts.fragile.forEach((o, i) => out.push({ kind: 'fragile', i, x: o.x, y: o.y, r: o.r })); parts.cannons.forEach((o, i) => out.push({ kind: 'cannon', i, x: o.x, y: o.y, r: SPOT.cannon.r }));
  parts.wells.forEach((o, i) => out.push({ kind: 'well', i, x: o.x, y: o.y, r: SPOT.well.r })); parts.levers.forEach((o, i) => out.push({ kind: 'lever', i, x: o.x, y: o.y, r: SPOT.lever.r }));
  return out;
};

/** Why a pad, hill, cannon or similar cannot stand here, or null. */
export function spotCheck(spec: Lanes, kind: SpotKind, x: number, y: number, skip?: { kind: string; i: number }): string | null {
  const { r, min } = SPOT[kind];
  if (!onBoard(x, y, r + 14)) return 'Too close to the board edge.';
  for (const P of pathsOf(spec)) for (let i = 0; i < P.pts.length; i += 6) if (Math.hypot(P.pts[i] - x, P.pts[i + 1] - y) < min) return 'Too close to the track.';
  if ((spec.water ?? []).some((w) => Math.hypot(w.x - x, w.y - y) < Math.max(w.rx, w.ry) + r)) return 'Too close to water.';
  if (spec.parts && spotList(spec.parts).some((o) => !(skip && skip.kind === o.kind && skip.i === o.i) && Math.hypot(o.x - x, o.y - y) < o.r + r + 6)) return 'Overlaps another part.';
  if (spec.decor && spec.decor.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r)) return 'Scenery is in the way. Erase it first.';
  return null;
}

/** Why a piece of scenery cannot sit here, or null. */
export function decorCheck(spec: Lanes, x: number, y: number, r: number, skipIdx = -1): string | null {
  if (!onBoard(x, y, 10)) return 'Too close to the board edge.';
  for (const P of lanePts(spec)) for (let i = 0; i < P.pts.length; i += 8) if (Math.hypot(P.pts[i] - x, P.pts[i + 1] - y) < r + PATH_W / 2 + 6) return 'On the track.';
  if ((spec.water ?? []).some((w) => Math.hypot(w.x - x, w.y - y) < Math.max(w.rx, w.ry) + r)) return 'In the water.';
  if (spotCircles(spec.parts).some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r)) return 'On a track part.';
  if ((spec.decor ?? []).some((o, i) => i !== skipIdx && Math.hypot(o.x - x, o.y - y) < o.r + r + 4)) return 'Too close to other scenery.';
  return null;
}

/** Rules for everything iteration 2 adds. */
/** Why a moving platform cannot run between a and b, or null. */
export function railCheck(spec: Lanes, a: Pt, b: Pt, skip?: number): string | null {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < RAIL.min) return `Too short: a platform rail needs ${RAIL.min} px or more.`;
  if (len > RAIL.max) return `Too long: up to ${RAIL.max} px.`;
  const ps = pathsOf(spec);
  for (let t = 0; t <= 1.0001; t += 0.1) {
    const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    if (!onBoard(x, y, 40)) return 'Too close to the board edge.';
    for (const P of ps) for (let i = 0; i < P.pts.length; i += 6) if (Math.hypot(P.pts[i] - x, P.pts[i + 1] - y) < 62) return 'A rail must keep off the track.';
    if ((spec.water ?? []).some((w) => Math.hypot(w.x - x, w.y - y) < Math.max(w.rx, w.ry) + 20)) return 'Too close to water.';
    if (spec.parts) {
      if (spotList(spec.parts).some((o) => Math.hypot(o.x - x, o.y - y) < o.r + 30)) return 'Overlaps another part.';
      if (spec.parts.rails.some((r, k) => k !== skip && Math.hypot((r.x0 + r.x1) / 2 - x, (r.y0 + r.y1) / 2 - y) < 70)) return 'Too close to another rail.';
    }
    if (spec.decor && spec.decor.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + 24)) return 'Scenery is in the way. Erase it first.';
  }
  return null;
}
/** Why a junction cannot link these two spots, or null. */
export function junctionCheck(spec: Lanes, la: number, a: Pt, lb: number, b: Pt): string | null {
  if (la === lb) return 'A junction links two different tracks.';
  const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (d < 70) return 'Those spots are too close together (70 px or more).';
  if (d > 260) return 'Those spots are too far apart (260 px or less).';
  return null;
}
export function partsIssues(spec: Lanes): Issue[] {
  const out: Issue[] = [];
  const parts = spec.parts;
  if (parts) {
    const at = (o: { x: number; y: number }): Pt => [o.x, o.y];
    const segs: [SegKind, Seg[]][] = [['tunnel', parts.tunnels], ['bridge', parts.bridges], ['belt', parts.belts]];
    for (const [k, arr] of segs) arr.forEach((o, i) => { const why = segCheck(spec, k, o, { kind: k, i }); if (why) out.push({ level: 'error', text: `A ${k === 'belt' ? (parts.belts[i].kind === 2 ? 'mud patch' : 'conveyor') : k}: ${why}`, at: at(o) }); });
    parts.portals.forEach((o, i) => { const why = portalCheck(spec, o.lane, o.p, o.q, { kind: 'portal', i }); if (why) out.push({ level: 'error', text: `A portal: ${why}`, at: o.p }); });
    const sp = (kind: SpotKind, arr: { x: number; y: number }[], name: string) => arr.forEach((o, i) => { const why = spotCheck(spec, kind, o.x, o.y, { kind, i }); if (why) out.push({ level: 'error', text: `${name}: ${why}`, at: at(o) }); });
    sp('pad', parts.pads, 'A pad'); sp('hill', parts.hills, 'A hill'); sp('fragile', parts.fragile, 'Fragile ground'); sp('cannon', parts.cannons, 'A cannon'); sp('well', parts.wells, 'A gravity well'); sp('lever', parts.levers, 'A lever');
    if (parts.pads.length > 0 && parts.pads.length < MIN_PADS) out.push({ level: 'error', text: `Pads: place at least ${MIN_PADS} (${parts.pads.length} now), or erase them. With pads, towers can only be built on pads.`, at: at(parts.pads[0]) });
    const bl = parts.levers.filter((o) => o.kind !== 'branch'), fl = parts.levers.filter((o) => o.kind === 'branch');
    if (bl.length && !parts.bridges.length) out.push({ level: 'error', text: 'A lever works a bridge. Add a bridge or erase the lever.', at: at(bl[0]) });
    if (fl.length && !(spec.detours ?? []).length) out.push({ level: 'error', text: 'A fork lever steers a detour. Add a detour or erase the lever.', at: at(fl[0]) });
    parts.rails.forEach((o, i) => { const why = railCheck(spec, [o.x0, o.y0], [o.x1, o.y1], i); if (why) out.push({ level: 'error', text: `A platform rail: ${why}`, at: [o.x0, o.y0] }); });
    if (parts.junction) { const j = parts.junction, n = spec.lanes.length; if (j.la >= n || j.lb >= n) out.push({ level: 'error', text: 'A junction needs two tracks.', at: j.a }); else { const why = junctionCheck(spec, j.la, j.a, j.lb, j.b); if (why) out.push({ level: 'error', text: `A junction: ${why}`, at: j.a }); } }
    if (parts.region && parts.pads.length) out.push({ level: 'error', text: 'A board that grows or shrinks cannot be combined with pads. Erase the pads or set the board to stay the same.', at: at(parts.pads[0]) });
    if (parts.pads.length >= MIN_PADS) out.push({ level: 'warn', text: 'Pads are on: towers can only be built on pads.' });
    (Object.keys(PART_CAPS) as (keyof typeof PART_CAPS)[]).forEach((k) => { if ((parts[k] as unknown[]).length > PART_CAPS[k]) out.push({ level: 'error', text: `Too many ${k} (up to ${PART_CAPS[k]}).` }); });
  }
  (spec.decor ?? []).forEach((o, i) => { const why = decorCheck({ ...spec, decor: spec.decor!.filter((_, k) => k !== i) }, o.x, o.y, o.r); if (why && why !== 'Too close to other scenery.') out.push({ level: 'error', text: `Scenery: ${why}`, at: [o.x, o.y] }); });
  return out;
}
export { SEG_LEN };
