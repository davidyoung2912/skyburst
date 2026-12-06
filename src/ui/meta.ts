import { CUSTOM_BASE } from '../game/types';
import { TOWER_LIST, computeStats } from '../game/towers';
import { counterTowers, vsBalloon } from '../game/intel';
import type { BalloonDef, TowerDef } from '../game/types';
import type { Game } from '../game/engine';
import type { Save } from './store';

/** ───── Roster pacing: start with 12 towers, unlock 2 more per map cleared ───── */
export const STARTERS = ['needle', 'cannon', 'frost', 'tack', 'glue', 'spikes', 'mine', 'drum', 'mortar', 'coil', 'beacon', 'longshot'];
/** New support units that unlock earlier than their place in the list (id, position in the locked order). */
const EARLY: [string, number][] = [['forecaster', 4], ['decoy', 10], ['yard', 16]];
const REST = TOWER_LIST.map((t) => t.id).filter((id) => !STARTERS.includes(id) && !EARLY.some(([e]) => e === id));
for (const [id, at] of EARLY) if (TOWER_LIST.some((t) => t.id === id)) REST.splice(Math.min(at, REST.length), 0, id);
export const PER_CLEAR = 2;
export const ROSTER_SIZE = STARTERS.length + REST.length;
export const mapsCleared = (s: Save) => Object.entries(s.medals).filter(([k, v]) => +k < 50 && v.length > 0).length;
export const allTowersOn = (s: Save) => !!s.allTowers;
export function unlockedTowers(s: Save): Set<string> | null {
  if (s.allTowers) return null;
  const n = mapsCleared(s) * PER_CLEAR;
  return new Set([...STARTERS, ...REST.slice(0, n)]);
}
export const towersLeft = (s: Save) => Math.max(0, REST.length - mapsCleared(s) * PER_CLEAR);
/** Tower ids newly unlocked by clearing one more map. */
export const nextUnlocks = (clearedBefore: number) => REST.slice(clearedBefore * PER_CLEAR, clearedBefore * PER_CLEAR + PER_CLEAR);

/** When no tower you own can hurt a balloon at all, say which counter unlocks soonest, so a loss reads as pacing and not as a mistake. */
export function lockedCounterHint(unlocked: Set<string> | null, b: BalloonDef): string | null {
  if (!unlocked) return null;
  const hits = (t: TowerDef) => vsBalloon(computeStats(t, [0, 0, 0]), b) > 0;
  if (TOWER_LIST.some((t) => unlocked.has(t.id) && hits(t))) return null;
  const cleared = Math.max(0, Math.round((unlocked.size - STARTERS.length) / PER_CLEAR));
  let best: { name: string; ahead: number } | null = null;
  for (const t of counterTowers(b, 5)) {
    const i = REST.indexOf(t.id); if (i < 0) continue;
    const ahead = Math.floor(i / PER_CLEAR) + 1 - cleared;
    if (ahead >= 1 && (!best || ahead < best.ahead)) best = { name: t.name, ahead };
  }
  if (!best) return null;
  return `None of the towers you own can hurt it yet, but ${best.name} unlocks ${best.ahead === 1 ? 'after your next map' : `after ${best.ahead} more maps`}.`;
}

/** ───── Run score ───── */
export function runScore(g: Game, win: boolean): number {
  const diffBonus = { easy: 1, normal: 1.25, hard: 1.5, expert: 2 }[g.diff.id as string] ?? 1;
  const base = (win ? 2000 : 0) + g.round * 25 + g.lives * 20 + Math.min(g.cash, 5000) / 10 + g.pops / 20 + g.stats_early * 15;
  return Math.round(base * diffBonus * (g.userMul ?? 1));
}

/** ───── Workshop: small permanent perks bought with medals ───── */
export interface Perk { id: string; name: string; desc: string; cost: number }
export const PERKS: Perk[] = [
  { id: 'cash', name: 'Head Start', desc: 'Start every map with $100 extra.', cost: 3 },
  { id: 'early', name: 'Sharp Timing', desc: 'Calling a round early pays 25% more.', cost: 4 },
  { id: 'lives', name: 'Sturdy Base', desc: '10% more lives on every map.', cost: 4 },
  { id: 'xp', name: 'Veteran Training', desc: 'Heroes level up 25% faster.', cost: 5 },
  { id: 'ab', name: 'Quick Recharge', desc: 'Freeze, Supply Drop and abilities recharge 15% faster.', cost: 5 },
  { id: 'cheap', name: 'Bulk Orders', desc: 'Towers cost 3% less.', cost: 6 },
];
export const medalsEarned = (s: Save) => Object.entries(s.medals).reduce((a, [k, v]) => a + (+k < 50 ? v.length : 0), 0);
export const medalsSpent = (s: Save) => (s.shop ?? []).reduce((a, id) => a + (PERKS.find((p) => p.id === id)?.cost ?? 0), 0);
export const medalsFree = (s: Save) => medalsEarned(s) - medalsSpent(s);
export const hasPerk = (s: Save, id: string) => (s.shop ?? []).includes(id);
export function buyPerk(s: Save, id: string): Save {
  const p = PERKS.find((x) => x.id === id); if (!p || hasPerk(s, id) || medalsFree(s) < p.cost) return s;
  return { ...s, shop: [...(s.shop ?? []), id] };
}
export function applyPerks(g: Game, shop: string[]) {
  if (shop.includes('cash')) g.cash += 100;
  if (shop.includes('lives')) { const add = Math.round(g.lives * 0.1); g.lives += add; g.startLives += add; }
  if (shop.includes('cheap')) g.costMul *= 0.97;
  g.perks = { early: shop.includes('early') ? 1.25 : 1, xp: shop.includes('xp') ? 1.25 : 1, ab: shop.includes('ab') ? 1.15 : 1 };
}

/** ───── Territory and the sarcastic end-of-map report ───── */
export const TOTAL_MAPS = 50;
function pick<T>(a: T[], seed: number): T { return a[Math.abs(seed) % a.length]; }
export function endReport(g: Game, win: boolean, territory: number): string[] {
  const lost = g.lostLives, pops = g.pops, seed = g.round * 7 + pops;
  const out: string[] = [];
  out.push(`Territory saved: ${territory} of ${TOTAL_MAPS} maps.`);
  if (win) {
    out.push(lost === 0 ? pick(['Zero leaks. The balloons have asked for a transfer.', 'Flawless. The balloon union is filing a formal complaint.', 'Not one balloon got through. Management is suspicious.'], seed)
      : lost < 10 ? pick([`${lost} balloons slipped by. They are being called "visitors".`, `Only ${lost} lives lost. The sky is calling that a rounding error.`], seed)
      : pick([`You won with ${g.lives} lives left. A win is a win, and nobody checks the receipts.`, 'Victory by a whisker. The balloons want a rematch and a lawyer.'], seed));
  } else {
    out.push(pick([`The balloons broke through on round ${g.round}. The sky sends its regards.`, `Round ${g.round}: the balloons have unionised and it shows.`, 'The sky has been annexed. This is fine. It is a lot of sky.'], seed));
    out.push(pick(['Every great defender has a map like this one. Mostly for tripping over.', 'Fun fact: this is the part where the real learning happens.'], seed + 3));
  }
  if (g.heroPlaced) out.push('Your hero would like it noted that they did their best.');
  return out;
}
