import { BALLOONS } from './balloons';
import { Category, Difficulty } from './types';

/** Rule twists a challenge can apply to a run. */
export interface Mods {
  /** campaign maps: use the map-style curriculum for waves (styledWaves.ts) */
  styled?: boolean;
  startMul?: number; roundsMul?: number; paceMul?: number;   // player difficulty settings: starting cash and run length
  costMul?: number;             // player difficulty setting: tower and upgrade prices
  ids?: string[]; objective?: 'defend' | 'escort' | 'clock' | 'heist'; heist?: boolean; factions?: string[]; injectFrom?: number;               // only these tower ids may be built (Fixed Loadout)
  rush?: boolean;               // the game never pauses while building
  towerCap?: number;            // max towers on the map
  cats?: Category[];            // only these tower categories may be built
  noUpgrades?: boolean;
  /** Rule-set switches (modes): see modes.ts */
  pure?: boolean;               // no meta perks: Workshop and Mastery bonuses are ignored (challenge runs already are)
  noSell?: boolean;             // towers cannot be sold
  noIncome?: boolean;           // no pop pay, round bonus, tower income, crates or interest (Deflation)
  bonusMul?: number;            // multiplies the round bonus
  curses?: string[];            // curse ids taken for this run (see CURSES)
  spendCap?: number;            // Least Cash: total cash spent on towers and upgrades may not pass this
  tierCap?: number;             // Least Tiers: total upgrade tiers bought may not pass this
  cashMul?: number;             // multiplies starting cash and round income
  popMul?: number;              // multiplies cash from pops
  startCash?: number;
  lives?: number;
  rounds?: number;
  blocked?: number;             // seeded rocks that block build spots
  cunning?: boolean;            // every round is built from cunning balloons
  storm?: boolean;              // a Storm Cloud rides in every round
  boss?: boolean;               // boss-rush rounds
  gilded?: boolean;             // gilded balloons every round
  stipend?: number;             // extra cash after each round
  speedMul?: number;
  hpMul?: number;
  run?: boolean;                // roguelite run: pick a perk every 10 rounds
  seed?: number;
  events?: number;              // world-event frequency: 0 off, 1 normal, 2 chaos
  livesMul?: number;            // scales starting lives
  pool?: string[];              // every round is rebuilt from these balloon types only
  inject?: string[];            // these balloon types join every round on top of the normal wave
}

export type GoalKind = 'lostLives' | 'towers' | 'spent';
export interface Goal { kind: GoalKind; n: number; }
export const goalText = (g: Goal) =>
  g.kind === 'lostLives' ? (g.n === 0 ? 'Lose no lives' : `Lose at most ${g.n} lives`)
  : g.kind === 'towers' ? `Place at most ${g.n} towers`
  : `Spend at most $${g.n.toLocaleString()}`;

export interface ChallengeDef {
  id: string; name: string; desc: string; map: number; diff: Difficulty['id']; mods: Mods; goals: [Goal, Goal];
}

const CATS: Category[] = ['ranged', 'siege', 'arcane', 'tech', 'area', 'support'];
export const CAT_NAMES: Record<Category, string> = { ranged: 'Ranged', siege: 'Siege', arcane: 'Arcane', tech: 'Tech', area: 'Traps', support: 'Support' };

const poolName = (ids: string[]) => {
  const k = ids.join();
  if (k === 'sk_ranged,sk_siege,sk_arcane,sk_tech,sk_trap,sk_support') return 'Seekers';
  if (k === 'fuse,powder,crystal,domino') return 'Chain balloons';
  return ids.map((i) => BALLOONS[i]?.name ?? i).join(', ');
};
export const modChips = (m: Mods): string[] => {
  const c: string[] = [];
  if (m.towerCap) c.push(`Max ${m.towerCap} towers`);
  if (m.cats) c.push(m.cats.length === 1 ? `${CAT_NAMES[m.cats[0]]} only` : m.cats.map((x) => CAT_NAMES[x]).join(' + ') + ' only');
  if (m.curses?.length) c.push(m.curses.map((id) => CURSE_BY_ID[id]?.name ?? id).join(' + '));
  if (m.noUpgrades) c.push('No upgrades');
  if (m.pure) c.push('Pure: no perks');
  if (m.noSell) c.push('No selling');
  if (m.noIncome) c.push('No income');
  if (m.spendCap) c.push(`Spend up to $${m.spendCap.toLocaleString()}`);
  if (m.tierCap) c.push(`${m.tierCap} upgrade tiers`);
  if (m.cashMul && m.cashMul !== 1) c.push(`${Math.round(m.cashMul * 100)}% cash`);
  if (m.popMul && m.popMul !== 1) c.push(`Pops pay ${Math.round(m.popMul * 100)}%`);
  if (m.blocked) c.push('Blocked ground');
  if (m.cunning) c.push('Cunning balloons only');
  if (m.storm) c.push('Stormfront');
  if (m.boss) c.push('Boss rush');
  if (m.events === 0) c.push('No world events');
  if (m.events && m.events > 1) c.push('Chaos events');
  if (m.gilded) c.push('Gilded every round');
  if (m.speedMul && m.speedMul > 1) c.push('Fast balloons');
  if (m.hpMul && m.hpMul > 1) c.push('Tough blimps');
  if (m.livesMul && m.livesMul < 1) c.push('Half lives');
  if (m.lives) c.push(`${m.lives} lives`);
  if (m.rounds) c.push(`${m.rounds} rounds`);
  if (m.pool) c.push(poolName(m.pool) + ' only');
  if (m.inject) c.push(poolName(m.inject) + ' join in');
  if (m.heist) c.push('Heist: thieves every round');
  if (m.objective === 'clock') c.push('Beat the clock');
  if (m.run) c.push('Perk run');
  return c;
};

const L = (n: number): Goal => ({ kind: 'lostLives', n });
const T = (n: number): Goal => ({ kind: 'towers', n });
const S = (n: number): Goal => ({ kind: 'spent', n });

export const SEEKERS = ['sk_ranged', 'sk_siege', 'sk_arcane', 'sk_tech', 'sk_trap', 'sk_support'];
export const CHAINERS = ['fuse', 'powder', 'crystal', 'domino'];
const ALL_CUNNING = ['decoy', 'jelly', 'magnet', 'bomber', 'echo', 'thief', 'mirror', 'magpair', 'mimic', 'slipstream', 'sapper', 'burrower', 'parasite', 'mirage', ...CHAINERS, ...SEEKERS];
export const LADDER: ChallengeDef[] = [
  { id: 'l01', name: 'Eight Is Enough (It Is Not)', desc: 'Defend with just eight towers.', map: 0, diff: 'easy', mods: { towerCap: 8 }, goals: [L(20), T(6)] },
  { id: 'l02', name: 'Broke But Optimistic', desc: 'Half the cash, double the care.', map: 1, diff: 'easy', mods: { cashMul: 0.5 }, goals: [L(30), L(5)] },
  { id: 'l03', name: 'Pointy Problems', desc: 'Only Ranged towers are allowed.', map: 3, diff: 'easy', mods: { cats: ['ranged'] }, goals: [L(20), L(0)] },
  { id: 'l04', name: 'Upgrades? Never Heard Of Them', desc: 'No upgrades, but towers start cheap and cash is plentiful.', map: 2, diff: 'easy', mods: { noUpgrades: true, cashMul: 1.6 }, goals: [L(40), L(10)] },
  { id: 'l05', name: 'Rock Bottom Real Estate', desc: 'Boulders block a lot of good building spots.', map: 5, diff: 'medium', mods: { blocked: 9 }, goals: [L(40), L(10)] },
  { id: 'l06', name: 'Trap Card Nonsense', desc: 'Only Traps may be built.', map: 6, diff: 'medium', mods: { cats: ['area'] }, goals: [L(40), L(15)] },
  { id: 'l07', name: 'Wizard Tax Evasion', desc: 'Magic and nothing else.', map: 8, diff: 'medium', mods: { cats: ['arcane'] }, goals: [L(40), L(10)] },
  { id: 'l08', name: 'Cloudy With A Chance Of Rage', desc: 'A Storm Cloud rides in every round.', map: 10, diff: 'medium', mods: { storm: true, cashMul: 1.2 }, goals: [L(50), L(20)] },
  { id: 'l09', name: 'Shifty Business', desc: 'Only cunning balloons: thieves, mirrors, magnets and friends.', map: 12, diff: 'medium', mods: { cunning: true }, goals: [L(50), L(15)] },
  { id: 'l10', name: 'Fool’s Gold Rush', desc: 'Gilded balloons every round. Leaks cost cash, not lives.', map: 14, diff: 'medium', mods: { gilded: true }, goals: [L(40), S(40000)] },
  { id: 'l11', name: 'Six Pack Of Regret', desc: 'Six towers. Make every one count.', map: 15, diff: 'hard', mods: { towerCap: 6 }, goals: [L(40), L(10)] },
  { id: 'l12', name: 'Lean, Mean, Slightly Broke', desc: 'Tech only, 70% cash.', map: 17, diff: 'hard', mods: { cats: ['tech'], cashMul: 0.7 }, goals: [L(40), L(10)] },
  { id: 'l13', name: 'Rubble Without A Cause', desc: 'Blocked ground plus a tower cap of 10.', map: 20, diff: 'hard', mods: { blocked: 10, towerCap: 10 }, goals: [L(40), L(5)] },
  { id: 'l14', name: 'Boss Fight Buffet', desc: 'A 15-round gauntlet of mini-bosses and the Behemoth.', map: 22, diff: 'hard', mods: { boss: true, rounds: 15, stipend: 900, startCash: 2200, lives: 120 }, goals: [L(60), L(20)] },
  { id: 'l15', name: 'Moral Support Group', desc: 'Support towers only.', map: 25, diff: 'hard', mods: { cats: ['support'], cashMul: 1.4 }, goals: [L(40), L(10)] },
  { id: 'l16', name: 'Pennies From Heaven (Not Many)', desc: 'Pops pay 60%. Waste nothing.', map: 28, diff: 'hard', mods: { popMul: 0.6 }, goals: [L(40), L(10)] },
  { id: 'l17', name: 'Siege Mentality Crisis', desc: 'Siege towers only on a tough map.', map: 31, diff: 'hard', mods: { cats: ['siege'], cashMul: 1.2 }, goals: [L(40), L(10)] },
  { id: 'l18', name: 'Stormy Weather, Shiny Problem', desc: 'Storm Clouds and Gilded balloons together.', map: 34, diff: 'expert', mods: { storm: true, gilded: true }, goals: [L(10), L(0)] },
  { id: 'l19', name: 'Perfection Is Overrated', desc: 'Expert, tower cap of 12, tough blimps.', map: 38, diff: 'expert', mods: { towerCap: 12, hpMul: 1.25 }, goals: [L(10), L(0)] },
  { id: 'l20', name: 'The Gauntlet (It Hurts)', desc: 'Cunning balloons, blocked ground, storms and a tower cap.', map: 45, diff: 'expert', mods: { cunning: true, storm: true, blocked: 8, towerCap: 14 }, goals: [L(10), L(0)] },
  { id: 'l21', name: 'Lights Out, Towers Out', desc: 'Seekers hunt your towers every round. Pop them before they arrive.', map: 9, diff: 'medium', mods: { pool: SEEKERS, cashMul: 1.2 }, goals: [L(40), L(15)] },
  { id: 'l22', name: 'Domino Effect, Side Effects', desc: 'Only chain balloons. Pop the right one in the right clump.', map: 11, diff: 'medium', mods: { pool: CHAINERS }, goals: [L(40), L(10)] },
  { id: 'l23', name: 'Sapper Happens', desc: 'Sappers and Parasites. Shield Pylons and Antiseptic Mist help.', map: 16, diff: 'hard', mods: { pool: ['sapper', 'parasite'] }, goals: [L(40), L(10)] },
  { id: 'l24', name: 'Mole Hill, Mountain Of Pain', desc: 'Burrowers and Mimics only. Seismic Pulsers earn their keep.', map: 19, diff: 'hard', mods: { pool: ['burrower', 'mimic'] }, goals: [L(40), L(10)] },
  { id: 'l25', name: 'Funhouse Of Lies', desc: 'Mirages, Magnetic Pairs and Mimics. Not everything is real.', map: 24, diff: 'hard', mods: { pool: ['mirage', 'magpair', 'mimic'] }, goals: [L(40), L(10)] },
  { id: 'l26', name: 'Tether Weather', desc: 'Magnetic Pairs and Slipstreams on a tech and support budget.', map: 27, diff: 'hard', mods: { pool: ['magpair', 'slipstream'], cats: ['tech', 'support'], cashMul: 1.3 }, goals: [L(40), L(10)] },
  { id: 'l27', name: 'Silence Is Golden Annoying', desc: 'Seekers and Sappers keep switching your towers off. Twelve towers max.', map: 33, diff: 'expert', mods: { pool: ['sk_ranged', 'sk_siege', 'sk_arcane', 'sk_tech', 'sk_trap', 'sk_support', 'sapper'], towerCap: 12 }, goals: [L(10), L(0)] },
  { id: 'l28', name: 'Chain Of Fools', desc: 'Chain balloons with 25% tougher blimps.', map: 36, diff: 'expert', mods: { pool: CHAINERS, hpMul: 1.25, towerCap: 14 }, goals: [L(10), L(0)] },
  { id: 'l29', name: 'Everything Everywhere Pops', desc: 'Every cunning balloon in the book, plus storms.', map: 41, diff: 'expert', mods: { pool: ALL_CUNNING, storm: true }, goals: [L(10), L(0)] },
  { id: 'l30', name: 'Having The Last Laugh (Sobbing)', desc: 'All of them, gilded, with blocked ground and a tower cap.', map: 48, diff: 'expert', mods: { pool: ALL_CUNNING, gilded: true, blocked: 8, towerCap: 12 }, goals: [L(10), L(0)] },
  { id: 'l31', name: 'Three Doors, Zero Clues', desc: 'Balloons pour in from three entrances. Guard all three exits.', map: 29, diff: 'hard', mods: { towerCap: 16, cashMul: 1.15 }, goals: [L(25), L(0)] },
  { id: 'l32', name: 'Choose Your Disaster', desc: 'Three entrances and cunning balloons from every side.', map: 35, diff: 'hard', mods: { cunning: true, cashMul: 1.2 }, goals: [L(25), L(0)] },
  { id: 'l33', name: 'Triple Booked', desc: 'Three entrances, three exits, tougher blimps, a tower cap of 14.', map: 38, diff: 'expert', mods: { hpMul: 1.2, towerCap: 14 }, goals: [L(10), L(0)] },
  { id: 'l34', name: 'Everywhere, All At Once', desc: 'Seekers switch off whichever side you are not watching. Three entrances.', map: 41, diff: 'expert', mods: { pool: SEEKERS, cashMul: 1.25, towerCap: 16 }, goals: [L(10), L(0)] },
  { id: 'l35', name: 'Never Enough Hands', desc: 'Three entrances, blocked ground and a cap of twelve towers.', map: 45, diff: 'expert', mods: { blocked: 8, towerCap: 12, cashMul: 1.2 }, goals: [L(10), L(0)] },
  { id: 'l36', name: 'The Full Octopus', desc: 'Every cunning balloon, gilded and stormy, pouring in from three entrances.', map: 47, diff: 'expert', mods: { pool: ALL_CUNNING, storm: true, gilded: true, towerCap: 14 }, goals: [L(10), L(0)] },
];

// ───── Optional twists: extra rules a player can stack on a ladder challenge for a ◆ twisted win ─────
export interface Twist { id: string; name: string; desc: string; mods: Mods; }
export const TWISTS: Twist[] = [
  { id: 'swift', name: 'Swift Skies', desc: 'Balloons are 15% faster', mods: { speedMul: 1.15 } },
  { id: 'tough', name: 'Iron Hulls', desc: 'Blimps have 30% more HP', mods: { hpMul: 1.3 } },
  { id: 'chaos', name: 'Chaos Weather', desc: 'Twice as many world events', mods: { events: 2 } },
  { id: 'lean', name: 'Lean Times', desc: 'Only 80% of the cash', mods: { cashMul: 0.8 } },
  { id: 'thin', name: 'Thin Pops', desc: 'Pops pay 75%', mods: { popMul: 0.75 } },
  { id: 'frail', name: 'Frail Defense', desc: 'Half the lives', mods: { livesMul: 0.5 } },
  { id: 'cunning', name: 'Cunning Mix', desc: 'Cunning balloons only', mods: { cunning: true } },
  { id: 'storm', name: 'Storm Rider', desc: 'A Storm Cloud every round', mods: { storm: true } },
  { id: 'gilded', name: 'Gilded Tax', desc: 'Gilded balloons every round', mods: { gilded: true } },
  { id: 'rubble', name: 'Rockfall', desc: 'Six more boulders block the ground', mods: { blocked: 6 } },
  { id: 'cap', name: 'Tight Quarters', desc: 'No more than 10 towers', mods: { towerCap: 10 } },
  { id: 'fixed', name: 'Fixed Kit', desc: 'No upgrades at all', mods: { noUpgrades: true } },
  { id: 'seekers', name: 'Seeker Swarm', desc: 'Seekers join every round and short out your towers', mods: { inject: SEEKERS } },
  { id: 'fuses', name: 'Short Fuses', desc: 'Chain balloons join every round', mods: { inject: CHAINERS } },
  { id: 'smoke', name: 'Smoke and Mirrors', desc: 'Mirages and Mimics join every round', mods: { inject: ['mirage', 'mimic'] } },
  { id: 'saps', name: 'Power Cut', desc: 'Sappers and Burrowers join every round', mods: { inject: ['sapper', 'burrower'] } },
];
export const TWIST_BY_ID: Record<string, Twist> = Object.fromEntries(TWISTS.map((t) => [t.id, t]));
const twistOk = (t: Twist, m: Mods): boolean => {
  const x = t.mods;
  if (x.inject && (m.pool || m.inject)) return false;
  if (x.cunning && (m.cunning || m.pool)) return false;
  if (x.storm && m.storm) return false;
  if (x.gilded && m.gilded) return false;
  if (x.noUpgrades && m.noUpgrades) return false;
  if (x.towerCap && m.towerCap && m.towerCap <= x.towerCap) return false;
  if (x.cashMul && m.cashMul && m.cashMul < 1) return false;
  if (x.popMul && m.popMul && m.popMul < 1) return false;
  if (x.hpMul && m.hpMul) return false;
  if (x.livesMul && m.lives) return false;
  if (x.blocked && m.blocked && m.blocked >= 9) return false;
  if (m.boss && (x.cunning || x.gilded)) return false;
  return true;
};
/** Four twists tailored to a challenge: compatible with its rules and shuffled by its id so each offers a different set. */
export function twistsFor(c: ChallengeDef): Twist[] {
  const R = mulberry(hash('twist' + c.id));
  const pool = TWISTS.filter((t) => twistOk(t, c.mods));
  const out: Twist[] = [];
  while (out.length < 4 && pool.length) out.push(pool.splice(Math.floor(R() * pool.length), 1)[0]);
  return out;
}
export function applyTwists(base: Mods, ids: string[]): Mods {
  const m: Mods = { ...base };
  for (const id of ids) {
    const x = TWIST_BY_ID[id]?.mods; if (!x) continue;
    if (x.speedMul) m.speedMul = (m.speedMul ?? 1) * x.speedMul;
    if (x.hpMul) m.hpMul = (m.hpMul ?? 1) * x.hpMul;
    if (x.cashMul) m.cashMul = (m.cashMul ?? 1) * x.cashMul;
    if (x.popMul) m.popMul = (m.popMul ?? 1) * x.popMul;
    if (x.livesMul) m.livesMul = (m.livesMul ?? 1) * x.livesMul;
    if (x.events !== undefined) m.events = x.events;
    if (x.blocked) m.blocked = (m.blocked ?? 0) + x.blocked;
    if (x.towerCap) m.towerCap = Math.min(m.towerCap ?? 99, x.towerCap);
    if (x.cunning) m.cunning = true;
    if (x.storm) m.storm = true;
    if (x.gilded) m.gilded = true;
    if (x.noUpgrades) m.noUpgrades = true;
    if (x.inject) m.inject = [...(m.inject ?? []), ...x.inject];
  }
  return m;
}

// ───── Curses: optional handicaps for a Perk Run that pay a score and Command XP bonus ─────
export interface Curse { id: string; name: string; desc: string; bonus: number; mods: Mods; }
export const CURSES: Curse[] = [
  { id: 'thin', name: 'Thin Purse', desc: 'Start with 30% less cash', bonus: 0.2, mods: { startMul: 0.7 } },
  { id: 'armoured', name: 'Armoured', desc: 'Blimps and ceramics have 25% more health', bonus: 0.25, mods: { hpMul: 1.25 } },
  { id: 'hasty', name: 'Hasty', desc: 'Balloons move 10% faster', bonus: 0.15, mods: { speedMul: 1.1 } },
  { id: 'silent', name: 'Silent Market', desc: 'Round bonuses are halved', bonus: 0.2, mods: { bonusMul: 0.5 } },
  { id: 'locked', name: 'Locked Hand', desc: 'Towers cannot be sold', bonus: 0.25, mods: { noSell: true } },
];
export const CURSE_BY_ID: Record<string, Curse> = Object.fromEntries(CURSES.map((c) => [c.id, c]));
export const CURSE_BONUS_CAP = 1;
export const curseBonus = (ids: string[] = []) => Math.min(CURSE_BONUS_CAP, ids.reduce((a, id) => a + (CURSE_BY_ID[id]?.bonus ?? 0), 0));
export function applyCurses(base: Mods, ids: string[]): Mods {
  const m: Mods = { ...base, curses: ids };
  for (const id of ids) {
    const x = CURSE_BY_ID[id]?.mods; if (!x) continue;
    if (x.startMul) { if (m.startCash) m.startCash = Math.round(m.startCash * x.startMul); else m.startMul = (m.startMul ?? 1) * x.startMul; }
    if (x.hpMul) m.hpMul = (m.hpMul ?? 1) * x.hpMul;
    if (x.speedMul) m.speedMul = (m.speedMul ?? 1) * x.speedMul;
    if (x.bonusMul) m.bonusMul = (m.bonusMul ?? 1) * x.bonusMul;
    if (x.noSell) m.noSell = true;
  }
  return m;
}

// ───── Weekly gauntlet ─────
const isoWeek = (d = new Date()) => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return { year: t.getUTCFullYear(), week: Math.ceil(((+t - +y0) / 86400000 + 1) / 7) };
};
export const weekKey = (d = new Date()) => { const w = isoWeek(d); return `${w.year}-W${String(w.week).padStart(2, '0')}`; };
const hash = (s: string) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const mulberry = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function weeklyGauntlet(key = weekKey(), brutal = false) {
  const h = hash('gauntlet' + key), R = mulberry(h);
  const cat = CATS[Math.floor(R() * CATS.length)];
  const pool: [string, Mods][] = [
    ['cap', { towerCap: 9 + Math.floor(R() * 5) }],
    ['cat', { cats: [cat, CATS[(CATS.indexOf(cat) + 2) % 6]] }],
    ['cash', { cashMul: 0.6 }],
    ['pop', { popMul: 0.7 }],
    ['cunning', { cunning: true }],
    ['storm', { storm: true }],
    ['gilded', { gilded: true }],
    ['blocked', { blocked: 8 }],
    ['fast', { speedMul: 1.12 }],
    ['tough', { hpMul: 1.3 }],
    ['seekers', { inject: SEEKERS }],
    ['fuses', { inject: CHAINERS }],
    ['sappers', { inject: ['sapper', 'burrower'] }],
  ];
  const picked: Mods = {}; const names: string[] = [];
  for (let i = 0; i < (brutal ? 5 : 3) && pool.length; i++) { const [id, m] = pool.splice(Math.floor(R() * pool.length), 1)[0]; Object.assign(picked, m); names.push(id); }
  picked.seed = h;
  return { key, map: h % 50, diff: (brutal ? 'expert' : 'hard') as Difficulty['id'], waveSet: 200000 + (h % 700000), mods: picked };
}

export const weeklyScore = (round: number, lives: number, win: boolean) => round * 100 + lives * 5 + (win ? 1000 : 0);

// ───── Roguelite perks ─────
export interface PerkDef { id: string; name: string; good: string; bad: string; }
export const PERKS: PerkDef[] = [
  { id: 'eagle', name: 'Eagle Eyes', good: 'Towers +12% range', bad: 'Balloons +6% speed' },
  { id: 'rapid', name: 'Rapid Fire', good: 'Towers 10% faster', bad: 'Blimps and ceramics +12% HP' },
  { id: 'sharp', name: 'Sharp Edge', good: '+1 damage on every tower', bad: 'Towers cost 8% more' },
  { id: 'bargain', name: 'Bargain Bin', good: 'Towers and upgrades 12% cheaper', bad: 'Pops pay 10% less' },
  { id: 'tax', name: 'Tax Haven', good: 'Round income +25%', bad: 'Lose 5 lives now' },
  { id: 'fort', name: 'Fortify', good: '+15 lives', bad: 'Balloons +8% speed' },
  { id: 'touch', name: 'Golden Touch', good: 'Pops pay 15% more', bad: 'Towers 6% slower' },
  { id: 'lucky', name: 'Lucky Break', good: '+$900 right now', bad: 'Balloons +5% speed' },
  { id: 'over', name: 'Overclock', good: 'Towers 20% faster', bad: 'Lose 10 lives now' },
  { id: 'chaos', name: 'Chaos Theory', good: 'Pops pay 20% more', bad: 'World events twice as frequent' },
  { id: 'reach', name: 'Long Barrels', good: 'Towers +18% range', bad: 'Towers cost 10% more' },
];

/** Three optional wildcard twists for a given day. Everyone gets the same three; the player chooses one (or none). */
export function dailyWildcards(date: string): string[] {
  const R = mulberry(hash('wild' + date)), pool = TWISTS.map((t) => t.id), out: string[] = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(R() * pool.length), 1)[0]);
  return out;
}
