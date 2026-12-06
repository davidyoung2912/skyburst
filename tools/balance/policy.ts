// The player model: a parameterised bot with novice / competent / expert presets (plan §5).
// It only uses information a human has: tower stats, prices, cash, and the next round's balloon preview.
import { Game } from '../../src/game/engine';
import { TOWERS, computeStats } from '../../src/game/towers';
import { BALLOONS } from '../../src/game/balloons';
import { counterTowers, vsBalloon, vsMix } from '../../src/game/intel';
import { W, H } from '../../src/game/maps';
import type { BalloonDef } from '../../src/game/types';
import { mulberry32 } from './env';
import type { Skill } from './targets';

export type Build = 'coverage' | 'upgrade' | 'counter';
export type UpStyle = 'focus' | 'spread' | 'path' | 'gated' | 'greedy' | 'random';
export interface Policy { skill: Skill; opener: string; build: Build; upgrade: UpStyle; topK: number; wild: number; counterRate: number; save: number; midEvery: number; mistake: number; seed: number; }

/** Generalist towers the bot buys for coverage, with relative preference weights (tunable; randomness gives build diversity). */
const GENERALISTS: [string, number][] = [['needle', 3], ['tack', 2], ['spire', 2], ['gatling', 2], ['mines', 2], ['saw', 2], ['prism', 2], ['hangar', 2], ['longshot', 1], ['cannon', 2], ['coil', 2], ['frost', 2], ['glue', 1], ['flame', 1], ['spikes', 2], ['drum', 1], ['rocket', 1], ['hive', 1], ['xbow', 1], ['glaive', 1], ['scatter', 1], ['mortar', 1], ['plasma', 1], ['rail', 1], ['ballista', 1], ['void', 1], ['quake', 1], ['mist', 1], ['uplink', 1]];
export const OPENERS: Record<string, string[]> = {
  needle2: ['needle', 'needle'], tack: ['tack'], needleGlue: ['needle', 'glue'], cannon: ['cannon'], frostNeedle: ['frost', 'needle'], longshot: ['longshot'], spikes: ['spikes'], tackNeedle: ['tack', 'needle'],
};
const UPSTYLES: Record<Skill, UpStyle[]> = { novice: ['spread', 'random'], competent: ['path', 'gated', 'focus'], expert: ['greedy'] };
const PRESET: Record<Skill, Omit<Policy, 'skill' | 'opener' | 'build' | 'upgrade' | 'seed'>> = {
  novice: { topK: 20, wild: 0.10, counterRate: 0.5, save: 0, midEvery: 0, mistake: 0.15 },
  competent: { topK: 5, wild: 0, counterRate: 1, save: 1, midEvery: 5, mistake: 0.03 },
  expert: { topK: 1, wild: 0, counterRate: 1, save: 3, midEvery: 1, mistake: 0 },
};

/** Build the policy for one run. Unspecified parts are sampled from the seed, so the same seed always gives the same bot. */
export function makePolicy(skill: Skill, seed: number, o: { opener?: string; build?: Build; upgrade?: UpStyle } = {}): Policy {
  const r = mulberry32(seed ^ 0x9e3779b9), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  return { skill, ...PRESET[skill], opener: o.opener ?? pick(Object.keys(OPENERS)), build: o.build ?? pick<Build>(['coverage', 'upgrade', 'counter']), upgrade: o.upgrade ?? pick(UPSTYLES[skill]), seed };
}

export interface RunState { rand: () => number; roster: Set<string>; income: number; minBuy: number; counterOn: boolean; mixId: number; mix: { def: BalloonDef; n: number }[]; memo: Map<string, number>; cov: Map<number, Float32Array>; cells: number[][]; path: number[]; wantedMin: number; wantedAny: boolean; leakLast: number; }
export function newState(g: Game, roster: Set<string>, seed: number): RunState {
  const path: number[] = [];
  for (const p of g.map.paths) { const pts = p.pts; for (let i = 0; i < pts.length; i += 4) path.push(pts[i], pts[i + 1]); }
  const cells: number[][] = [];
  for (let y = 40; y < H - 30; y += 20) for (let x = 40; x < W - 30; x += 20) cells.push([x, y]);
  return { rand: mulberry32(seed ^ 0x51ed270b), roster, income: 150, minBuy: 100, counterOn: true, mixId: 0, mix: [], memo: new Map(), cov: new Map(), cells, path, wantedMin: 0, wantedAny: false, leakLast: 0 };
}

// ── what is coming: the next-round preview a human sees ──
function expand(type: string, camo: boolean, out: Map<string, BalloonDef>, depth = 0) {
  const d = BALLOONS[type]; if (!d || d.fake || d.ghostFx) return;
  const key = type + (camo ? '*' : '');
  if (!out.has(key)) out.set(key, camo && !d.camo ? { ...d, camo: true } : d);
  if (depth < 4) for (const c of d.children ?? []) expand(c, camo, out, depth + 1);
}
/** Set the bot's view of the threats: `upcoming` = the round about to start (before startRound) or the one running now. */
export function look(g: Game, st: RunState, upcoming: boolean) {
  const plan = g.schedule[upcoming ? g.round : g.round - 1];
  const mix = new Map<string, { def: BalloonDef; n: number }>(), seen = new Map<string, BalloonDef>();
  for (const gr of plan?.groups ?? []) {
    const m = new Map<string, BalloonDef>(); expand(gr.type, !!gr.camo, m);
    for (const [k, d] of m) { seen.set(k, d); const e = mix.get(k) ?? { def: d, n: 0 }; e.n += k.startsWith(gr.type) ? gr.count : gr.count * 0.5; mix.set(k, e); }
  }
  st.mix = [...mix.values()]; st.mixId++;
}

// ── placement ──
function coverage(g: Game, st: RunState, range: number): Float32Array {
  const key = Math.round(range / 10);
  let c = st.cov.get(key); if (c) return c;
  c = new Float32Array(st.cells.length);
  const r2 = range * 1.05 * range * 1.05, P = st.path;
  for (let i = 0; i < st.cells.length; i++) { const [x, y] = st.cells[i]; let n = 0; for (let k = 0; k < P.length; k += 2) { const dx = P[k] - x, dy = P[k + 1] - y; if (dx * dx + dy * dy < r2) n++; } c[i] = n; }
  st.cov.set(key, c); return c;
}
export function placeTower(g: Game, id: string, P: Policy, st: RunState): boolean {
  const def = TOWERS[id]; if (!def) return false;
  const global = (def.base.range ?? 150) >= 600, cov = global ? null : coverage(g, st, def.base.range ?? 150);
  const scored: [number, number, number][] = [];
  for (let i = 0; i < st.cells.length; i++) {
    const [x, y] = st.cells[i];
    if (!g.canPlace(def, x, y)) continue;
    let near = false; for (const t of g.towers) if (Math.hypot(t.x - x, t.y - y) < 38) { near = true; break; }
    if (near) continue;
    scored.push([cov ? cov[i] : 1 + st.rand(), x, y]);
  }
  if (!scored.length) return false;
  scored.sort((a, b) => b[0] - a[0]);
  const wild = st.rand() < P.wild, k = wild ? scored.length : Math.min(P.topK, scored.length), s = scored[Math.floor(st.rand() * k)];
  return g.place(id, s[1], s[2]);
}

interface Act { key: string; pri: number; cost: number; run: () => boolean; }
const covered = (g: Game, d: BalloonDef) => g.towers.some((t) => vsBalloon(t.s, d) > 0);
function pickGeneralist(g: Game, st: RunState): string | null {
  const all = GENERALISTS.filter(([id]) => st.roster.has(id) && TOWERS[id]);
  if (!all.length) return null;
  let pool = all.filter(([id]) => g.towerCost(TOWERS[id]) <= g.cash);
  if (!pool.length) { const cheapest = all.reduce((a, b) => (g.towerCost(TOWERS[b[0]]) < g.towerCost(TOWERS[a[0]]) ? b : a)); pool = [cheapest]; }
  let tot = 0; for (const [, w] of pool) tot += w;
  let r = st.rand() * tot; for (const [id, w] of pool) { r -= w; if (r <= 0) return id; }
  return pool[0][0];
}
function marginal(g: Game, st: RunState, t: any, nt: number[], cost: number): number {
  const kc = `${t.uid}:${t.tiers.join('')}:${st.mixId}`, kn = `${t.uid}:${nt.join('')}:${st.mixId}`;
  let cur = st.memo.get(kc); if (cur === undefined) { cur = vsMix(t.s, st.mix); st.memo.set(kc, cur); }
  let nxt = st.memo.get(kn); if (nxt === undefined) { nxt = vsMix(computeStats(t.def, nt), st.mix); st.memo.set(kn, nxt); }
  return Math.max(0.0001, nxt - cur) / cost;
}
function upgradeAct(g: Game, P: Policy, st: RunState, pri: number): { act: Act | null; fb: Act | null; cheapest: number } {
  const rf = g.round / Math.max(1, g.total);
  type C = { t: any; p: number; cost: number; v: number; tier: number };
  let list: C[] = [], cheapest = Infinity;
  for (const t of g.towers) for (let p = 0; p < 3; p++) {
    if (g.buyReason(t, p)) continue;
    const cost = g.upgradeCost(t, p); if (cost <= 0) continue;
    cheapest = Math.min(cheapest, cost);
    const nt = t.tiers.slice(); nt[p]++;
    list.push({ t, p, cost, v: marginal(g, st, t, nt, cost), tier: nt[p] });
  }
  if (!list.length) return { act: null, fb: null, cheapest };
  const rf0 = rf;
  const afford = list.filter((c) => c.cost <= g.cash && !(c.tier >= 5 && rf0 < 0.7));
  const fbBest = afford.length ? afford.reduce((a, b) => (b.v > a.v ? b : a)) : null;
  const fb: Act | null = fbBest ? { key: `fb:${fbBest.t.uid}:${fbBest.p}`, pri: pri - 5, cost: fbBest.cost, run: () => g.upgrade(fbBest.t.uid, fbBest.p) } : null;
  const gate = (c: C) => (c.tier >= 5 ? rf < 0.7 : c.tier === 4 ? rf < 0.4 : c.tier === 3 ? g.round < 8 : false);
  let pool = list;
  switch (P.upgrade) {
    case 'focus': { const carry = [...g.towers].sort((a, b) => b.pops - a.pops || b.spent - a.spent); for (const t of carry) { const l = list.filter((c) => c.t === t); if (l.length) { pool = l; break; } } break; }
    case 'spread': { const lo = Math.min(...g.towers.map((t) => t.tiers.reduce((a, b) => a + b, 0))); const allTwo = g.towers.every((t) => Math.max(...t.tiers) >= 2); pool = list.filter((c) => c.t.tiers.reduce((a: number, b: number) => a + b, 0) === lo && (allTwo || c.tier < 3)); if (!pool.length) pool = list.filter((c) => allTwo || c.tier < 3); break; }
    case 'path': pool = list.map((c) => ({ ...c, v: c.v * (c.t.tiers[c.p] > 0 ? 1.6 : 1) })); break;
    case 'gated': pool = list.filter((c) => !gate(c)); break;
    case 'random': pool = [list[Math.floor(st.rand() * list.length)]]; break;
  }
  if (!pool.length) return { act: null, fb, cheapest };
  const best = pool.reduce((a, b) => (b.v > a.v ? b : a));
  return { act: { key: `up:${best.t.uid}:${best.p}`, pri, cost: best.cost, run: () => g.upgrade(best.t.uid, best.p) }, fb, cheapest };
}

/** Spend money the way the policy would right now. Returns the cash spent. */
export function spend(g: Game, P: Policy, st: RunState, mid: boolean): number {
  const start = g.spentTotal, tried = new Set<string>();
  const towerPri = P.build === 'coverage' ? 60 : P.build === 'counter' ? 50 : 20, upPri = P.build === 'upgrade' ? 60 : P.build === 'counter' ? 50 : 30;
  const cap = Math.max(3, Math.min(20, 3 + Math.floor(g.round / 3) + (P.build === 'coverage' ? 3 : P.build === 'upgrade' ? -2 : 0) + (st.leakLast > 0 ? 3 : 0)));
  let pick: string | null = null;
  for (let iter = 0; iter < 60; iter++) {
    const acts: Act[] = []; let cheapest = Infinity;
    if (st.counterOn && g.towers.length < 24) {
      const seen = new Set<string>();
      for (const m of st.mix) {
        if (seen.has(m.def.id + m.def.camo) || covered(g, m.def)) continue; seen.add(m.def.id + m.def.camo);
        const opts = counterTowers(m.def, 5).filter((d) => st.roster.has(d.id) && vsBalloon(computeStats(d, [0, 0, 0]), m.def) > 0).sort((a, b) => g.towerCost(a) - g.towerCost(b));
        if (opts.length) acts.push({ key: 'ctr:' + opts[0].id, pri: 100, cost: g.towerCost(opts[0]), run: () => placeTower(g, opts[0].id, P, st) });
      }
    }
    if (g.towers.length < cap) {
      pick ??= pickGeneralist(g, st);
      if (pick) { const id = pick; acts.push({ key: 'tw:' + id, pri: g.towers.length < 2 ? 90 : towerPri, cost: g.towerCost(TOWERS[id]), run: () => { const ok = placeTower(g, id, P, st); if (ok) pick = null; return ok; } }); }
    }
    const u = upgradeAct(g, P, st, upPri); if (u.act) acts.push(u.act); if (u.fb && u.fb.key.slice(3) !== u.act?.key.slice(3)) acts.push(u.fb); cheapest = Math.min(cheapest, u.cheapest);
    const live = acts.filter((a) => !tried.has(a.key));
    for (const a of live) cheapest = Math.min(cheapest, a.cost);
    st.wantedMin = live.length ? Math.min(...live.map((a) => a.cost)) : 0; st.wantedAny = live.length > 0; st.minBuy = Math.min(cheapest, 5000);
    if (!live.length) break;
    live.sort((a, b) => b.pri - a.pri || a.cost - b.cost);
    const top = live[0]; let act: Act | undefined = top.cost <= g.cash ? top : undefined;
    if (!act) { if (P.save > 0 && !mid && st.leakLast === 0 && top.cost <= g.cash + P.save * st.income) break; act = live.find((a) => a.cost <= g.cash); }
    if (!act) break;
    const before = g.cash; tried.add(act.key);
    if (!act.run() || g.cash >= before) continue;
    tried.delete(act.key);
  }
  return g.spentTotal - start;
}

/** A human slip: a pointless purchase. */
export function blunder(g: Game, P: Policy, st: RunState) {
  const ids = [...st.roster].filter((id) => TOWERS[id] && g.towerCost(TOWERS[id]) <= g.cash && (TOWERS[id].base.range ?? 0) < 600);
  if (ids.length) placeTower(g, ids[Math.floor(st.rand() * ids.length)], { ...P, topK: 9999, wild: 1 }, st);
}
