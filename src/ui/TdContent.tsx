import React from 'react';
import { SET_PIECES, TIERS } from '../game/mapscore';
import { CoverageDemo } from './CoverageDemo';
import { DESIGN_CASES, SUBGENRES } from './guideExtra';
import { CHOICES, COMPARE, GLANCE } from './tdPromo';

/** Measured over all 50 maps by comparing each baked layout with the plain, unscored layout built from the same seed. */
export const MAP_STATS = { bestPx: { plain: [828, 1092, 848, 676], picked: [906, 1195, 1003, 838] }, fit: { plain: -5.6, picked: -2.3 }, lost: { plain: 32, picked: 8 } };

interface Sec { id: string; title: string; lead: string; points?: string[]; ex?: string }
interface Group { title: string; blurb: string; color: string; secs: Sec[] }

const GAMES: Sec[] = [
  { id: 'btd', title: 'Bloons TD 6: the map is the main character', lead: 'Balloon tower defense lives or dies on its maps. In BTD6 the community talks about maps the way strategy gamers talk about chess openings: "Logs" is a gentle winding road where almost any plan works; "Ravine" and "Dark Castle" make you think about where the road folds back; expert maps such as "Bloody Puddles" or "Ouch" punish a lazy layout.',
    points: ['Maps are sorted into Beginner, Intermediate, Advanced and Expert, and the sorting is mostly about how easy it is to find a spot where one tower covers a lot of track.', 'The best-loved maps have one or two obviously good places to build, and several decent ones. Players feel clever for finding them.', 'Water, obstacles and awkward build space are used as puzzles, not as decoration: the map tells you what kind of tower to bring.', 'Easy maps are long and forgiving; hard maps are short, with little build space, so every placement matters.'],
    ex: 'On a classic beginner map the road meanders gently and nearly every corner has room around it. On an expert map the road runs straight past a wall of obstacles and you have a handful of useful tiles.' },
  { id: 'kr', title: 'Kingdom Rush: the map decides where you may build', lead: 'Kingdom Rush does not let you build anywhere. Every level has a fixed set of build spots, hand-placed by designers, and each spot is chosen to cover a particular bend or crossroad. The levels feel hand-made because they are.',
    points: ['Choosing what to put on each fixed spot is the whole puzzle. The same four towers play differently at every level.', 'Some spots see the road twice or three times; others see it once. Players learn which are which in a single playthrough.', 'Levels introduce a gimmick, such as a second entrance or a boss, and then build the map around it.'],
    ex: 'A designer places a spot in the inside of a hairpin because that single spot covers both the incoming and outgoing road. Everything else on the level is a smaller version of that decision.' },
  { id: 'dq', title: 'Defender\'s Quest and PvZ: structure as strategy', lead: 'Defender\'s Quest sends enemies down a few winding lanes and fills the space between with choices about where your characters stand and how close they are to each other. Plants vs. Zombies replaces the road with lanes, and the lane is the tactic.',
    points: ['In both, the player always has a clear mental picture of "where will balloons be in five seconds". Clear lines make strategy readable.', 'Support and positioning matter as much as raw damage: buffs, shields, and slows need to be next to the right things.', 'Variety comes from changing the board, not just the enemies.'],
    ex: 'A lane of grass is easy to reason about. A winding road with pockets of space is rich to reason about. Skyburst aims for the second kind, with a readable shape.' },
  { id: 'rt', title: 'Rogue Tower and Terrorformer: maps you shape', lead: 'Newer tower defense games let players build the road itself or place obstacles. That works because every placement changes where the power spots are.',
    points: ['Rogue Tower rewards players who build towers where the road doubles back.', 'Terrorformer TD lets you reshape land and water, so the best defence is one that makes the enemy walk past your towers many times.', 'Both tell the player that a longer, more winding walk past good towers is the real currency.'],
    ex: 'Skyburst lets players draw the road in the Map Editor, and scores what they draw, so a custom map offers that kind of choice too.' },
];

const PRINCIPLES: Sec[] = [
  { id: 'p1', title: '1. Power spots: reward the player who finds them', lead: 'A great map contains places where one tower covers more track than usual. Finding them is the first puzzle of every map.',
    points: ['A U-turn pocket, a coil around a pond, or a place where two stretches of road run side by side.', 'A map with no power spots feels flat: every tower is as good as any other.', 'A map where every spot is a power spot feels trivial. The sweet spot is two or three.'] },
  { id: 'p2', title: '2. The shape should be readable at a glance', lead: 'A player should understand where to build within a couple of seconds of seeing the map.',
    points: ['Strong silhouettes: a spiral, a zig-zag, a figure of eight.', 'Clear contrast between road, build space and obstacles.', 'No fiddly tiny gaps that look like power spots but are not.'] },
  { id: 'p3', title: '3. Different maps should ask different questions', lead: 'If every map is a squiggle, players stop thinking. Great maps have identity.',
    points: ['One map is about slowing balloons down in a hairpin. Another is about covering two entrances at once. Another rewards range.', 'Names help: "Hairpin Alley" tells you what to look for before you look.'] },
  { id: 'p4', title: '4. Difficulty comes from space, not just from enemies', lead: 'The hard maps in good games are hard because there are fewer good places to build.',
    points: ['Beginner maps have generous, forgiving power spots.', 'Expert maps have fewer, tighter ones, and some obstacles that force trade-offs.'] },
  { id: 'p5', title: '5. Length sets the tempo', lead: 'Longer roads give more total time under fire and a slower game; shorter roads are tense.',
    points: ['Beginner roads are long. Expert roads are short.', 'The length should match the lives and cash you have, or a map is too easy or impossible.'] },
  { id: 'p6', title: '6. Introduce a mechanic, then build the map around it', lead: 'Good levels teach. A fork, a drawbridge or a moving pad appears on a map that makes it the hero.',
    points: ['Features should have a visible reason to be there.', 'Combining two features late in the game is the reward for learning each one separately.'] },
  { id: 'p7', title: '7. Give the player breathing space', lead: 'Constant pressure is tiring. Good games alternate hard maps with a gentler one.',
    points: ['A "breather" map every few levels, with more space and an obvious good spot.', 'Players come back to a game that does not exhaust them.'] },
  { id: 'p8', title: '8. Replayability: the same map, a different plan', lead: 'The best maps support several strategies. One player stacks the hairpin, another spreads towers along the road.',
    points: ['A map with exactly one solution is a puzzle, not a game.', 'Skyburst maps have at least two or three decent clusters so different towers have different homes.'] },
  { id: 'p9', title: '9. Test with real play', lead: 'Designers watch players. A map that looks great on paper but plays flat gets redrawn.',
    points: ['Measure how much track a tower covers at each position, and how many positions are good.', 'Compare against hand-drawn maps from successful games.'] },
];


const HOW: Sec[] = [
  { id: 'loop', title: 'The loop: plan, test, read, improve', lead: 'Every tower defense game is the same small loop. You build a defence, a wave tests it, you read what went wrong, and you come back a little stronger. The whole genre is about making that loop satisfying.',
    points: ['Plan: where to build, what to buy, whether to save.', 'Test: the wave runs and your plan meets reality.', 'Read: which balloon leaked, and why?', 'Improve: fix exactly that. The sense of "I can do better" is what brings players back.'],
    ex: 'A round of camo balloons leaks. You read the bad-round advice, notice no tower detects camo, add one, and the next try is clean. That is the loop working.' },
  { id: 'anatomy', title: 'The five parts of every tower defense', lead: 'A path, towers, enemies, an economy and a wave schedule. Each part has one job and they all push on each other.',
    points: ['The path decides how long enemies stay under fire. Longer paths and bends mean more total damage.', 'Towers convert cash into damage over time. Their range, rate, damage and special effects are the verbs of the game.', 'Enemies pressure those verbs: armour punishes weak hits, camo punishes missing detection, speed punishes slow reaction, groups punish single targets.', 'The economy decides tempo: what you can afford now against what you invest for later.', 'The wave schedule is the teacher. It introduces threats on purpose, in an order that makes you learn.'] },
  { id: 'rps', title: 'Rock, paper, scissors with depth', lead: 'Each enemy resists something and each tower does something else well. That creates meaningful choices, as long as there are several good answers to every threat.',
    points: ['Lead resists sharp. Zebra resists explosions. Camo hides from towers without detection.', 'The Encyclopedia lists counter towers for every balloon, because a problem you cannot read cannot be solved.', 'Good design gives each threat at least three answers, so counters are choices rather than taxes.'] },
  { id: 'econ', title: 'The economy is the second game', lead: 'Cash is the real strategic resource. Spend it early and you pop more now; invest and you pop far more later. Choosing between them every round is half the skill.',
    points: ['Sell value is 70%, so mistakes are cheap and experimentation is encouraged.', 'Income towers pay back over rounds, so building them early is like compound interest.', 'Calling a round early pays a bonus, which turns confidence into cash and cash into more confidence.'] },
  { id: 'meta', title: 'Why a tower grows: the power fantasy', lead: 'Players adore the moment one tower becomes ridiculous. Deep upgrade paths are the genre\'s signature reward: you do not just build, you grow something.',
    points: ['Three paths per tower, with one path taken deep and a second taken shallow, force commitment.', 'Beyond tier four, Legend upgrades give a golden transformation, one per tower type.', 'Heroes add a character that levels up and can be fielded once.'] },
];

const FUN: Sec[] = [
  { id: 'f1', title: '1. The puzzle is the fun', lead: 'If any placement works equally well, the game is a clicker. Placement and tower choice must genuinely matter.', ex: 'Skyburst scores every map for power spots and set-piece shapes, so where you build is the question every map asks.' },
  { id: 'f2', title: '2. Variety that changes behaviour', lead: 'Different enemies should change what you do, not only their numbers.', ex: 'Mirrors reflect shots, Sappers dig under towers, Seekers shut a category down, and map events change the weather. Each one asks for a different reply.' },
  { id: 'f3', title: '3. Several answers per threat', lead: 'A threat with exactly one counter is a tax. Defender\'s Quest designed around several good answers for every threat.', ex: 'The Encyclopedia lists counters, and any tower with a tier-3 upgrade (and any hero) halves the length of a disable, so no round hinges on one missing tower.' },
  { id: 'f4', title: '4. Something to do while the wave runs', lead: 'Watching is not playing. Active abilities, heroes and tap targets keep hands busy without making the game twitchy.', ex: 'Freeze and Supply Drop are free and recharge on their own. Heroes add two abilities each. Paid Strikes and Summons stay for emergencies.' },
  { id: 'f5', title: '5. Risk and greed', lead: 'Kingdom Rush pays gold for calling waves early; BTD6 races are built on overlapping rounds. Letting confident players gamble is a source of drama.', ex: 'The "Send next + $" button pays a shrinking bonus while a round is running. The catch: an early round cannot be replayed.' },
  { id: 'f6', title: '6. A long power fantasy', lead: 'BTD\'s tier-5 upgrades and Paragons are among its most cited joys. One tower becoming absurd is the genre\'s signature moment.', ex: 'Legend upgrades arrive after tier four: one per tower type per game, with a golden halo and a slow-motion reveal.' },
  { id: 'f7', title: '7. Teach by doing, one idea at a time', lead: 'Plants vs. Zombies delays money for ten levels and shows tips only after the matching mistake. Kingdom Rush adds one enemy per level.', ex: 'New players start with twelve towers and unlock two more with each map cleared. Tips appear when you make the matching mistake, and How to Play is offered once.' },
  { id: 'f8', title: '8. Fair failure', lead: 'A loss should feel like your mistake. That needs complete information, a pause with commands live, and control over time.', ex: 'Intel panels, next-round preview, pause, 0.5× to 3× speed, checkpoints, a bad-round replay and the Run Coach all serve this.' },
  { id: 'f9', title: '9. Feel, with restraint', lead: 'Hit-stop, shake, particles and sound make mechanics satisfying. But when everything shakes, nothing matters.', ex: 'Routine pops stay quiet. Slow-motion and big shakes are reserved for blimps, bosses and Legend reveals.' },
  { id: 'f10', title: '10. Context', lead: 'Players want to know why it matters, even without a story.', ex: 'Each victory counts territory saved out of 50 maps and ends with a sarcastic report, written by someone who has seen every defence fail.' },
  { id: 'f11', title: '11. Reasons to come back', lead: 'Scores, bonus challenges, weekly events and perks turn a finished map into a new puzzle.', ex: 'Every map keeps a best score. The Weekly Gauntlet has a shared seed, a local history and a share line. Workshop perks reward medals.' },
];

const GAMEBYGAME: Sec[] = [
  { id: 'g-btd', title: 'Bloons TD 6', lead: 'About 25 towers with three paths each, 17 or more levelling heroes, Paragon super-upgrades, over 100 Monkey Knowledge meta-upgrades, 70+ maps, 4-player co-op and several large updates a year.', ex: 'Lesson taken: a long power fantasy and a weekly reason to return. Skyburst now has Legends, heroes, a Workshop and a Weekly Gauntlet.' },
  { id: 'g-kr', title: 'Kingdom Rush', lead: 'Soldiers physically block enemies, heroes and spells give hands-on control, and calling a wave early pays gold. The campaign adds one idea at a time and breathes after spikes.', ex: 'Lesson taken: something to do mid-wave, rewarded greed, and gradual introduction (roster pacing and breather maps).' },
  { id: 'g-pvz', title: 'Plants vs. Zombies', lead: 'The tutorial is woven into play, money arrives late, and every plant looks like what it does.', ex: 'Lesson taken: teach by doing. Tips fire on the matching mistake and the roster opens up as you play.' },
  { id: 'g-dq', title: 'Defender\'s Quest', lead: 'Built for focus: no scrolling, total information, pause with commands live, speeds from 25% to 400%, and several counters for every threat.', ex: 'Lesson taken: fair failure through time control. Skyburst added 0.5× slow motion and softer lock-and-key enemies.' },
  { id: 'g-soc', title: 'Siege of Centauri', lead: 'An incoming-wave panel, cheap and big active abilities, rewarded rush waves and post-mission metrics.', ex: 'Lesson taken: every wave should offer a decision. Hence free abilities, early calls and the Run Coach.' },
  { id: 'g-rt', title: 'Rogue Tower and Thronefall', lead: 'Run-based variety so the puzzle never feels solved; Thronefall adds a hero you steer, plus perks and mutators.', ex: 'Lesson taken: short drafted runs for replay. Skyburst already had Roguelite and Challenges; heroes now add a signature character.' },
];

const BUILT: Sec[] = [
  { id: 'b1', title: 'Send rounds early', lead: 'Done. A button appears once a round has finished spawning and pays a bonus that shrinks as the round nears its end.', points: ['Early rounds cannot be replayed, which is the price of the greed.', 'The Sharp Timing Workshop perk pays 25% more.'] },
  { id: 'b2', title: 'Tier 5 Legends', lead: 'Done. One Legend per tower type, with a golden halo, orbiting stars, a slow-motion reveal and a banner.' },
  { id: 'b3', title: 'Heroes', lead: 'Done. Twelve heroes, one per run, levelling from 1 to 10 as they deal damage. Level 3 and level 6 unlock two free abilities each, and every hero has a sarcastic quip.', points: ['Captain Pop, Professor Blast, Frostbeard, Ada Volt, Madame Mint, Sergeant Spike, Dot Deadeye, Cinder Queen, Apiarist Bea, Lady Lumen, Tremor Tess and Warden Gale.'] },
  { id: 'b19', title: 'Map Editor and sharing', lead: 'Done. Draw a road, add water and scenery, keep up to 30 maps, test and play them, and share any map as a SKYM1 code. Strokes are smoothed as you draw, quality chips rate the layout, and Pretty It improves the score for you.', points: ['A custom map is scored by the same analysis as the 50 presets.', 'Not yet: Mission mode on custom maps, a public map browser and ratings.'] },
  { id: 'b20', title: 'Story mode and raiders', lead: 'Done. Story mode links the 50 maps into ten chapters with a villain, a featured hero per chapter and a multi-part backstory for the villain and every hero, and a briefing and reaction for every map. Twelve raider types (gremlins, pickpockets, bombers, a Raider King and more) jam or rob towers until you tap them away; they can be switched off. This update also added the Scattergun tower, six new balloons and the Supply Rain event.', points: ['Story progress is read from your normal map clears, so there is no separate save.', 'Pacing hints in the Run Coach and the next-round preview say when no tower you own can hurt an approaching balloon, and which map unlocks the answer.'] },
  { id: 'b21', title: 'Map moments and wave twists', lead: 'Done. Twenty kinds of mid-round surprise: a Golden Balloon (with a Jackpot streak), parachute Supply Drops, Storm cells, Sabotage glitches, Quick Decision cards (including a Merchant discount), Boss Warning countdowns, a Combo meter with Perfect Round medals, a Hero Power Window, a Rescue Balloon, Meteor Showers, sleepy towers, Bounty Targets, Escort Balloons, Speed Lanes and Chain Taps. About one round in four also has a Wave Twist, and some rounds carry a weather forecast. Both are announced on the next-round card. Moments share a cooldown, and a tabbed Settings page (Gameplay, Moments, Display, Sound, Data) lets players set their frequency, switch each one off, or pick a preset from Calm to Chaos.', points: ['Most are tap-or-decide: they reward attention rather than adding another thing to build.', 'Not yet: twists that change balloon layers (such as splitting twice), and moments in Challenge mode.'] },
  { id: 'b22', title: 'Custom difficulty', lead: 'Done. A Difficulty tab in Settings with four presets and thirteen adjustable values, plus gameplay, moment and display controls: starting speed, auto-start next round, early-call bonus, confirm before selling, moment reward size, tap forgiveness, warning time, slow motion, larger tap targets, floating numbers and hints. A score multiplier keeps best scores fair.', points: ['Applies to map runs only, from the next map started.', 'Casual and Hardcore profiles save and swap everything in one tap; each tab has Reset to defaults.', 'Not yet: separate settings per map, and a tower drag-to-place option.'] },
  { id: 'b23', title: 'More round goals', lead: 'Done. Five new bonus goals (Steady Hands, Minimalist, Star Player, Chain Reaction, Nest Egg) and four new challenges (Cloaked Skies, Regrowth, Armored Blimps, Cold Snap) join the random offer each round.', points: ['Harder goals only appear from round 4 or 5.', 'Challenges still pay only if you stay within the life limit.'] },
  { id: 'b24', title: 'Gentler wave pacing', lead: 'Done. Tough balloons and the first blimp now arrive later on Easy (a 10-round Easy map no longer meets a blimp, and its pile of ceramics, until round 6). A Wave pacing slider in Settings, Difficulty lets anyone hold them back further or bring them sooner.', points: ['Very gentle, Gentle, Normal and Fast; it also scales your score.', 'Applies to map runs from the next map you start.'] },
  { id: 'b4', title: 'Roster pacing', lead: 'Done. Twelve starter towers, two more per map cleared, and a "New towers unlocked" line on the victory screen. A Workshop checkbox unlocks everything.' },
  { id: 'b5', title: 'Free abilities', lead: 'Done. Freeze and Supply Drop on cooldowns from round one.' },
  { id: 'b6', title: 'Scores and personal bests', lead: 'Done. Every run is scored; the best shows on the map card and the victory screen says how far you were from it.' },
  { id: 'b7', title: 'Weekly events', lead: 'Partly done. The Weekly Gauntlet already had a shared seed; it now keeps a local history and a share line. There is no online leaderboard and no multi-phase weekly boss yet.' },
  { id: 'b8', title: 'Context and a report', lead: 'Done in a light form. A territory counter on the map screen and a sarcastic end-of-map report. There is no drawn world map yet.' },
  { id: 'b9', title: 'Slow motion', lead: 'Done. The speed button cycles 0.5×, 1×, 2× and 3×.' },
  { id: 'b10', title: 'Softer lock-and-key', lead: 'Done. Any tower with a tier-3 upgrade, and any hero, takes half-length disables. Specific counters still work best.' },
  { id: 'b11', title: 'The Workshop', lead: 'Done. Six small perks bought with medals, switched off in Challenges and Dailies.' },
  { id: 'b12', title: 'Juice with restraint', lead: 'Done. Routine pops no longer freeze or shake the screen; big events keep their impact.' },
  { id: 'b15', title: 'Six support units', lead: 'Done. Skycrane (moves other towers on a cooldown), Relay (hastes neighbours), Lifeline (heals and cuts leaks), Decoy (taunts balloons), Forecaster (shows future rounds) and Yard (refunds sales). They unlock early in the roster so their ideas are met by the third or fourth map.', points: ['Each has an Encyclopedia entry, intel notes and a Guide section, and the Hint planner knows how to use them.'] },
  { id: 'b16', title: 'Hint and Optimize, with a price', lead: 'Done. A planner reads your board and the goals in force. Hint has a 20 second cooldown; Optimize has three charges per run, plus one per five rounds up to five. A run that used either is marked assisted and kept out of personal bests.' },
  { id: 'b17', title: 'Undo and shortcuts', lead: 'Done. Undo a tower you just placed for a full refund inside eight seconds. On a keyboard: Space, B, Esc, 1 to 3, U, Tab, Z, H and F, all listed in the Guide.' },
  { id: 'b18', title: 'Adaptive performance and polish', lead: 'Done. A quality governor, idle half-rate drawing, pre-baked clouds, embedded fonts, a brief stage fade-in, vibration cues (with a setting), reduced-motion support, an upgrade range preview and a shareable result card.', points: ['Measured in a desktop browser only: real phone frame rates are still unverified.'] },
  { id: 'b14', title: 'Round goals', lead: 'Beyond the list. Each round from the third offers bonus goals and optional handicaps for cash, with an offer before the round and a report after. It adds a small decision to every wave: risk, greed and something to aim at beyond survival.', points: ['Five bonus goals and six challenges rotate through the offers.', 'The offer can be skipped for a round or for the whole map.'] },
  { id: 'b13', title: 'The Run Coach', lead: 'Beyond the list. After a lost run (or a hard round) the game inspects your actual towers and tells you what to change: which leaked balloon none of your towers could hurt, missing camo detection, no slows, idle cash, no income, upgrades spread too thin, a single damage type, an unused hero or ability.', points: ['It links to the right section of How to Play.', 'It is built from the balloon counter data and your real build, not from generic tips.'] },
];

export const TD_GROUPS = (): Group[] => [
  { title: 'Skyburst at a glance', blurb: 'What is in the game, counted from the game itself', color: '#ffd23a', secs: GLANCE() },
  { title: 'How tower defense works', blurb: 'The loop, the five parts, the economy', color: '#ffe066', secs: HOW },
  { title: 'Why it is fun', blurb: 'Eleven principles, and how Skyburst uses each', color: '#ff7ab0', secs: FUN },
  { title: 'The best games, one lesson each', blurb: 'BTD6, Kingdom Rush, PvZ, Defender\'s Quest, more', color: '#7ad8ff', secs: GAMEBYGAME },
  { title: 'Sub-genre atlas', blurb: 'Ten flavours of tower defense and where Skyburst sits', color: '#ff9a3a', secs: SUBGENRES.map((g) => ({ id: 'sg-' + g.id, title: g.name, lead: g.what, points: ['Examples: ' + g.ex], ex: g.sky })) },
  { title: 'Skyburst versus the commercial leaders', blurb: 'Eleven dimensions: what they do, what we do, our edge, how we built it, where we trail', color: '#c08aff', secs: COMPARE.map((r, i) => ({ id: 'cmp-' + i, title: r.dim, lead: 'The leaders: ' + r.top, points: ['Skyburst: ' + r.sky, 'Our edge: ' + r.edge, 'How we built it: ' + r.how, 'Where we trail: ' + r.gap] })) },
  { title: 'Our implementation choices', blurb: 'Six decisions and the reasoning behind each', color: '#7ad8ff', secs: CHOICES },
  { title: 'Design case studies', blurb: 'Difficulty, economy and risk', color: '#7ad8ff', secs: DESIGN_CASES.map((c) => ({ id: c.id, title: c.title, lead: c.lead, points: c.points, ex: c.tip })) },
  { title: 'What we built', blurb: 'Every feature added from the research, honestly assessed', color: '#7bffb0', secs: BUILT },
  { title: 'Why maps matter', blurb: 'The idea in one page', color: '#ffd23a', secs: [
    { id: 'why', title: 'The question', lead: 'Hand-drawn maps look better than random ones, and we wanted to find out why. We studied what makes the maps in the best tower defense games work, especially in balloon games, and then measured our own maps against those findings.',
      points: ['The short answer: great maps are about power spots, readable shapes, identity and difficulty that comes from space.', 'The longer answer is in the sections that follow, with examples from games you may know.', 'Skyburst now scores every map it generates, and every map you draw, against these ideas.'] },
  ] },
  { title: 'Map design: what the best games do', blurb: 'BTD6, Kingdom Rush, Defender\'s Quest, PvZ, Rogue Tower', color: '#7ad8ff', secs: GAMES },
  { title: 'Map design: nine principles', blurb: 'What makes a tower defense map great', color: '#7bffb0', secs: PRINCIPLES },
  { title: 'How Skyburst applies them', blurb: 'What we changed in the map generator', color: '#ff9a3a', secs: [
    { id: 's-score', title: 'Every map is now scored', lead: 'When Skyburst builds a map it measures how much track each possible tower position covers (a tower reaches 150 pixels). From that it works out the best single position, how many positions are good, and how many separate clusters of good positions there are.',
      points: [`Result: across all 50 maps the best single tower position now reaches ${Math.round((MAP_STATS.bestPx.picked.reduce((x, y) => x + y, 0) / 4 - MAP_STATS.bestPx.plain.reduce((x, y) => x + y, 0) / 4) / (MAP_STATS.bestPx.plain.reduce((x, y) => x + y, 0) / 4) * 100)}% more track on average than the plain layout from the same seed (Beginner ${MAP_STATS.bestPx.picked[0]} px vs ${MAP_STATS.bestPx.plain[0]}, Expert ${MAP_STATS.bestPx.picked[3]} px vs ${MAP_STATS.bestPx.plain[3]}).`, `The overall score, which also rewards open building space, the number of separate good clusters and road length, improved from ${MAP_STATS.fit.plain} to ${MAP_STATS.fit.picked} on average (closer to zero is better).`, 'How: the generator lays out many candidate roads for each map, scores every one, and keeps the best. The first set of maps is chosen ahead of time from 150 candidates each; reshuffled sets choose from 10 at play time.', `Side benefit: layouts that dropped a planned feature (a conveyor, a drawbridge) are rejected, so features lost fell from ${MAP_STATS.lost.plain} to ${MAP_STATS.lost.picked} across the pack.`] },
    { id: 's-tiers', title: 'Difficulty tiers have targets', lead: 'Each tier has its own targets for power-spot strength, road length and open space. Beginner maps are long and generous; expert maps are short and tight.',
      points: ['Each tier also has a target for how much track one tower can reach from its best spot (about 900 px on Beginner down to 700 px on Expert).', `Beginner: long road (${TIERS[0].len[0]}–${TIERS[0].len[1]} px), strong power spots, plenty of space.`, `Expert: short road (${TIERS[3].len[0]}–${TIERS[3].len[1]} px), weaker spots, little space.`, 'Intermediate and Advanced sit between.'] },
    { id: 's-pieces', title: 'Set pieces give maps an identity', lead: 'After building a map the generator classifies its dominant shape and names it, so the map card tells you what to look for.',
      points: Object.values(SET_PIECES).map((p) => `${p.name}: ${p.tip}`) },
    { id: 's-pond', title: 'Ponds go where they help', lead: 'The first pond is placed in the spot that touches the most track, so the shore is a genuine power spot rather than random scenery.' },
    { id: 's-breath', title: 'Breather maps', lead: 'On later tiers, every fifth map is a gentler one: a longer road, a little more space and fewer gadgets. It gives players a rest between hard maps.' },
  ] },
  { title: 'How we checked', blurb: 'Honest limits', color: '#c08aff', secs: [
    { id: 'chk', title: 'What we measured and what we did not', lead: 'We measured coverage on all 50 maps against the plain layout from the same seed, and spot-checked screenshots. We did not run bots to play each map, and we did not collect data from real players yet.',
      points: ['The six support units, Hint and Optimize charges and the quality governor thresholds were tuned by reasoning and short play tests. Real-phone frame rates have not been measured.', 'Balance of the new systems (Legend costs, hero scaling, early-call bonus, Workshop perks) comes from reasoning and quick play tests, not from large-scale playtesting. Expect tuning.', 'There is no online leaderboard: weekly scores and bests live on this device.', 'The tier targets are our own estimates. Intermediate and Advanced maps currently give a stronger best spot than their targets, so the difficulty curve may feel a little easier than designed there; a balance pass with real play data is the next step.', 'Coverage is a good proxy for "does this map have power spots", but it is not a replacement for human taste.', 'If a map feels flat to you, the score missed something. Tell us which one.', 'The generator cannot yet draw like a person. A hand-drawn showcase map for each tier would be the next improvement.'] },
  ] },
];

const TRY = (
  <section id="td-demo">
        <h3 style={{ color: '#ffe066' }}>Power-spot heat-map <small>A live look at where towers reach most track</small></h3>
        <CoverageDemo />
  </section>
);

import { GAME_REFS } from './gameRefs';
import { Myths } from './NewUserTools';
import { Gallery, VsChart, BuildChallenge, TD_FACTS } from './TdExtras';
import { useBookmarks, Star, SavedStrip, ReadNext, DidYouKnow, slug } from './extras';
import { GameHead, GameLinks } from './GameThumb';

export function TdContent() {
  const bm = useBookmarks();
  const groups = TD_GROUPS();
  const allSecs = groups.flatMap((g) => g.secs);
  const renderGroup = (g: (typeof groups)[number], gi: number) => (
        <React.Fragment key={g.title}>
        {gi === 3 && TRY}
        <section>
          <h3 style={{ color: g.color }}>{g.title} <small>{g.blurb}</small></h3>
          {g.secs.map((s, si) => (
            <div className="guide-sec" key={s.id} id={'td-' + s.id}>
              <h4 id={slug(s.title)}>{s.title} <Star on={bm.ids.includes(s.title)} onClick={() => bm.toggle(s.title)} label={s.title} /></h4>
              <p>{s.lead}</p>
              {s.points && <ul>{s.points.map((p) => <li key={p}>{p}</li>)}</ul>}
              {s.ex && <p className="guide-tip"><b>Example</b> {s.ex}</p>}
              {allSecs[allSecs.indexOf(s) + 1] && <ReadNext items={[[allSecs[allSecs.indexOf(s) + 1].title, slug(allSecs[allSecs.indexOf(s) + 1].title)]]} />}
            </div>
          ))}
          {gi % 2 === 0 && <DidYouKnow facts={TD_FACTS()} start={gi} />}
        </section>
        </React.Fragment>
  );
  return (
    <>
      <p className="alm-rule">Skyburst is a balloon tower defense you can open in a browser: 50 scored maps across 10 terrain types, 12 heroes, 6 categories of towers, and a free Map Editor that lets you draw, smooth, score, polish and share up to 30 maps of your own. This page shows what is in the box, how it compares point by point with the commercial leaders, and why we built it the way we did. Then how tower defense works, why it is fun, what the best games teach us, the map-design research, and an honest note on what we have and have not verified.</p>
      <SavedStrip names={allSecs.map((x) => x.title)} ids={bm.ids} />
      {renderGroup(groups[0], 0)}
      <Gallery />
      {groups.slice(1).map((g, k) => renderGroup(g, k + 1))}
      <section>
        <h3 style={{ color: '#ffb23a' }}>Numbers and a mini wave <small>Skyburst against Bloons TD 6, then a build challenge</small></h3>
        <VsChart />
        <BuildChallenge />
      </section>
      <section>
        <h3 style={{ color: '#ff9a3a' }}>Myths and facts <small>Seven things new players often get wrong</small></h3>
        <Myths />
      </section>
      <section>
        <h3 style={{ color: '#7ad8ff' }}>Read more <small>Games this page compares against</small></h3>
        <div className="guide-sec game-card">
          <GameHead r={GAME_REFS['Bloons TD 6']} />
          <h4>Bloons TD 6</h4>
          <p>The leading commercial balloon tower defense, used on this page as the reference for scale. For the full story of the genre and nine other games, open History.</p>
          <GameLinks r={GAME_REFS['Bloons TD 6']} />
        </div>
      </section>
    </>
  );
}
