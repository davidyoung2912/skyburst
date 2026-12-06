import type { TowerDef } from './types';

/**
 * Tower XP (docs/style-identity-plan.md §9). Each completed round creates an XP pool, split between tower types by
 * how much money is invested in them. XP permanently unlocks that tower's upgrades; cash still pays for them in a run.
 */
/** Skyburst win round -> the BTD6 win round it is scaled to (Easy 40, Medium 60, Hard 80, Impoppable 100). */
const EQUIV: Record<string, number> = { easy: 40, medium: 60, hard: 80, expert: 100 };
const WIN: Record<string, number> = { easy: 30, medium: 40, hard: 50, expert: 60 };
const TIER_MUL = [1, 1.1, 1.2, 1.3];

export function roundXpPool(round: number, total: number, diffId: string, mapTier: number): number {
  const factor = (EQUIV[diffId] ?? 60) / (WIN[diffId] ?? 40);
  const n = Math.round(round * factor);
  const base = n <= 20 ? 20 * n + 20 : n <= 50 ? 40 * n - 380 : 90 * n - 2880;
  const free = round > total ? (n <= (EQUIV[diffId] ?? 60) + 40 ? 0.3 : 0.1) : 1;   // Freeplay pays less
  // each Skyburst round stands for `factor` BTD6 rounds, so a full win pays about what the BTD6 run does
  return base * factor * (TIER_MUL[mapTier] ?? 1) * free;
}

/** Economy towers pop nothing: they still earn XP, but never take any from the towers that do the popping. */
export const ECON_TOWERS = new Set(['mine', 'vault', 'orchard']);

/** Cumulative-free requirement for each upgrade by its index in a path (0..3 = tiers 1-4, 4 = Legend). */
const BASE_REQ = [0, 800, 4000, 16000, 60000];
const costFactor = (cost: number) => (cost <= 350 ? 0.6 : cost <= 700 ? 1 : cost <= 1000 ? 1.6 : 2.5);
export const upgradeXpReq = (def: TowerDef, k: number): number => Math.round((BASE_REQ[Math.min(4, k)] * costFactor(def.cost)) / 10) * 10;
export const xpFor = (xp: Record<string, number> | null | undefined, id: string) => xp?.[id] ?? 0;
