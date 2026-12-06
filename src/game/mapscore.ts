/**
 * Map quality scoring. A great tower-defense map is built around "power spots": places where one tower
 * covers several stretches of track at once. This module measures that (and a few other things) so the
 * generator can compare candidate layouts instead of shipping the first random one.
 */
export const TOWER_RANGE = 150;        // a typical mid-range tower, in px
const STEP = 30;                       // sampling grid for buildable ground

export interface TrackLike { pts: Float32Array; len: number }
export interface WaterLike { x: number; y: number; rx: number; ry: number }

export interface Spot { x: number; y: number; cover: number }
export interface Analysis {
  /** length of the main track in px */
  len: number;
  /** best single spot: px of track within range */
  best: number;
  bestShare: number;               // best / len
  /** share of buildable ground that is a "power spot" (covers >= 22% of the track) */
  hotPct: number;
  /** distinct clusters of power spots */
  clusters: number;
  /** share of ground that can be built on at all */
  openPct: number;
  /** quarters of the screen the track passes through (0..4) */
  quarters: number;
  /** hot spots, best first (capped) */
  spots: Spot[];
  /** share of ground with a "solid" spot (>= SOLID_PX of track in range): the everyday good positions */
  solidPct: number;
  /** radius of the biggest hole in the board: the farthest any point is from the track (px) */
  deadR: number;
  /** share of the board within tower reach of the track, 0..1 */
  reach: number;
  /** how far the track's centre of mass is from the middle of the board, 0 (centred) .. ~1 */
  skew: number;
  /** smallest share of the track that lies in any one screen quarter */
  qMin: number;
  /** number of 90° turns on the main track */
  turns: number;
  /** how many separate entrances the layout has */
  lanes: number;
  /** share of lane track running within a hair of another lane (fused into one fat band) */
  merge: number;
  /** longest dead-straight stretch of the main track (px) */
  maxRun: number;
}
export const SOLID_PX = 420;

export const TIERS = [
  // name | heroMin: px of track the best spot should reach (before lane scaling) | heroSlack: how far past that is too much
  // solid: share of the ground that is a solid position | length px [lo,hi] | open: share of ground that can be built on
  // bestCap: the most track one tower may cover (share) | sight: how many line-of-sight blockers the map gets [lo,hi]
  // Lengths are shorter than the first pack: BTD6 §8.1 difficulty comes from track length, entrances, build space and line of sight.
  { name: 'Beginner', heroMin: 640, heroSlack: 0.35, solid: 0.14, len: [2200, 3000], open: [0.55, 1], bestCap: 0.45, sight: [0, 1] },
  { name: 'Intermediate', heroMin: 640, heroSlack: 0.45, solid: 0.14, len: [1500, 2300], open: [0.48, 1], bestCap: 0.55, sight: [1, 3] },
  { name: 'Advanced', heroMin: 660, heroSlack: 0.6, solid: 0.16, len: [1000, 1700], open: [0.38, 1], bestCap: 0.62, sight: [3, 5] },
  { name: 'Expert', heroMin: 620, heroSlack: 0.45, solid: 0.12, len: [650, 1200], open: [0.28, 1], bestCap: 0.55, sight: [4, 7] },
] as const;
export const tierOf = (idx: number) => (idx < 10 ? 0 : idx < 25 ? 1 : idx < 40 ? 2 : 3);

export function analyze(paths: TrackLike[], water: WaterLike[], W: number, H: number, pathW: number, entries?: number[]): Analysis {
  // track samples every ~20px
  const sx: number[] = [], sy: number[] = [];
  for (const p of paths) for (let i = 0; i < p.pts.length; i += 20) { sx.push(p.pts[i]); sy.push(p.pts[i + 1]); }
  const n = sx.length;
  const main = paths[entries?.[0] ?? 0];
  const len = main ? main.len : 1;
  const R2 = TOWER_RANGE * TOWER_RANGE, clear = pathW / 2 + 18, clear2 = clear * clear;
  const cols = Math.floor((W - STEP) / STEP), rows = Math.floor((H - STEP) / STEP);
  const hotThr = Math.min(0.22 * len, 600);   // long tracks: one tower reaching 600px of road is already a hero position
  let best = 0, cells = 0, hot = 0, free = 0, bx = 0, by = 0, solid = 0, deadR2 = 0, reachN = 0, gridN = 0;
  const grid: number[] = new Array(cols * rows).fill(-1);
  for (let cx = 0; cx < cols; cx++) for (let cy = 0; cy < rows; cy++) {
    const x = STEP + cx * STEP, y = STEP + cy * STEP;
    cells++;
    let near = false, c = 0, md = 1e12;
    for (let i = 0; i < n; i++) {
      const dx = sx[i] - x, dy = sy[i] - y, d = dx * dx + dy * dy;
      if (d < md) md = d;
      if (d < clear2) { near = true; break; }
      if (d < R2) c++;
    }
    if (x > 60 && x < W - 60 && y > 60 && y < H - 60) { gridN++; if (md < (TOWER_RANGE + pathW / 2) * (TOWER_RANGE + pathW / 2)) reachN++; if (md > deadR2) deadR2 = md; }
    if (near) continue;
    if (water.some((w) => Math.hypot(w.x - x, w.y - y) < Math.max(w.rx, w.ry))) continue;
    free++;
    const cover = c * 20;
    grid[cx * rows + cy] = cover;
    if (cover > best) { best = cover; bx = x; by = y; }
    if (cover >= hotThr) hot++;
    if (cover >= SOLID_PX) solid++;
  }
  // clusters of hot cells (4-neighbour flood fill)
  const seen = new Uint8Array(cols * rows); let clusters = 0; const spots: Spot[] = [];
  for (let k = 0; k < grid.length; k++) {
    if (seen[k] || grid[k] < hotThr) continue;
    clusters++;
    let top = k; const stack = [k]; seen[k] = 1;
    while (stack.length) {
      const c = stack.pop()!; if (grid[c] > grid[top]) top = c;
      const cx = Math.floor(c / rows), cy = c % rows;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const nk = nx * rows + ny; if (seen[nk] || grid[nk] < hotThr) continue; seen[nk] = 1; stack.push(nk);
      }
    }
    spots.push({ x: STEP + Math.floor(top / rows) * STEP, y: STEP + (top % rows) * STEP, cover: grid[top] });
  }
  spots.sort((a, b) => b.cover - a.cover);
  const q = new Set<number>();
  for (let i = 0; i < n; i++) if (sx[i] > 0 && sx[i] < W && sy[i] > 0 && sy[i] < H) q.add((sx[i] > W / 2 ? 1 : 0) + (sy[i] > H / 2 ? 2 : 0));
  void bx; void by;
  // composition: centre of mass, quarter balance, turn count (all on the main track)
  let mx = 0, my = 0, mc = 0; const qc = [0, 0, 0, 0];
  const mp = main ? main.pts : new Float32Array(0);
  for (let i = 0; i < sx.length; i++) { const x = sx[i], y = sy[i]; if (x < 0 || x > W || y < 0 || y > H) continue; mx += x; my += y; mc++; qc[(x > W / 2 ? 1 : 0) + (y > H / 2 ? 2 : 0)]++; }
  const skew = mc ? Math.hypot((mx / mc - W / 2) / (W / 2), (my / mc - H / 2) / (H / 2)) : 1;
  const qMin = mc ? Math.min(...qc) / mc : 0;
  let turns = 0, pa = NaN;
  for (let i = 0; i + 40 < mp.length; i += 40) { const a = Math.round(Math.atan2(mp[i + 41] - mp[i + 1], mp[i + 40] - mp[i]) / (Math.PI / 4)); if (!Number.isNaN(pa) && a !== pa) turns++; pa = a; }
  // lanes fused together: samples closer than 85px to a different lane (true crossings are only a few samples)
  let mergeN = 0, laneN = 0;
  const ls = (entries && entries.length > 1 ? entries : []).map((e) => paths[e]).filter(Boolean);
  for (let a = 0; a < ls.length; a++) for (let i = 0; i < ls[a].pts.length; i += 20) {
    const x = ls[a].pts[i], y = ls[a].pts[i + 1]; if (x < 0 || x > W || y < 0 || y > H) continue; laneN++;
    for (let b = 0; b < ls.length; b++) { if (b === a) continue; let hit = false; for (let k = 0; k < ls[b].pts.length; k += 20) { const dx = ls[b].pts[k] - x, dy = ls[b].pts[k + 1] - y; if (dx * dx + dy * dy < 112 * 112) { hit = true; break; } } if (hit) { mergeN++; break; } }
  }
  let maxRun = 0, runStart = 0, pr = NaN;
  for (let i = 0; i + 20 < mp.length; i += 20) { const a = Math.round(Math.atan2(mp[i + 21] - mp[i + 1], mp[i + 20] - mp[i]) / (Math.PI / 6)); if (a !== pr) { runStart = i; pr = a; } const x = mp[i], y = mp[i + 1]; if (x >= 0 && x <= W && y >= 0 && y <= H) maxRun = Math.max(maxRun, (i - runStart) + 20); }
  return { len, best, bestShare: best / len, hotPct: free ? hot / free : 0, clusters, openPct: cells ? free / cells : 0, quarters: q.size, spots: spots.slice(0, 6),
    solidPct: free ? solid / free : 0, deadR: Math.sqrt(deadR2), reach: gridN ? reachN / gridN : 0, skew, qMin, turns: Math.round(turns / 2), lanes: entries ? entries.length : paths.length, merge: laneN ? mergeN / laneN : 0, maxRun };
}

/** Higher is better. Compares a layout with what its difficulty tier asks for. */
export function fitness(a: Analysis, idx: number): number {
  const t = TIERS[tierOf(idx)];
  const rel = (v: number, tgt: number) => (v - tgt) / tgt;
  const laneMul = Math.min(1.35, 1 + 0.4 * (a.lanes - 1));
  let f = 0;
  // 1. every map needs a real hero position, but not one that makes the whole map trivial
  f -= 3.0 * Math.max(0, -rel(a.best, t.heroMin * laneMul));
  f -= 3.0 * Math.max(0, rel(a.best, t.heroMin * laneMul) - t.heroSlack);
  // 2. everyday positions: plenty on early maps, fewer on late ones (a gentle curve, within what the lattice can give)
  f -= 3.0 * Math.max(0, -rel(a.solidPct, t.solid));
  f -= 1.0 * Math.max(0, rel(a.solidPct, t.solid) - 1.2);
  // 2b. a clear 'sweet spot' to discover: early maps should have at least two clusters of strong positions
  const wantCl = tierOf(idx) <= 1 ? 2 : 1;
  f -= 0.9 * Math.max(0, wantCl - a.clusters);
  // 3. room to build, and a track that crosses the whole board
  f -= 1.5 * Math.max(0, (t.open[0] - a.openPct) / t.open[0]);
  f -= 0.8 * (4 - a.quarters) / 4;
  const lo = t.len[0], hi = t.len[1];
  f -= 1.0 * Math.max(0, (lo - a.len) / lo) + 1.0 * Math.max(0, (a.len - hi) / hi);
  // 3b. no single tower may cover most of the road (converging lanes made late maps easy)
  f -= 3.0 * Math.max(0, (a.bestShare - t.bestCap) / 0.2);
  // 4. composition: no big blank holes, the track is not lopsided, nearly all the board is within reach
  f -= 1.4 * Math.max(0, (a.deadR - 190) / 100);
  f -= 2.5 * Math.max(0, a.skew - 0.16);
  f -= 3.0 * Math.max(0, 0.92 - a.reach);
  // 5. lanes should read as separate roads, and nothing should be one endless straight
  f -= 6.0 * Math.max(0, a.merge - 0.18);
  f -= 1.2 * Math.max(0, (a.maxRun - (tierOf(idx) === 3 ? 1000 : 800)) / 400);
  return f;
}

export interface SetPiece { id: string; name: string; tip: string }
export const SET_PIECES: Record<string, SetPiece> = {
  pond: { id: 'pond', name: 'Pond Loop', tip: 'Track wraps around a pond. Towers on the shore see the same balloons several times.' },
  wrap: { id: 'wrap', name: 'The Wraparound', tip: 'The road coils round an open pocket. One tower in the middle covers most of the track.' },
  hairpin: { id: 'hairpin', name: 'Hairpin Alley', tip: 'Tight U-turns put long stretches of track side by side. Splash and short-range towers shine.' },
  gauntlet: { id: 'gauntlet', name: 'The Gauntlet', tip: 'A very long straight. Piercing and long-range towers can fire along the whole stretch.' },
  serpent: { id: 'serpent', name: 'The Serpent', tip: 'The road snakes back and forth across the map. Build between the rows and cover two lanes at once.' },
  crossroads: { id: 'crossroads', name: 'Crossroads', tip: 'Lanes meet and part. Towers at the junction cover every route at once.' },
  meander: { id: 'meander', name: 'The Long Way Round', tip: 'A winding road with several good corners. Look for bends where two stretches face each other.' },
};
