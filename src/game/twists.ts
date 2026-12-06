/** Wave twists: a rule change that applies to one round in a few, announced on the next-round card before it starts. */
export interface Twist { id: 'camo' | 'regen' | 'swift' | 'bounty'; name: string; icon: string; color: string; blurb: string }
export const TWISTS: Twist[] = [
  { id: 'camo', name: 'Camo Night', icon: '🌫', color: '#9ab0c8', blurb: 'Every balloon this round is camo. Bring detection.' },
  { id: 'regen', name: 'Regrowth', icon: '🌱', color: '#6ad86a', blurb: 'Every balloon regrows lost layers. Pop them fast.' },
  { id: 'swift', name: 'Tailwind Rush', icon: '💨', color: '#7ad0ff', blurb: 'Balloons fly 20% faster this round.' },
  { id: 'bounty', name: 'Bounty Round', icon: '💰', color: '#ffd23a', blurb: 'The end-of-round bonus is doubled.' },
];
const hash = (n: number) => { let h = (n * 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) % 1000; };
const roll = (round: number, seed: number) => (round >= 4 ? hash(round * 7919 + seed * 131 + 17) < 260 : false);
/** Deterministic so the preview card can show it ahead of time. Never two rounds in a row. */
export function twistFor(round: number, seed: number, total: number): Twist | null {
  if (round < 4 || round >= total || !roll(round, seed) || roll(round - 1, seed)) return null;
  return TWISTS[hash(round * 31 + seed) % TWISTS.length];
}

/** Forecast: a storm or meteor shower that is guaranteed to arrive during the round. Deterministic so the preview card can announce it. */
export type ForecastId = 'storm_good' | 'storm_bad' | 'meteor';
export interface Forecast { id: ForecastId; name: string; icon: string; color: string; blurb: string }
export const FORECASTS: Forecast[] = [
  { id: 'storm_good', name: 'Tailwind cell', icon: '🌀', color: '#6ad8ff', blurb: 'A storm cell will pass over the map. Towers under it fire faster.' },
  { id: 'storm_bad', name: 'Static cell', icon: '🌩', color: '#b07aff', blurb: 'A storm cell will pass over the map. Towers under it fire slower.' },
  { id: 'meteor', name: 'Meteor shower', icon: '☄', color: '#ff7a3a', blurb: 'Rocks will land at marked spots. They hit balloons and towers alike.' },
];
export function forecastFor(round: number, seed: number, total: number): Forecast | null {
  if (round < 3 || round >= total) return null;
  const h = hash(round * 104729 + seed * 977 + 5);
  if (h >= 330) return null;
  return FORECASTS[hash(round * 17 + seed * 3 + 11) % FORECASTS.length];
}
