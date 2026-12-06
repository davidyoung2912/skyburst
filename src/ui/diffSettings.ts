import type { Save } from './store';

/** Player-set difficulty tweaks for map runs. Applied when a map is started, never to Challenges, Daily or Practice. */
export interface DifSettings { lives: number; cash: number; hp: number; speed: number; cost: number; sell: number; leak: number; start: number; rounds: number; boss: number; camo: number; raidHp: number; heroXp: number; pace: number }
export const DIF_DEFAULT: DifSettings = { lives: 1, cash: 1, hp: 1, speed: 1, cost: 1, sell: 0.7, leak: 1, start: 1, rounds: 1, boss: 1, camo: 1, raidHp: 1, heroXp: 1, pace: 1 };
export const getDif = (s: Save): DifSettings => ({ ...DIF_DEFAULT, ...(s.dif ?? {}) });

export interface DifOpt { v: number; label: string }
export const DIF_ROWS: { key: keyof DifSettings; label: string; tip: string; opts: DifOpt[] }[] = [
  { key: 'lives', label: 'Starting lives', tip: 'How many balloons can get through', opts: [{ v: 0.5, label: 'Half' }, { v: 0.75, label: '75%' }, { v: 1, label: 'Normal' }, { v: 1.5, label: '150%' }, { v: 2, label: 'Double' }] },
  { key: 'cash', label: 'Cash', tip: 'Starting cash, pop rewards and round bonuses', opts: [{ v: 0.75, label: '75%' }, { v: 1, label: 'Normal' }, { v: 1.25, label: '125%' }, { v: 1.5, label: '150%' }] },
  { key: 'cost', label: 'Tower prices', tip: 'Cost of towers and upgrades', opts: [{ v: 0.8, label: '-20%' }, { v: 0.9, label: '-10%' }, { v: 1, label: 'Normal' }, { v: 1.15, label: '+15%' }, { v: 1.3, label: '+30%' }] },
  { key: 'sell', label: 'Sell refund', tip: 'How much of a tower’s cost you get back when you sell it', opts: [{ v: 0.5, label: '50%' }, { v: 0.7, label: '70%' }, { v: 0.85, label: '85%' }, { v: 1, label: '100%' }] },
  { key: 'hp', label: 'Balloon toughness', tip: 'How many hits each balloon takes', opts: [{ v: 0.8, label: '-20%' }, { v: 1, label: 'Normal' }, { v: 1.2, label: '+20%' }, { v: 1.5, label: '+50%' }] },
  { key: 'speed', label: 'Balloon speed', tip: 'How fast balloons travel', opts: [{ v: 0.85, label: '-15%' }, { v: 1, label: 'Normal' }, { v: 1.15, label: '+15%' }, { v: 1.3, label: '+30%' }] },
  { key: 'pace', label: 'Wave pacing', tip: 'When tougher balloons and blimps first arrive. Gentle holds them back, Fast brings them sooner', opts: [{ v: 0.82, label: 'Very gentle' }, { v: 0.91, label: 'Gentle' }, { v: 1, label: 'Normal' }, { v: 1.08, label: 'Fast' }] },
  { key: 'start', label: 'Starting cash', tip: 'Only the cash you begin with, not later rewards', opts: [{ v: 0.6, label: '60%' }, { v: 0.8, label: '80%' }, { v: 1, label: 'Normal' }, { v: 1.25, label: '125%' }, { v: 1.5, label: '150%' }, { v: 2, label: 'Double' }] },
  { key: 'rounds', label: 'Run length', tip: 'Scales the number of rounds in the run', opts: [{ v: 0.5, label: 'Half' }, { v: 0.75, label: '75%' }, { v: 1, label: 'Normal' }, { v: 1.25, label: '125%' }, { v: 1.5, label: '150%' }] },
  { key: 'boss', label: 'Boss strength', tip: 'Health of boss balloons only', opts: [{ v: 0.6, label: '-40%' }, { v: 0.8, label: '-20%' }, { v: 1, label: 'Normal' }, { v: 1.3, label: '+30%' }, { v: 1.6, label: '+60%' }] },
  { key: 'camo', label: 'Camo and regrow', tip: 'How often balloons are camo or regrow layers', opts: [{ v: 0.5, label: 'Rare' }, { v: 1, label: 'Normal' }, { v: 1.5, label: 'Common' }] },
  { key: 'raidHp', label: 'Raider toughness', tip: 'Taps needed to pop a raider', opts: [{ v: 0.5, label: 'Soft' }, { v: 1, label: 'Normal' }, { v: 1.5, label: 'Tough' }, { v: 2, label: 'Double' }] },
  { key: 'heroXp', label: 'Hero level-up speed', tip: 'How fast heroes gain levels', opts: [{ v: 0.6, label: 'Slow' }, { v: 1, label: 'Normal' }, { v: 1.6, label: 'Fast' }, { v: 2.5, label: 'Very fast' }] },
  { key: 'leak', label: 'Leak damage', tip: 'How many lives a leaking balloon costs', opts: [{ v: 0.5, label: 'Half' }, { v: 0.75, label: '75%' }, { v: 1, label: 'Normal' }, { v: 1.5, label: '150%' }] },
];
export const DIF_PRESETS: { id: string; label: string; tip: string; v: DifSettings }[] = [
  { id: 'relaxed', label: 'Relaxed', tip: 'More lives and cash, softer balloons', v: { lives: 1.5, cash: 1.25, hp: 0.8, speed: 0.85, cost: 0.9, sell: 0.85, leak: 0.75, start: 1.25, rounds: 1, boss: 0.8, camo: 0.5, raidHp: 0.5, heroXp: 1.6, pace: 0.91 } },
  { id: 'standard', label: 'Standard', tip: 'The game as designed', v: DIF_DEFAULT },
  { id: 'tough', label: 'Tough', tip: 'Fewer lives, tougher and faster balloons', v: { lives: 0.75, cash: 0.9, hp: 1.2, speed: 1.15, cost: 1.15, sell: 0.6, leak: 1.25, start: 0.8, rounds: 1, boss: 1.3, camo: 1.5, raidHp: 1.5, heroXp: 1, pace: 1.04 } },
  { id: 'brutal', label: 'Brutal', tip: 'For people who find the game too easy', v: { lives: 0.5, cash: 0.8, hp: 1.5, speed: 1.3, cost: 1.3, sell: 0.5, leak: 1.5, start: 0.6, rounds: 1, boss: 1.6, camo: 1.5, raidHp: 2, heroXp: 1, pace: 1.08 } },
];
/** Score scaling so easier settings cannot beat a standard best and harder ones are rewarded. */
export function difFactor(d: DifSettings): number {
  const f = Math.pow(1 / d.lives, 0.3) * Math.pow(1 / d.cash, 0.4) * Math.pow(d.hp, 0.4) * Math.pow(d.speed, 0.4) * Math.pow(d.cost, 0.3) * Math.pow(0.7 / d.sell, 0.2) * Math.pow(d.leak, 0.2) * Math.pow(1 / d.start, 0.15) * Math.pow(d.boss, 0.15) * Math.pow(d.camo, 0.1) * Math.pow(d.raidHp, 0.05) * Math.pow(1 / d.heroXp, 0.04) * Math.pow(d.pace, 1.4);
  return Math.round(Math.max(0.4, Math.min(2, f)) * 100) / 100;
}
export const isDefaultDif = (d: DifSettings) => (Object.keys(DIF_DEFAULT) as (keyof DifSettings)[]).every((k) => Math.abs(d[k] - DIF_DEFAULT[k]) < 1e-6);

export function mergeDif<M extends { livesMul?: number; cashMul?: number; hpMul?: number; speedMul?: number; costMul?: number; popMul?: number; startMul?: number; roundsMul?: number; paceMul?: number }>(m: M, d: DifSettings): M {
  return { ...m, livesMul: (m.livesMul ?? 1) * d.lives, cashMul: (m.cashMul ?? 1) * d.cash, hpMul: (m.hpMul ?? 1) * d.hp, speedMul: (m.speedMul ?? 1) * d.speed, costMul: (m.costMul ?? 1) * d.cost, startMul: (m.startMul ?? 1) * d.start, paceMul: (m.paceMul ?? 1) * d.pace, roundsMul: (m.roundsMul ?? 1) * d.rounds, popMul: (m.popMul ?? 1) * d.cash };
}
