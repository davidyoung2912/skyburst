import { TOWERS } from './towers';
import type { AbilityId, TowerDef } from './types';

/** Heroes: one per run, placed like a tower, levelled by damage dealt, with two free cooldown abilities (levels 3 and 6). Built from existing tower mechanics. */
export interface HeroInfo { id: string; def: TowerDef; a: AbilityId; b: AbilityId; quip: string; aName: string; bName: string }

const AB_NAME: Record<string, string> = { barrage: 'Barrage', meteor: 'Meteor', blizzard: 'Blizzard', overcharge: 'Overcharge', goldrush: 'Gold Rush', annihilate: 'Annihilate', timestop: 'Time Stop', stormcall: 'Storm Call', minefield: 'Minefield', hurricane: 'Hurricane' };

function mk(id: string, name: string, base: string, desc: string, body: string, accent: string, a: AbilityId, b: AbilityId, quip: string, over: Record<string, unknown> = {}): HeroInfo {
  const b0 = TOWERS[base];
  const def: TowerDef = { ...b0, id, name, cost: 700, desc, look: { ...b0.look, body, accent, glow: accent }, base: { ...b0.base, ...over } };
  return { id, def, a, b, quip, aName: AB_NAME[a], bName: AB_NAME[b] };
}

export const HEROES: HeroInfo[] = [
  mk('hero_cap', 'Captain Pop', 'needle', 'A tireless sharpshooter. Fast, accurate, never off duty.', '#d94a3a', '#ffe08a', 'barrage', 'overcharge', '"I was not hired to miss."', { rate: 0.6, pierce: 4 }),
  mk('hero_blast', 'Professor Blast', 'mortar', 'Believes every problem has an explosive solution. So far, correct.', '#7a4aa8', '#ffb86b', 'meteor', 'annihilate', '"Peer review is for the unexploded."'),
  mk('hero_frost', 'Frostbeard', 'frost', 'Slows everything down, including the conversation.', '#3a7ab8', '#bff0ff', 'blizzard', 'timestop', '"Chill. They are not going anywhere."'),
  mk('hero_volt', 'Ada Volt', 'coil', 'Arcs lightning across the whole crowd and looks bored doing it.', '#2a8a9a', '#c8ffff', 'stormcall', 'overcharge', '"Static is just ambition."'),
  mk('hero_mint', 'Madame Mint', 'mine', 'Earns more than a bank and spends it all on your defence.', '#c8a020', '#fff3a0', 'goldrush', 'timestop', '"Everything has a price. Balloons have a bounty."'),
  mk('hero_spike', 'Sergeant Spike', 'spikes', 'Lays the road with spikes. The balloons never complain.', '#5a7a3a', '#d8ff8a', 'minefield', 'hurricane', '"Watch your step. Actually, do not."'),
  mk('hero_dot', 'Dot Deadeye', 'longshot', 'Sees the whole map through one eye. Never wastes a bullet on a small target.', '#3a4a5a', '#ff7a6a', 'annihilate', 'barrage', '"Range is just patience."', { range: 9999, dmg: 5, rate: 1.5, camo: true }),
  mk('hero_cinder', 'Cinder Queen', 'flame', 'Rules a very small, very hot kingdom. Trespassers burn.', '#b83a1a', '#ffd06a', 'meteor', 'overcharge', '"Bow, or be kindling."', { range: 125, dmg: 2, burnDps: 3, burnDur: 3 }),
  mk('hero_bea', 'Apiarist Bea', 'hive', 'Her bees do the work. She takes the credit and the honey.', '#d8a020', '#fff0a0', 'hurricane', 'goldrush', '"They are not angry. That is just how they hum."', { drones: 5, rate: 0.5, dmg: 1 }),
  mk('hero_lumen', 'Lady Lumen', 'prism', 'Locks a beam onto the toughest balloon and does not let go.', '#7a3ac8', '#e0c8ff', 'stormcall', 'annihilate', '"Hold still. This is how it works."', { range: 190, dmg: 2, pierce: 5, camo: true }),
  mk('hero_tess', 'Tremor Tess', 'quake', 'Stomps the road and everything on it jumps. Mostly the balloons.', '#6a4a2a', '#ffb870', 'minefield', 'meteor', '"Feel that? That is me."', { range: 140, dmg: 5, rate: 1.9 }),
  mk('hero_gale', 'Warden Gale', 'vane', 'Pushes the crowd back where it came from. Politely, at gale force.', '#3a9a8a', '#c8fff0', 'blizzard', 'hurricane', '"Not today. Not on my watch."', { knock: 70, pierce: 12, range: 160, rate: 2.0, dmg: 1 }),
];
export const HERO_BY_ID: Record<string, HeroInfo> = Object.fromEntries(HEROES.map((h) => [h.id, h]));
export const HERO_LIST: TowerDef[] = HEROES.map((h) => h.def);
for (const h of HEROES) TOWERS[h.id] = h.def;
export const isHero = (id: string) => id.startsWith('hero_');

/** Damage dealt needed for each level: 1 to 10. */
export const heroLevel = (dealt: number) => Math.max(1, Math.min(10, Math.floor(1 + Math.pow(dealt / 400, 0.6))));
export const heroNextAt = (level: number) => (level >= 10 ? Infinity : 400 * Math.pow(level, 1 / 0.6));
export const heroPrevAt = (level: number) => (level <= 1 ? 0 : 400 * Math.pow(level - 1, 1 / 0.6));
