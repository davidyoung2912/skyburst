import type { Difficulty } from './types';
import type { Mods } from './challenges';

/**
 * Named modes: a mode is just a rule overlay (Mods) on top of a map and difficulty, so adding one is one row here.
 * Medal modes award one medal per map won; the rest are for play and personal records only.
 * Every number is a starting value.
 */
export interface ModeDef { id: string; name: string; blurb: string; diff: Difficulty['id']; mods: Mods; medal: boolean; }

export const MODES: ModeDef[] = [
  { id: 'deflation', name: 'Deflation', blurb: 'A big starting stash and no income at all: pops, round bonuses, mines and crates pay nothing. Every dollar is permanent, so spend it where it counts.', diff: 'medium', mods: { noIncome: true, startCash: 9000, rounds: 25, lives: 150 }, medal: true },
  { id: 'pure', name: 'Pure Run', blurb: 'No Workshop perks, no Mastery bonuses and no selling. Whatever you build stays built.', diff: 'medium', mods: { pure: true, noSell: true, rounds: 30 }, medal: true },
  { id: 'heavy', name: 'Heavy Blimps', blurb: 'Blimps and ceramics carry double health. Single heavy hitters and slow-and-steady plans both feel it.', diff: 'medium', mods: { hpMul: 2 }, medal: true },
  { id: 'half', name: 'Half Cash', blurb: 'Half the starting cash, half the round bonus and half the pop pay.', diff: 'medium', mods: { cashMul: 0.5, popMul: 0.5 }, medal: false },
  { id: 'primary', name: 'Ranged Only', blurb: 'Only Ranged towers may be built.', diff: 'medium', mods: { cats: ['ranged'] }, medal: false },
  { id: 'leastcash', name: 'Least Cash', blurb: 'You may spend at most $12,000 on towers and upgrades in total. Selling does not give any of it back to the limit.', diff: 'medium', mods: { spendCap: 12000, rounds: 30 }, medal: false },
  { id: 'leasttiers', name: 'Least Tiers', blurb: 'You may buy at most 16 upgrade tiers in total. Choose them carefully.', diff: 'medium', mods: { tierCap: 16, rounds: 30 }, medal: false },
];
export const MODE_BY_ID: Record<string, ModeDef> = Object.fromEntries(MODES.map((m) => [m.id, m]));
/** Medal modes are capped at three so the map-by-mode grid stays small. */
export const MEDAL_MODE_LIMIT = 3;
