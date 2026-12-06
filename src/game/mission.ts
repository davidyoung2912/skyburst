// Missions: one consistent card for every run. A mission is Objective + Rule + Enemy theme (+ rewards in stars).
// Each slot maps onto the existing Mods used by challenges, so nothing new is needed in the engine for the presets.
import { CHAINERS, Mods, SEEKERS } from './challenges';

export type PlayMode = 'classic' | 'mission' | 'rogue';
export const PLAY_MODES: { id: PlayMode; name: string; blurb: string }[] = [
  { id: 'classic', name: 'Classic', blurb: 'The standard game' },
  { id: 'mission', name: 'Mission', blurb: 'This map’s special twist' },
  { id: 'rogue', name: 'Roguelite', blurb: 'Draft a rule, pick perks as you go' },
];

export type Slot = 'objective' | 'rule' | 'enemy';
export interface Card { id: string; slot: Slot; name: string; desc: string; mods: Partial<Mods>; color: string; glyph: string; dyn?: (mapIdx: number) => Partial<Mods>; }
export const SLOT_COLOR: Record<Slot, string> = { objective: '#ffd23a', rule: '#b46bff', enemy: '#ff5a5a' };
export const SLOT_NAME: Record<Slot, string> = { objective: 'Objective', rule: 'Rule', enemy: 'Enemy' };

const C = (slot: Slot, id: string, name: string, desc: string, glyph: string, mods: Partial<Mods>): Card => ({ id, slot, name, desc, mods, color: SLOT_COLOR[slot], glyph });

export const OBJECTIVES: Card[] = [
  C('objective', 'standard', 'Standard', 'Survive every round.', '★', {}),
  C('objective', 'bossrush', 'Boss Rush', 'Every round is a boss round. Prep hard.', '☠', { boss: true }),
  C('objective', 'defend', 'Defend the Beacon', 'A beacon sits on the track. Every balloon that passes it damages it. It heals a little each round.', '◆', { objective: 'defend' }),
  C('objective', 'escort', 'Escort Duty', 'A supply cart crosses the map every other round. Deliver it for cash; lose three and the mission fails.', '⛟', { objective: 'escort' }),
  C('objective', 'clock', 'Beat the Clock', 'The next round starts by itself when the timer runs out. Start early for bonus cash.', '⏱', { objective: 'clock', rush: true }),
  C('objective', 'heist', 'Heist', 'Thieves raid your cash every round, and from round 15 a Hoarder joins every fifth. Pop them to win it all back.', '✧', { objective: 'heist', heist: true }),
];
export const RULES: Card[] = [
  C('rule', 'cap', 'Tower Cap', 'You can only place 8 towers. Make each one count.', '▣', { towerCap: 8 }),
  C('rule', 'loadout', 'Fixed Loadout', 'Pick 6 tower types before you start. Only those can be built.', '☰', {}),
  C('rule', 'rush', 'Rush Hour', 'The game never pauses while you build.', '⏱', {}),
  C('rule', 'lean', 'Tight Wallet', 'Only 70% of the usual cash, but pops pay 15% more.', '$', { cashMul: 0.7, popMul: 1.15 }),
  C('rule', 'rocky', 'Rocky Ground', 'Boulders block a lot of good building spots.', '▲', { blocked: 8 }),
  { ...C('rule', 'spec', 'Specialist', 'Only one tower family may be built. The map decides which.', '◎', {}), dyn: (i) => ({ cats: [(['ranged', 'siege', 'arcane', 'tech', 'area', 'support'] as const)[i % 6]] }) },
  C('rule', 'brittle', 'Glass Fortress', 'Only 60% of the usual lives, but 25% more cash.', '♥', { livesMul: 0.6, cashMul: 1.25 }),
];
/** Pop-cash bonus a Roguelite player earns for choosing a faction (harder ones pay more). */
export const FACTION_BONUS: Record<string, number> = { storm: 1.1, gilded: 1.1, cunning: 1.2, saboteurs: 1.15, chain: 1.15, tunnel: 1.15, illusion: 1.15 };
export const ENEMIES: Card[] = [
  C('enemy', 'none', 'Regular Waves', 'The usual balloons.', '●', {}),
  C('enemy', 'storm', 'Storm Front', 'A Storm Cloud rides along in every round.', '⛈', { storm: true }),
  C('enemy', 'gilded', 'Gilded Army', 'Gilded balloons in every round. Rich, but tough.', '✦', { gilded: true }),
  C('enemy', 'cunning', 'Cunning Army', 'Decoys, Jellies, Magnets, Bombers, Thieves and Mirrors join the waves from round 8.', '♞', { inject: ['decoy', 'jelly', 'magnet', 'bomber', 'thief', 'mirror'], injectFrom: 8 }),
  C('enemy', 'saboteurs', 'Saboteurs', 'Seekers hunt your towers and Sappers switch them off, from round 8.', '⚡', { inject: [...SEEKERS.slice(0, 3), 'sapper'], injectFrom: 8 }),
  C('enemy', 'chain', 'Chain Gang', 'Fuse, powder and crystal balloons that pop in chain reactions.', '⛓', { inject: CHAINERS, injectFrom: 6 }),
  C('enemy', 'tunnel', 'Tunnel Rats', 'Burrowers, Mimics and Parasites keep slipping past.', '⛏', { inject: ['burrower', 'mimic', 'parasite'], injectFrom: 8 }),
  C('enemy', 'illusion', 'Illusionists', 'Mirages, Magnetic Pairs and Mirrors. Not everything is real.', '✺', { inject: ['mirage', 'magpair', 'mirror'], injectFrom: 8 }),
];
export const CARD_BY_ID: Record<string, Card> = Object.fromEntries([...OBJECTIVES, ...RULES, ...ENEMIES].map((c) => [c.slot + ':' + c.id, c]));

/** Mods a rule card adds (some depend on the map). */
export const ruleMods = (c: Card | null | undefined, mapIdx: number): Partial<Mods> => (c ? { ...c.mods, ...(c.dyn?.(mapIdx) ?? {}), ...(c.id === 'rush' ? { rush: true } : {}) } : {});

export interface Mission { mapIdx: number; mode: PlayMode; objective: Card; rule: Card | null; enemy: Card | null; }

/** The fixed mission for a map (deterministic, so it is the same every time you open it). */
export function missionFor(mapIdx: number, mode: PlayMode, draftedRule?: string, seed = 0, draftedEnemy?: string): Mission {
  if (mode === 'classic') return { mapIdx, mode, objective: OBJECTIVES[0], rule: null, enemy: null };
  if (mode === 'rogue') {
    const rule = draftedRule ? RULES.find((r) => r.id === draftedRule) ?? null : null;
    return { mapIdx, mode, objective: OBJECTIVES[0], rule, enemy: draftedEnemy ? ENEMIES.find((e) => e.id === draftedEnemy) ?? null : null };
  }
  return {
    mapIdx, mode,
    objective: [OBJECTIVES[0], OBJECTIVES[2], OBJECTIVES[3], OBJECTIVES[4], OBJECTIVES[5], OBJECTIVES[0], OBJECTIVES[1]][mapIdx % 7],
    rule: RULES[mapIdx % RULES.length],
    enemy: mapIdx % 7 === 6 ? ENEMIES[0] : ENEMIES[mapIdx % 4 === 0 ? 0 : 1 + (mapIdx % (ENEMIES.length - 1))],   // boss rush rounds are all bosses, so no faction
  };
}

/** Combines two mod sets: lists join, multipliers multiply, flags stay on. */
export function mergeMods(a: Mods, b: Partial<Mods>): Mods {
  const out: Mods = { ...a, ...b };
  if (a.inject || b.inject) out.inject = [...new Set([...(a.inject ?? []), ...(b.inject ?? [])])];
  if (a.popMul && b.popMul) out.popMul = a.popMul * b.popMul;
  if (a.cashMul && b.cashMul) out.cashMul = a.cashMul * b.cashMul;
  if (a.factions || b.factions) out.factions = [...(a.factions ?? []), ...(b.factions ?? [])];
  return out;
}
export const factionMods = (c: Card): Partial<Mods> => (c.id === 'none' ? {} : { ...c.mods, factions: [c.id] });

/** The daily challenge's fixed twist as a mission. */
export function dailyMission(mapIdx: number, rule: string, enemy: string): Mission {
  return { mapIdx, mode: 'mission', objective: OBJECTIVES[0], rule: RULES.find((r) => r.id === rule) ?? null, enemy: ENEMIES.find((e) => e.id === enemy) ?? null };
}

/** Mods a mission adds on top of the normal game. */
export function missionMods(m: Mission): Mods {
  const out: Mods = mergeMods(mergeMods({ ...(m.objective?.mods ?? {}) }, ruleMods(m.rule, m.mapIdx)), m.enemy ? factionMods(m.enemy) : {});
  if (m.mode === 'rogue') out.run = true;
  if (m.rule?.id === 'rush') out.rush = true;
  return out;
}
