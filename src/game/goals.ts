/** Per-round optional goals: passive bonuses (just aim for them) and active restrictions (take a handicap, earn more). */
export interface PassiveDef { id: string; name: string; desc: string; reward: (round: number) => number; text?: (round: number) => string; minRound?: number }
export const starNeed = (r: number) => 30 + r * 3;
export const saveNeed = (r: number) => 250 + r * 30;
export interface ActiveDef { id: string; name: string; desc: string; sev: number }

export const PASSIVES: PassiveDef[] = [
  { id: 'flawless', name: 'Flawless', desc: 'Lose no lives this round.', reward: (r) => 25 + r * 4 },
  { id: 'tight', name: 'Tight Ship', desc: 'Lose at most 3 lives.', reward: (r) => 15 + r * 2 },
  { id: 'hold', name: 'Hold the Line', desc: 'Stop every balloon before it passes 60% of the track.', reward: (r) => 20 + r * 3 },
  { id: 'invest', name: 'Reinvestor', desc: 'Spend at least $150 on upgrades during the round.', reward: (r) => 15 + r * 2 },
  { id: 'steady', name: 'Steady Hands', desc: 'Sell no towers during the round.', reward: (r) => 15 + r * 2 },
  { id: 'minimal', name: 'Minimalist', desc: 'Place no new towers during the round.', reward: (r) => 20 + r * 3 },
  { id: 'star', name: 'Star Player', desc: 'One tower pops many balloons.', text: (r) => `One tower pops at least ${starNeed(r)} balloons this round.`, reward: (r) => 20 + r * 3, minRound: 4 },
  { id: 'chain', name: 'Chain Reaction', desc: 'Reach a combo of 12.', reward: (r) => 20 + r * 3, minRound: 4 },
  { id: 'saver', name: 'Nest Egg', desc: 'Finish holding cash.', text: (r) => `Finish the round holding at least $${saveNeed(r)}.`, reward: (r) => 20 + r * 3, minRound: 5 },
  { id: 'ability', name: 'Hands On', desc: 'Use at least one ability during the round.', reward: (r) => 15 + r * 2 },
];
export const ACTIVES: ActiveDef[] = [
  { id: 'noUp', name: 'No Upgrades', desc: 'Upgrades are locked until the round ends.', sev: 1.0 },
  { id: 'noPlace', name: 'No New Towers', desc: 'You cannot place towers until the round ends.', sev: 1.0 },
  { id: 'noAb', name: 'Hands Off', desc: 'No abilities, free or tower, this round.', sev: 0.9 },
  { id: 'fast', name: 'Rush Hour', desc: 'Balloons move 20% faster.', sev: 1.3 },
  { id: 'lean', name: 'Lean Pickings', desc: 'Pops pay half as much cash.', sev: 1.1 },
  { id: 'cloak', name: 'Cloaked Skies', desc: 'Every balloon this round is camo.', sev: 1.4 },
  { id: 'regrow', name: 'Regrowth', desc: 'Every balloon this round regrows layers.', sev: 1.2 },
  { id: 'armor', name: 'Armored Blimps', desc: 'Blimps have 40% more health.', sev: 1.2 },
  { id: 'cold', name: 'Cold Snap', desc: 'Towers fire 20% slower.', sev: 1.2 },
  { id: 'double', name: 'Double Trouble', desc: 'Every life you lose costs two.', sev: 1.6 },
];
export const PASSIVE_BY = Object.fromEntries(PASSIVES.map((p) => [p.id, p]));
export const ACTIVE_BY = Object.fromEntries(ACTIVES.map((a) => [a.id, a]));
export const activeReward = (a: ActiveDef, round: number) => Math.round((80 + round * 12) * a.sev);
/** Lives you may lose and still collect an active reward. */
export const activeLimit = (startLives: number) => Math.max(3, Math.round(startLives * 0.08));

export interface GoalOffer { round: number; passives: string[]; actives: string[] }
export interface GoalResult { round: number; passives: { id: string; ok: boolean; cash: number }[]; active: { id: string; ok: boolean; cash: number; lost: number; limit: number } | null; total: number }
