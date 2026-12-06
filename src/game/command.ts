/**
 * Command Rank: the slow, global progression clock. Every finished run earns Command XP; ranks unlock extra starting
 * towers on campaign maps (roster breadth, never raw power). Cumulative XP for rank r is 300 x r^1.8, so early
 * ranks come in a run or two and later ones take weeks. Every number is a starting value.
 */
export const MAX_RANK = 30;
export const rankNeed = (r: number) => Math.round(300 * Math.pow(r, 1.8));
export function rankOf(xp: number): number { let r = 0; while (r < MAX_RANK && xp >= rankNeed(r + 1)) r++; return r; }
/** Progress through the current rank, 0..1, and the XP still needed for the next (null at max). */
export function rankProgress(xp: number): { rank: number; frac: number; toNext: number | null } {
  const rank = rankOf(xp);
  if (rank >= MAX_RANK) return { rank, frac: 1, toNext: null };
  const lo = rank === 0 ? 0 : rankNeed(rank), hi = rankNeed(rank + 1);
  return { rank, frac: (xp - lo) / (hi - lo), toNext: Math.ceil(hi - xp) };
}
/** Extra towers a campaign map starts with: one per two ranks. */
export const rosterSlots = (rank: number) => Math.floor(rank / 2);
const DIFF_MUL: Record<string, number> = { easy: 1, medium: 1.25, normal: 1.25, hard: 1.5, expert: 2 };
/** XP for one finished run. bonus is the curse bonus (0..1). Practice runs earn nothing. */
export function runXp(win: boolean, round: number, diff: string, bonus = 0): number {
  return Math.round(((win ? 400 : 0) + round * 12) * (DIFF_MUL[diff] ?? 1) * (1 + bonus));
}
