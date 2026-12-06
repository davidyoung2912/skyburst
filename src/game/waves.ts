import { BALLOONS, TR_BACK, TR_FORM, TR_HOP, TR_SHY, TR_SPRINT } from './balloons';
import { mapFeatures, rng } from './maps';
import type { Mods } from './challenges';
import { WaveGroup } from './types';

// Progress (0..1) at which each balloon type joins the pool.
export const UNLOCK: [string, number][] = [
  ['red', 0], ['blue', 0.04], ['green', 0.1], ['yellow', 0.15], ['speedster', 0.18], ['pink', 0.21],
  ['black', 0.25], ['white', 0.27], ['purple', 0.31], ['lead', 0.33], ['glass', 0.35], ['ghost', 0.37],
  ['zebra', 0.4], ['regen', 0.42], ['splitter', 0.45], ['rainbow', 0.47], ['healer', 0.5], ['ceramic', 0.52],
  ['shield', 0.56], ['armored', 0.62],
];
/** Cunning balloon types join through a separate pass so the original rounds keep their exact order. */
export const CUNNING_UNLOCK: [string, number][] = [
  ['decoy', 0.26], ['jelly', 0.3], ['magnet', 0.34], ['bomber', 0.37], ['echo', 0.4], ['thief', 0.44], ['mirror', 0.5],
  ['magpair', 0.54], ['mimic', 0.57], ['slipstream', 0.6], ['sapper', 0.63], ['burrower', 0.66], ['parasite', 0.7], ['mirage', 0.74],
  ['fuse', 0.46], ['powder', 0.55], ['crystal', 0.6], ['domino', 0.68],
  ['glacier', 0.48], ['ember', 0.5], ['pilferer', 0.52], ['spark', 0.53], ['bulwark', 0.58], ['wraith', 0.64],
  ['sk_ranged', 0.58], ['sk_siege', 0.62], ['sk_arcane', 0.64], ['sk_tech', 0.67], ['sk_trap', 0.71], ['sk_support', 0.76],
];
/**
 * Round on which each regular / cunning balloon type first appears.
 * Pacing blends the map's length with a 30-round baseline (long Hard / Expert maps introduce types a little
 * sooner in real rounds than a straight percentage would, so rounds 5-15 are never one colour for ages),
 * and at most two new types arrive in any one round so each newcomer gets noticed.
 */
/** Wave pacing: below 1 every threat (new types, blimps, budget) arrives later in the run, above 1 sooner. Set around schedule generation with withPace. */
let PACE = 1;
export function withPace<T>(p: number, f: () => T): T { const o = PACE; PACE = p; try { return f(); } finally { PACE = o; } }
const unlockCache = new Map<string, Map<string, number>>();
export function unlockRounds(total: number): Map<string, number> {
  const key = total + ':' + PACE;
  const hit = unlockCache.get(key);
  if (hit) return hit;
  const tu = (30 + (total - 30) * 0.7) / PACE;
  const out = new Map<string, number>();
  for (const list of [UNLOCK, CUNNING_UNLOCK]) {
    const per: Record<number, number> = {};
    for (const [id, at] of list) {
      let r = Math.max(1, Math.ceil(at * (list === CUNNING_UNLOCK ? 1.1 : 1) * tu - 1e-6));
      while ((per[r] ?? 0) >= 2) r++;
      per[r] = (per[r] ?? 0) + 1;
      out.set(id, r);
    }
  }
  unlockCache.set(key, out);
  return out;
}
const openTypes = (list: [string, number][], round: number, total: number) => { const u = unlockRounds(total); return list.filter(([id]) => (u.get(id) ?? 1e9) <= round).map(([id]) => id); };
const MINI_BOSSES = ['queen', 'storm', 'warden', 'hoarder'];
const BOSSES: [string, number][] = [['blimp', 0.5], ['titan', 0.68], ['dreadnought', 0.8], ['phantom', 0.86], ['behemoth', 1]];

export function waveBudget(round: number, total: number, mapIdx: number): number {
  const p = Math.min(1.05, (round / total) * PACE);
  // RBE budget: gentle start, steep late game
  const base = 16 + 40 * p + 400 * p * p + 4000 * Math.pow(p, 4) + 55000 * Math.pow(p, 8);
  return base * (1 + mapIdx * 0.006);
}

/** Deterministic: the same map, difficulty and wave set always produce the same rounds. */
export function genWave(round: number, total: number, mapIdx: number, lanes: number, waveSet = 0): WaveGroup[] {
  const R = rng(mapIdx * 1000 + round * 31 + total + waveSet * 7919777);
  const p = (round / total) * PACE;
  const budget = waveBudget(round, total, mapIdx);
  const pool = openTypes(UNLOCK, round, total);
  const groups: WaveGroup[] = [];
  let spent = 0;
  let delay = 0;
  const lane = () => (lanes > 1 ? Math.floor(R() * lanes) : 0);

  // boss groups
  for (const [id, at] of BOSSES) {
    if (p + 0.001 >= at || (id === 'behemoth' && round === total)) {
      const isFirst = round === Math.max(1, Math.ceil((at * total) / PACE - 1e-6));
      const isFinal = round === total;
      const rbe = BALLOONS[id].rbe;
      let n = 0;
      if (id === 'behemoth') n = isFinal ? 1 : 0;
      else if (isFirst) n = 1;
      else if (p - at > 0.03) n = Math.min(Math.floor((budget * 0.55) / rbe), id === 'blimp' ? 14 : 6);
      if (isFinal && id !== 'behemoth') n = Math.min(n, 3);
      if (n > 0) {
        groups.push({ type: id, count: n, spacing: id === 'phantom' ? 0.6 : 1.6, delay: delay + (isFinal ? 4 : 0), fortified: p > 0.85 && R() < 0.5, lane: lane() });
        spent += rbe * n;
        delay += 1.5;
      }
    }
  }

  // regular groups
  const nGroups = 2 + Math.floor(R() * 2) + (p > 0.4 ? 1 : 0);
  for (let g = 0; g < nGroups && spent < budget; g++) {
    // prefer recently-unlocked types
    const k = Math.max(0, pool.length - 1 - Math.floor(Math.pow(R(), 1.8) * pool.length));
    const type = pool[k];
    const d = BALLOONS[type];
    const share = (budget - spent) / (nGroups - g);
    let count = Math.max(1, Math.round(share / d.rbe));
    count = Math.min(count, Math.round(10 + round * 1.4), 120);
    const camo = p > 0.36 && !d.blimp && R() < 0.12 + p * 0.25;
    const regen = p > 0.42 && !d.blimp && R() < 0.1 + p * 0.2;
    const fortified = p > 0.6 && (type === 'ceramic' || type === 'lead' || type === 'armored') && R() < 0.4;
    const spacing = Math.max(0.12, Math.min(1.1, 14 / (count + 8) * (0.4 + R() * 0.5)));
    groups.push({ type, count, spacing, delay, camo, regen, fortified, lane: lane() });
    spent += d.rbe * count * (fortified ? 2 : 1);
    delay += count * spacing * (0.3 + R() * 0.6);
  }
  addCunning(groups, round, total, mapIdx, lanes, waveSet, budget);
  return groups;
}

/**
 * Second pass with its own random stream: sprinkles behaviours (sprint, hop, backtrack, formation, shy)
 * over regular groups, adds one cunning-balloon group, and the occasional rare Gilded balloon.
 */
function addCunning(groups: WaveGroup[], round: number, total: number, mapIdx: number, lanes: number, waveSet: number, budget: number) {
  const R = rng(mapIdx * 7919 + round * 104729 + total * 13 + waveSet * 2654435 + 99);
  const p = round / total;
  const feats = mapFeatures(mapIdx);
  const forks = feats.includes('fork') || feats.includes('switch') || feats.includes('shortcut');
  const lane = () => (lanes > 1 ? Math.floor(R() * lanes) : 0);
  // traits on existing groups
  for (const g of groups) {
    const d = BALLOONS[g.type];
    if (d.blimp || g.count < 3) continue;
    let tr = 0, n = 0;
    const roll = (chance: number, bit: number) => { if (n < 2 && R() < chance) { tr |= bit; n++; } };
    if (p > 0.18) roll(0.08 + 0.16 * p, TR_SPRINT);
    if (forks && p > 0.24) roll(0.2, TR_HOP);
    if (p > 0.3 && d.hp >= 1) roll(0.1 + 0.1 * p, TR_BACK);
    if (p > 0.34 && g.count >= 6) roll(0.14 + 0.08 * p, TR_FORM);
    if (p > 0.4) roll(0.12 + 0.06 * p, TR_SHY);
    if (tr) g.traits = tr;
  }
  // one cunning type per round (most rounds once they are unlocked)
  const open = openTypes(CUNNING_UNLOCK, round, total);
  if (open.length && R() < 0.62) {
    const k = Math.max(0, open.length - 1 - Math.floor(Math.pow(R(), 1.6) * open.length));
    const type = open[k];
    const d = BALLOONS[type];
    let count = Math.round((budget * (0.12 + R() * 0.12)) / d.rbe);
    const cap = type === 'thief' || type === 'mirror' || type === 'magnet' ? 16 : type === 'magpair' || type === 'sapper' || type === 'mirage' ? 10 : type.startsWith('sk_') ? 8 : type === 'mimic' || type === 'burrower' ? 14 : 30;
    count = Math.max(3, Math.min(count, cap));
    const spacing = Math.max(0.2, Math.min(0.9, 10 / (count + 6) * (0.6 + R() * 0.6)));
    const lastEnd = groups.reduce((m, g) => Math.max(m, g.delay + g.count * g.spacing * 0.4), 0);
    groups.push({ type, count, spacing, delay: R() * Math.max(2, lastEnd), lane: lane(), fortified: false });
  }
  // rare Gilded balloons
  if (p > 0.28 && R() < 0.22) {
    const count = 1 + (p > 0.7 ? 1 : 0) + (R() < 0.25 ? 1 : 0);
    groups.push({ type: 'gilded', count, spacing: 1.1, delay: 3 + R() * 10, lane: lane() });
  }
}

/** Mini-boss that arrives on every 10th round (never the final round, which belongs to the Behemoth). */
export function miniBoss(round: number, total: number, mapIdx: number, lanes: number, waveSet: number): WaveGroup | null {
  if (round % 10 !== 0 || round >= total || round / total < 0.34) return null;   // no mini-boss before the early game is over
  const idx = (round / 10 - 1 + mapIdx + waveSet) % MINI_BOSSES.length;
  const R = rng(mapIdx * 31 + round * 17 + waveSet * 5 + 7);
  const count = round / total > 0.7 && total >= 50 ? 2 : 1;
  return { type: MINI_BOSSES[idx], count, spacing: 5, delay: 2 + R() * 3, lane: lanes > 1 ? Math.floor(R() * lanes) : 0 };
}

export function roundIntro(round: number, total: number): string | null {
  const p = round / total;
  const u = unlockRounds(total);
  for (const [id] of UNLOCK) if (u.get(id) === round) return BALLOONS[id].name;
  for (const [id, at] of BOSSES) if (Math.max(1, Math.ceil((at * total) / PACE - 1e-6)) === round && round > 1) return BALLOONS[id].name;
  if (p * PACE > 0.36 && (p - 1 / total) * PACE <= 0.36) return 'Camo';
  return null;
}

export interface RoundPlan { groups: WaveGroup[]; rbe: number; newTypes: string[]; }

const groupRbe = (g: WaveGroup) => BALLOONS[g.type].rbe * g.count * (g.fortified ? 2 : 1);

/**
 * Pre-generates every round for one map + difficulty + wave set.
 * Deterministic (same inputs → identical rounds), and each round is guaranteed
 * to be at least ~4% stronger than the one before, so difficulty only ramps up.
 */
export function genSchedule(total: number, mapIdx: number, lanes: number, waveSet: number): RoundPlan[] {
  const plans: RoundPlan[] = [];
  const seen = new Set<string>();
  let prev = 0;
  for (let r = 1; r <= total; r++) {
    const groups = genWave(r, total, mapIdx, lanes, waveSet);
    let rbe = groups.reduce((s, g) => s + groupRbe(g), 0);
    const floor = prev * 1.04;
    if (rbe < floor) {
      // top up with the newest regular balloon type available this round
      const p = r / total;
      const pool = openTypes(UNLOCK, r, total);
      const type = pool[pool.length - 1];
      const count = Math.ceil((floor - rbe) / BALLOONS[type].rbe);
      const lastDelay = groups.reduce((m, g) => Math.max(m, g.delay + g.count * g.spacing), 0);
      groups.push({ type, count, spacing: Math.max(0.15, Math.min(0.6, 10 / (count + 6))), delay: lastDelay + 0.5, lane: (r * 7) % Math.max(1, lanes) });
      rbe += BALLOONS[type].rbe * count;
    }
    if (lanes > 1 && r >= 3) {
      // multi-entrance maps: every entrance sees traffic every round, so no exit can be left uncovered
      for (let l = 0; l < lanes; l++) {
        if (groups.some((g) => (g.lane ?? 0) === l)) continue;
        const big = groups.filter((g) => g.count >= 2 && !BALLOONS[g.type].blimp).sort((x, y) => y.count - x.count)[0];
        if (!big) break;
        const half = Math.floor(big.count / 2);
        big.count -= half;
        groups.push({ ...big, count: half, lane: l, delay: big.delay + 0.7 });
      }
    }
    prev = rbe;                                   // the ramp ignores mini-bosses so the next round isn't inflated by them
    const mb = miniBoss(r, total, mapIdx, lanes, waveSet);
    if (mb) { groups.push(mb); rbe += BALLOONS[mb.type].rbe * mb.count; }
    const newTypes = [...new Set(groups.map((g) => g.type))].filter((t) => !seen.has(t));
    newTypes.forEach((t) => seen.add(t));
    plans.push({ groups, rbe, newTypes });
  }
  return plans;
}

const CUNNING_POOL = ['decoy', 'jelly', 'magnet', 'bomber', 'echo', 'thief', 'mirror', 'magpair', 'mimic', 'slipstream', 'sapper', 'burrower', 'parasite', 'mirage', 'fuse', 'powder', 'crystal', 'domino', 'ember', 'spark', 'glacier', 'bulwark', 'wraith', 'pilferer', 'sk_ranged', 'sk_siege', 'sk_arcane', 'sk_tech', 'sk_trap', 'sk_support'];

/** Rewrites a finished schedule for challenge modes (cunning-only, storms, gilded, boss rush). */
export function applyScheduleMods(plans: RoundPlan[], mods: Mods, mapIdx: number, lanes: number): RoundPlan[] {
  const total = plans.length;
  const R = rng(mapIdx * 977 + (mods.seed ?? 5) + total);
  const lane = () => (lanes > 1 ? Math.floor(R() * lanes) : 0);
  if (mods.boss) {
    const out: RoundPlan[] = [];
    for (let r = 1; r <= total; r++) {
      const groups: WaveGroup[] = [];
      const p = r / total;
      if (r === total) {
        groups.push({ type: 'behemoth', count: 1, spacing: 5, delay: 2, lane: lane() });
        groups.push({ type: 'warden', count: 1, spacing: 5, delay: 6, lane: lane() });
      } else {
        const n = r > 10 ? 3 : r > 5 ? 2 : 1;
        for (let i = 0; i < n; i++) groups.push({ type: MINI_BOSSES[(r + i) % MINI_BOSSES.length], count: 1, spacing: 5, delay: 2 + i * 6, lane: lane() });
        const esc = r % 5 === 0 ? 'bomber' : r % 3 === 0 ? 'thief' : 'ceramic';
        groups.push({ type: esc, count: 8 + r * 2, spacing: 0.4, delay: 1, lane: lane(), traits: p > 0.4 ? TR_SPRINT : 0 });
      }
      out.push({ groups, rbe: groups.reduce((a, g) => a + BALLOONS[g.type].rbe * g.count, 0), newTypes: [] });
    }
    return out;
  }
  const seen = new Set<string>();
  return plans.map((pl, ri) => {
    const r = ri + 1, p = r / total;
    let groups = pl.groups.map((g) => ({ ...g }));
    if (mods.cunning || mods.pool) {
      groups = groups.map((g, gi) => {
        const d = BALLOONS[g.type];
        if (d.blimp) return g;
        const pool = mods.pool ?? (p > 0.5 ? CUNNING_POOL : CUNNING_POOL.slice(0, 7));
        const type = pool[(gi + r + Math.floor(R() * 3)) % pool.length];
        const nd = BALLOONS[type];
        const count = Math.max(3, Math.min(34, Math.ceil((g.count * d.rbe) / nd.rbe)));
        const tr = p > 0.3 && R() < 0.5 ? [TR_SPRINT, TR_FORM, TR_BACK, TR_HOP][Math.floor(R() * 4)] : 0;
        return { ...g, type, count, traits: tr || g.traits, camo: false, regen: false };
      });
    }
    if (mods.inject?.length && r >= (mods.injectFrom ?? 2)) {
      const base = groups.reduce((a, g) => a + BALLOONS[g.type].rbe * g.count, 0);
      mods.inject.forEach((type, gi) => {
        if ((r + gi) % 2) return;
        const nd = BALLOONS[type];
        const cap = type.startsWith('sk_') ? 6 : type === 'sapper' || type === 'mirage' || type === 'magpair' ? 8 : 20;
        const count = Math.max(2, Math.min(cap, Math.round((base * 0.16) / nd.rbe)));
        groups.push({ type, count, spacing: 1.1 + R() * 0.8, delay: 2 + R() * 8, lane: lane() });
      });
    }
    if (mods.heist) {
      groups.push({ type: 'thief', count: Math.min(8, 2 + Math.floor(p * 6)), spacing: 1.6, delay: 3 + R() * 6, lane: lane() });
      if (r % 5 === 0 && r >= 15 && r < total) groups.push({ type: 'hoarder', count: 1, spacing: 5, delay: 4, lane: lane() });
    }
    if (mods.storm && r >= 2) groups.push({ type: 'storm', count: 1, spacing: 5, delay: 2, lane: lane() });
    if (mods.gilded) groups.push({ type: 'gilded', count: Math.min(5, 1 + Math.floor(p * 4)), spacing: 1.2, delay: 3 + R() * 8, lane: lane() });
    const rbe = groups.reduce((a, g) => a + BALLOONS[g.type].rbe * g.count, 0);
    const newTypes = [...new Set(groups.map((g) => g.type))].filter((t) => !seen.has(t));
    newTypes.forEach((t) => seen.add(t));
    return { groups, rbe, newTypes };
  });
}
