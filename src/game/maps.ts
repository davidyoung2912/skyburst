import { analyze, fitness, SET_PIECES, TIERS } from './mapscore';
import { BEST_J } from './bestseeds';
import { lineBlocked, segSegDist } from './sight';
import { CUSTOM_BASE, LARGE_BASE, Difficulty, FeatureId, MapDef, MapGadgets, Obstacle, PathInfo, Rail, SightBlocker, WaterBody } from './types';

/** The board is 1200x720 on normal maps and larger on the big ones. W, H and the generator grid are live bindings: setBoard() switches them for the map being built or played. */
export let W = 1200;
export let H = 720;
export let BOARD = 1;
let COLS = 12;
let ROWS = 7;
const BOARD_DIMS: Record<number, [number, number, number, number]> = { 1: [1200, 720, 12, 7], 1.5: [1800, 1080, 18, 10], 2: [2400, 1440, 24, 14] };
export function setBoard(scale: number) {
  const d = BOARD_DIMS[scale] ?? BOARD_DIMS[1];
  BOARD = BOARD_DIMS[scale] ? scale : 1;
  W = d[0]; H = d[1]; COLS = d[2]; ROWS = d[3];
}
/** Run fn on a board of the given size, then put the previous size back. */
export function withBoard<T>(scale: number, fn: () => T): T {
  const prev = BOARD;
  setBoard(scale);
  try { return fn(); } finally { setBoard(prev); }
}
export const PATH_W = 55;   // 20% wider track
/** Radius of a moving build pad (fits one of the larger towers). */
export const PAD_R = 34;
const CELL = 100;

export const DIFFICULTIES: Difficulty[] = [
  { id: 'easy', name: 'Easy', rounds: 30, lives: 200, cash: 750, costMul: 0.85, speedMul: 0.9, hpMul: 1, color: '#5ee06a', desc: '30 rounds · 200 lives · cheaper towers' },
  { id: 'medium', name: 'Medium', rounds: 40, lives: 150, cash: 650, costMul: 1, speedMul: 1, hpMul: 1, color: '#ffd23a', desc: '40 rounds · 150 lives · standard prices' },
  { id: 'hard', name: 'Hard', rounds: 50, lives: 100, cash: 650, costMul: 1.08, speedMul: 1.08, hpMul: 1.15, color: '#ff8a2a', desc: '50 rounds · 100 lives · tougher blimps' },
  { id: 'expert', name: 'Expert', rounds: 60, lives: 25, cash: 650, costMul: 1.2, speedMul: 1.15, hpMul: 1.35, color: '#ff3a5a', desc: '60 rounds · 25 lives · the Behemoth awaits' },
];

export type MapLength = 'quick' | 'short' | 'normal';
export const LENGTHS: { id: MapLength; name: string; mul: number }[] = [{ id: 'quick', name: 'Quick', mul: 0.34 }, { id: 'short', name: 'Short', mul: 0.67 }, { id: 'normal', name: 'Normal', mul: 1 }];
/** rounds for a difficulty at a given map length (in steps of 5) */
export function lenRounds(diff: Difficulty['id'] | Difficulty, len: MapLength = 'normal'): number {
  const d = typeof diff === 'string' ? DIFFICULTIES.find((x) => x.id === diff)! : diff;
  const m = LENGTHS.find((l) => l.id === len)!.mul;
  return m >= 1 ? d.rounds : Math.max(5, Math.round((d.rounds * m) / 5) * 5);
}

export interface Theme {
  name: string;
  ground: [string, string, string];
  path: [string, string, string]; // edge, fill, highlight
  water: [string, string];
  accent: string;
  ambient: 'leaves' | 'autumn' | 'sand' | 'snow' | 'fireflies' | 'spray' | 'sparkle' | 'embers' | 'neon' | 'stars';
  deco: string[];
  music: { root: number; tempo: number; scale: number[] };
}

export const THEMES: Theme[] = [
  { name: 'Verdant Meadows', ground: ['#5fbf3c', '#4aa630', '#7fd651'], path: ['#7a5230', '#c99a5e', '#e2bd83'], water: ['#2f8fd8', '#7fd0ff'], accent: '#ffe066', ambient: 'leaves', deco: ['tree', 'tree', 'bush', 'rock', 'flowers'], music: { root: 60, tempo: 112, scale: [0, 2, 4, 7, 9] } },
  { name: 'Ember Woods', ground: ['#c9853a', '#a96a28', '#e0a050'], path: ['#5a4a3a', '#9a8a7a', '#c0b0a0'], water: ['#3a7aa8', '#8ac8e8'], accent: '#ff8a2a', ambient: 'autumn', deco: ['maple', 'maple', 'mushroom', 'rock', 'stump'], music: { root: 57, tempo: 104, scale: [0, 3, 5, 7, 10] } },
  { name: 'Sunscorch Dunes', ground: ['#e8c36a', '#d4aa50', '#f5d88a'], path: ['#9a6a3a', '#d09a5a', '#ecc080'], water: ['#1fb8c8', '#8ff0f0'], accent: '#ffcf4a', ambient: 'sand', deco: ['cactus', 'cactus', 'rock', 'bones', 'palm'], music: { root: 62, tempo: 118, scale: [0, 1, 4, 5, 7, 8] } },
  { name: 'Frostpeak Tundra', ground: ['#e6f2ff', '#cfe2f5', '#ffffff'], path: ['#6a8aa8', '#a8d0f0', '#dff2ff'], water: ['#4aa0d8', '#c8f0ff'], accent: '#9fe8ff', ambient: 'snow', deco: ['pine', 'pine', 'iceRock', 'snowman', 'iceCrystal'], music: { root: 64, tempo: 96, scale: [0, 2, 3, 7, 9] } },
  { name: 'Murkmire Swamp', ground: ['#3d5a2a', '#2f4a20', '#4f6e36'], path: ['#3a2a1a', '#6a5236', '#8a7050'], water: ['#2f4a3a', '#5a8a6a'], accent: '#c8ff5a', ambient: 'fireflies', deco: ['willow', 'willow', 'mushroom', 'reeds', 'stump'], music: { root: 55, tempo: 92, scale: [0, 3, 5, 6, 7, 10] } },
  { name: 'Coral Coast', ground: ['#f0d898', '#e0c47a', '#fbe8b0'], path: ['#6a4a2a', '#a8784a', '#c89a6a'], water: ['#1aa8d8', '#7ff0ff'], accent: '#ff7a9a', ambient: 'spray', deco: ['palm', 'palm', 'shell', 'rock', 'umbrella'], music: { root: 65, tempo: 120, scale: [0, 2, 4, 5, 7, 9] } },
  { name: 'Crystal Caverns', ground: ['#3a2a5a', '#2a1f48', '#4a3870'], path: ['#5a4a8a', '#8a7ab8', '#b8a8e8'], water: ['#3a1a6a', '#b85aff'], accent: '#ff7ae8', ambient: 'sparkle', deco: ['crystal', 'crystal', 'stalagmite', 'crystalSmall', 'mushroomGlow'], music: { root: 59, tempo: 100, scale: [0, 2, 3, 6, 7, 11] } },
  { name: 'Magma Rift', ground: ['#3a2a28', '#2a1c1a', '#4a3632'], path: ['#1a1414', '#4a3a36', '#6a5048'], water: ['#ff4a1a', '#ffd04a'], accent: '#ff6a2a', ambient: 'embers', deco: ['basalt', 'basalt', 'deadTree', 'vent', 'skullRock'], music: { root: 52, tempo: 128, scale: [0, 1, 3, 5, 7, 8] } },
  { name: 'Neon Metropolis', ground: ['#1e2030', '#171826', '#262a40'], path: ['#0a0a12', '#2a2c3a', '#3a3c4e'], water: ['#0a2a4a', '#2affff'], accent: '#ff3ad8', ambient: 'neon', deco: ['building', 'building', 'building', 'antenna', 'billboard'], music: { root: 57, tempo: 132, scale: [0, 3, 5, 7, 10] } },
  { name: 'Astral Citadel', ground: ['#14142e', '#0c0c20', '#1e1e44'], path: ['#3a2a7a', '#6a5ad8', '#b0a8ff'], water: ['#000010', '#5a3aff'], accent: '#ffd23a', ambient: 'stars', deco: ['asteroid', 'asteroid', 'planet', 'pylon', 'starCrystal'], music: { root: 62, tempo: 110, scale: [0, 2, 4, 6, 7, 11] } },
];

const NAMES = [
  'Nothing Could Possibly Go Wrong', 'Clover Your Eyes', 'Windmill Tilt Insurance', 'Bramble Rumble Mumble', 'Lake Effect Regret',
  'Copper Prices Are Down', 'Hollow Promises Oak', 'Maple Ford Tough', 'Toadstool Hostage Situation', 'Harvest Moon Rise Panic',
  'Dune Believe It', 'Oasis? Never Heard Of Her', 'Scorpion Pass Gas', 'Mirage Of Competence', 'Pharaoh Enough',
  'Snow Big Deal', 'Glacier Gap Year', 'Yeti Or Not', 'Frozen Assets', 'Polar Night Shift',
  'Bog Standard Bog', 'Croaker’s Unrest', 'Willow Weep For Me', 'Wisp Of Hope', 'Sunken Cost Shrine',
  'Shell Shocked', 'Tidepool Party Foul', 'Lagoon Tunes Loop', 'Shipwreck Of Dreams', 'Reef Madness',
  'Geode Quite Far', 'Prism Break', 'Amethyst Maize Of Doom', 'Echo Echo Echo Chasm', 'Heartstone Cold',
  'Cinder Block Party', 'Obsidian Gate Crashers', 'Lava Come Back', 'Ashes To Ashes To Oops', 'Caldera Be Kidding',
  'Downtown Meltdown', 'Arcade Alley Oops', 'Skyline Junction Dysfunction', 'Grid Lock And Load', 'Midnight Express Delay',
  'Moonbridge Over Troubled Water', 'Nebula Nope Steps', 'Starforge Ahead', 'Event Horizon Of Regret', 'Final Ascent (Terms Apply)',
];

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Cell = [number, number];
const key = (c: Cell) => c[0] * 100 + c[1];

/** Randomized DFS self-avoiding walk across the grid between edges. */
export interface WalkStyle { curl: number; straight: number; center: number }
const PLAIN: WalkStyle = { curl: 1, straight: 1, center: 0 };
/** Directions in a weighted random order: `curl` favours turning the same way again (coils and spirals), `straight` favours going on, `center` pulls toward the middle of the board. */
function orderDirs(R: () => number, dirs: Cell[], head: Cell | null, lastTurn: number, cur: Cell, st: WalkStyle, pull?: Cell): Cell[] {
  const keyed = dirs.map((d) => {
    let w = 1;
    if (head) {
      if (d[0] === head[0] && d[1] === head[1]) w *= st.straight;
      else {
        const cross = head[0] * d[1] - head[1] * d[0];   // +1 / -1 = which way this turn bends
        if (cross !== 0 && lastTurn !== 0) w *= cross === lastTurn ? st.curl : 1 / st.curl;
      }
    }
    if (st.center > 0) {
      const toC = [(COLS - 1) / 2 - cur[0], (ROWS - 1) / 2 - cur[1]];
      const dot = (d[0] * toC[0]) / (COLS / 2) + (d[1] * toC[1]) / (ROWS / 2);
      w *= Math.exp(st.center * dot);
    }
    if (pull) { const vx = pull[0] - cur[0], vy = pull[1] - cur[1], m = Math.hypot(vx, vy) || 1; w *= Math.exp(2.4 * ((d[0] * vx + d[1] * vy) / m)); }
    return { d, k: Math.pow(R(), 1 / Math.max(0.05, w)) };
  });
  keyed.sort((x, y) => y.k - x.k);
  return keyed.map((x) => x.d);
}
/** Search steps one lane walk may spend. Baked layouts used 60000; runtime generation caps it so no single candidate can stall the app. */
let WALK_BUDGET = 60000;
/** A coil: the track wraps a 3x3 block around an empty pocket, so one tower there reaches three or four sides of the road. `forced` is entry, ring cells (7), exit. */
export interface Coil { forced: Cell[]; reserved: Cell[]; pre: Cell }
const RING: Cell[] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];   // clockwise from the north-west corner
function pickCoil(R: () => number, ok: (c: Cell) => boolean, okPre: (c: Cell) => boolean, forward: (entry: Cell, exit: Cell) => boolean): Coil | null {
  for (let t = 0; t < 40; t++) {
    const px = 2 + Math.floor(R() * (COLS - 4)), py = 1 + Math.floor(R() * (ROWS - 2));
    const gap = 2 * Math.floor(R() * 4);                       // a corner of the ring is left open
    const cw = R() < 0.5;
    const order: number[] = [];
    for (let k = 1; k <= 7; k++) order.push(cw ? (gap + k) % 8 : (gap - k + 8) % 8);
    const ring = order.map((i) => [px + RING[i][0], py + RING[i][1]] as Cell);
    const out = (i: number): Cell => { const d = RING[i]; return [px + d[0] * 2, py + d[1] * 2]; };   // the cell beyond a side-middle ring cell, away from the pocket
    const first = order[0], last = order[6];
    if (first % 2 === 0 || last % 2 === 0) continue;           // the ends sit on side middles, never corners
    const forced: Cell[] = [out(first), ...ring, out(last)];
    const pre: Cell = [px + RING[first][0] * 3, py + RING[first][1] * 3];   // the walk must arrive at the entry head-on, or it would brush the ring
    if (forced.every(ok) && okPre(pre) && forward(forced[0], forced[forced.length - 1])) return { forced, pre, reserved: [[px, py], [px + RING[gap][0], py + RING[gap][1]]] };
  }
  return null;
}
function walk(R: () => number, minLen: number, maxLen: number, blocked: Set<number>, side: number, style: WalkStyle = PLAIN, coilR?: (() => number) | null): Cell[] | null {
  // side: 0 left->right, 1 top->bottom, 2 left->bottom, 3 top->right
  const fromLeft = side === 0 || side === 2;
  const toRight = side === 0 || side === 3;
  const isStartEdge = (c: Cell) => fromLeft ? c[0] === 0 : c[1] === 0;
  const isEnd = (c: Cell) => toRight ? c[0] === COLS - 1 : c[1] === ROWS - 1;
  const allowed = (c: Cell) => {
    if (c[0] < 0 || c[1] < 0 || c[0] >= COLS || c[1] >= ROWS) return false;
    // keep away from the two non-entry/exit borders
    if (!fromLeft && c[0] === 0) return false;
    if (!toRight && c[0] === COLS - 1) return false;
    if (fromLeft && c[1] === 0) return false;
    if (toRight && c[1] === ROWS - 1) return false;
    if (isEnd(c) && isStartEdge(c)) return false;
    return true;
  };
  const startCells: Cell[] = [];
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (allowed([c, r]) && isStartEdge([c, r]) && !isEnd([c, r])) startCells.push([c, r]);
  let budget = WALK_BUDGET;
  for (let attempt = 0; attempt < 30; attempt++) {
    const start = startCells[Math.floor(R() * startCells.length)];
    if (blocked.has(key(start))) continue;
    // each attempt wraps a fresh pocket somewhere the grid allows (entry and exit cells included)
    const coil = coilR ? pickCoil(coilR, (c) => allowed(c) && !isStartEdge(c) && !blocked.has(key(c)), (c) => allowed(c) && !blocked.has(key(c)), (a, b) => toRight ? b[0] >= a[0] : b[1] >= a[1]) : null;
    if (coilR && !coil) continue;
    const path: Cell[] = [start];
    const seen = new Set<number>([key(start)]);
    const resv = new Set<number>(coil ? coil.reserved.map(key) : []);
    if (coil && (coil.forced.some((c) => key(c) === key(start)) || resv.has(key(start)))) continue;
    let coilDone = !coil;
    const touchCount = (c: Cell) => {
      let n = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (seen.has(key([c[0] + dx, c[1] + dy]))) n++;
      return n;
    };
    const turns: number[] = [];
    const dfs = (): boolean => {
      if (--budget < 0) return false;
      const cur = path[path.length - 1];
      if (isEnd(cur)) return path.length >= minLen && coilDone;
      if (path.length >= maxLen) return false;
      const prev = path.length > 1 ? path[path.length - 2] : null;
      const head: Cell | null = prev ? [cur[0] - prev[0], cur[1] - prev[1]] : null;
      const dirs = orderDirs(R, [[1, 0], [0, 1], [0, -1], [-1, 0]], head, turns.length ? turns[turns.length - 1] : 0, cur, style, coil && !coilDone ? coil.pre : undefined);
      for (const [dx, dy] of dirs) {
        const n: Cell = [cur[0] + dx, cur[1] + dy];
        if (!allowed(n)) continue;
        const k = key(n);
        if (seen.has(k) || blocked.has(k) || resv.has(k)) continue;
        if (isStartEdge(n)) continue;
        if (touchCount(n) > 1) continue;
        if (isEnd(n) && path.length + 1 < minLen) continue;
        if (coil && !coilDone && k === key(coil.forced[0]) && key(cur) !== key(coil.pre)) continue;
        seen.add(k); path.push(n);
        // reaching the coil's entry: lay down the whole ring at once, then carry on from its exit
        let added = 0;
        if (coil && !coilDone && k === key(coil.forced[0])) {
          let ok = true;
          for (let q = 1; q < coil.forced.length; q++) {
            const f = coil.forced[q], fk = key(f);
            if (!allowed(f) || seen.has(fk) || blocked.has(fk) || isStartEdge(f) || touchCount(f) > 1 || (isEnd(f) && q < coil.forced.length - 1)) { ok = false; break; }
            seen.add(fk); path.push(f); added++;
          }
          if (!ok) { for (let q = 0; q < added; q++) { const f = path.pop()!; seen.delete(key(f)); } seen.delete(k); path.pop(); continue; }
          coilDone = true;
        }
        const cross = head ? head[0] * dy - head[1] * dx : 0;
        const pushed = cross !== 0; if (pushed) turns.push(cross);
        if (dfs()) return true;
        if (pushed) turns.pop();
        if (added) { for (let q = 0; q < added; q++) { const f = path.pop()!; seen.delete(key(f)); } coilDone = false; }
        path.pop(); seen.delete(k);
      }
      return false;
    };
    if (dfs()) return path;
  }
  return null;
}

interface Flip { x: boolean; y: boolean }
function cellsToPoints(cells: Cell[], side: number, flip: Flip = { x: false, y: false }): [number, number][] {
  const pts: [number, number][] = cells.map(([c, r]) => [c * CELL + CELL / 2, r * CELL + CELL / 2 + (H - ROWS * CELL) / 2]);
  const first = pts[0], last = pts[pts.length - 1];
  const pre: [number, number] = side === 0 || side === 2 ? [-80, first[1]] : [first[0], -80];
  const post: [number, number] = side === 0 || side === 3 ? [W + 80, last[1]] : [last[0], H + 80];
  const all: [number, number][] = [pre, ...pts, post];
  return all.map(([x, y]) => [flip.x ? W - x : x, flip.y ? H - y : y] as [number, number]);
}

/** Rounded corners: replace each interior vertex with a quadratic arc. */
export function smooth(pts: [number, number][], R = 38): Float32Array {
  const out: number[] = [];
  out.push(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
    const d1 = Math.hypot(bx - ax, by - ay), d2 = Math.hypot(cx - bx, cy - by);
    const r1 = Math.min(R, d1 / 2), r2 = Math.min(R, d2 / 2);
    const p1x = bx - ((bx - ax) / d1) * r1, p1y = by - ((by - ay) / d1) * r1;
    const p2x = bx + ((cx - bx) / d2) * r2, p2y = by + ((cy - by) / d2) * r2;
    out.push(p1x, p1y);
    for (let t = 0.1; t < 1; t += 0.1) {
      const u = 1 - t;
      out.push(u * u * p1x + 2 * u * t * bx + t * t * p2x, u * u * p1y + 2 * u * t * by + t * t * p2y);
    }
    out.push(p2x, p2y);
  }
  out.push(pts[pts.length - 1][0], pts[pts.length - 1][1]);
  // resample at 2px
  const res: number[] = [out[0], out[1]];
  let carry = 0;
  for (let i = 2; i < out.length; i += 2) {
    const x0 = out[i - 2], y0 = out[i - 1], x1 = out[i], y1 = out[i + 1];
    const d = Math.hypot(x1 - x0, y1 - y0);
    let t = 2 - carry;
    while (t <= d) {
      res.push(x0 + ((x1 - x0) * t) / d, y0 + ((y1 - y0) * t) / d);
      t += 2;
    }
    carry = d - (t - 2);
  }
  return new Float32Array(res);
}

/** How round the corners are in each world: flowing rivers and dunes, crisp circuitry. */
export const CURVE = [50, 44, 50, 34, 50, 50, 30, 26, 24, 38];
const cache: Record<number, MapDef> = {};

/** Which special features each map uses: a hand-tuned ramp for the first 15 maps, then seeded mixes. */
export function mapFeatures(idx: number): FeatureId[] {
  const fixed: FeatureId[][] = [
    [], ['conveyor'], ['fork'], ['platforms'], ['grow'],
    ['fork', 'conveyor'], ['switch'], ['platforms', 'grow'], ['shortcut'], ['shrink'],
    ['switch', 'conveyor'], ['fork', 'platforms'], ['shrink', 'conveyor'], ['shortcut', 'grow'], ['switch', 'platforms'],
  ];
  if (idx < fixed.length) return fixed[idx];
  const R = rng(idx * 104729 + 3);
  const forks: FeatureId[] = ['fork', 'switch', 'shortcut'];
  const out: FeatureId[] = [forks[Math.floor(R() * 3)]];
  if (R() < 0.45) { const f2 = forks[Math.floor(R() * 3)]; if (!out.includes(f2)) out.push(f2); }
  if (R() < 0.6) out.push('conveyor');
  if (R() < 0.5) out.push('platforms');
  const reg = R();
  if (reg < 0.3) out.push('grow'); else if (reg < 0.62) out.push('shrink');
  return out;
}

export const FEATURE_INFO: Record<FeatureId, { name: string; tip: string; group?: string }> = {
  fork: { name: 'Forked road', tip: 'The track splits — balloons alternate between both routes.' },
  switch: { name: 'Switch track', tip: 'A moving switch flips every few seconds, sending balloons down different routes.' },
  shortcut: { name: 'Drawbridge', tip: 'A shortcut bridge lowers partway through the game — the track gets shorter!' },
  conveyor: { name: 'Conveyors', tip: 'Glowing boost belts speed balloons up; sticky mud slows them down.' },
  platforms: { name: 'Moving pads', tip: 'Build on the gliding platforms — your tower rides the rails back and forth.' },
  grow: { name: 'Expanding land', tip: 'Fog hides the edges. More land opens up for building as rounds pass.' },
  shrink: { name: 'Closing hazard', tip: 'The hazard creeps inward over time. Towers it swallows are refunded in full.' },
  lanes: { name: 'Multiple entrances', tip: 'Balloons arrive from two or three separate entrances and leave by their own exits. Cover every one.' },
  portal: { name: 'Teleporters', group: 'Track gimmicks', tip: 'A glowing portal flings balloons further down the track, skipping the stretch in between. Towers there get no shots.' },
  loopback: { name: 'Loop-back portal', group: 'Track gimmicks', tip: 'A portal sends each balloon back up the track once, so it runs the same gauntlet twice.' },
  tunnel: { name: 'Tunnels', group: 'Track gimmicks', tip: 'Balloons vanish underground and cannot be hit until they come out. Cover the entrance and exit.' },
  bridge: { name: 'Collapsing bridge', group: 'Track gimmicks', tip: 'The bridge gives way after a few blimps cross. Balloons crossing the broken span may plunge to their doom. It is repaired after the round.' },
  junction: { name: 'Crossroads', group: 'Track gimmicks', tip: 'Where two lanes meet, balloons can switch to the other lane at random.' },
  pads: { name: 'Build pads', group: 'Terrain', tip: 'You can only build on the glowing pads. Each pad has a bonus: longer range, faster firing, or cash every round.' },
  hills: { name: 'High ground', group: 'Terrain', tip: 'Towers on a hill get +18% range and can see camo balloons.' },
  fragile: { name: 'Fragile ground', group: 'Terrain', tip: 'Cracked tiles give way when you sell a tower there, and the spot is lost for good.' },
  night: { name: 'Night rounds', group: 'World events', tip: 'Every few rounds it turns dark: tower range shrinks and many balloons turn camo.' },
  levers: { name: 'Levers', group: 'Interactive', tip: 'Tap a lever to flip the track: routes forks and switches your way, or raises a bridge so balloons tumble off.' },
  cannons: { name: 'Cannon mounts', group: 'Interactive', tip: 'Tap a map cannon to fire a free salvo at the toughest balloons nearby. It recharges between shots.' },
  crates: { name: 'Supply crates', group: 'Interactive', tip: 'Crates drop near the track during rounds. Tap one before it fades for cash, a fire-rate frenzy or bonus lives.' },
  gravity: { name: 'Gravity wells', group: 'World events', tip: 'Wells bend every projectile that passes near them. Plan your shots around them.' },
  haunt: { name: 'Haunting', group: 'World events', tip: 'Ghosts haunt a random tower and switch it off. Tap the tower to scare the ghost away.' },
  sand: { name: 'Sandstorms', group: 'World events', tip: 'Now and then a sandstorm blows in: balloons turn camo and tower range shrinks until it passes.' },
};

/** Find an alternate route between two cells of `main`, avoiding existing track. */
function detour(R: () => number, main: Cell[], blocked: Set<number>, shortcut: boolean): { i: number; j: number; cells: Cell[] } | null {
  const mainSet = new Set(main.map(key));
  for (let attempt = 0; attempt < 160; attempt++) {
    const i = 2 + Math.floor(R() * Math.max(1, main.length - 9));
    const gap = shortcut ? 5 + Math.floor(R() * 6) : 3 + Math.floor(R() * 6);
    const j = i + gap;
    if (j >= main.length - 2) continue;
    const start = main[i], goal = main[j];
    const minL = shortcut ? 2 : gap + 1, maxL = shortcut ? gap - 2 : gap + 8;
    if (Math.abs(start[0] - goal[0]) + Math.abs(start[1] - goal[1]) > maxL) continue;
    const path: Cell[] = [start];
    const seen = new Set<number>([key(start)]);
    let budget = 4000;
    const okCell = (c: Cell) => c[0] >= 1 && c[1] >= 1 && c[0] <= COLS - 2 && c[1] <= ROWS - 2;
    const dfs = (): boolean => {
      if (--budget < 0) return false;
      const cur = path[path.length - 1];
      if (path.length > maxL + 1) return false;
      const dirs: Cell[] = [[1, 0], [0, 1], [0, -1], [-1, 0]];
      for (let a = 3; a > 0; a--) { const b = Math.floor(R() * (a + 1)); [dirs[a], dirs[b]] = [dirs[b], dirs[a]]; }
      for (const [dx, dy] of dirs) {
        const n: Cell = [cur[0] + dx, cur[1] + dy];
        const k = key(n);
        if (k === key(goal)) {
          if (path.length >= minL + 1 && path.length > 1) { path.push(n); return true; }
          continue;
        }
        if (!okCell(n) || seen.has(k) || mainSet.has(k) || blocked.has(k)) continue;
        let touch = 0;
        for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (seen.has(key([n[0] + ex, n[1] + ey]))) touch++;
        if (touch > 1) continue;
        seen.add(k); path.push(n);
        if (dfs()) return true;
        path.pop(); seen.delete(k);
      }
      return false;
    };
    if (dfs() && path.length >= 3) return { i, j, cells: path };
  }
  return null;
}

/** Mark the samples of `b` that do not lie on `a` (the branch's own section). */
export function divergentRange(a: Float32Array, b: Float32Array): [number, number] {
  const near = (i: number) => {
    const x = b[i * 2], y = b[i * 2 + 1];
    for (let k = 0; k < a.length; k += 2) { const dx = a[k] - x, dy = a[k + 1] - y; if (dx * dx + dy * dy < 4) return true; }
    return false;
  };
  const n = b.length / 2;
  let s = 0; while (s < n && near(s)) s += 4;
  let e = n - 1; while (e > s && near(e)) e -= 4;
  return [Math.max(0, s - 4), Math.min(n, e + 4)];
}

/** Maps with three entrances (each with its own exit): the hardest layouts to cover. */
const THREE_LANE = new Set([26, 29, 32, 35, 38, 41, 43, 45, 47, 48]);

/** Layout set: 0 is the original map pack; any other number generates a different layout for every map. */
let MAP_SET = 0;
export const getMapSet = () => MAP_SET;
export function setMapSet(n: number) {
  n = Math.max(0, Math.floor(n) || 0);
  if (n === MAP_SET) return;
  MAP_SET = n;
  for (const k of Object.keys(cache)) delete cache[+k];
}


/** Which 50px squares a layout's roads touch; two layouts that share most squares (even mirrored) look alike. */
export function layoutSig(paths: { pts: Float32Array }[]): Set<number> {
  const g = new Set<number>();
  for (const p of paths) for (let i = 0; i < p.pts.length; i += 10) { const x = p.pts[i], y = p.pts[i + 1]; if (x < 0 || y < 0 || x >= W || y >= H) continue; g.add(Math.floor(x / 50) * 100 + Math.floor(y / 50)); }
  return g;
}
export function sigSimilarity(a: Set<number>, b: Set<number>): number {
  const fl = [(k: number) => k, (k: number) => (23 - Math.floor(k / 100)) * 100 + (k % 100), (k: number) => Math.floor(k / 100) * 100 + (13 - (k % 100)), (k: number) => (23 - Math.floor(k / 100)) * 100 + (13 - (k % 100))];
  let best = 0;
  for (const f of fl) { let i = 0; b.forEach((k) => { if (a.has(f(k))) i++; }); best = Math.max(best, i / (a.size + b.size - i)); }
  return best;
}
/** Penalty for resembling the neighbouring maps. */
export const simPenalty = (sig: Set<number>, avoid: Set<number>[]) => 10 * Math.max(0, Math.max(0, ...avoid.map((o) => sigSimilarity(sig, o))) - 0.26);

import PREMAPS from './premaps.json';
const b64 = (s: string) => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
/** Undo scripts/premaps-entry.ts: typed arrays were stored as base64 (exact, no rounding). */
function revive(v: any): any {
  if (Array.isArray(v)) return v.map(revive);
  if (v && typeof v === 'object') {
    if ('$f32' in v) return new Float32Array(b64(v.$f32).buffer);
    if ('$u8' in v) return b64(v.$u8);
    const o: any = {}; for (const k in v) o[k] = revive(v[k]); return o;
  }
  return v;
}
/** A default-set map that was generated ahead of time (npm run build), or undefined to generate it now. */
const premade = (idx: number): MapDef | undefined => {
  if ((globalThis as any).__NO_PREMAPS__) return undefined;
  const raw = (PREMAPS as Record<string, unknown>)[idx];
  return raw ? (revive(raw) as MapDef) : undefined;
};
const origCache: Record<number, MapDef> = {};
/** The original (set 0) layout of a map: its features and lane count are the contract every regenerated layout must meet. */
export function getOriginalMap(idx: number): MapDef {
  // the original pack uses the layout that scored best in an offline search of many candidates (see bestseeds.ts)
  return origCache[idx] ??= premade(idx) ?? buildMap(idx, 1337 + idx * 7919, { j: BEST_J[idx] ?? 0 });
}

/** Custom (player-made) maps live outside the generator: custommap.ts registers how to resolve them. */
let customResolver: (id: number) => MapDef | undefined = () => undefined;
export function setCustomResolver(f: (id: number) => MapDef | undefined) { customResolver = f; }
/** The larger-board maps. Each is laid out by the ordinary generator on a bigger grid, using the features of an early campaign map (`as`). */
export const LARGE_MAPS: { id: number; scale: 1.5 | 2; as: number; name: string; depth: number; lanes: number; lenMul: number; label: string }[] = [
  { id: LARGE_BASE, scale: 1.5, as: 2, name: 'Grand Meadow', depth: 5, lanes: 1, lenMul: 1.9, label: 'Beginner' },
  { id: LARGE_BASE + 1, scale: 2, as: 3, name: 'The Great Expanse', depth: 8, lanes: 2, lenMul: 2.6, label: 'Intermediate' },
];
export const largeInfo = (idx: number) => LARGE_MAPS.find((m) => m.id === idx);
function buildLarge(id: number): MapDef {
  const L = largeInfo(id)!;
  WALK_BUDGET = 20000;
  try {
    const m = withBoard(L.scale, () => buildMap(id, 24601 + id * 7919, { as: L.as, lanes: L.lanes, lenMul: L.lenMul, cands: 6, budgetMs: 1500 }));
    return { ...m, idx: id, name: L.name, theme: 0, depth: L.depth, scale: L.scale, difficultyLabel: L.label };
  } finally { WALK_BUDGET = 60000; }
}
export function getMap(idx: number): MapDef {
  if (idx >= LARGE_BASE && idx < CUSTOM_BASE) return cache[idx] ??= largeInfo(idx) ? (premade(idx) ?? buildLarge(idx)) : getMap(0);
  if (idx >= CUSTOM_BASE) return customResolver(idx) ?? getMap(0);   // a deleted map falls back to the first built-in one
  if (cache[idx]) return cache[idx];
  if (MAP_SET === 0) return (cache[idx] = getOriginalMap(idx));
  // regenerated sets: same lane count and features as the original so challenges stay valid;
  // reseed until every entrance and feature the original had also got built
  const ref = getOriginalMap(idx);
  // look at the maps already built next to this one so neighbours do not repeat a shape
  const avoid: Set<number>[] = [];
  WALK_BUDGET = 4000;
  try {
  for (const d of [-3, -2, -1, 1, 2, 3]) { const o = cache[idx + d]; if (o) avoid.push(layoutSig(o.paths)); }
  for (let a = 0; a < 6; a++) {
    const seed = (1337 + idx * 7919 + MAP_SET * 104729 + a * 15485863) >>> 0;
    // 1. cheap pass: lay out many candidates and rank them (quality score minus a penalty for copying the neighbours)
    const t0 = Date.now(), ranked: { j: number; v: number }[] = [];
    for (let n = 0; n < RUNTIME_CANDIDATES; n++) {
      if (n >= 6 && Date.now() - t0 > RUNTIME_BUDGET_MS) break;
      const j = withCoils(idx) && n % 2 === 1 ? COIL_BASE + (n >> 1) : withCoils(idx) ? n >> 1 : n;   // early maps alternate ordinary and coil layouts
      const c: any = buildMap(idx, seed, { j, layoutOnly: true });
      ranked.push({ j, v: c.score - (avoid.length ? simPenalty(layoutSig(c.paths), avoid) : 0) });
    }
    ranked.sort((x, y) => y.v - x.v);
    // 2. build the best ones in order until one keeps every lane and feature the original map had
    for (const r of ranked.slice(0, 8)) {
      const m = buildMap(idx, seed, { j: r.j, need: ref.features as string[] });
      if (m && m.entries.length >= ref.entries.length && ref.features.every((f) => m.features.includes(f))) { cache[idx] = m; return m; }
    }
  }
  return (cache[idx] = ref); // extremely unlikely: keep the proven original layout rather than ship a broken one
  } finally { WALK_BUDGET = 60000; }
}

/** Layout candidates: j = 0 is the plain seed, later ones are reseeds. */
/** Candidate ids from here up are coil layouts (Beginner and Intermediate maps only); everything below is the original candidate stream. */
export const COIL_BASE = 100000;
export const withCoils = (idx: number) => idx < 25;
const candSeed = (seed: number, j: number) => (seed + Math.imul(j, 2654435761)) >>> 0;
/** How many layouts to compare when a map is built at runtime (set 0 uses the baked winners in bestseeds.ts). */
const RUNTIME_CANDIDATES = 48;
/** ...but never spend longer than this on one map's search (hard maps cost more per candidate); at least 8 are always compared. */
const RUNTIME_BUDGET_MS = 450;
export function searchLayout(idx: number, seed: number, n: number): { j: number; score: number }[] {
  const out: { j: number; score: number }[] = [];
  for (let j = 0; j < n; j++) { const m = buildMap(idx, seed, { j, layoutOnly: true }); out.push({ j, score: m.score ?? -99 }); }
  if (withCoils(idx)) for (let j = 0; j < n; j++) { const m = buildMap(idx, seed, { j: COIL_BASE + j, layoutOnly: true }); out.push({ j: COIL_BASE + j, score: m.score ?? -99 }); }
  return out.sort((a, b) => b.score - a.score);
}

export function buildMap(idxIn: number, seed: number, opts: { j?: number; cands?: number; layoutOnly?: boolean; budgetMs?: number; avoid?: Set<number>[]; need?: string[]; as?: number; lanes?: number; lenMul?: number } = {}): MapDef {
  const idx = opts.as ?? idxIn;   // a large map is generated with the parameters of an early campaign map
  const AREA = BOARD * BOARD;
  const lenMul = opts.lenMul ?? 1;
  const theme = Math.floor(idx / 5);
  const t = idx / 49;
  const features = mapFeatures(idx).slice();
  // Entrances (each lane has its own start and its own exit): more of them, and three on the hardest maps.
  const lanes = opts.lanes ?? (THREE_LANE.has(idx) ? 3 : idx >= 30 ? 2 : idx >= 22 ? (idx % 3 === 0 ? 1 : 2) : idx >= 12 && idx % 4 === 1 ? 2 : 1);
  if (lanes > 1) features.unshift('lanes');
  const forkCount = features.filter((f) => f === 'fork' || f === 'switch' || f === 'shortcut').length;
  const breather = idx > 15 && idx % 5 === 2 && !THREE_LANE.has(idx);   // an easier map between harder ones
  const minLen = Math.round((Math.round(32 - t * 18) - (forkCount ? 4 : 0) + (breather ? 3 : 0)) * lenMul);
  const maxLen = minLen + Math.round(6 * lenMul);
  const side = idx < 5 ? 0 : [0, 1, 2, 3, 0][idx % 5];
  const lay = (sd: number, plain = false, withCoil = false) => {
  const R = rng(sd);
  // every candidate gets its own personality, so the search compares serpents, coils and straight runs
  const flip: Flip = plain ? { x: false, y: false } : { x: R() < 0.5, y: R() < 0.5 };
  const style: WalkStyle = plain ? PLAIN : { curl: 0.5 + R() * 3.5, straight: 0.5 + R() * 2.5, center: R() < 0.5 ? 0 : R() * 2.2 };
  const blocked = new Set<number>();
  const paths: PathInfo[] = [];
  const laneCells: { cells: Cell[]; side: number }[] = [];
  for (let l = 0; l < lanes; l++) {
    let cells: Cell[] | null = null;
    let laneSide = side;
    const sides = l === 0 ? [side] : [[1, 0, 3, 2][side], side, (side + 2) % 4, (side + 3) % 4];
    for (const sd of sides) {
      let lo = l === 0 ? (lanes > 1 ? minLen - 8 : minLen) : Math.max(10, minLen - 10);
      let hi = l === 0 ? (lanes > 1 ? maxLen - 8 : maxLen) : lo + 10;
      for (let tries = 0; tries < (l >= 2 ? 16 : 6) && !cells; tries++) {
        // a coil candidate wraps a pocket on its first lane (drawn from its own stream, so ordinary candidates are untouched)
        const coilR = withCoil && l === 0 ? rng((sd ^ 0xC011) >>> 0) : null;
        cells = walk(R, lo, hi, blocked, sd, style, coilR);
        if (!cells) { lo = Math.max(7, lo - 3); hi += 2; }
      }
      if (cells) { laneSide = sd; break; }
    }
    if (!cells) continue;
    cells.forEach((c) => blocked.add(key(c)));
    laneCells.push({ cells, side: laneSide });
    const raw = cellsToPoints(cells, laneSide, flip);
    const pts = smooth(raw, CURVE[theme]);
    paths.push({ pts, len: (pts.length / 2 - 1) * 2, raw, branches: [] });
  }
  const sc = fitness(analyze(paths, [], W, H, PATH_W, paths.map((_, i) => i)), idx);
  return { R, blocked, paths, laneCells, sc, flip };
  };
  let L = opts.j !== undefined ? lay(candSeed(seed, opts.j), false, opts.j >= COIL_BASE) : lay(seed);
  if (opts.j === undefined) {
    const n = opts.cands ?? 1, t0 = Date.now(), av = opts.avoid ?? [];
    const adj = (c: typeof L) => c.sc - (av.length ? simPenalty(layoutSig(c.paths), av) : 0);
    let bestAdj = adj(L);
    for (let j = 1; j < n; j++) {
      if (opts.budgetMs && j >= 8 && Date.now() - t0 > opts.budgetMs) break;
      const c = lay(candSeed(seed, j)); const v = adj(c); if (v > bestAdj) { L = c; bestAdj = v; }
    }
  }
  if (!L.paths.length) {   // a coil that could not be laid out: score it out of the running (or, when asked to build it, use the ordinary layout of that candidate)
    if (opts.layoutOnly) return { score: -99, paths: [] } as unknown as MapDef;
    L = lay(candSeed(seed, (opts.j ?? 0) % COIL_BASE));
  }
  const { R, blocked, paths, laneCells, flip } = L;
  if (opts.layoutOnly) return { score: L.sc, paths } as unknown as MapDef;
  const entries = paths.map((_, i) => i);
  // forks: branch off lane 0 (or lane 1 for a second fork on two-lane maps)
  let forkN = 0;
  const failed: FeatureId[] = [];
  for (const f of features.slice()) {
    if (f !== 'fork' && f !== 'switch' && f !== 'shortcut') continue;
    const li = laneCells.length > 1 ? forkN % laneCells.length : 0;
    forkN++;
    const lc = laneCells[li];
    const d = detour(R, lc.cells, blocked, f === 'shortcut');
    if (!d) { failed.push(f); continue; }
    d.cells.forEach((c) => blocked.add(key(c)));
    const cells = [...lc.cells.slice(0, d.i), ...d.cells, ...lc.cells.slice(d.j + 1)];
    const raw = cellsToPoints(cells, lc.side, flip);
    const pts = smooth(raw, CURVE[theme]);
    const parent = entries[li];
    const div = divergentRange(paths[parent].pts, pts);
    const bi = paths.length;
    paths.push({ pts, len: (pts.length / 2 - 1) * 2, raw, parent, forkAt: Math.max(0, (div[0] - 6) * 2), mode: f === 'fork' ? 'alt' : f, openFrac: f === 'shortcut' ? 0.4 : 0, divergent: div });
    paths[parent].branches!.push(bi);
  }
  for (const f of failed) features.splice(features.indexOf(f), 1);
  if (opts.need && failed.length) return null as unknown as MapDef;   // a required fork did not fit this layout: stop before the expensive part
  // obstacles & water
  const water: WaterBody[] = [];
  const obstacles: Obstacle[] = [];
  const nearPath = (x: number, y: number, pad: number) => {
    for (const p of paths) for (let i = 0; i < p.pts.length; i += 8) {
      const dx = p.pts[i] - x, dy = p.pts[i + 1] - y;
      if (dx * dx + dy * dy < pad * pad) return true;
    }
    return false;
  };
  // ── straight stretches of track: rails run alongside them, conveyors sit on them ──
  const straightRuns = (pts: Float32Array, minLen: number) => {
    const n = pts.length / 2, runs: { s: number; e: number }[] = [];
    const dir = (i: number) => Math.atan2(pts[(i + 4) * 2 + 1] - pts[i * 2 + 1], pts[(i + 4) * 2] - pts[i * 2]);
    let s0 = 0, a0 = dir(0);
    for (let i = 4; i < n - 5; i += 2) {
      const da = Math.abs(Math.atan2(Math.sin(dir(i) - a0), Math.cos(dir(i) - a0)));
      if (da > 0.03) { if ((i - s0) * 2 >= minLen) runs.push({ s: s0, e: i }); s0 = i; a0 = dir(i); }
    }
    if ((n - 5 - s0) * 2 >= minLen) runs.push({ s: s0, e: n - 5 });
    // keep only on-screen stretches
    return runs.filter((r) => { const k = Math.floor((r.s + r.e) / 2) * 2; return pts[k] > 20 && pts[k] < W - 20 && pts[k + 1] > 20 && pts[k + 1] < H - 20; });
  };
  const trackClear = (x: number, y: number, need: number) => {
    for (const p of paths) for (let i = 0; i < p.pts.length; i += 6) { const dx = p.pts[i] - x, dy = p.pts[i + 1] - y; if (dx * dx + dy * dy < need * need) return false; }
    return true;
  };
  // moving platforms: a rail laid parallel to a straight stretch, alongside (never across) the track
  const rails: Rail[] = [];
  if (features.includes('platforms')) {
    const want = 1 + (R() < 0.5 ? 1 : 0) + (idx > 25 ? 1 : 0);
    const off = PATH_W / 2 + PAD_R + 16;           // rail centre distance from the track centre
    const cands: Rail[] = [];
    for (const p of paths) for (const r of straightRuns(p.pts, 200)) {
      const ax = p.pts[r.s * 2], ay = p.pts[r.s * 2 + 1], bx = p.pts[r.e * 2], by = p.pts[r.e * 2 + 1];
      const L = Math.hypot(bx - ax, by - ay); if (L < 200) continue;
      const ux = (bx - ax) / L, uy = (by - ay) / L;
      for (const side of [1, -1]) {
        const nx = -uy * side, ny = ux * side;
        const use = Math.min(320, L - 50), mid = 0.5;
        const cx = ax + (bx - ax) * mid + nx * off, cy = ay + (by - ay) * mid + ny * off;
        const rl: Rail = { x0: cx - ux * use / 2, y0: cy - uy * use / 2, x1: cx + ux * use / 2, y1: cy + uy * use / 2, period: 0, phase: 0 };
        let ok = true;
        for (let k = 0; k <= 12 && ok; k++) {
          const px = rl.x0 + (rl.x1 - rl.x0) * (k / 12), py = rl.y0 + (rl.y1 - rl.y0) * (k / 12);
          if (px < PAD_R + 12 || py < PAD_R + 12 || px > W - PAD_R - 12 || py > H - PAD_R - 12) ok = false;
          else if (!trackClear(px, py, PATH_W / 2 + PAD_R + 8)) ok = false;
        }
        if (ok) cands.push(rl);
      }
    }
    // deterministic shuffle, then keep rails that don't crowd each other
    for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]]; }
    for (const c of cands) {
      if (rails.length >= want) break;
      let crowd = false;
      for (const r of rails) for (let k = 0; k <= 8 && !crowd; k++) {
        if (segDist(c.x0 + (c.x1 - c.x0) * (k / 8), c.y0 + (c.y1 - c.y0) * (k / 8), r) < PAD_R * 2 + 30) crowd = true;
      }
      if (crowd) continue;
      c.period = 6 + (Math.hypot(c.x1 - c.x0, c.y1 - c.y0) / 320) * 5 + R() * 2; c.phase = R() * 6.28;
      rails.push(c);
    }
    if (!rails.length) features.splice(features.indexOf('platforms'), 1);
  }
  const nearRail = (x: number, y: number, pad: number) => rails.some((r) => segDist(x, y, r) < pad);
  const nWater = Math.round((Math.floor(R() * 2) + (idx % 4 === 1 ? 1 : 0) + (theme === 5 ? 1 : 0) + (theme === 7 ? 1 : 0)) * (AREA > 1 ? AREA * 0.8 : 1)) + (AREA > 1 ? 1 : 0);
  // how much track lies within a tower's reach of a point (px): used to put ponds where the track wraps around them
  const reach = (x: number, y: number) => {
    let c = 0;
    for (const p of paths) for (let i = 0; i < p.pts.length; i += 20) { const dx = p.pts[i] - x, dy = p.pts[i + 1] - y; if (dx * dx + dy * dy < 150 * 150) c++; }
    return c * 20;
  };
  for (let i = 0; i < nWater * 20 && water.length < nWater; i++) {
    const rx = 50 + R() * 60, ry = 34 + R() * 40;
    // first pond: try several spots and keep the one with the most track around it (a "pond loop")
    let x = 80 + R() * (W - 160), y = 80 + R() * (H - 160);
    if (water.length === 0) {
      let bestC = -1, bx = x, by = y;
      for (let k = 0; k < 40; k++) {
        const cx = 80 + R() * (W - 160), cy = 80 + R() * (H - 160);
        if (nearPath(cx, cy, Math.max(rx, ry) + PATH_W) || nearRail(cx, cy, Math.max(rx, ry) + 30)) continue;
        const c = reach(cx, cy); if (c > bestC) { bestC = c; bx = cx; by = cy; }
      }
      x = bx; y = by;
    }
    if (nearPath(x, y, Math.max(rx, ry) + PATH_W)) continue;
    if (nearRail(x, y, Math.max(rx, ry) + 30)) continue;
    if (water.some((w) => Math.hypot(w.x - x, w.y - y) < 200)) continue;
    water.push({ x, y, rx, ry, rot: R() * Math.PI });
  }
  const density = Math.round(((14 + Math.floor(t * 16)) - (breather ? 8 : 0)) * AREA);
  for (let i = 0; i < 600 * AREA && obstacles.length < density; i++) {
    const x = 20 + R() * (W - 40), y = 20 + R() * (H - 40);
    const kind = THEMES[theme].deco[Math.floor(R() * THEMES[theme].deco.length)];
    const r = kind === 'building' ? 30 + R() * 12 : kind === 'flowers' || kind === 'shell' || kind === 'crystalSmall' || kind === 'reeds' || kind === 'bones' ? 12 : 18 + R() * 10;
    if (nearPath(x, y, r + PATH_W / 2 + 6)) continue;
    if (nearRail(x, y, r + 34)) continue;
    if (water.some((w) => Math.hypot(w.x - x, w.y - y) < Math.max(w.rx, w.ry) + r)) continue;
    if (obstacles.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + 8)) continue;
    obstacles.push({ x, y, r, kind, v: R() });
  }
  obstacles.sort((a, b) => a.y - b.y);
  // conveyor / mud zones on the first entrance's track
  const zones: MapDef['zones'] = [];
  if (features.includes('conveyor')) {
    const p0 = paths[entries[0]];
    const n = p0.pts.length / 2;
    const count = 2 + (R() < 0.5 ? 1 : 0);
    // belts and mud sit on straight stretches (not across bends or junctions), inset from each end
    const runs = straightRuns(p0.pts, 120).filter((r) => r.e - r.s > 50);
    for (let i = runs.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [runs[i], runs[j]] = [runs[j], runs[i]]; }
    for (const r of runs) {
      if (zones.length >= count) break;
      const edge = r.s <= 2 || r.e >= n - 8 ? 120 : 8;   // a run that touches the track's ends keeps its belts well inside
      const room = r.e - r.s - edge;                      // in points (~2px each)
      const len = Math.min(room, 30 + Math.floor(R() * 35));
      const st = r.s + (edge >> 1) + Math.floor((room - len) / 2);
      const pts: [number, number][] = [];
      for (let i = st; i < st + len; i++) pts.push([p0.pts[i * 2], p0.pts[i * 2 + 1]]);
      const zz = { pts, kind: (zones.length % 2 === 0 ? 1 : 2) as 1 | 2 };
      (zz as any).s = st;
      zones.push(zz);
    }
    if (!zones.length) features.splice(features.indexOf('conveyor'), 1);
    for (const p of paths) {
      const mask = new Uint8Array(p.pts.length / 2);
      for (const zn of zones) {
        const s = (zn as any).s as number;
        for (let i = 0; i < mask.length; i++) {
          const x = p.pts[i * 2], y = p.pts[i * 2 + 1];
          // fast check against the zone's samples (sparse)
          for (let k = 0; k < zn.pts.length; k += 3) { const dx = zn.pts[k][0] - x, dy = zn.pts[k][1] - y; if (dx * dx + dy * dy < 16) { mask[i] = zn.kind; break; } }
          void s;
        }
      }
      p.zone = mask;
    }
  }
  const region = features.includes('grow') ? 'grow' : features.includes('shrink') ? 'shrink' : null;
  // ───────── extra gadgets (separate random stream, so existing layouts never change) ─────────
  const G: MapGadgets = { portals: [], tunnels: [], bridges: [], junction: null, pads: [], hills: [], fragile: [], levers: [], cannons: [], wells: [], night: false, crates: false, haunt: false, sand: false };
  {
    const R2 = rng(idx * 6151 + 29);
    const want: FeatureId[] = [];
    const hasFork = features.some((f) => f === 'fork' || f === 'switch' || f === 'shortcut');
    const pool: FeatureId[] = ['portal', 'tunnel', 'bridge', 'hills', 'fragile', 'night', 'cannons', 'crates', 'loopback'];
    if (!region) pool.push('pads', 'pads', 'hills');
    if (lanes > 1 && paths.length > 1) pool.push('junction');
    let n = idx < 3 ? 0 : idx < 8 ? 1 : idx < 20 ? 1 + (R2() < 0.5 ? 1 : 0) : idx < 35 ? 2 + (R2() < 0.4 ? 1 : 0) : 3;
    if (breather) n = Math.max(0, n - 1);
    if (AREA > 1) n += Math.round(AREA);
    while (n-- > 0 && pool.length) want.push(pool.splice(Math.floor(R2() * pool.length), 1)[0]);
    if (theme === 9 && idx > 3) want.push('gravity');
    if (theme === 6 && idx > 3 && R2() < 0.7) want.push('haunt');
    if (theme === 2 && idx > 3 && R2() < 0.7) want.push('sand');
    if ((want.includes('bridge') || hasFork) && R2() < 0.55 && idx > 4) want.push('levers');
    const out2 = new Float32Array(3);
    const taken: [number, number, number][] = [];
    const posAt = (pi: number, d: number): [number, number] => { pathPos(paths[pi].pts, Math.max(0, Math.min(paths[pi].len - 2, d)), out2); return [out2[0], out2[1]]; };
    const onScr = (x: number, y: number, mg = 54) => x > mg && x < W - mg && y > mg && y < H - mg;
    const distTrack = (x: number, y: number) => { let b = 1e9; for (const p of paths) for (let i = 0; i < p.pts.length; i += 6) { const dx = p.pts[i] - x, dy = p.pts[i + 1] - y; const d = dx * dx + dy * dy; if (d < b) b = d; } return Math.sqrt(b); };
    const spotFree = (x: number, y: number, r: number, minTrack: number, maxTrack = 9999) => {
      if (!onScr(x, y, r + 14)) return false;
      const dt = distTrack(x, y); if (dt < minTrack || dt > maxTrack) return false;
      if (nearRail(x, y, r + 34)) return false;
      for (const o of obstacles) if (Math.hypot(o.x - x, o.y - y) < o.r + r) return false;
      for (const w of water) if (Math.hypot(w.x - x, w.y - y) < Math.max(w.rx, w.ry) + r) return false;
      for (const t of taken) if (Math.hypot(t[0] - x, t[1] - y) < t[2] + r + 6) return false;
      return true;
    };
    const findSpot = (r: number, minTrack: number, maxTrack: number, near?: [number, number], nearR = 140): [number, number] | null => {
      for (let i = 0; i < 900; i++) {
        const x = near ? near[0] + (R2() - 0.5) * nearR * 2 : 70 + R2() * (W - 140), y = near ? near[1] + (R2() - 0.5) * nearR * 2 : 70 + R2() * (H - 140);
        if (spotFree(x, y, r, minTrack, maxTrack)) { taken.push([x, y, r]); return [x, y]; }
      }
      return null;
    };
    const p0 = paths[0];
    const runs0 = straightRuns(p0.pts, 130).filter((r) => r.s > 20 && r.e < p0.pts.length / 2 - 20);
    for (let i = runs0.length - 1; i > 0; i--) { const j = Math.floor(R2() * (i + 1)); [runs0[i], runs0[j]] = [runs0[j], runs0[i]]; }
    const used: { a: number; b: number }[] = [];
    const takeRun = (len: number) => {
      for (const r of runs0) {
        const a = r.s * 2, b = r.e * 2;
        if (b - a < len + 30) continue;
        const st = a + (b - a - len) / 2;
        if (used.some((u) => st < u.b + 30 && st + len > u.a - 30)) continue;
        used.push({ a: st, b: st + len });
        return { a: st, b: st + len };
      }
      return null;
    };
    want.sort((x, y) => Number(x === 'pads') - Number(y === 'pads'));
    for (const f of want) {
      if (f === 'portal' || f === 'loopback') {
        const L = p0.len;
        for (let tries = 0; tries < 24; tries++) {
          let a: number, b: number;
          if (f === 'portal') { a = L * (0.16 + R2() * 0.24); b = a + L * (0.16 + R2() * 0.14); }
          else { a = L * (0.6 + R2() * 0.14); b = a - L * (0.22 + R2() * 0.1); }
          const pa = posAt(0, a), pb = posAt(0, b);
          if (!onScr(pa[0], pa[1], 40) || !onScr(pb[0], pb[1], 40)) continue;
          if (used.some((u) => (a > u.a - 20 && a < u.b + 20) || (b > u.a - 20 && b < u.b + 20))) continue;
          G.portals.push({ lane: 0, a, b, loop: f === 'loopback' });
          used.push({ a: Math.min(a, b) - 10, b: Math.min(a, b) + 10 }, { a: Math.max(a, b) - 10, b: Math.max(a, b) + 10 });
          break;
        }
      } else if (f === 'tunnel') {
        const seg = takeRun(110 + Math.floor(R2() * 50)); if (seg) G.tunnels.push({ lane: 0, ...seg });
      } else if (f === 'bridge') {
        const seg = takeRun(130); if (seg) G.bridges.push({ lane: 0, ...seg });
      } else if (f === 'junction') {
        let best: [number, number, number] | null = null;
        const n0 = paths[0].pts.length / 2, n1 = paths[1].pts.length / 2;
        for (let i = 20; i < n0 - 20; i += 4) for (let k = 20; k < n1 - 20; k += 4) {
          const dx = paths[0].pts[i * 2] - paths[1].pts[k * 2], dy = paths[0].pts[i * 2 + 1] - paths[1].pts[k * 2 + 1];
          const d = Math.hypot(dx, dy);
          if (d < 260 && d > 70 && onScr(paths[0].pts[i * 2], paths[0].pts[i * 2 + 1], 60) && onScr(paths[1].pts[k * 2], paths[1].pts[k * 2 + 1], 60) && (!best || d < best[0])) best = [d, i, k];
        }
        if (best) G.junction = { l0: 0, d0: best[1] * 2, l1: 1, d1: best[2] * 2 };
      } else if (f === 'pads') {
        const bonuses: ('range' | 'rate' | 'cash')[] = ['range', 'rate', 'cash'];
        const count = Math.round((14 + Math.floor(R2() * 4)) * AREA);
        for (let i = 0; i < count; i++) { const sp = findSpot(PAD_R - 6, PATH_W / 2 + PAD_R - 8, 200); if (sp) G.pads.push({ x: sp[0], y: sp[1], bonus: bonuses[G.pads.length % 3] }); }
        if (G.pads.length < 6) G.pads.length = 0;
        else { for (const h of G.hills) G.pads.push({ x: h.x, y: h.y, bonus: 'cash' }); for (const fr of G.fragile) G.pads.push({ x: fr.x, y: fr.y, bonus: 'rate' }); }
      } else if (f === 'hills') {
        for (let i = 0; i < Math.round(3 * AREA); i++) { const r = 54 + R2() * 22; const sp = findSpot(r, PATH_W / 2 + 60, 190); if (sp) G.hills.push({ x: sp[0], y: sp[1], r }); }
      } else if (f === 'fragile') {
        for (let i = 0; i < Math.round(4 * AREA); i++) { const sp = findSpot(46, PATH_W / 2 + 40, 200); if (sp) G.fragile.push({ x: sp[0], y: sp[1], r: 46 }); }
      } else if (f === 'cannons') {
        for (const fr of [0.3, 0.68]) { const at = posAt(0, p0.len * fr); const sp = findSpot(26, PATH_W / 2 + 34, 130, at, 120); if (sp) G.cannons.push({ x: sp[0], y: sp[1] }); }
      } else if (f === 'gravity') {
        for (let i = 0; i < 2; i++) { const sp = findSpot(70, PATH_W / 2 + 40, 260); if (sp) G.wells.push({ x: sp[0], y: sp[1], r: 120 }); }
      } else if (f === 'night') G.night = true;
      else if (f === 'crates') G.crates = true;
      else if (f === 'haunt') G.haunt = true;
      else if (f === 'sand') G.sand = true;
    }
    if (want.includes('levers')) {
      const branch = paths.findIndex((p) => p.parent !== undefined);
      if (branch >= 0) { const at = posAt(paths[branch].parent ?? 0, paths[branch].forkAt ?? 0); const sp = findSpot(22, PATH_W / 2 + 28, 120, at, 110); if (sp) G.levers.push({ x: sp[0], y: sp[1], kind: 'branch', ref: branch }); }
      if (G.bridges.length) { const b = G.bridges[0]; const at = posAt(0, (b.a + b.b) / 2); const sp = findSpot(22, PATH_W / 2 + 28, 120, at, 110); if (sp) G.levers.push({ x: sp[0], y: sp[1], kind: 'bridge', ref: 0 }); }
    }
    // keep the feature list honest: only advertise what actually got built
    const add = (f: FeatureId, ok: boolean) => { if (ok && !features.includes(f)) features.push(f); };
    add('portal', G.portals.some((q) => !q.loop)); add('loopback', G.portals.some((q) => q.loop)); add('tunnel', G.tunnels.length > 0);
    add('bridge', G.bridges.length > 0); add('junction', !!G.junction); add('pads', G.pads.length > 0); add('hills', G.hills.length > 0);
    add('fragile', G.fragile.length > 0); add('night', G.night); add('levers', G.levers.length > 0); add('cannons', G.cannons.length > 0);
    add('crates', G.crates); add('gravity', G.wells.length > 0); add('haunt', G.haunt); add('sand', G.sand);
  }
  if (opts.need && !opts.need.every((f) => features.includes(f as FeatureId))) return null as unknown as MapDef;
  const labels = ['Beginner', 'Beginner', 'Intermediate', 'Advanced', 'Expert'];
  const an = analyze(paths, water, W, H, PATH_W, entries);
  // identify the map's set piece from its geometry
  const cells0 = laneCells[0]?.cells ?? [];
  let rev = 0, maxRun = 1, run = 1, lastDx = 0, lastDy = 0, lastDirX = 0, lastDirY = 0;
  for (let i = 1; i < cells0.length; i++) {
    const dx = cells0[i][0] - cells0[i - 1][0], dy = cells0[i][1] - cells0[i - 1][1];
    if (dx === lastDx && dy === lastDy) { run++; maxRun = Math.max(maxRun, run); } else { run = 1; if (dx !== 0) { if (lastDirX && dx !== lastDirX) rev++; lastDirX = dx; } if (dy !== 0) { if (lastDirY && dy !== lastDirY) rev++; lastDirY = dy; } }
    lastDx = dx; lastDy = dy;
  }
  const pondCover = water.length ? Math.max(...water.map((w) => reach(w.x, w.y))) : 0;
  const mainLen = paths[0].len;
  const spId = pondCover >= 0.2 * mainLen ? 'pond' : an.maxRun >= 850 ? 'gauntlet' : rev >= 7 ? 'serpent' : an.bestShare >= 0.72 && an.turns >= 5 ? 'wrap' : rev >= 4 ? 'hairpin' : G.junction ? 'crossroads' : 'meander';
  const sight = idxIn < 50 && AREA === 1 ? placeSight(idxIn % 50, theme, paths, an.spots, obstacles, water, nearPath, rng(idxIn * 7331 + 11)) : [];
  const m: MapDef = { idx: idxIn, name: NAMES[idx], theme, seed, paths, entries, obstacles, sight, water, rails, zones, region, features, gadgets: G, difficultyLabel: labels[Math.min(4, Math.floor(idx / 10))], setPiece: SET_PIECES[spId], analysis: an, breather, score: fitness(an, idx) };
  return m;
}

const SIGHT_KINDS = ['hedge', 'ridge', 'dune', 'iceWall', 'thicket', 'reef', 'pillar', 'basalt', 'wall', 'barrier'];
/**
 * Line-of-sight blockers (docs/style-identity-plan.md §8.3): walls placed to cut the lines from the best tower spots to the track,
 * so the obvious "super spot" no longer sees everything. The count follows the tier and ramps across the five maps of a style.
 * Every stretch of track must stay visible from several buildable points, or the blocker is dropped.
 */
function placeSight(idx: number, theme: number, paths: PathInfo[], spots: { x: number; y: number; cover: number }[], obstacles: Obstacle[], water: WaterBody[], nearPath: (x: number, y: number, pad: number) => boolean, R: () => number): SightBlocker[] {
  const tier = idx < 10 ? 0 : idx < 25 ? 1 : idx < 40 ? 2 : 3, [lo, hi] = TIERS[tier].sight;
  const want = Math.round(lo + (hi - lo) * ((idx % 5) / 4));
  if (want <= 0) return [];
  const samples: { x: number; y: number }[] = [];
  for (const p of paths) for (let i = 0; i < p.pts.length; i += 20) samples.push({ x: p.pts[i], y: p.pts[i + 1] });
  const top = spots.slice(0, 10);
  const RANGE = 150;
  const clear = (sx: number, sy: number, tx: number, ty: number, list: SightBlocker[]) => !lineBlocked(list, sx, sy, tx, ty);
  // buildable grid used to check that no stretch of track becomes unreachable
  const grid: { x: number; y: number }[] = [];
  for (let x = 30; x < W; x += 30) for (let y = 30; y < H; y += 30) {
    if (nearPath(x, y, PATH_W / 2 + 22) || obstacles.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + 10) || water.some((w) => Math.hypot(w.x - x, w.y - y) < Math.max(w.rx, w.ry))) continue;
    grid.push({ x, y });
  }
  const solvable = (list: SightBlocker[], near: SightBlocker) => {
    const mx = (near.x0 + near.x1) / 2, my = (near.y0 + near.y1) / 2;
    for (let si = 2; si < samples.length - 2; si++) {
      const s = samples[si]; let seen = 0;
      if (Math.hypot(s.x - mx, s.y - my) > 260) continue;   // only the road this wall can affect
      for (const g of grid) { if (Math.hypot(g.x - s.x, g.y - s.y) <= RANGE && clear(g.x, g.y, s.x, s.y, list) && ++seen >= 3) break; }
      if (seen < 3) return false;
    }
    return true;
  };
  const cands: { b: SightBlocker; v: number }[] = [];
  for (let n = 0; n < 1600; n++) {
    // aim: stand between a strong spot and a stretch of road it covers, turned across the line of fire
    let cx: number, cy: number, a: number;
    const sp = top[Math.floor(R() * Math.min(top.length, 8))];
    const pts = sp ? samples.filter((q) => { const d = Math.hypot(q.x - sp.x, q.y - sp.y); return d > 70 && d <= RANGE; }) : [];
    if (sp && pts.length) { const q = pts[Math.floor(R() * pts.length)], f = 0.35 + R() * 0.25; cx = sp.x + (q.x - sp.x) * f; cy = sp.y + (q.y - sp.y) * f; a = Math.atan2(q.y - sp.y, q.x - sp.x) + Math.PI / 2 + (R() - 0.5) * 0.6; }
    else { cx = 60 + R() * (W - 120); cy = 60 + R() * (H - 120); a = R() * Math.PI; }
    const hl = 45 + R() * 45, w = 9;
    const b: SightBlocker = { x0: cx - Math.cos(a) * hl, y0: cy - Math.sin(a) * hl, x1: cx + Math.cos(a) * hl, y1: cy + Math.sin(a) * hl, w, kind: SIGHT_KINDS[theme] };
    const pad = PATH_W / 2 + w + 10;
    if ([0, 0.25, 0.5, 0.75, 1].some((k) => nearPath(b.x0 + (b.x1 - b.x0) * k, b.y0 + (b.y1 - b.y0) * k, pad))) continue;
    if (b.x0 < 20 || b.x1 < 20 || b.x0 > W - 20 || b.x1 > W - 20 || b.y0 < 20 || b.y1 < 20 || b.y0 > H - 20 || b.y1 > H - 20) continue;
    if (water.some((q) => segSegDist(q.x, q.y, q.x, q.y, b.x0, b.y0, b.x1, b.y1) < Math.max(q.rx, q.ry))) continue;
    // value: track px that the strongest spots lose
    let v = 0;
    top.forEach((s, rank) => { for (const p of samples) if (Math.hypot(p.x - s.x, p.y - s.y) <= RANGE && !clear(s.x, s.y, p.x, p.y, [b])) v += 20 / (1 + rank * 0.5); });
    if (top.slice(0, 4).some((s) => segSegDist(s.x, s.y, s.x, s.y, b.x0, b.y0, b.x1, b.y1) < b.w + 34)) continue;   // never build the wall on top of the spot it is meant to blind
    if (v > 0) cands.push({ b, v });
  }
  cands.sort((x, y) => y.v - x.v);
  const out: SightBlocker[] = [];
  for (const c of cands) {
    if (out.length >= want) break;
    if (out.some((o) => segSegDist(o.x0, o.y0, o.x1, o.y1, c.b.x0, c.b.y0, c.b.x1, c.b.y1) < 70)) continue;
    if (!solvable([...out, c.b], c.b)) continue;
    out.push(c.b);
  }
  // the walls replace any scenery they touch
  for (let i = obstacles.length - 1; i >= 0; i--) if (out.some((b) => segSegDist(obstacles[i].x, obstacles[i].y, obstacles[i].x, obstacles[i].y, b.x0, b.y0, b.x1, b.y1) < b.w + obstacles[i].r)) obstacles.splice(i, 1);
  return out;
}

export function segDist(x: number, y: number, r: { x0: number; y0: number; x1: number; y1: number }) {
  const dx = r.x1 - r.x0, dy = r.y1 - r.y0;
  const L2 = dx * dx + dy * dy || 1;
  const k = Math.max(0, Math.min(1, ((x - r.x0) * dx + (y - r.y0) * dy) / L2));
  return Math.hypot(x - (r.x0 + dx * k), y - (r.y0 + dy * k));
}

export function railPos(r: Rail, time: number): [number, number] {
  const k = (Math.sin(time * ((Math.PI * 2) / r.period) + r.phase) + 1) / 2;
  return [r.x0 + (r.x1 - r.x0) * k, r.y0 + (r.y1 - r.y0) * k];
}

/** Buildable-area inset for grow/shrink maps at a given game progress (0..1). */
export function regionInset(region: MapDef['region'], p: number): [number, number] {
  if (region === 'grow') return p < 0.2 ? [300, 170] : p < 0.45 ? [150, 85] : [0, 0];
  if (region === 'shrink') return p < 0.3 ? [0, 0] : p < 0.6 ? [130, 75] : [230, 130];
  return [0, 0];
}

/** Position along a path: returns [x, y, angle]. */
export function pathPos(pts: Float32Array, dist: number, out: Float32Array) {
  const n = pts.length / 2;
  let f = dist / 2;
  if (f < 0) f = 0;
  let i = Math.floor(f);
  if (i >= n - 1) i = n - 2;
  const t = Math.min(1, f - i);
  const x0 = pts[i * 2], y0 = pts[i * 2 + 1], x1 = pts[i * 2 + 2], y1 = pts[i * 2 + 3];
  out[0] = x0 + (x1 - x0) * t;
  out[1] = y0 + (y1 - y0) * t;
  out[2] = Math.atan2(y1 - y0, x1 - x0);
}

export function distToPaths(m: MapDef, x: number, y: number): number {
  let best = 1e9;
  for (const p of m.paths) for (let i = 0; i < p.pts.length; i += 4) {
    const dx = p.pts[i] - x, dy = p.pts[i + 1] - y;
    const d = dx * dx + dy * dy;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}
