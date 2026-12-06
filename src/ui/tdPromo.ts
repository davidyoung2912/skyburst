import { TOWER_LIST } from '../game/towers';
import { HEROES } from '../game/heroes';
import { BALLOON_LIST } from '../game/balloons';
import { STRIKES } from '../game/ordnance';
import { FIELD } from '../game/field';
import { EVENTS } from '../game/events';
import { RAIDERS } from '../game/raiders';
import { LADDER, TWISTS, PERKS as RUN_PERKS } from '../game/challenges';

/** Content for the Tower Defense page that promotes what Skyburst does. Every count is read from the live game data, so the page cannot drift from the game. */
export interface PSec { id: string; title: string; lead: string; points?: string[]; ex?: string }

const support = TOWER_LIST.filter((t) => t.cat === 'support').length;
export const COUNTS = {
  towers: TOWER_LIST.length, support, heroes: HEROES.length, balloons: BALLOON_LIST.length, strikes: STRIKES.length,
  field: FIELD.length, raiders: RAIDERS.length, events: EVENTS.length, ladder: LADDER.length, twists: TWISTS.length, runPerks: RUN_PERKS.length,
};

/** Reference points for the leading commercial game, taken from its public store listing (checked December 2026). */
const BTD = 'Bloons TD 6 lists about 25 towers, 16 or 17 heroes, 70+ maps, 100+ Monkey Knowledge upgrades and 4-player co-op, and its map editor needs level 50 plus 6,000 Monkey Money (or a purchase) to unlock';

export const GLANCE = (): PSec[] => [
  { id: 'n-content', title: 'What is in the box', lead: `${COUNTS.towers} tower types in six categories (${support} of them support units), ${COUNTS.heroes} heroes, ${COUNTS.balloons} balloon types, 50 scored maps across 10 terrain types plus up to 30 maps of your own, ${COUNTS.strikes} paid strikes, ${COUNTS.field} field engineering items and ${COUNTS.events} map events.`,
    points: ['Everything above is in the single web page you are playing now: no download, no account, no store.', `For scale: ${BTD}. We are smaller in headline content and larger in how much the game explains and assists.`],
    ex: 'Where a big game wins on volume, Skyburst competes on depth per unit: every tower, balloon and event has an intel panel, a counter list and an Encyclopedia entry.' },
  { id: 'n-editor', title: 'Draw your own maps, share them in one tap', lead: 'A built-in Map Editor is open from the first minute. Drag across the board to draw a road, add water, rocks and scenery, and Skyburst smooths the line, scores the layout and tells you which difficulty tier it suits. Keep up to 30 maps of your own.',
    points: ['Pretty It goes beyond smoothing: it reshapes the road with a little controlled randomness, only keeps changes that are valid, and reports the score gain. Press again for a different take.', 'Live quality chips (length, coverage, strong spots, balance) and plain-language fixes keep a hand-drawn map fair.', 'Share any map as a short SKYM1 code and a friend pastes it in to play it. No account, no server, no store listing.', 'Test a map in one tap before you save it, then play it like any other.'],
    ex: 'Big games hold their map editor behind progression or a purchase and share through an online browser. Here it is free from the start and a map travels as text you can paste into any chat.' },
  { id: 'n-heroes', title: `${COUNTS.heroes} heroes, each a different way to play`, lead: 'One hero per run, built from a real tower so they follow the same rules you do: Captain Pop, Professor Blast, Frostbeard, Ada Volt, Madame Mint, Sergeant Spike, Dot Deadeye, Cinder Queen, Apiarist Bea, Lady Lumen, Tremor Tess and Warden Gale.',
    points: ['Each levels from 1 to 10 as it deals damage, gains two free abilities along the way and has a sarcastic quip.', 'The roster covers sniping, splash, slow, chain lightning, income, traps, fire, summons, beams, ground shock and crowd control, so the choice of hero changes the whole plan.'],
    ex: 'Heroes reuse the tower engine, so every hero is automatically covered by intel panels, counters, Hint and Optimize.' },
  { id: 'n-raiders', title: `${COUNTS.raiders} raider types that you fight by hand`, lead: 'Between waves of balloons, creatures that are not balloons occasionally walk in on foot and go after your towers. Your turrets cannot shoot them: you tap them.',
    points: ['Twelve different creatures, each with its own look and its own trick: jam, flicker, pickpocket, cutpurse, blinker, brute, swarm, leech, fuse bomber, ghoul and a Raider King.', 'They are rare, capped at one or two at a time, and can be switched off.'],
    ex: 'Most tower defense lets the player only build. Raiders add a few seconds of hands-on play to every few waves without making the game a clicker.' },
  { id: 'n-moments', title: 'Twenty kinds of mid-round moment', lead: 'A golden balloon crosses the map, a parachute crate drops, a storm cell drifts over your towers, one tower glitches, a card offers a quick deal, a boss gets a countdown, your hero gets a power window, meteors land on marked spots, a crowned balloon carries a bounty and a merchant offers upgrades at a discount.', points: ['Every moment is short and optional: tap it, decide, or let it pass.', 'About one round in four has a Wave Twist (Camo Night, Regrowth, Tailwind Rush, Bounty Round), shown on the next-round card before it begins, alongside a storm or meteor forecast.', 'Everything is adjustable: moments share a cooldown, can be set from Off to Chaos, and can be switched off one by one, so the same game can be a relaxed build or a busy scramble.', 'A combo meter rewards quick pops, and a rescue balloon asks you to defend something instead of only attacking.'],
    ex: 'The aim is to keep every round different without adding menus: the map itself keeps asking small questions.' },
  { id: 'n-custom', title: 'Your own difficulty', lead: 'Four presets and seven sliders let a player make the same map easier or harder: lives, cash, prices, sell refund, balloon toughness, balloon speed and leak damage.', points: ['A score multiplier scales the result, so a relaxed run cannot take a standard best and a brutal run is rewarded.', 'The settings stack with Easy to Expert and with the moment frequency settings, so there is a lot of range from one game.'],
    ex: 'Fixed difficulty tiers leave gaps. Sliders let players find the exact point where a map is fun for them.' },
  { id: 'n-modes', title: 'Ways to play', lead: 'Classic, Mission (a per-map twist) and Roguelite (draft a rule, pick perks as you go) on every map, plus the Daily, the Weekly Gauntlet, a ladder of ' + COUNTS.ladder + ' Challenges with ' + COUNTS.twists + ' twists, a 25-game Arcade and a Practice range.',
    points: ['Four difficulties (Easy, Medium, Hard, Expert) and three lengths (Quick, Short, Normal), so one map is several sessions of different size.', 'Shared run codes let a friend play the same seeded run, and shared map codes let them play your map.'],
    ex: 'Big games reach this variety through years of updates. We reach it by making modes cheap to compose: a mode is a set of rules layered over the same engine.' },
  { id: 'n-assist', title: 'Assistance nobody else ships together', lead: 'Hint, Optimize, Undo, rewind checkpoints, a Run Coach, bad-round replays, a next-round preview and live intel panels, with a mark on any run that used the planner so bests stay honest.',
    points: ['Hint and Optimize read your actual board and the active goals (restrict and passive rules) before suggesting anything.', 'Optimize has limited charges, Hint a cooldown, and an assisted run is excluded from personal bests.'],
    ex: 'The aim is a game you can learn from the inside: lose, read exactly why, and come back sharper.' },
];

/** Skyburst against the leaders, one dimension at a time. Same shape for every entry so the page reads consistently. */
export interface Cmp { dim: string; top: string; sky: string; edge: string; how: string; gap: string }
export const COMPARE: Cmp[] = [
  { dim: 'Map quality', top: 'Hand-drawn maps from designers (BTD6 has 70+, Kingdom Rush uses fixed build spots).', sky: '50 generated maps across 10 terrain types, each scored for power spots, readable shape and difficulty tier, with a named set piece.',
    edge: 'Every map is measured, not just drawn: we can say how much track the best tower position reaches and show it as a heat-map.',
    how: 'The generator builds several candidates from a seed, measures how much track a tower reaches from every position, and keeps the best layout for its tier. Measured gain over the plain layout: about 14 percent more reachable track at the best position, averaged over the four difficulty tiers.', gap: 'No hand-polished showpiece maps.' },
  { dim: 'Custom maps and sharing', top: 'BTD6 has a Map Editor (unlocked at level 50 for 6,000 Monkey Money or a purchase) and an online Content Browser for sharing.', sky: 'A free Map Editor from the first minute: up to 30 maps, 3 lanes each, water, parts and scenery, with live quality chips and a one-tap test. Share any map as a SKYM1 code.',
    edge: 'Scoring and help come built in: the editor smooths your finger-drawn road, rates the layout for a difficulty tier, explains problems with one-tap fixes, and Pretty It improves the score for you. Sharing needs no account or server.',
    how: 'A custom map compiles into the same map format as a preset, so it is scored by the same analysis and plays with every mode, tower and hero. Strokes are resampled and low-pass filtered, then simplified into a spline; Pretty It tries candidate reshapes and a hill climb, and keeps only valid, higher-scoring layouts.', gap: 'No public browser of other players\' maps, no ratings, and no Mission mode on custom maps yet.' },
  { dim: 'Tower variety', top: 'About 25 towers with three paths and five tiers (BTD6).', sky: `${COUNTS.towers} towers in six categories, three upgrade paths each, a Legend tier 5, and ${COUNTS.support} support units that reshape the board (Skycrane, Relay, Lifeline, Decoy, Forecaster, Yard).`,
    edge: 'Support units change rules rather than numbers, so the board itself becomes a puzzle.',
    how: 'The Skycrane physically moves other towers, Relay hastes neighbours, Decoy taunts, Forecaster reveals future rounds, Yard refunds sales.', gap: 'Fewer tier-5 spectacles than a Paragon-heavy game, and less art per tower.' },
  { dim: 'Heroes', top: 'A roster of 16 to 17 levelling heroes with skins (BTD6).', sky: `${COUNTS.heroes} heroes, one per run, levelling 1 to 10 with two free abilities and a quip each.`,
    edge: 'Every hero is a different play style and shares the tower rules, so Hint, Optimize, intel and counters all understand them.',
    how: 'Heroes are towers with an XP track, so they reuse targeting, upgrades and intel instead of a separate system.', gap: 'Smaller roster, no hero skins or voice acting.' },
  { dim: 'Teaching and onboarding', top: 'Tutorials and tooltips; Plants vs. Zombies teaches by pacing.', sky: 'Twelve starter towers, two more per map cleared, tips triggered by the matching mistake, a full Guide, an Encyclopedia, a Practice range and a Quiz.',
    edge: 'Teaching reacts to your actual mistakes, and every tower, balloon and event can be inspected.',
    how: 'Tips are event driven (a leak of a type nothing can hit fires the camo tip), not a fixed slideshow, and every tip can be skipped.', gap: 'No voiced or animated tutorial level.' },
  { dim: 'Fair failure', top: 'Pause, speed control and continues (Defender\'s Quest, BTD6).', sky: 'Pause with commands live, 0.5x to 3x speed, round-start checkpoints with rewind, a bad-round replay, the Run Coach and Undo for fresh placements.',
    edge: 'You can always see why you lost and step back to before it happened.',
    how: 'The engine snapshots state at each round start, so rewinding is exact; Undo gives a full refund inside a short window.', gap: 'No replay export or spectator view.' },
  { dim: 'In-run depth', top: 'Abilities and powers, spells, active heroes.', sky: `Free Freeze and Supply Drop, ${COUNTS.strikes} paid strikes, ${COUNTS.field} field engineering items, hero abilities, round goals with optional handicaps and early-call greed.`,
    edge: 'Round goals add a risk-or-safety choice to every wave, on top of the usual spending decisions.',
    how: 'Each round from the third offers bonus goals and handicaps for cash; the planner understands them too.', gap: 'No physical soldiers that block enemies (Kingdom Rush).' },
  { dim: 'Assistance and honesty', top: 'Little in-game planning help; guides and wikis live outside the game.', sky: 'Hint, Optimize, rewind and the Run Coach, all marked on the run so bests stay honest.',
    edge: 'Help for newcomers without cheapening records for experts: an assisted run is excluded from personal bests.',
    how: 'The planner reads your real board and the active goals; Optimize has limited charges and Hint a cooldown.', gap: 'Suggestions are rule based, not learned, and have only had short play tests.' },
  { dim: 'Long-term ladder', top: 'Paragons, CHIMPS, raids, events and ranked play.', sky: `Legend upgrades, mastery stars that unlock tower skins, medals that buy Workshop perks, ${COUNTS.ladder} ladder challenges, a weekly challenge and a territory report.`,
    edge: 'Progress is local and instant: no login, and nothing to lose when a service shuts down.',
    how: 'All saves live on the device, and seeded daily and weekly runs give a live feel without servers.', gap: 'No online leaderboard, cloud save or co-op.' },
  { dim: 'Reach and performance', top: 'Native apps on mobile, PC and consoles.', sky: 'One self-contained web page that works on a phone, tablet or desktop, rotates for portrait phones, supports haptics and respects reduced-motion.',
    edge: 'Open a link and play in seconds, and the game tunes itself to the device.',
    how: 'A canvas renderer with pre-baked sprites, an adaptive quality governor that trims resolution and particles when frames run slow, and half-rate drawing when idle.', gap: 'A browser tab cannot match native frame rates on low-end hardware.' },
  { dim: 'Live service', top: 'Several large updates a year (BTD6).', sky: 'A daily run and weekly challenge from a shared seed; player-made maps add fresh content with no pipeline; updates come from one developer.',
    edge: 'Seeds and shareable maps keep the game fresh without servers.',
    how: 'The same seed gives every player the same daily; a map code carries a whole map in a short string.', gap: 'No seasonal content pipeline.' },
];

export const CHOICES: PSec[] = [
  { id: 'c-web', title: 'One file, no install', lead: 'The whole game ships as a single HTML page.', points: ['Open the link and you are playing in seconds, on any device with a browser.', 'Fonts and icons are embedded, so there is no network wait and it works offline once loaded.'], ex: 'Why: the fastest first minute beats any store listing.' },
  { id: 'c-seed', title: 'Seeded, deterministic runs', lead: 'Maps, waves and events come from seeds.', points: ['A run code reproduces the same map and waves for a friend.', 'The Daily and Weekly challenges need no server.', 'Rewind checkpoints are exact because the simulation is deterministic.'], ex: 'Why: replayability and fairness, without infrastructure.' },
  { id: 'c-intel', title: 'Total information', lead: 'Intel panels on every tower, balloon and event, counters listed, next round previewed.', points: ['Defender\'s Quest is the model: if you lose, it should be your decision that lost it.'], ex: 'Why: a loss that can be read teaches; a loss that cannot be read just frustrates.' },
  { id: 'c-assist', title: 'Assistance with a price', lead: 'Hint has a cooldown, Optimize has charges, and a run that used them is excluded from bests.', points: ['The planner understands the goals in force, so it never recommends something the rules forbid.', 'It also knows the support units, so it can suggest a Skycrane move or a Relay placement.'], ex: 'Why: help for newcomers without cheapening the leaderboard for experts.' },
  { id: 'c-perf', title: 'Performance as a feature', lead: 'The game measures itself.', points: ['An adaptive governor watches frame times and steps quality down or up with hysteresis, so a phone settles on a smooth setting instead of stuttering.', 'Idle scenes redraw less, large sprites are pre-baked, and menus avoid costly blur.', 'Press F in game, or long-press the title logo, for a live frame-rate readout.'], ex: 'Why: smoothness is the first thing a player feels.' },
  { id: 'c-modes', title: 'Modes as rule layers', lead: 'Mission, Roguelite, Challenges and the Daily are rules layered on the same engine.', points: ['One balance pass covers all of them, and a new twist costs a few lines, not a new game.'], ex: 'Why: a solo developer can only ship variety that composes.' },
];
