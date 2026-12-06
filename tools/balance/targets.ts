// Win-rate targets from docs/balance-test-plan.md §2.1 and §2.2. Edit here to change what "balanced" means.
export type Diff = 'easy' | 'medium' | 'hard' | 'expert';
export type Skill = 'novice' | 'competent' | 'expert';
export const DIFFS: Diff[] = ['easy', 'medium', 'hard', 'expert'];

/** [low, high] acceptable win-rate band for each skill tier at each difficulty. */
export const BANDS: Record<Skill, Record<Diff, [number, number]>> = {
  competent: { easy: [0.85, 0.97], medium: [0.62, 0.82], hard: [0.35, 0.55], expert: [0.10, 0.28] },
  novice: { easy: [0.60, 1], medium: [0.25, 0.50], hard: [0, 0.20], expert: [0, 0.03] },
  expert: { easy: [0.98, 1], medium: [0.90, 1], hard: [0.75, 1], expert: [0.50, 1] },
};
/** The single-number goal used for display only. */
export const GOAL: Record<Diff, number> = { easy: 0.92, medium: 0.72, hard: 0.45, expert: 0.18 };

export function wilson(w: number, n: number, z = 1.96): [number, number] {
  if (n === 0) return [0, 1];
  const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [Math.max(0, (c - m) / d), Math.min(1, (c + m) / d)];
}
