import { gstats } from './gamestats';
// Meta-progress shared by the title page, arcade and main game:
// lifetime stats, arcade best scores, achievements, cosmetics and the daily challenge.
import { audio } from '../game/audio';
import { TROPHIES, Tier } from './trophies';

const KEY = 'skyburst-progress-v1';

export type StatId = string;
export type GameId = 'rush' | 'slicer' | 'towerpop' | 'siege' | 'match' | 'darts' | 'pump' | 'memory' | 'breakout' | 'dash' | 'orbit' | 'serpent' | 'beat' | 'chain' | 'whack' | 'sorter' | 'emp' | 'mirage' | 'raid' | 'vault' | 'heist' | 'roulette' | 'lockpick' | 'juggle' | 'mirror';

export interface Progress {
  stats: Record<StatId, number>;
  trophyV?: number;
  won: string[];                 // 'mapIdx:difficulty' for every map win
  towerFx: string[];
  played: string[];
  best: Record<string, number>;
  ach: Record<string, number>;
  cos: { letters: string; trail: string; sky: string; towers: string };
  mastery: Record<string, number>;   // map index -> bitmask: 1 Mission cleared, 2 Roguelite cleared, 4 hard+ Mission/Roguelite clear
  daily: { done: string[]; streak: number; last: string };
  chal: { stars: Record<string, number>; weekly: Record<string, number>; run: number; twists: Record<string, string[]>; variants: Record<string, number>; modes: Record<string, number> };
  tips: { seen: Record<string, number>; off: boolean };
  mapBest: Record<string, number>;
  guideSeen: boolean;            // the How to Play offer has been answered (or the player is clearly not new)
}

const fresh = (): Progress => ({
  stats: { pops: 0, skyships: 0, behemoths: 0, goldens: 0, fireworks: 0, letters: 0, wins: 0, expertWins: 0, arcadePlays: 0, dailies: 0 },
  won: [],
  towerFx: [], played: [], best: {}, ach: {},
  cos: { letters: 'classic', trail: 'white', sky: 'auto', towers: 'classic' },
  mastery: {},
  daily: { done: [], streak: 0, last: '' },
  chal: { stars: {}, weekly: {}, run: 0, twists: {}, variants: {}, modes: {} },
  tips: { seen: {}, off: false },
  mapBest: {},
  guideSeen: false,
});

let P: Progress = fresh();
try {
  const s = localStorage.getItem(KEY);
  if (s) { const o = JSON.parse(s); P = { ...fresh(), ...o, stats: { ...fresh().stats, ...o.stats }, cos: { ...fresh().cos, ...o.cos }, daily: { ...fresh().daily, ...o.daily }, chal: { ...fresh().chal, ...o.chal } }; }
  if (s && JSON.parse(s).guideSeen === undefined && ((P.stats.pops ?? 0) > 0 || (P.won?.length ?? 0) > 0 || (P.played?.length ?? 0) > 0)) P.guideSeen = true;   // existing players are not new
} catch { /* storage unavailable */ }

type Listener = () => void;
const listeners = new Set<Listener>();
const toastListeners = new Set<(t: Toast) => void>();
export interface Toast { id: number; title: string; desc: string; reward?: string; tier: Tier; group: string }

let saveTimer = 0;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => { if ((window as any).__wiped) return; try { localStorage.setItem(KEY, JSON.stringify(P)); } catch { /* ignore */ } }, 300);
  listeners.forEach((l) => l());
}

export const progress = {
  get: () => P,
  guideSeen() { return P.guideSeen; },
  mapBest(key: string) { return P.mapBest?.[key] ?? 0; },
  mapScore(key: string, sc: number) { P.mapBest = P.mapBest ?? {}; const nb = sc > (P.mapBest[key] ?? 0); if (nb) { P.mapBest[key] = sc; persist(); } return nb; },
  markGuide() { if (!P.guideSeen) { P.guideSeen = true; persist(); } },
  tipSeen(id: string) { return !!P.tips.seen[id]; },
  tipMark(id: string) { P.tips.seen[id] = Date.now(); persist(); },
  tipsOff() { return P.tips.off; },
  setTipsOff(b: boolean) { P.tips.off = b; persist(); },
  resetTips() { P.tips = { seen: {}, off: false }; persist(); },
  on(l: Listener) { listeners.add(l); return () => { listeners.delete(l); }; },
  onToast(l: (t: Toast) => void) { toastListeners.add(l); return () => { toastListeners.delete(l); }; },
  track(stat: StatId, n = 1) { P.stats[stat] += n; check(); persist(); },
  towerFx(id: string) { if (!P.towerFx.includes(id)) { P.towerFx.push(id); check(); persist(); } },
  played(g: string, mode?: string) {
    if (!P.played.includes(g)) P.played.push(g);
    P.stats.arcadePlays++; P.stats['play:' + g] = (P.stats['play:' + g] ?? 0) + 1;
    if (mode) P.stats[`playm:${g}:${mode}`] = (P.stats[`playm:${g}:${mode}`] ?? 0) + 1;
    check(); persist();
  },
  /** Add a batch of counters in one go and check trophies once. */
  bulk(t: Record<string, number>) {
    let any = false;
    for (const k in t) { if (!t[k]) continue; P.stats[k] = (P.stats[k] ?? 0) + t[k]; any = true; }
    if (any) { check(); persist(); }
  },
  /** Raise a stat to at least v. */
  max(id: string, v: number) { if (v > (P.stats[id] ?? 0)) { P.stats[id] = v; check(); persist(); } },
  /** A finished map run: feeds the campaign trophies. */
  runEnd(i: RunInfo) {
    const st = P.stats, inc = (k: string, n = 1) => { st[k] = (st[k] ?? 0) + n; };
    inc(i.win ? 'runWins' : 'losses');
    if (i.win) {
      const key = `${i.map}:${i.diff}`; if (!P.won.includes(key)) P.won.push(key);
      for (const f of i.features) inc('feat:' + f);
      const flawless = i.lostLives === 0;
      if (flawless) { inc('flawless'); if (i.diff === 'expert') inc('flawlessExpert'); if (i.diff === 'hard' || i.diff === 'expert') inc('flawlessHard'); }
      if (i.towersPlaced <= 8) inc('min8'); if (i.towersPlaced <= 5) inc('min5'); if (i.towersPlaced <= 3) inc('min3');
      if (i.upgrades === 0) inc('noUp'); if (i.sells === 0) inc('noSell');
      if (i.cats.length >= 6) inc('allCats');
      if (i.cats.length === 1) inc('only:' + i.cats[0]);
      if (flawless && i.eventKinds >= 3) inc('evFlawless');
      if (i.chaos) inc('evChaos');
      if (i.twists >= 3) inc('twist3stack');
    }
    st.maxRound = Math.max(st.maxRound ?? 0, i.round);
    st.runPops = Math.max(st.runPops ?? 0, i.pops);
    if (i.perks) inc('perks', i.perks);
    check(); persist();
  },
  /** Returns true if this is a new best. */
  score(g: string, s: number) {
    const nb = s > (P.best[g] ?? 0);
    if (nb) P.best[g] = s;
    check(); persist();
    return nb;
  },
  setCos(k: keyof Progress['cos'], v: string) { P.cos[k] = v; persist(); },
  unlocked(kind: keyof Progress['cos'], id: string) { const c = COSMETICS[kind].find((x) => x.id === id); if (c?.stars) return progress.masteryStars() >= c.stars; return !c?.need || !!P.ach[c.need]; },
  /** A won map in a mode: key 'modeId:map' holds the best round count reached. Returns true when it is the first win. */
  modeWin(mode: string, map: number) { const k = mode + ':' + map, first = !P.chal.modes[k]; P.chal.modes[k] = 1; check(); persist(); return first; },
  modeWins(mode: string) { return Object.keys(P.chal.modes ?? {}).filter((k) => k.startsWith(mode + ':')).length; },
  chalStars(id: string, n: number) { if (n > (P.chal.stars[id] ?? 0)) { P.chal.stars[id] = n; check(); persist(); return true; } return false; },
  weeklyScore(key: string, sc: number) { const nb = sc > (P.chal.weekly[key] ?? 0); if (nb) { P.chal.weekly[key] = sc; persist(); } return nb; },
  chalTwist(id: string, tw: string[]) { const cur = P.chal.twists[id] ?? []; const add = tw.filter((x) => !cur.includes(x)); if (!add.length) return false; P.chal.twists[id] = [...cur, ...add]; check(); persist(); return true; },
  variantScore(key: string, sc: number) { const nb = sc > (P.chal.variants[key] ?? 0); if (nb) { P.chal.variants[key] = sc; persist(); } return nb; },
  /** Wipe selected parts of the saved progress. Campaign medals live in the separate Save and are cleared by the caller. */
  reset(scopes: ResetScope[]) {
    const all = scopes.includes('all'), f = fresh();
    if (all || scopes.includes('trophies')) { P.ach = {}; P.stats = f.stats; P.towerFx = []; P.won = []; P.cos = f.cos; }
    if (all || scopes.includes('arcade')) {
      P.best = {}; P.played = [];
      for (const k of Object.keys(P.stats)) if (k.startsWith('play:') || k.startsWith('playm:') || k === 'arcadePlays') delete P.stats[k];
      P.stats.arcadePlays = 0;
    }
    if (all || scopes.includes('challenges')) { P.chal = f.chal; P.daily = f.daily; P.stats.dailies = 0; }
    if (all || scopes.includes('campaign')) { P.mastery = {}; P.won = []; P.stats.wins = 0; P.stats.expertWins = 0; }
    if (all || scopes.includes('details')) gstats.reset();
    if (all) P.guideSeen = false;
    P.trophyV = 1;
    persist();
  },
  twistWins() { return Object.values(P.chal.twists).filter((t) => t.length > 0).length; },
  runScore(sc: number) { const nb = sc > P.chal.run; if (nb) { P.chal.run = sc; persist(); } return nb; },
  /** Record a Mission/Roguelite clear. Returns the names of any mastery stars that are new. */
  masteryEarn(map: number, mode: 'mission' | 'rogue', diff: string): string[] {
    const cur = P.mastery[map] ?? 0; let add = mode === 'mission' ? 1 : 2;
    if (diff === 'hard' || diff === 'expert') add |= 4;
    const fresh = add & ~cur; if (!fresh) return [];
    P.mastery[map] = cur | add; persist();
    return [fresh & 1 ? 'Mission cleared' : '', fresh & 2 ? 'Roguelite cleared' : '', fresh & 4 ? 'Cleared on Hard or Expert' : ''].filter(Boolean);
  },
  masteryStars() { return Object.values(P.mastery).reduce((a, m) => a + ((m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1)), 0); },
  totalStars() { return Object.values(P.chal.stars).reduce((a, b) => a + b, 0); },
  dailyComplete(date: string) {
    if (P.daily.done.includes(date)) return;
    const y = new Date(date + 'T12:00:00'); y.setDate(y.getDate() - 1);
    const yk = dayKey(y);
    P.daily.streak = P.daily.last === yk ? P.daily.streak + 1 : 1;
    P.daily.last = date;
    P.daily.done.push(date);
    P.daily.done = P.daily.done.slice(-60);
    P.stats.dailies++;
    check(); persist();
  },
};

export type ResetScope = 'trophies' | 'arcade' | 'challenges' | 'campaign' | 'details' | 'all';
export interface RunInfo { win: boolean; map: number; diff: string; features: string[]; lostLives: number; towersPlaced: number; upgrades: number; sells: number; cats: string[]; eventKinds: number; chaos: boolean; twists: number; round: number; pops: number; perks: number; }
export type AchDef = import('./trophies').Trophy;
export const ACHIEVEMENTS = TROPHIES;

/** Cosmetics unlock by earning specific achievements. */
export const COSMETICS: Record<keyof Progress['cos'], { id: string; name: string; need?: string; stars?: number }[]> = {
  towers: [
    { id: 'classic', name: 'Classic' },
    { id: 'ember', name: 'Ember', stars: 3 },
    { id: 'frost', name: 'Frostbite', stars: 8 },
    { id: 'jade', name: 'Jade', stars: 15 },
    { id: 'royal', name: 'Royal', stars: 25 },
    { id: 'shadow', name: 'Nightshade', stars: 40 },
  ],
  letters: [
    { id: 'classic', name: 'Balloon parade' },
    { id: 'rainbow', name: 'All rainbow', need: 'pop100' },
    { id: 'gold', name: 'Solid gold', need: 'golden' },
    { id: 'zebra', name: 'Zebra crossing', need: 'arcade1' },
    { id: 'ghost', name: 'Haunted', need: 'behemoth' },
    { id: 'neon', name: 'Neon sign', need: 'fireworks' },
  ],
  trail: [
    { id: 'white', name: 'Cloud' },
    { id: 'rainbow', name: 'Rainbow', need: 'slicer60' },
    { id: 'fire', name: 'Fire', need: 'ship1' },
    { id: 'electric', name: 'Electric', need: 'arsenal' },
    { id: 'gold', name: 'Gold dust', need: 'rush150' },
  ],
  sky: [
    { id: 'auto', name: 'Real clock' },
    { id: 'day', name: 'Bright day' },
    { id: 'sunset', name: 'Sunset', need: 'pop1k' },
    { id: 'night', name: 'Starry night', need: 'ship10' },
    { id: 'aurora', name: 'Aurora', need: 'arcadeAll' },
  ],
};

let checking = false;
function check(silent = false) {
  if (checking) return;
  checking = true;
  try {
    // trophies can unlock other trophies (collection ones), so sweep until nothing new falls out
    for (let pass = 0; pass < 4; pass++) {
      let got = false;
      for (const a of TROPHIES) {
        if (P.ach[a.id] || !a.test(P)) continue;
        P.ach[a.id] = Date.now(); got = true;
        if (silent) continue;
        const rewards = (Object.keys(COSMETICS) as (keyof Progress['cos'])[]).flatMap((k) => COSMETICS[k].filter((c) => c.need === a.id).map((c) => c.name));
        const t: Toast = { id: Date.now() + Math.random(), title: a.name, desc: a.desc, tier: a.tier, group: a.group, reward: rewards.length ? 'Unlocked: ' + rewards.join(', ') : undefined };
        toastListeners.forEach((l) => l(t));
      }
      if (!got) break;
    }
  } finally { checking = false; }
}

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
/** Today's daily challenge: the same map, difficulty and wave set for everyone on that date. */
export function dailyChallenge(date = dayKey()) {
  let h = 2166136261;
  for (const ch of date) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  h >>>= 0;
  const diffs = ['easy', 'medium', 'medium', 'hard', 'hard', 'medium', 'expert'] as const;
  const dow = new Date(date + 'T12:00:00').getDay();
  // the day's twist: one rule and one faction (the rules that need a draft are left out)
  const rules = ['cap', 'rush', 'lean', 'rocky', 'spec', 'brittle'], enemies = ['storm', 'gilded', 'cunning', 'saboteurs', 'chain', 'tunnel', 'illusion'];
  return { date, map: h % 50, diff: diffs[dow], waveSet: 100000 + (h % 900000), rule: rules[(h >>> 4) % rules.length], enemy: enemies[(h >>> 9) % enemies.length] };
}


// Saves from before the trophy system get everything they already qualify for quietly, so the first launch isn't a toast storm.
if (!P.trophyV) { check(true); P.trophyV = 1; try { localStorage.setItem(KEY, JSON.stringify(P)); } catch { /* ignore */ } }
(window as any).__progress = progress;
