// The trophy catalog: every achievement in the game, grouped by game mode and tiered by difficulty.
// Tests read the persisted Progress; counters are fed by the engine tally, arcade runs, challenges and the title page.
import type { Progress } from './progress';
import { BALLOON_LIST } from '../game/balloons';
import { TOWERS } from '../game/towers';
import { EVENTS } from '../game/events';
import { FEATURE_INFO, THEMES } from '../game/maps';
import { LADDER, TWISTS } from '../game/challenges';
import { ARCADE_GAMES } from '../arcade/registry';

export type Tier = 'bronze' | 'silver' | 'gold' | 'platinum';
export const TIERS: { id: Tier; name: string; blurb: string; color: string }[] = [
  { id: 'bronze', name: 'Bronze', blurb: 'Easy. A pulse is nearly enough', color: '#d9955a' },
  { id: 'silver', name: 'Silver', blurb: 'Takes some real effort', color: '#cfd8ea' },
  { id: 'gold', name: 'Gold', blurb: 'Hard. Bring snacks', color: '#ffd23a' },
  { id: 'platinum', name: 'Platinum', blurb: 'Legendary. Seek help', color: '#9af0ff' },
];

export interface Trophy {
  id: string; name: string; desc: string; group: string; tier: Tier; secret?: boolean;
  test: (p: Progress) => boolean;
  prog?: (p: Progress) => [number, number];
}

export interface TrophyGroup { id: string; name: string; blurb: string; icon: string; }
export const GROUPS: TrophyGroup[] = [
  { id: 'title', name: 'Title Playground', blurb: 'Yes, the menu counts. Poke everything', icon: '🎈' },
  { id: 'pops', name: 'Pop Career', blurb: 'Lifetime popping across every mode', icon: '💥' },
  { id: 'campaign', name: 'Campaign', blurb: 'Winning maps, the hard way and the weird way', icon: '🏰' },
  { id: 'build', name: 'Towers & Building', blurb: 'Place, upgrade, regret, sell', icon: '🏗️' },
  { id: 'hunt', name: 'Balloon Hunter', blurb: 'Every balloon species, personally ended', icon: '🎯' },
  { id: 'maps', name: 'Maps & Gadgets', blurb: 'Portals, bridges, levers and crates', icon: '🗺️' },
  { id: 'events', name: 'World Events', blurb: 'Nature had opinions', icon: '⛈️' },
  { id: 'ladder', name: 'Challenge Ladder', blurb: 'Rules made up to annoy you', icon: '🪜' },
  { id: 'gauntlet', name: 'Gauntlet & Perk Run', blurb: 'Weekly pain and roguelite regret', icon: '🔥' },
  { id: 'modes', name: 'Modes, Curses & Quests', blurb: 'Odd rules, optional handicaps and short primers', icon: '🎭' },
  { id: 'daily', name: 'Daily Challenge', blurb: 'Showing up is half the battle', icon: '📅' },
  { id: 'arcade', name: 'Arcade Hall', blurb: 'Playing the arcade, in general', icon: '🕹️' },
  ...ARCADE_GAMES.map((g) => ({ id: 'arc:' + g.id, name: g.name, blurb: g.desc, icon: '🎮' })),
  { id: 'learn', name: 'Scholar', blurb: 'Reading the guide counts', icon: '📚' },
  { id: 'meta', name: 'Trophy Case', blurb: 'Trophies about trophies. It gets weird', icon: '🏆' },
];

const S = (p: Progress, k: string) => p.stats[k] ?? 0;
const cnt = (p: Progress, prefix: string) => { let n = 0; for (const k in p.stats) if (k.startsWith(prefix) && p.stats[k] > 0) n++; return n; };
const bestOf = (p: Progress, g: string) => Math.max(0, ...Object.entries(p.best).filter(([k]) => k === g || k.startsWith(g + ':')).map(([, v]) => v));
const wonCount = (p: Progress, diff: string) => (p.won ?? []).filter((w) => w.endsWith(':' + diff)).length;
const starsTotal = (p: Progress) => Object.values(p.chal.stars).reduce((a, b) => a + b, 0);
const plural = (n: number) => n.toLocaleString();

export const TROPHIES: Trophy[] = [];
const add = (t: Trophy) => { TROPHIES.push(t); };

/** A ladder of thresholds on a single counter. */
function fam(group: string, key: string, rows: [id: string, n: number, tier: Tier, name: string, desc: string][], secretFrom = 99) {
  rows.forEach(([id, n, tier, name, desc], i) => add({ id, name, desc, group, tier, secret: i >= secretFrom, test: (p) => S(p, key) >= n, prog: (p) => [Math.min(n, S(p, key)), n] }));
}

// ───────────────────────── Title Playground ─────────────────────────
fam('title', 'skyships', [
  ['ship1', 1, 'bronze', 'Grounded (By Me)', 'Bring down a Skyship on the title page'],
  ['ship10', 10, 'silver', 'Fleet Breaker', 'Bring down 10 Skyships'],
  ['ship50', 50, 'gold', 'Air Force Zero', 'Bring down 50 Skyships. They have families'],
  ['ship200', 200, 'platinum', 'The Sky Is Mine Now', 'Bring down 200 Skyships'],
]);
fam('title', 'behemoths', [
  ['behemoth', 1, 'silver', 'Giant Slayer', 'Pop the rare Behemoth that drifts by'],
  ['behemoth5', 5, 'gold', 'Big Game Hunter', 'Pop 5 Behemoths on the title page'],
  ['behemoth20', 20, 'platinum', 'Is It Even Safe Out There?', 'Pop 20 Behemoths'],
]);
fam('title', 'goldens', [
  ['golden', 5, 'bronze', 'Gold Digger', 'Catch 5 zipping golden balloons'],
  ['golden25', 25, 'silver', 'Midas Called, Wants His Touch Back', 'Catch 25 golden balloons'],
  ['golden100', 100, 'gold', 'Fort Knox Is Jealous', 'Catch 100 golden balloons'],
]);
fam('title', 'fireworks', [
  ['fireworks', 1, 'silver', 'Grand Finale', 'Pop all 8 title letters within 4 seconds'],
  ['fireworks5', 5, 'gold', 'Pyromaniac (Licensed)', 'Pull off the title fireworks 5 times'],
  ['fireworks25', 25, 'platinum', 'Fourth of July Every Day', 'Pull off the title fireworks 25 times'],
]);
fam('title', 'letters', [
  ['letters8', 8, 'bronze', 'Spelling Bee Dropout', 'Pop 8 title letters'],
  ['letters100', 100, 'silver', 'Illiterate on Purpose', 'Pop 100 title letters'],
  ['letters500', 500, 'gold', 'Alphabet Soup Is My Enemy', 'Pop 500 title letters'],
]);
add({ id: 'arsenal', name: 'Show-Off', desc: 'Fire every tower on the title page', group: 'title', tier: 'bronze', test: (p) => p.towerFx.length >= 6, prog: (p) => [Math.min(6, p.towerFx.length), 6] });

// ───────────────────────── Pop Career ─────────────────────────
fam('pops', 'pops', [
  ['pop100', 100, 'bronze', 'Hot Air Hobbyist', 'Pop 100 balloons anywhere'],
  ['pop500', 500, 'bronze', 'Pin Cushion', 'Pop 500 balloons'],
  ['pop1k', 1000, 'silver', 'Latex Is My Love Language', 'Pop 1,000 balloons'],
  ['pop2500', 2500, 'silver', 'Sky Janitor', 'Pop 2,500 balloons'],
  ['pop5k', 5000, 'gold', 'Balloon Boogeyman', 'Pop 5,000 balloons'],
  ['pop10k', 10000, 'gold', "Helium's Worst Nightmare", 'Pop 10,000 balloons'],
  ['pop25k', 25000, 'platinum', 'Ballooncide Specialist', 'Pop 25,000 balloons'],
  ['pop50k', 50000, 'platinum', 'Do You Even Go Outside?', 'Pop 50,000 balloons'],
  ['pop100k', 100000, 'platinum', 'Air Traffic Controller of Death', 'Pop 100,000 balloons'],
]);
fam('pops', 'runPops', [
  ['runpops1k', 1000, 'silver', 'One Run, One Thousand Regrets', 'Pop 1,000 balloons in a single map run'],
  ['runpops3k', 3000, 'gold', 'Population Control', 'Pop 3,000 balloons in a single map run'],
  ['runpops8k', 8000, 'platinum', 'That Was a Lot of Balloons', 'Pop 8,000 balloons in a single map run'],
]);

// ───────────────────────── Campaign ─────────────────────────
fam('campaign', 'wins', [
  ['win1', 1, 'bronze', "Beginner's Luck", 'Win any map'],
  ['win5', 5, 'bronze', 'Five Is a Trend', 'Win 5 maps'],
  ['win10', 10, 'silver', 'Double Digits, Double Chins', 'Win 10 maps'],
  ['win25', 25, 'gold', 'Professional Popper', 'Win 25 maps'],
  ['win50', 50, 'gold', 'Wins? In This Economy?', 'Win 50 maps'],
  ['win100', 100, 'platinum', 'Touch Grass Already', 'Win 100 maps'],
]);
const diffRows: [string, string, Tier, string[]][] = [
  ['easy', 'Easy', 'bronze', ['Training Wheels Graduate', 'Easy Peasy Lemon Squeezy', 'All Easy, All Day']],
  ['medium', 'Medium', 'silver', ['Medium Rare Victory', 'Perfectly Average Hero', 'Mediocrity Mastered']],
  ['hard', 'Hard', 'gold', ['Hard Hat Required', 'Skill Issue? Not Mine', 'Diamonds From Pressure']],
  ['expert', 'Expert', 'platinum', ['Unpoppable', 'Expert Witness', 'Absolute Menace']],
];
diffRows.forEach(([d, label, base, names], i) => {
  const steps = d === 'expert' ? [1, 10, 50] : [5, 20, 50];
  const tiers: Tier[] = d === 'easy' ? ['bronze', 'bronze', 'silver'] : d === 'medium' ? ['bronze', 'silver', 'gold'] : d === 'hard' ? ['silver', 'gold', 'platinum'] : ['gold', 'platinum', 'platinum'];
  steps.forEach((n, k) => add({
    id: d === 'expert' && k === 0 ? 'expert' : `medal_${d}${n}`, name: names[k],
    desc: n === 50 ? `Win all 50 maps on ${label}` : `Win ${n} different map${n > 1 ? 's' : ''} on ${label}`,
    group: 'campaign', tier: tiers[k], test: (p) => wonCount(p, d) >= n, prog: (p) => [Math.min(n, wonCount(p, d)), n],
  }));
  void base; void i;
});
const THEME_FUNNY = ['Meadow Mauler', 'Burnt Wood Better', 'Sand in Every Crevice', 'Frozen Assets', 'Swamp Thing (Defeated)', 'Coral Reefer Madness', 'Cavern Cave-In Survivor', 'Magma Cum Laude', 'Neon Nightmare Navigator', 'Citadel of Smugness'];
THEMES.forEach((th, i) => add({
  id: 'theme' + i, name: THEME_FUNNY[i] ?? 'Region Master', desc: `Win all 5 maps in ${th.name} (any difficulty)`, group: 'campaign', tier: i < 3 ? 'silver' : i < 7 ? 'gold' : 'platinum',
  test: (p) => { const s = new Set((p.won ?? []).map((w) => +w.split(':')[0])); for (let k = 0; k < 5; k++) if (!s.has(i * 5 + k)) return false; return true; },
  prog: (p) => { const s = new Set((p.won ?? []).map((w) => +w.split(':')[0])); let n = 0; for (let k = 0; k < 5; k++) if (s.has(i * 5 + k)) n++; return [n, 5]; },
}));
add({ id: 'allmaps', name: 'World Tour of Destruction', desc: 'Win every one of the 50 maps (any difficulty)', group: 'campaign', tier: 'platinum', test: (p) => new Set((p.won ?? []).map((w) => w.split(':')[0])).size >= 50, prog: (p) => [new Set((p.won ?? []).map((w) => w.split(':')[0])).size, 50] });
fam('campaign', 'flawless', [
  ['flawless1', 1, 'silver', 'Not a Scratch', 'Win a map without losing a single life'],
  ['flawless5', 5, 'gold', 'Suspiciously Perfect', 'Win 5 maps without losing a life'],
  ['flawless25', 25, 'platinum', 'The Balloons Never Knew Where You Lived', 'Win 25 maps without losing a life'],
]);
add({ id: 'flawlessExpert', name: 'Hacker (Allegedly)', desc: 'Win a map on Expert without losing a life', group: 'campaign', tier: 'platinum', secret: true, test: (p) => S(p, 'flawlessExpert') >= 1 });
add({ id: 'flawlessHard', name: 'Show Me Your Papers', desc: 'Win a map on Hard without losing a life', group: 'campaign', tier: 'gold', test: (p) => S(p, 'flawlessHard') >= 1 });
add({ id: 'min8', name: 'Minimalist Mayhem', desc: 'Win a map with 8 towers or fewer', group: 'campaign', tier: 'silver', test: (p) => S(p, 'min8') >= 1 });
add({ id: 'min5', name: 'Five Guys, Zero Fries', desc: 'Win a map with 5 towers or fewer', group: 'campaign', tier: 'gold', test: (p) => S(p, 'min5') >= 1 });
add({ id: 'min3', name: 'Three Amigos', desc: 'Win a map with 3 towers or fewer', group: 'campaign', tier: 'platinum', secret: true, test: (p) => S(p, 'min3') >= 1 });
add({ id: 'noUp', name: 'Raw Dogging the Upgrade Tree', desc: 'Win a map without buying a single upgrade', group: 'campaign', tier: 'gold', test: (p) => S(p, 'noUp') >= 1 });
add({ id: 'noSell', name: 'No Take-Backsies', desc: 'Win a map without selling a tower', group: 'campaign', tier: 'bronze', test: (p) => S(p, 'noSell') >= 1 });
add({ id: 'allCats', name: 'A Little Bit of Everything', desc: 'Win a map using towers from all 6 categories', group: 'campaign', tier: 'silver', test: (p) => S(p, 'allCats') >= 1 });
const CAT_FUNNY: Record<string, [string, string]> = {
  ranged: ['Pointy Purist', 'Ranged'], siege: ['Boom Goes the Dynamite Purist', 'Siege'], arcane: ['Wizard of Odd Jobs', 'Arcane'],
  tech: ['Gadget Goblin', 'Tech'], area: ['The Floor Is Lava', 'Trap'], support: ['Emotional Support Only', 'Support'],
};
Object.entries(CAT_FUNNY).forEach(([c, [name, label]]) => add({ id: 'only_' + c, name, desc: `Win a map using only ${label} towers`, group: 'campaign', tier: 'gold', test: (p) => S(p, 'only:' + c) >= 1 }));
fam('campaign', 'maxRound', [
  ['round20', 20, 'bronze', 'Round 20: Still Here', 'Reach round 20 on any map'],
  ['round40', 40, 'silver', 'Round 40: Getting Serious', 'Reach round 40'],
  ['round60', 60, 'gold', 'Round 60: Send Help', 'Reach round 60 (freeplay counts)'],
  ['round80', 80, 'gold', 'Round 80: Touching Clouds', 'Reach round 80'],
  ['round100', 100, 'platinum', 'Round 100: The Void Waves Back', 'Reach round 100'],
]);
fam('campaign', 'losses', [
  ['loss1', 1, 'bronze', 'Learning Experience', 'Lose a map. It happens to the best of us'],
  ['loss10', 10, 'silver', 'Professional Loser', 'Lose 10 maps'],
  ['loss50', 50, 'gold', 'Glutton for Punishment', 'Lose 50 maps'],
]);
fam('campaign', 'leaked', [
  ['leak100', 100, 'bronze', 'Welcome Committee', 'Let 100 lives worth of balloons through. Lifetime'],
  ['leak1k', 1000, 'silver', 'The Door Was Open', 'Let 1,000 lives worth of balloons through'],
  ['leak10k', 10000, 'gold', 'Is Anyone Even Guarding This?', 'Let 10,000 lives worth of balloons through'],
]);

// ───────────────────────── Towers & Building ─────────────────────────
fam('build', 'tPlaced', [
  ['place10', 10, 'bronze', 'Tower Tourist', 'Place 10 towers'],
  ['place50', 50, 'bronze', 'Amateur Architect', 'Place 50 towers'],
  ['place250', 250, 'silver', 'HOA Nightmare', 'Place 250 towers'],
  ['place1000', 1000, 'gold', 'Concrete Is My Cardio', 'Place 1,000 towers'],
  ['place5000', 5000, 'platinum', 'Urban Sprawl Personified', 'Place 5,000 towers'],
]);
fam('build', 'upgrades', [
  ['up10', 10, 'bronze', 'Tinkerer', 'Buy 10 upgrades'],
  ['up50', 50, 'bronze', 'Upgrade Addict', 'Buy 50 upgrades'],
  ['up250', 250, 'silver', 'Shut Up and Take My Money', 'Buy 250 upgrades'],
  ['up1000', 1000, 'gold', 'Never Satisfied', 'Buy 1,000 upgrades'],
  ['up5000', 5000, 'platinum', 'Wallet Has Left the Chat', 'Buy 5,000 upgrades'],
]);
fam('build', 'tier5', [
  ['tier1', 1, 'silver', 'Maxed Out', 'Take a tower path to tier 5'],
  ['tier5', 5, 'gold', 'Fully Loaded', 'Take 5 tower paths to tier 5'],
  ['tier25', 25, 'gold', 'Chef Kiss x25', 'Take 25 tower paths to tier 5'],
  ['tier100', 100, 'platinum', 'Peak Performance Anxiety', 'Take 100 tower paths to tier 5'],
]);
fam('build', 'sells', [
  ['sell5', 5, 'bronze', 'Buyer\'s Remorse', 'Sell 5 towers'],
  ['sell50', 50, 'silver', 'Everything Must Go!', 'Sell 50 towers'],
  ['sell250', 250, 'gold', 'Fire Sale Specialist', 'Sell 250 towers'],
]);
Object.entries(CAT_FUNNY).forEach(([c, [, label]]) => {
  const names: Record<string, [string, string]> = { ranged: ['Pointy Business', 'Sharp Dressed Mob'], siege: ['Boom Boom Pow', 'Demolition Derby'], arcane: ['Abracadabra Hands', 'Spellcheck Failed'], tech: ['Plug and Pray', 'Turn It Off and On Again'], area: ['Trap House', 'Floor Plan: Lethal'], support: ['Team Player (Barely)', 'Best Supporting Everything'] };
  fam('build', 'tCat:' + c, [
    ['cat25_' + c, 25, 'silver', names[c][0], `Place 25 ${label} towers`],
    ['cat150_' + c, 150, 'gold', names[c][1], `Place 150 ${label} towers`],
  ]);
});
const TOWER_IDS = Object.keys(TOWERS);
add({ id: 'towers10', name: 'Starter Collection', desc: 'Place 10 different tower types', group: 'build', tier: 'bronze', test: (p) => cnt(p, 'tower:') >= 10, prog: (p) => [Math.min(10, cnt(p, 'tower:')), 10] });
add({ id: 'towers25', name: 'Hoarder of Hardware', desc: 'Place 25 different tower types', group: 'build', tier: 'silver', test: (p) => cnt(p, 'tower:') >= 25, prog: (p) => [Math.min(25, cnt(p, 'tower:')), 25] });
add({ id: 'towersAll', name: "Gotta Place 'Em All", desc: `Place every one of the ${TOWER_IDS.length} tower types`, group: 'build', tier: 'platinum', test: (p) => cnt(p, 'tower:') >= TOWER_IDS.length, prog: (p) => [Math.min(TOWER_IDS.length, cnt(p, 'tower:')), TOWER_IDS.length] });
const HELLO = ['Hello, %', 'Nice to Meet You, %', '% Has Entered the Chat', 'Who Invited %?', 'Ah Yes, %'];
TOWER_IDS.forEach((id, i) => add({ id: 'tw_' + id, name: HELLO[i % HELLO.length].replace('%', TOWERS[id].name), desc: `Place a ${TOWERS[id].name} for the first time`, group: 'build', tier: 'bronze', test: (p) => S(p, 'tower:' + id) >= 1 }));

// ───────────────────────── Balloon Hunter ─────────────────────────
const BAL_BRONZE = ['% Season Is Open', 'Pop Goes the %', '% Roulette', 'Hello, %. Goodbye, %.', 'Not Another %', '% Problems'];
BALLOON_LIST.forEach((b, i) => {
  const big = b.blimp || b.mini;
  if (big) {
    add({ id: 'pop1_' + b.id, name: `${b.name}? Handled.`, desc: `Pop a ${b.name}`, group: 'hunt', tier: b.id === 'behemoth' || b.id === 'queen' ? 'gold' : 'silver', test: (p) => S(p, 'pop:' + b.id) >= 1 });
    add({ id: 'pop10_' + b.id, name: `${b.name} Exterminator`, desc: `Pop 10 ${b.name}s`, group: 'hunt', tier: 'gold', test: (p) => S(p, 'pop:' + b.id) >= 10, prog: (p) => [Math.min(10, S(p, 'pop:' + b.id)), 10] });
  } else {
    add({ id: 'pop50_' + b.id, name: BAL_BRONZE[i % BAL_BRONZE.length].replace(/%/g, b.name), desc: `Pop 50 ${b.name} balloons`, group: 'hunt', tier: 'bronze', test: (p) => S(p, 'pop:' + b.id) >= 50, prog: (p) => [Math.min(50, S(p, 'pop:' + b.id)), 50] });
  }
});
fam('hunt', 'popCamo', [
  ['camo100', 100, 'silver', 'I See You, Camo', 'Pop 100 camo balloons'],
  ['camo1000', 1000, 'gold', 'Nothing Escapes My Eyes', 'Pop 1,000 camo balloons'],
]);
fam('hunt', 'popCeramic', [
  ['ceramic100', 100, 'silver', 'Broke Some Pottery', 'Pop 100 ceramic-class balloons'],
  ['ceramic1000', 1000, 'gold', 'Bull in a China Shop', 'Pop 1,000 ceramic-class balloons'],
]);
fam('hunt', 'popGold', [
  ['gold25', 25, 'silver', 'Shiny Things Distract Me', 'Pop 25 gilded balloons'],
  ['gold250', 250, 'gold', 'Dragon Hoard Raider', 'Pop 250 gilded balloons'],
]);
add({ id: 'species10', name: 'Biodiversity Report', desc: 'Pop 10 different balloon species', group: 'hunt', tier: 'bronze', test: (p) => cnt(p, 'pop:') >= 10, prog: (p) => [Math.min(10, cnt(p, 'pop:')), 10] });
add({ id: 'species25', name: "Taxidermist's Dream", desc: 'Pop 25 different balloon species', group: 'hunt', tier: 'silver', test: (p) => cnt(p, 'pop:') >= 25, prog: (p) => [Math.min(25, cnt(p, 'pop:')), 25] });
add({ id: 'speciesAll', name: "Gotta Pop 'Em All", desc: `Pop every one of the ${BALLOON_LIST.length} balloon types`, group: 'hunt', tier: 'platinum', test: (p) => cnt(p, 'pop:') >= BALLOON_LIST.length, prog: (p) => [Math.min(BALLOON_LIST.length, cnt(p, 'pop:')), BALLOON_LIST.length] });

// ───────────────────────── Maps & Gadgets ─────────────────────────
fam('maps', 'portal', [
  ['portal10', 10, 'bronze', 'Wrong Turn at Albuquerque', 'Watch 10 balloons use a portal'],
  ['portal100', 100, 'silver', 'Frequent Flyer Miles', 'Watch 100 balloons use portals'],
  ['portal500', 500, 'gold', 'Wormhole Commuter', 'Watch 500 balloons use portals'],
]);
fam('maps', 'loopback', [
  ['loop10', 10, 'bronze', 'Deja Vu, Again', 'Watch 10 balloons get sent back through a loop portal'],
  ['loop100', 100, 'gold', 'Groundhog Day Enthusiast', 'Send 100 balloons around a loop portal'],
]);
fam('maps', 'tunnel', [
  ['tunnel10', 10, 'bronze', 'Mole Patrol', 'Watch 10 balloons duck into a tunnel'],
  ['tunnel100', 100, 'silver', 'Subterranean Homesick Balloons', 'Watch 100 balloons duck into tunnels'],
  ['tunnel500', 500, 'gold', 'Mole People Union Rep', 'Watch 500 balloons duck into tunnels'],
]);
fam('maps', 'bridgeBreak', [
  ['bridge1', 1, 'bronze', 'Bridge Over Troubled Blimps', 'Collapse a bridge under a blimp'],
  ['bridge10', 10, 'silver', 'London Bridge Is Falling Down', 'Collapse 10 bridges'],
  ['bridge50', 50, 'gold', 'Structural Engineer of Doom', 'Collapse 50 bridges'],
]);
fam('maps', 'bridgeFix', [
  ['bridgefix1', 1, 'bronze', 'Bob the Builder', 'Repair a broken bridge with a lever'],
  ['bridgefix10', 10, 'silver', 'Can We Fix It? Yes We Can', 'Repair 10 bridges'],
]);
fam('maps', 'bridgeRaise', [
  ['bridgeup1', 1, 'bronze', 'Bridge Troll', 'Raise a drawbridge on purpose'],
  ['bridgeup10', 10, 'silver', 'Toll Collector (No Tolls)', 'Raise 10 drawbridges'],
]);
fam('maps', 'lever', [
  ['lever5', 5, 'bronze', 'Pull It! Pull It!', 'Pull 5 levers'],
  ['lever50', 50, 'silver', 'Lever Enthusiast', 'Pull 50 levers'],
  ['lever250', 250, 'gold', 'Lever Is My Middle Name', 'Pull 250 levers'],
]);
fam('maps', 'cannon', [
  ['cannon5', 5, 'bronze', 'Fire in the Hole', 'Fire a map cannon 5 times'],
  ['cannon50', 50, 'silver', 'Human Cannonball Coach', 'Fire a map cannon 50 times'],
  ['cannon250', 250, 'gold', 'Artillery Hobbyist', 'Fire a map cannon 250 times'],
]);
fam('maps', 'cannon5', [
  ['cannon5hit', 1, 'silver', 'Five for One', 'Hit 5 balloons with a single cannon shot'],
  ['cannon5hit10', 10, 'gold', 'Cluster Bomb Dad Energy', 'Hit 5 balloons with one cannon shot, 10 times'],
]);
fam('maps', 'crate', [
  ['crate5', 5, 'bronze', 'Finders Keepers', 'Grab 5 supply crates'],
  ['crate25', 25, 'silver', 'Loot Goblin', 'Grab 25 supply crates'],
  ['crate100', 100, 'gold', 'Pirate Booty Inspector', 'Grab 100 supply crates'],
  ['crate500', 500, 'platinum', 'Amazon Prime Delivery Driver', 'Grab 500 supply crates'],
]);
fam('maps', 'crate:cash', [['crate_cash10', 10, 'silver', 'Cash Money', 'Grab 10 cash crates']]);
fam('maps', 'crate:frenzy', [['crate_frenzy10', 10, 'silver', 'Caffeinated Towers', 'Grab 10 frenzy crates']]);
fam('maps', 'crate:life', [['crate_life10', 10, 'silver', 'Extra Life Hoarder', 'Grab 10 life crates']]);
fam('maps', 'pad', [
  ['pad10', 10, 'bronze', 'X Marks the Spot', 'Build 10 towers on build pads'],
  ['pad50', 50, 'silver', 'Pad Thai Enthusiast', 'Build 50 towers on build pads'],
  ['pad250', 250, 'gold', 'Landlord of the Pads', 'Build 250 towers on build pads'],
]);
fam('maps', 'unhaunt', [
  ['unhaunt1', 1, 'bronze', 'Who You Gonna Call?', 'Banish a haunting from a tower'],
  ['unhaunt10', 10, 'silver', 'Ghostbuster (Unlicensed)', 'Banish 10 hauntings'],
  ['unhaunt50', 50, 'gold', 'Exorcist Pricing Tier', 'Banish 50 hauntings'],
]);
(Object.keys(FEATURE_INFO) as (keyof typeof FEATURE_INFO)[]).forEach((f, i) => {
  const info = FEATURE_INFO[f];
  const names = ['Survived %', 'Beat % (Rudely)', '% Was Not a Problem', 'Showed % Who Is Boss', '% Never Stood a Chance'];
  add({ id: 'feat_' + f, name: names[i % names.length].replace('%', info.name), desc: `Win a map featuring: ${info.name}`, group: 'maps', tier: 'bronze', test: (p) => S(p, 'feat:' + f) >= 1 });
});
add({ id: 'feat10', name: 'Gadget Gourmand', desc: 'Win maps featuring 10 different gadgets', group: 'maps', tier: 'silver', test: (p) => cnt(p, 'feat:') >= 10, prog: (p) => [Math.min(10, cnt(p, 'feat:')), 10] });
add({ id: 'featAll', name: 'Seen It All, Popped It All', desc: 'Win maps featuring every gadget', group: 'maps', tier: 'platinum', test: (p) => cnt(p, 'feat:') >= Object.keys(FEATURE_INFO).length, prog: (p) => [cnt(p, 'feat:'), Object.keys(FEATURE_INFO).length] });

// ───────────────────────── World Events ─────────────────────────
fam('events', 'evt', [
  ['evt1', 1, 'bronze', 'Weather Report: Surprise', 'Live through a world event'],
  ['evt10', 10, 'bronze', 'Sky Is Moody', 'Live through 10 world events'],
  ['evt50', 50, 'silver', 'Mother Nature Hates Me', 'Live through 50 world events'],
  ['evt250', 250, 'gold', 'Disaster Tourist', 'Live through 250 world events'],
  ['evt1000', 1000, 'platinum', 'Doomsday Prepper Certified', 'Live through 1,000 world events'],
]);
EVENTS.forEach((e, i) => {
  const names = ['Weathered the %', 'Survived the %', '% Called. I Answered', 'Dealt With the % (Sarcastically)'];
  add({ id: 'ev_' + e.id, name: names[i % names.length].replace('%', e.name), desc: `Experience the ${e.name} world event`, group: 'events', tier: i < 7 ? 'bronze' : 'silver', test: (p) => S(p, 'evt:' + e.id) >= 1 });
});
add({ id: 'evAll', name: 'Gotta Weather Them All', desc: `Experience all ${EVENTS.length} world events`, group: 'events', tier: 'gold', test: (p) => cnt(p, 'evt:') >= EVENTS.length, prog: (p) => [cnt(p, 'evt:'), EVENTS.length] });
add({ id: 'evFlawless', name: 'Rain Delay? What Rain Delay?', desc: 'Win a map where at least 3 different events struck, losing no lives', group: 'events', tier: 'gold', test: (p) => S(p, 'evFlawless') >= 1 });
add({ id: 'evChaos', name: 'Embrace the Chaos', desc: 'Win any challenge that has chaos events turned on', group: 'events', tier: 'gold', test: (p) => S(p, 'evChaos') >= 1 });

// ───────────────────────── Challenge Ladder ─────────────────────────
add({ id: 'chal5', name: 'Mild Overachiever', desc: 'Earn 5 stars in the Challenge Ladder', group: 'ladder', tier: 'bronze', test: (p) => starsTotal(p) >= 5, prog: (p) => [Math.min(5, starsTotal(p)), 5] });
add({ id: 'chal15', name: 'Star Collector, Not Stalker', desc: 'Earn 15 stars', group: 'ladder', tier: 'silver', test: (p) => starsTotal(p) >= 15, prog: (p) => [Math.min(15, starsTotal(p)), 15] });
add({ id: 'chal30', name: 'Ladder Master', desc: 'Earn 30 stars', group: 'ladder', tier: 'gold', test: (p) => starsTotal(p) >= 30, prog: (p) => [Math.min(30, starsTotal(p)), 30] });
add({ id: 'chal45', name: 'Astronomer', desc: 'Earn 45 stars', group: 'ladder', tier: 'gold', test: (p) => starsTotal(p) >= 45, prog: (p) => [Math.min(45, starsTotal(p)), 45] });
add({ id: 'chal60', name: 'Own the Entire Galaxy', desc: 'Earn 60 stars in the Challenge Ladder', group: 'ladder', tier: 'platinum', test: (p) => starsTotal(p) >= 60, prog: (p) => [Math.min(60, starsTotal(p)), 60] });
const CLEAR_NAMES = ['Light Work', 'Pennies and Pride', 'Pins and Needles', 'Fixed and Furious', 'Rock Bottom, Rock Solid', 'Trapped Like a Rat (Me)', 'Hocus Pocus, Locus Focus', 'Eye of the Storm', 'Sneaky Business', 'Gilded Cage Match', 'Six-Pack Abs', 'Lean, Mean, Popping Machine', 'Rubble Rouser', 'Boss Fight Survivor', 'Support Group Graduate', 'Penny Pincher Supreme', 'Siege Day Afternoon', 'Gold Rush Hour', 'Perfectionist Anonymous', 'The Final Boss of Bosses'];
const PERF_NAMES = ['Light as a Feather, Hits Like a Truck', 'Budget? What Budget?', 'Pointless? Pointed.', 'Built Different (Literally)', 'Boulder Dash Champion', 'Open Sesame, Close Casket', 'Spellbound and Gagged', 'Stormtrooper Accuracy', 'Cunning Plan Achieved', 'Gilt-Free Pleasure', 'Six Shot Sixer', 'Lean on Me', 'Maze Runner Retired', 'Behemoth? More Like Beh-me-moth', 'Support Beams Everywhere', 'Stonks Only Go Up', 'Siege? Seized.', 'Storm Gilded Glory', 'Flawless Victory (Fatality)', 'Gauntlet Thrown, Gauntlet Caught'];
CLEAR_NAMES.push('Lights Out, Lights On', 'Dominoes Fall Down', 'Power Nap Denied', 'Mole Patrol', 'Smoke Cleared', 'Untied and Untangled', 'Silence Is Golden', 'Chain of Custody', 'Cunning Linguist', 'Who Laughs Last');
PERF_NAMES.push('Seeker? Barely Know Her', 'Perfect Pitch Domino', 'Fully Charged', 'Whack-a-Mole Champion', 'Mirror, Mirror, Perfect Score', 'Not a Tangle in Sight', 'Absolute Silence', 'Unbroken Chain of Excellence', 'Cunning, Beaten Flawlessly', 'Final Boss of Laughing');
CLEAR_NAMES.push('Door Number Three', 'Disaster Selected', 'Booked And Busy', 'Everywhere, Eventually', 'All Hands, Some Thumbs', 'Octopus Tamed');
PERF_NAMES.push('Triple Threat Neutralised', 'Disaster Averted, Smugly', 'Flawless Triple Booking', 'Seen It All, Stopped It All', 'Ten Thumbs Up', 'Eight Arms, Zero Leaks');
LADDER.forEach((c, i) => {
  const tier: Tier = c.diff === 'easy' ? 'bronze' : c.diff === 'medium' ? 'silver' : c.diff === 'hard' ? 'gold' : 'platinum';
  const up: Tier = tier === 'bronze' ? 'silver' : tier === 'silver' ? 'gold' : 'platinum';
  add({ id: 'lad_' + c.id, name: CLEAR_NAMES[i] ?? c.name, desc: `Clear the ladder challenge “${c.name}”`, group: 'ladder', tier, test: (p) => (p.chal.stars[c.id] ?? 0) >= 1 });
  add({ id: 'lad3_' + c.id, name: PERF_NAMES[i] ?? c.name + ' Deluxe', desc: `Earn all 3 stars on “${c.name}”`, group: 'ladder', tier: up, test: (p) => (p.chal.stars[c.id] ?? 0) >= 3, prog: (p) => [p.chal.stars[c.id] ?? 0, 3] });
});
add({ id: 'ladAll', name: 'Ladder? I Prefer the Elevator', desc: 'Clear the first 20 ladder challenges', group: 'ladder', tier: 'gold', test: (p) => LADDER.slice(0, 20).every((c) => (p.chal.stars[c.id] ?? 0) >= 1), prog: (p) => [LADDER.slice(0, 20).filter((c) => (p.chal.stars[c.id] ?? 0) >= 1).length, 20] });
const twistCount = (p: Progress) => Object.values(p.chal.twists ?? {}).filter((t) => t.length > 0).length;
add({ id: 'twist1', name: 'Plot Twist', desc: 'Win a ladder challenge with an optional twist', group: 'ladder', tier: 'silver', test: (p) => twistCount(p) >= 1 });
add({ id: 'twist3', name: 'Twisted', desc: 'Win 3 ladder challenges with an optional twist', group: 'ladder', tier: 'silver', test: (p) => twistCount(p) >= 3, prog: (p) => [Math.min(3, twistCount(p)), 3] });
add({ id: 'twist10', name: 'Pretzel Logic', desc: 'Win 10 ladder challenges with an optional twist', group: 'ladder', tier: 'gold', test: (p) => twistCount(p) >= 10, prog: (p) => [Math.min(10, twistCount(p)), 10] });
add({ id: 'twist20', name: 'M. Night Shyamalan', desc: 'Win 20 ladder challenges with a twist', group: 'ladder', tier: 'platinum', test: (p) => twistCount(p) >= 20, prog: (p) => [twistCount(p), 20] });
add({ id: 'ladAll30', name: 'Ladder? I Bought the Building', desc: 'Clear all 30 ladder challenges', group: 'ladder', tier: 'platinum', test: (p) => LADDER.every((c) => (p.chal.stars[c.id] ?? 0) >= 1), prog: (p) => [LADDER.filter((c) => (p.chal.stars[c.id] ?? 0) >= 1).length, LADDER.length] });
add({ id: 'chal90', name: 'Stars Are Not Enough', desc: 'Earn all 90 stars in the Challenge Ladder', group: 'ladder', tier: 'platinum', test: (p) => starsTotal(p) >= LADDER.length * 3, prog: (p) => [Math.min(LADDER.length * 3, starsTotal(p)), LADDER.length * 3] });
add({ id: 'twist30', name: 'Plot Twist: The Sequel', desc: 'Win all 30 ladder challenges with a twist', group: 'ladder', tier: 'platinum', test: (p) => twistCount(p) >= LADDER.length, prog: (p) => [Math.min(LADDER.length, twistCount(p)), LADDER.length] });
add({ id: 'twist3stack', name: 'Triple Twist Lutz', desc: 'Win a ladder challenge with 3 or more twists stacked', group: 'ladder', tier: 'platinum', test: (p) => S(p, 'twist3stack') >= 1 });
const TWIST_FUNNY: Record<string, string> = { seekers: 'Seeker? I Hardly Know Her', fuses: 'Short Fuse, Long Regret', smoke: 'Smoke Show', saps: 'Brownout', swift: 'Gotta Go Fast', tough: 'Ironclad Alibi', chaos: 'Chaos Agent', lean: 'Lean Cuisine', thin: 'Thin Skin, Thin Pops', frail: 'Glass Cannon Club', cunning: 'Cunning Stunts', storm: 'Storm Chaser', gilded: 'Gilded Age Survivor', rubble: 'Rock Climber', cap: 'Tight Squeeze', fixed: 'Fixed Gear Hipster' };
TWISTS.forEach((t) => add({ id: 'tw_win_' + t.id, name: TWIST_FUNNY[t.id] ?? t.name, desc: `Win a ladder challenge with the “${t.name}” twist`, group: 'ladder', tier: 'gold', test: (p) => Object.values(p.chal.twists ?? {}).some((a) => a.includes(t.id)) }));

// ───────────────────────── Gauntlet & Perk Run ─────────────────────────
const weeklyKeys = (p: Progress) => Object.keys(p.chal.weekly).filter((k) => !k.endsWith(':brutal'));
const brutalKeys = (p: Progress) => Object.keys(p.chal.weekly).filter((k) => k.endsWith(':brutal'));
const weeklyBest = (p: Progress) => Math.max(0, ...Object.values(p.chal.weekly));
add({ id: 'weekly1', name: 'Gauntlet Runner', desc: 'Score in a Weekly Gauntlet', group: 'gauntlet', tier: 'bronze', test: (p) => Object.keys(p.chal.weekly).length >= 1 });
add({ id: 'weekly5', name: 'Monday Is My Cardio', desc: 'Score in 5 different weekly gauntlets', group: 'gauntlet', tier: 'silver', test: (p) => weeklyKeys(p).length >= 5, prog: (p) => [Math.min(5, weeklyKeys(p).length), 5] });
add({ id: 'weekly15', name: 'Weekly Planner Fanatic', desc: 'Score in 15 different weekly gauntlets', group: 'gauntlet', tier: 'gold', test: (p) => weeklyKeys(p).length >= 15, prog: (p) => [Math.min(15, weeklyKeys(p).length), 15] });
add({ id: 'brutal1', name: 'Brutally Honest', desc: 'Score in a Brutal Weekly Gauntlet', group: 'gauntlet', tier: 'gold', test: (p) => brutalKeys(p).length >= 1 });
add({ id: 'brutal5', name: 'Masochist Weekly', desc: 'Score in 5 Brutal weekly gauntlets', group: 'gauntlet', tier: 'platinum', test: (p) => brutalKeys(p).length >= 5, prog: (p) => [Math.min(5, brutalKeys(p).length), 5] });
[[2500, 'weeklyS25', 'silver', 'Respectable Mess'], [4000, 'weeklyS40', 'gold', 'Top Shelf Chaos'], [5500, 'weeklyS55', 'platinum', 'Leaderboard? I AM the Leaderboard']].forEach(([n, id, t, name]) =>
  add({ id: id as string, name: name as string, desc: `Score ${plural(n as number)}+ in a weekly gauntlet`, group: 'gauntlet', tier: t as Tier, test: (p) => weeklyBest(p) >= (n as number), prog: (p) => [Math.min(n as number, weeklyBest(p)), n as number] }));
const modeKeys = (p: Progress, id: string) => Object.keys(p.chal.modes ?? {}).filter((k) => k.startsWith(id + ':')).length;
add({ id: 'mode_defl', name: 'Nothing Coming In', desc: 'Win a map in Deflation mode', group: 'modes', tier: 'silver', test: (p) => modeKeys(p, 'deflation') >= 1 });
add({ id: 'mode_pure', name: 'No Take-Backs', desc: 'Win a map in Pure Run mode', group: 'modes', tier: 'silver', test: (p) => modeKeys(p, 'pure') >= 1 });
add({ id: 'mode_heavy', name: 'Heavy Lifting', desc: 'Win a map in Heavy Blimps mode', group: 'modes', tier: 'silver', test: (p) => modeKeys(p, 'heavy') >= 1 });
add({ id: 'mode_trio', name: 'Medal Collector', desc: 'Win each of the three medal modes at least once', group: 'modes', tier: 'gold', test: (p) => ['deflation', 'pure', 'heavy'].every((m) => modeKeys(p, m) >= 1) });
add({ id: 'mode_cash', name: 'Frugal', desc: 'Win a map in Least Cash mode', group: 'modes', tier: 'silver', test: (p) => modeKeys(p, 'leastcash') >= 1 });
add({ id: 'mode_tiers', name: 'Efficient Upgrades', desc: 'Win a map in Least Tiers mode', group: 'modes', tier: 'silver', test: (p) => modeKeys(p, 'leasttiers') >= 1 });
add({ id: 'curse1', name: 'Cursed But Winning', desc: 'Win a Perk Run with a curse', group: 'modes', tier: 'silver', test: (p) => (p.stats.curseWins ?? 0) >= 1 });
add({ id: 'curse3', name: 'Triple Cursed', desc: 'Win a Perk Run with three or more curses', group: 'modes', tier: 'platinum', test: (p) => (p.stats.curse3Wins ?? 0) >= 1 });
add({ id: 'quest1', name: 'Primer Passed', desc: 'Finish a quest', group: 'modes', tier: 'bronze', test: (p) => Object.keys(p.chal.modes ?? {}).filter((k) => k.startsWith('quest-')).length >= 1 });
add({ id: 'quest10', name: 'Well Read', desc: 'Finish all ten quests', group: 'modes', tier: 'gold', test: (p) => new Set(Object.keys(p.chal.modes ?? {}).filter((k) => k.startsWith('quest-')).map((k) => k.split(':')[0])).size >= 10 });
add({ id: 'rank10', name: 'Rank and File', desc: 'Reach Command Rank 10', group: 'modes', tier: 'gold', test: (p) => (p.stats.cxp ?? 0) >= 18929 });
add({ id: 'run1', name: 'Perk Collector', desc: 'Finish a Perk Run with a score of 4000+', group: 'gauntlet', tier: 'silver', test: (p) => p.chal.run >= 4000, prog: (p) => [Math.min(4000, p.chal.run), 4000] });
add({ id: 'run1k', name: 'Perk Curious', desc: 'Score 1,000+ in a Perk Run', group: 'gauntlet', tier: 'bronze', test: (p) => p.chal.run >= 1000, prog: (p) => [Math.min(1000, p.chal.run), 1000] });
add({ id: 'run8k', name: 'Perk-ing Magnificent', desc: 'Score 8,000+ in a Perk Run', group: 'gauntlet', tier: 'platinum', test: (p) => p.chal.run >= 8000, prog: (p) => [Math.min(8000, p.chal.run), 8000] });
add({ id: 'runHard1', name: 'Hardcore Hero', desc: 'Score in a Hardcore Perk Run', group: 'gauntlet', tier: 'gold', test: (p) => (p.chal.variants['run:hardcore'] ?? 0) > 0 });
add({ id: 'runHard3k', name: 'Hardcore? More Like Hard-Dead-Core', desc: 'Score 3,000+ in a Hardcore Perk Run', group: 'gauntlet', tier: 'platinum', test: (p) => (p.chal.variants['run:hardcore'] ?? 0) >= 3000 });
add({ id: 'runSprint1', name: 'Sprint to the Finish', desc: 'Score in a Sprint Perk Run', group: 'gauntlet', tier: 'bronze', test: (p) => (p.chal.variants['run:sprint'] ?? 0) > 0 });
add({ id: 'runSprint2k', name: 'Usain Bolt Called', desc: 'Score 2,000+ in a Sprint Perk Run', group: 'gauntlet', tier: 'gold', test: (p) => (p.chal.variants['run:sprint'] ?? 0) >= 2000 });
fam('gauntlet', 'perks', [
  ['perk10', 10, 'bronze', 'Faustian Bargain Shopper', 'Take 10 perks across Perk Runs'],
  ['perk50', 50, 'silver', 'Read the Fine Print? Never', 'Take 50 perks across Perk Runs'],
  ['perk200', 200, 'gold', 'Cursed Collection Complete', 'Take 200 perks across Perk Runs'],
]);

// ───────────────────────── Daily ─────────────────────────
fam('daily', 'dailies', [
  ['daily1', 1, 'bronze', 'Daily Dose', 'Complete a daily challenge'],
  ['daily5', 5, 'bronze', 'High Five Friday (Any Day)', 'Complete 5 daily challenges'],
  ['daily15', 15, 'silver', 'Habit Forming', 'Complete 15 daily challenges'],
  ['daily30', 30, 'gold', 'Monthly Subscription', 'Complete 30 daily challenges'],
  ['daily60', 60, 'gold', 'Is This a Cult?', 'Complete 60 daily challenges'],
  ['daily100', 100, 'platinum', 'Employee of the Month, Every Month', 'Complete 100 daily challenges'],
]);
([[3, 'streak3', 'bronze', 'On a Roll'], [7, 'streak7', 'silver', 'Seven-Day Weekend'], [14, 'streak14', 'gold', 'Two Weeks Notice (Ignored)'], [30, 'streak30', 'platinum', 'Duolingo Owl Is Proud']] as [number, string, Tier, string][]).forEach(([n, id, t, name]) =>
  add({ id, name, desc: `Complete daily challenges ${n} days in a row`, group: 'daily', tier: t, test: (p) => p.daily.streak >= n, prog: (p) => [Math.min(n, p.daily.streak), n] }));

// ───────────────────────── Arcade Hall ─────────────────────────
fam('arcade', 'arcadePlays', [
  ['arcade1', 1, 'bronze', 'Coin-Op', 'Play an arcade game'],
  ['arcade25', 25, 'bronze', 'Quarter Muncher', 'Play 25 arcade rounds'],
  ['arcade100', 100, 'silver', 'Arcade Rat', 'Play 100 arcade rounds'],
  ['arcade500', 500, 'gold', 'Lives at the Arcade', 'Play 500 arcade rounds'],
  ['arcade2000', 2000, 'platinum', 'The Arcade Owns Me', 'Play 2,000 arcade rounds'],
]);
add({ id: 'arcadeAll', name: 'Arcade Regular', desc: `Play all ${ARCADE_GAMES.length} arcade games`, group: 'arcade', tier: 'silver', test: (p) => p.played.length >= ARCADE_GAMES.length, prog: (p) => [Math.min(ARCADE_GAMES.length, p.played.length), ARCADE_GAMES.length] });
const TOTAL_MODES = ARCADE_GAMES.reduce((a, g) => a + g.modes.length, 0);
add({ id: 'arcadeModes', name: 'Try Everything Once', desc: `Play every one of the ${TOTAL_MODES} arcade modes`, group: 'arcade', tier: 'gold', test: (p) => modesPlayed(p) >= TOTAL_MODES, prog: (p) => [modesPlayed(p), TOTAL_MODES] });
function modesPlayed(p: Progress) { let n = 0; for (const g of ARCADE_GAMES) for (const m of g.modes) if (S(p, `playm:${g.id}:${m.id}`) > 0) n++; return n; }
add({ id: 'arcadeGold', name: 'Gold in Everything', desc: 'Earn a Gold arcade score trophy in 8 different games', group: 'arcade', tier: 'platinum', test: (p) => ARCADE_GAMES.filter((g) => !!p.ach['arcgold_' + g.id]).length >= 8, prog: (p) => [ARCADE_GAMES.filter((g) => !!p.ach['arcgold_' + g.id]).length, 8] });
add({ id: 'arcadePlat', name: 'Arcade Overlord', desc: 'Earn a Platinum arcade score trophy in any 4 games', group: 'arcade', tier: 'platinum', test: (p) => ARCADE_GAMES.filter((g) => !!p.ach['arcplat_' + g.id]).length >= 4, prog: (p) => [ARCADE_GAMES.filter((g) => !!p.ach['arcplat_' + g.id]).length, 4] });

// Per-game arcade trophies. Silver thresholds are the originals; the rest scale from them.
interface ArcRow { id: string; silverId: string; steps: [number, number, number, number]; names: [string, string, string, string]; unit: string; }
const ARC: ArcRow[] = [
  { id: 'rush', silverId: 'rush150', steps: [60, 150, 300, 500], unit: 'points', names: ['Mild Rush', 'Rush Hour', 'Rush Hour 3 (Worse)', 'Gotta Pop Fast'] },
  { id: 'slicer', silverId: 'slicer60', steps: [25, 60, 120, 200], unit: 'slices', names: ['Butter Knife', 'Sky Samurai', 'Ginsu Master', 'Fruit Ninja Sues Me'] },
  { id: 'towerpop', silverId: 'tower80', steps: [30, 80, 140, 220], unit: 'pops', names: ['Lucky Shot', 'Trick Shot', 'Bank Shot Bandit', 'Annie Oakley Jr.'] },
  { id: 'siege', silverId: 'siege', steps: [150, 400, 900, 1800], unit: 'damage', names: ['Airship Annoyer', 'Siege Breaker', 'Zeppelin Wrecker', 'Hindenburg Was Me'] },
  { id: 'match', silverId: 'match2k', steps: [800, 2000, 4500, 9000], unit: 'points', names: ['Three Is a Crowd', 'Cluster Buster', 'Combo Breaker (Reversed)', 'Candy Crush Who?'] },
  { id: 'darts', silverId: 'darts40', steps: [15, 40, 70, 110], unit: 'points', names: ['Pub Rookie', 'Sharpshooter', 'Robin Hood Impression', 'Bullseye Is My Middle Name'] },
  { id: 'pump', silverId: 'pump', steps: [400, 800, 1300, 1500], unit: 'points', names: ['Barely Inflated', 'Hot Air', 'Lungs of Steel', "Don't Pop Under Pressure"] },
  { id: 'memory', silverId: 'memory', steps: [4, 10, 16, 25], unit: 'notes', names: ['Hummed Along', 'Perfect Pitch', 'Mozart Jr.', 'Goldfish Memory? Not Me'] },
  { id: 'breakout', silverId: 'breakout', steps: [40, 120, 300, 600], unit: 'points', names: ['Brick Tapper', 'Wall Breaker', 'Pink Floyd Approved', 'Another Brick Fell'] },
  { id: 'dash', silverId: 'dash', steps: [8, 25, 50, 90], unit: 'points', names: ['Flappy Beginner', 'Threading the Needle', 'Needle in a Haystack Specialist', 'Gap Year Veteran'] },
  { id: 'orbit', silverId: 'orbit', steps: [100, 300, 700, 1500], unit: 'points', names: ['Rookie Gunner', 'Core Keeper', 'Space Cadet Honors', 'Sun Is Just a Light Bulb'] },
  { id: 'serpent', silverId: 'serpent', steps: [15, 40, 80, 150], unit: 'points', names: ['Garden Snake', 'Long Noodle', 'Anaconda Don\'t', 'Nokia 3310 Flashbacks'] },
  { id: 'beat', silverId: 'beat', steps: [100, 250, 500, 900], unit: 'points', names: ['Clap on One and Three', 'On Beat', 'Rhythm Nation', 'Metronome Is Scared of Me'] },
  { id: 'chain', silverId: 'chain', steps: [100, 300, 600, 1000], unit: 'points', names: ['Small Dominos', 'Domino Effect', 'Butterfly Effect', 'Rube Goldberg Approved'] },
  { id: 'whack', silverId: 'whack', steps: [30, 80, 150, 250], unit: 'points', names: ['Gentle Tapper', 'Whack Attack', 'Mole Mauler', 'Carnival Legend'] },
  { id: 'emp', silverId: 'emp', steps: [60, 150, 300, 550], unit: 'points', names: ['Faraday Cage Rookie', 'Surge Protector', 'Lightning Rod Licensed', 'EMP? Never Heard of Her'] },
  { id: 'mirage', silverId: 'mirage', steps: [25, 60, 110, 180], unit: 'points', names: ['Seeing Things', 'Eagle Eye', 'Trust Nothing', 'Reality Check Passed'] },
  { id: 'raid', silverId: 'raid', steps: [120, 300, 600, 1000], unit: 'points', names: ['Petty Crime Stopper', 'Loot Recovery Agent', 'Thief-Taker General', 'Crime Does Not Pay (You Do)'] },
  { id: 'vault', silverId: 'vault', steps: [100, 250, 500, 900], unit: 'points', names: ['Night Watch Trainee', 'Vault Keeper', 'Combination Is Hunter2', 'Bank Heist? Not on My Shift'] },
  { id: 'roulette', silverId: 'roulette', steps: [200, 600, 1400, 3000], unit: 'points', names: ['Small Stakes', 'High Roller', 'Counting Cards (Allowed Here)', 'The House Fears Me'] },
  { id: 'heist', silverId: 'heist', steps: [150, 450, 1000, 2000], unit: 'points', names: ['Foot Patrol', 'Hot Pursuit', 'Getaway Car Denied', 'Cops and Robbers: Cops Win'] },
  { id: 'lockpick', silverId: 'lockpick', steps: [100, 300, 700, 1400], unit: 'points', names: ['Padlock Enthusiast', 'Locksmith Apprentice', 'Unpickable', 'Houdini Takes Notes'] },
  { id: 'sorter', silverId: 'sorter', steps: [15, 40, 80, 150], unit: 'balloons', names: ['Sorted Socks Only', 'Sorting Hat', 'Marie Kondo Would Weep', 'OCD? More Like OCD-Win'] },
  { id: 'juggle', silverId: 'juggle', steps: [40, 120, 300, 600], unit: 'points', names: ['Hacky Sack Hobbyist', 'Never Touches the Ground', 'Circus Act', 'Gravity Files a Complaint'] },
  { id: 'mirror', silverId: 'mirror', steps: [30, 80, 160, 280], unit: 'points', names: ['Seeing Double', 'Twin Peaks', 'Both Hands, Both Brains', 'Reflections Never Miss'] },
];
const TIER_SEQ: Tier[] = ['bronze', 'silver', 'gold', 'platinum'];
ARC.forEach((r) => {
  const g = ARCADE_GAMES.find((x) => x.id === r.id)!;
  const group = 'arc:' + r.id;
  r.steps.forEach((n, i) => {
    const id = i === 1 ? r.silverId : i === 0 ? `arcb_${r.id}` : i === 2 ? `arcgold_${r.id}` : `arcplat_${r.id}`;
    add({ id, name: r.names[i], desc: `Score ${plural(n)}${r.unit === 'points' ? '' : ' ' + r.unit}${r.unit === 'points' ? ' points' : ''} in ${g.name} (any mode)`, group, tier: TIER_SEQ[i], test: (p) => bestOf(p, r.id) >= n, prog: (p) => [Math.min(n, bestOf(p, r.id)), n] });
  });
  const plays: [number, Tier, string][] = [[1, 'bronze', `Tourist: ${g.name}`], [10, 'silver', `Regular at ${g.name}`], [50, 'gold', `${g.name} Is My Whole Personality`]];
  plays.forEach(([n, t, name]) => add({ id: `arcp${n}_${r.id}`, name, desc: `Play ${g.name} ${n} time${n > 1 ? 's' : ''}`, group, tier: t, test: (p) => S(p, 'play:' + r.id) >= n, prog: (p) => [Math.min(n, S(p, 'play:' + r.id)), n] }));
  g.modes.forEach((m, mi) => {
    if (mi === 0) return;
    add({ id: `arcm_${r.id}_${m.id}`, name: `${g.name}: ${m.name}, Why Not`, desc: `Play ${g.name} in ${m.name} mode`, group, tier: 'bronze', test: (p) => S(p, `playm:${r.id}:${m.id}`) > 0 });
    const need = Math.max(3, Math.round(r.steps[1] * 0.5));
    add({ id: `arcms_${r.id}_${m.id}`, name: `${m.name} Mode Showoff`, desc: `Score ${plural(need)}+ in ${g.name} (${m.name} mode)`, group, tier: 'silver', test: (p) => (p.best[`${r.id}:${m.id}`] ?? 0) >= need, prog: (p) => [Math.min(need, p.best[`${r.id}:${m.id}`] ?? 0), need] });
  });
});

// ───────────────────────── Scholar ─────────────────────────
const st = (p: Progress, k: string) => p.stats[k] ?? 0;
add({ id: 'readHist', name: 'Time Traveller', desc: 'Open the History screen', group: 'learn', tier: 'bronze', test: (p) => st(p, 'histVisit') >= 1 });
add({ id: 'histTabs', name: 'Historian', desc: 'Visit every tab of the History screen', group: 'learn', tier: 'silver', test: (p) => ['time', 'top', 'more', 'people', 'quiz', 'why'].every((t) => st(p, 'histTab:' + t) >= 1), prog: (p) => [['time', 'top', 'more', 'people', 'quiz', 'why'].filter((t) => st(p, 'histTab:' + t) >= 1).length, 6] });
add({ id: 'glossary', name: 'Looked It Up', desc: 'Search the glossary', group: 'learn', tier: 'bronze', test: (p) => st(p, 'glossSearch') >= 1 });
add({ id: 'quizG8', name: 'Pop Quiz', desc: 'Score 8 or more on the How to Play quiz', group: 'learn', tier: 'silver', test: (p) => st(p, 'quiz:guide') >= 8, prog: (p) => [Math.min(8, st(p, 'quiz:guide')), 8] });
add({ id: 'quizG10', name: 'Teacher\'s Pet', desc: 'Score 10 out of 10 on the How to Play quiz', group: 'learn', tier: 'gold', test: (p) => st(p, 'quiz:guide') >= 10, prog: (p) => [Math.min(10, st(p, 'quiz:guide')), 10] });
add({ id: 'quizH8', name: 'History Buff', desc: 'Score 8 or more on the history quiz', group: 'learn', tier: 'silver', test: (p) => st(p, 'quiz:hist') >= 8, prog: (p) => [Math.min(8, st(p, 'quiz:hist')), 8] });
add({ id: 'quizH10', name: 'Professor of Popping', desc: 'Score 10 out of 10 on the history quiz', group: 'learn', tier: 'gold', test: (p) => st(p, 'quiz:hist') >= 10, prog: (p) => [Math.min(10, st(p, 'quiz:hist')), 10] });
add({ id: 'quizBoth', name: 'Valedictorian', desc: 'Get a perfect score on both quizzes', group: 'learn', tier: 'platinum', test: (p) => st(p, 'quiz:guide') >= 10 && st(p, 'quiz:hist') >= 10 });
add({ id: 'practice', name: 'Graduate', desc: 'Finish the guided practice round', group: 'learn', tier: 'bronze', test: (p) => st(p, 'practiceDone') >= 1 });

// ───────────────────────── Trophy Case ─────────────────────────
fam('meta', 'hints', [
  ['hint1', 1, 'bronze', 'Asking for Directions', 'Use the Hint button for the first time'],
  ['hint10', 10, 'bronze', 'Phone a Friend', 'Use the Hint button 10 times'],
  ['hint50', 50, 'silver', 'Can You Just Tell Me What to Do?', 'Use the Hint button 50 times'],
  ['hint200', 200, 'gold', 'Hint Button Is My Co-Pilot', 'Use the Hint button 200 times'],
]);
const earned = (p: Progress) => Object.keys(p.ach).length;
const nTotal = () => TROPHIES.length;
([[10, 'bronze', 'Participation Ribbon'], [25, 'bronze', 'Shelf Starter'], [50, 'silver', 'Trophy Shelf Is Filling Up'], [100, 'silver', 'Display Case Required'], [150, 'gold', 'Needs Its Own Room'], [250, 'gold', 'Museum Curator'], [350, 'platinum', 'Smithsonian Called']] as [number, Tier, string][]).forEach(([n, t, name]) =>
  add({ id: 'meta' + n, name, desc: `Earn ${n} trophies`, group: 'meta', tier: t, test: (p) => earned(p) >= n, prog: (p) => [Math.min(n, earned(p)), n] }));
TIER_SEQ.forEach((t) => {
  const names = { bronze: 'Bronze Age', silver: 'Silver Lining', gold: 'All That Glitters', platinum: 'Platinum Album' } as Record<Tier, string>;
  add({ id: 'metaAll_' + t, name: names[t], desc: `Earn every ${t[0].toUpperCase() + t.slice(1)} trophy`, group: 'meta', tier: t === 'bronze' ? 'gold' : 'platinum', test: (p) => TROPHIES.filter((x) => x.tier === t && x.id !== 'metaAll_' + t && !x.id.startsWith('metaAll_') && x.id !== 'completion').every((x) => !!p.ach[x.id]) });
});
add({ id: 'completion', name: 'Completionist, You Absolute Maniac', desc: 'Earn every other trophy. All of them. Yes, really', group: 'meta', tier: 'platinum', test: (p) => TROPHIES.every((x) => x.id === 'completion' || !!p.ach[x.id]), prog: (p) => [Math.min(nTotal() - 1, earned(p)), nTotal() - 1] });

export const TROPHY_BY_ID: Record<string, Trophy> = Object.fromEntries(TROPHIES.map((t) => [t.id, t]));
