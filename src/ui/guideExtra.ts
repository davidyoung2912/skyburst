import { DIFFICULTIES } from '../game/maps';
import type { GSec } from './guideData';

/** Extra reference material for How to Play and Tower Defense: glossary, numbers, FAQ, mistakes, openings. Numbers are read from the game data wherever possible. */

export interface Term { term: string; def: string; see?: string }

export const GLOSSARY: Term[] = [
  { term: 'Armor', def: 'Plating on a balloon that blocks 1 damage from every hit, so weak, rapid shots do almost nothing. Use heavy single hits or percentage damage.' },
  { term: 'Bank / income tower', def: 'A building that costs money up front and pays cash every round. The earlier you buy one, the more it returns.' },
  { term: 'Blimp', def: 'A huge, slow, armoured balloon that carries smaller balloons inside. It needs damage in big chunks; switch towers to Strong targeting.' },
  { term: 'Bonus goal', def: 'A free, passive goal offered before a round (from round 3). It costs nothing and pays cash if you meet it.' },
  { term: 'Camo', def: 'Balloons you cannot see or target without detection. Ghosts are naturally camo. You need a tower or aura that reveals camo.' },
  { term: 'Challenge (round goal)', def: 'An optional handicap you choose before a round, such as no upgrades or no new towers, that pays much more cash if you survive it.' },
  { term: 'Children', def: 'The balloons released when a balloon pops. A Blue pops into a Red, so a tough balloon is really a small crowd arriving in sequence.' },
  { term: 'Chain balloon', def: 'A fast balloon whose pop sets off nearby balloons, such as Fuse, Powder, Crystal and Domino. Spread your damage so one pop does not cascade.' },
  { term: 'Classic / Mission / Roguelite', def: 'Game modes. Classic is the pure game; Mission adds objectives; Roguelite adds drafting. Mission and Roguelite unlock with medals.' },
  { term: 'Counter', def: 'A tower that does well against a balloon. Tap a balloon to see its counters, then tap a counter to jump to it in the build drawer.' },
  { term: 'Cunning balloon', def: 'A balloon whose behaviour is the whole point, such as Magnet, Mirror, Thief and Sapper. Each has a specific answer in its info panel.' },
  { term: 'Damage type', def: 'Sharp, explosive, freezing, magic, energy or standard. Some balloons are immune to a type: Lead to sharp, Black to explosive, White to freezing, Purple to magic and energy.' },
  { term: 'Detection', def: 'The ability to reveal and hit camo balloons. A defence with no detection loses to camo no matter how strong it is.' },
  { term: 'Disable', def: 'An effect that switches a tower off for a few seconds. Towers with a tier-3 upgrade, and heroes, take half-length disables.' },
  { term: 'DPS', def: 'Damage per second: how much damage a tower deals over time. Useful for comparing towers, but power spots and targeting often matter more.' },
  { term: 'Early send', def: 'The "Send next + $" button that starts the next round immediately for a cash bonus that shrinks as the current round nears its end.' },
  { term: 'Enemy / creep', def: 'What the genre calls the things walking the road. In Skyburst they are balloons. "Creep" comes from Warcraft III mapmakers.' },
  { term: 'Freeze (ability)', def: 'A free button that slows every balloon on the map for four seconds. It starts on a short cooldown and recharges after each use.' },
  { term: 'Hero', def: 'A named character you may field once per run. Heroes level from 1 to 10 as their shots deal damage and take half-length disables.' },
  { term: 'Immunity', def: 'A balloon cannot be hurt by a damage type. Check the info panel before you commit to a tower.' },
  { term: 'Lead', def: 'A balloon with a metal shell. Sharp attacks bounce off it, so use explosive, magic, energy or freezing damage.' },
  { term: 'Leak', def: 'A balloon reaching the exit. Each one costs lives. The Run Coach tells you which balloon type leaked and what could have stopped it.' },
  { term: 'Legend (tier 5)', def: 'A golden fifth upgrade that appears after a tower\'s main path reaches tier 4. Each tower type can have only one Legend per game.' },
  { term: 'Lives', def: 'How many balloons can escape before you lose. Easy gives 200, Expert only 25.' },
  { term: 'Mazing', def: 'A design where towers are also walls and you shape the enemy\'s path. Skyburst uses fixed roads, not mazing; see the Tower Defense page.' },
  { term: 'Mini-boss', def: 'A boss balloon that arrives every 10th round, such as the Swarm Queen, Storm Cloud, Warden and Hoarder.' },
  { term: 'Pierce', def: 'A projectile that goes through several balloons. Great against crowds and chain balloons.' },
  { term: 'Power spot', def: 'A place where one tower can reach several stretches of track, such as a hairpin or the pocket of a U-turn. The most important idea on any map.' },
  { term: 'RBE', def: 'Red Balloon Equivalent: the total number of hits to pop a balloon and everything inside it. A tough balloon has a high RBE.' },
  { term: 'Regen / Regrow', def: 'Balloons whose children regrow lost layers over time. Pop them fast, because slow damage gets undone.' },
  { term: 'Round bonus', def: 'Cash you receive at the end of each round, based on the round number and your difficulty.' },
  { term: 'Run Coach', def: 'The advice screen after a lost run or hard round. It inspects your actual towers and tells you what to change.' },
  { term: 'Seeker', def: 'A slow balloon that detonates beside one tower category and disables those towers for about three seconds. Shield Pylons and Wards block them.' },
  { term: 'Set piece', def: 'The shape that defines a map, such as a hairpin or spiral. Recognise it and you know where the power spots are.' },
  { term: 'Shield (balloon)', def: 'An energy bubble that absorbs damage and recharges. Burst it with high damage in one go.' },
  { term: 'Slow', def: 'An effect that makes balloons move slower, so every other tower gets more shots. Put slows before your damage towers.' },
  { term: 'Splash', def: 'Area damage. It hits everything near the impact, so it is the standard answer to crowds and swarms.' },
  { term: 'Relocate (Skycrane)', def: 'The Skycrane\'s ability. Tap it, tap one of your towers, then tap a clear spot to set it down there. Upgrades add more moves per use, shorten the cooldown and give moved towers a short speed boost.' },
  { term: 'Taunt (Decoy Banner)', def: 'Towers that can reach a balloon inside the banner\'s circle shoot it before anything else, whatever their First, Last, Strong or Close setting says. Camo balloons still need detection.' },
  { term: 'Recharge aid (Cooldown Relay)', def: 'Towers and heroes in its range get ability cooldowns that run faster. Upgrades also give them a short overcharge right after an ability is used.' },
  { term: 'Lifeline Net', def: 'Restores lives every few rounds and, with upgrades, makes each leak cost fewer lives (never less than one).' },
  { term: 'Forecaster', def: 'Shows two or more upcoming rounds between waves, so you can plan builds ahead. Upgrades extend how far ahead it sees and pay a scouting bonus each round.' },
  { term: 'Salvage Yard', def: 'Raises the sell refund from 70% up to a 95% cap, adds a flat cash bonus on every sale, and can make upgrades near it cheaper (tiers 1 to 3 only).' },
  { term: 'Command Rank', def: 'A slow, account-wide level. Every finished run earns Command XP (more for wins, rounds survived, harder difficulties and curses). Every two ranks add one more starting tower on campaign maps. It never adds damage, cash or lives.' },
  { term: 'Curse', def: 'An optional handicap you can take before a Perk Run (less cash, tougher blimps, faster balloons, smaller round bonuses, no selling). Each adds to your score and Command XP, up to +100%.' },
  { term: 'Mode', def: 'A rule overlay you can play on any unlocked map from the Modes tab of Challenges: Deflation (no income), Pure Run (no perks or selling), Heavy Blimps, Half Cash, Ranged Only, Least Cash (a spending limit) and Least Tiers (a limit on upgrade tiers bought). Deflation, Pure Run and Heavy Blimps award a medal for each map won.' },
  { term: 'Supply Drop', def: 'A free ability that gives cash that grows with the round number.' },
  { term: 'Targeting', def: 'Which balloon a tower shoots at: First (closest to the exit), Last, Strong (toughest) or Close (nearest the tower).' },
  { term: 'Tier / path', def: 'Each tower has three upgrade paths. Take one path all the way to tier 4, plus up to two upgrades in one other path.' },
  { term: 'Time on target', def: 'How long a tower can shoot a balloon. A longer stretch of track inside its range means more shots.' },
  { term: 'Veteran', def: 'A tower with a tier-3 upgrade (or a hero), which takes half-length disables.' },
  { term: 'Wave / round', def: 'One batch of balloons released when you press Play. A game is 30 to 60 rounds depending on difficulty.' },
  { term: 'Workshop', def: 'A shop where medals buy small permanent perks, such as Head Start (+$100). Switched off in Challenges and Dailies.' },
];

const d = (id: string) => DIFFICULTIES.find((x) => x.id === id)!;

export const DIFF_ROWS = DIFFICULTIES.map((x) => ({ name: x.name, rounds: x.rounds, lives: x.lives, cash: x.cash, cost: Math.round((x.costMul - 1) * 100), speed: Math.round((x.speedMul - 1) * 100), hp: Math.round((x.hpMul - 1) * 100), color: x.color }));

const spd = (n: number) => (n === 0 ? 'at normal speed' : `${Math.abs(n)}% ${n > 0 ? 'faster' : 'slower'}`);
const early = (round: number, progress: number) => Math.round((30 + round * 3) * Math.max(0.2, 1 - progress));

export const NUMBERS: GSec[] = [
  { id: 'n-diff', title: 'Difficulty by the numbers', lead: 'Four difficulties change four things: how many rounds you must survive, how many lives you get, how much tower prices cost and how fast and tough balloons are.',
    points: DIFF_ROWS.map((r) => `${r.name}: ${r.rounds} rounds, ${r.lives} lives, $${r.cash} to start. Towers ${r.cost === 0 ? 'cost standard prices' : r.cost < 0 ? `cost ${-r.cost}% less` : `cost ${r.cost}% more`}; balloons move ${spd(r.speed)}${r.hp > 0 ? ` and blimps carry ${r.hp}% more health` : ''}.`),
    tip: 'Lives are the big difference. Expert gives you 25, so a single leaked Lead can cost a large fraction of the run.' },
  { id: 'n-econ', title: 'The economy: where cash comes from', lead: 'Cash arrives from five places. Knowing the sizes tells you what is worth chasing.',
    points: ['Pops: every balloon you pop pays a little, and rarer balloons pay more. Gilded balloons pay a fortune.', 'Round bonus: paid at the end of every round (100 plus the round number, scaled by difficulty).', `Early send: the bonus is (30 + 3 × round) at the start of a round and shrinks as the round nears its end, to a floor of 20%. At round 10 that is up to $${early(10, 0)}, falling to about $${early(10, 0.5)} halfway through and $${early(10, 0.8)} near the end.`, 'Supply Drop: a free ability worth 40 + 6 × round dollars. At round 20 that is $160.', 'Income towers: banks and Support buildings pay every round. They only return their cost over time, so buy them early or not at all.', 'Selling returns 70% of what you spent on a tower, so a mistake is cheap.'],
    tip: 'Rule of thumb: in the first five rounds spend nearly everything on towers; from round 6 on, ask whether a bank pays back before the round you expect to be in trouble.' },
  { id: 'n-time', title: 'How long does a game take?', lead: 'A full Expert run is long, so the game offers three lengths.',
    points: ['Quick, Short and Normal maps run roughly a third, two thirds or all of the difficulty\'s round count.', `Normal Easy is ${d('easy').rounds} rounds; Medium ${d('medium').rounds}; Hard ${d('hard').rounds}; Expert ${d('expert').rounds}.`, 'Speed buttons run at 0.5×, 1×, 2× and 3×. Slow down for hard rounds; speed up when your defence is comfortable.'] },
];

export const OPENINGS: GSec[] = [
  { id: 'o-easy', title: 'Opening on Easy', lead: 'Easy gives you $750 and cheap towers. You can afford to learn.',
    points: ['Buy two or three damage towers at your best power spot before round 1 ends.', 'Add an income tower by round 4; the early rounds are forgiving.', 'Use Easy to try a tower you do not know, and read its upgrade paths in the Encyclopedia.'] },
  { id: 'o-med', title: 'Opening on Medium', lead: 'Medium is the standard game: $650 and normal prices.',
    points: ['Two cheap damage towers at the first power spot, then a third as soon as you can.', 'Keep one tower\'s worth of cash in hand from round 3, so that a Lead or a Camo round does not catch you with nothing.', 'Look at the first Lead or Camo round on the info panel and have the counter ready one round earlier.'] },
  { id: 'o-hard', title: 'Opening on Hard', lead: 'Hard has fewer lives (100) and balloons that are faster and tougher.',
    points: ['Spend all of your starting cash on a compact cluster at your best power spot.', 'Add a slow early. Faster balloons mean fewer shots per balloon.', 'Do not skip detection: one camo round can take a big bite out of 100 lives.'] },
  { id: 'o-exp', title: 'Opening on Expert', lead: 'Expert gives 25 lives, towers cost 20% more and blimps carry 35% more health. There is little room for mistakes.',
    points: ['Treat the first five rounds as a strict build order: cluster, slow, income, counters.', 'Use Freeze for rushes and Supply Drop as soon as it is ready; every dollar matters.', 'Take only the round goals you are sure of. A handicap you cannot survive costs lives you do not have.', 'Retry rounds that go badly: the replay is free, and the Run Coach will tell you what leaked.'] },
];

export const FAQ: { q: string; a: string }[] = [
  { q: 'Why did my tower do nothing against this balloon?', a: 'It is probably immune. Tap the balloon: the info panel lists what it is immune to and which towers counter it. Lead resists sharp, Black resists explosive, White resists freezing and Purple resists magic and energy.' },
  { q: 'Which tower should I buy first?', a: 'A cheap damage tower beside your best power spot. Then add slows, income and detection as the rounds ask for them. The ✨ Optimize button in the build drawer suggests the next purchase.' },
  { q: 'What is camo and how do I reveal it?', a: 'Camo balloons cannot be targeted without detection. Support towers that reveal camo and some upgrades provide it. If a camo round leaks, the Run Coach will say so.' },
  { q: 'How do round goals work?', a: 'From round 3, pressing Play first offers three bonus goals and three optional challenges. Bonus goals are free. A challenge is a handicap for a bigger payout. You can skip them for one round or for the whole map.' },
  { q: 'Can I switch off round goals?', a: 'Yes: use the skip option in the offer, or the toggle in the pause menu.' },
  { q: 'What does the early send button do?', a: 'It starts the next round immediately and pays a cash bonus that shrinks as the current round nears its end. Rounds you called early cannot be replayed.' },
  { q: 'Can I zoom in on the map?', a: 'Yes. Pinch with two fingers (or scroll the mouse wheel) to zoom up to three times and drag with two fingers to pan. This makes precise tower placement easier on a phone. Tap Fit Map to see the whole board again.' },
  { q: 'What are the larger maps?', a: 'Two test maps on the first Verdant Meadows page, Grand Meadow (1.5 times the normal board) and The Great Expanse (2 times). They are marked LARGER MAP, play in Classic mode only, and need more towers and more zooming to cover. Grand Meadow opens after you clear the third map and The Great Expanse after Grand Meadow, or tick Unlock all. They keep their own medals and scores and do not count toward tower unlocks or the Workshop.' },
  { q: 'What are map moments?', a: 'Short surprises during a round: a golden balloon to tap, a parachute supply drop, a storm cell that speeds or slows towers, a glitch to patch on a tower, a quick decision card, a boss warning countdown, a combo meter, a hero power window and a rescue balloon to protect, plus meteor showers, sleepy towers, a crowned bounty balloon, an escort balloon, a speed lane, a merchant discount, chain taps, perfect-round medals and weather forecasts. About one round in four also has a Wave Twist, shown on the next-round card. They appear in Campaign and Story runs and are described in the Almanac under Moments.' },
  { q: 'How do I make the game calmer or busier?', a: 'Open Settings (title screen, or Settings in the pause menu). The Moments tab has presets (Calm, Standard, Busy, Chaos, Minimal), a frequency setting from Off to Chaos, and a switch for each of the 20 moments. Moments share a cooldown so they never stack. The Gameplay tab controls raiders and how often they appear, round goals, arcade bonus rounds and the pop quiz. The Display tab has big text, calm colors, reduce motion, haptics and whether to show the combo meter and the twist and forecast tags.' },
  { q: 'Can I change how hard the game is?', a: 'Yes. Settings has a Difficulty tab with presets (Relaxed, Standard, Tough, Brutal) and fourteen sliders: lives, cash, starting cash, wave pacing (when blimps and tough balloons first arrive), run length, tower prices, sell refund, balloon toughness and speed, boss strength, camo and regrow frequency, raider toughness, hero level-up speed and leak damage. They stack on top of Easy to Expert and apply from the next map you start. Your score is multiplied to match (for example x0.8 for a relaxed setup, x1.5 or more for a harsh one), so easier settings cannot beat a standard best. Challenges, Daily and Practice ignore them. The Gameplay tab adds starting speed, auto-start next round, early-call bonus and confirm-before-selling; the Moments tab adds reward size, tap forgiveness, warning time and slow motion; Display adds larger tap targets, floating numbers and hints; Data holds Casual and Hardcore profiles, and every tab has a reset button.' },
  { q: 'Why did my tower go offline?', a: 'A Sabotage glitch was flagged on it and was not tapped in time. Tap the flashing tower within a few seconds to patch it and earn a small bonus. Heroes are never targeted.' },
  { q: 'What are raiders?', a: 'Raiders are twelve kinds of creature (not balloons) that walk in from the edge of the map from round 5 in Campaign, Story and Mission runs. Each does something different: jam a tower, switch it on and off, steal cash, drain lives, light a fuse, dodge, or arrive in a swarm. Your towers cannot shoot them. Tap one to pop it (a Raider King takes eight taps) and you get a little cash. They never appear in Challenges, Dailies or Practice, and can be switched off in the in-game settings. The Encyclopedia lists all twelve.' },
  { q: 'What are Heroes?', a: 'Twelve named characters, one per run. They level from 1 to 10 as their shots deal damage and are tougher against disables than ordinary towers.' },
  { q: 'What is the Workshop?', a: 'A shop where medals buy small permanent perks. It is switched off in Challenges and Dailies so those stay fair.' },
  { q: 'Why can\'t I use every tower?', a: 'You start with twelve towers. Clearing a map for the first time unlocks two more.' },
  { q: 'I lost a lot of lives in one round. What now?', a: 'Use the retry offer to replay from the same starting position. Read the advice, change one thing and try again.' },
  { q: 'Is there a leaderboard?', a: 'Not yet. Bests and weekly scores are kept on this device.' },
  { q: 'Where can I read about the history of tower defense?', a: 'On the title screen, tap History. The Tower Defense button covers how the genre works and why it is fun.' },
];

export const MISTAKES: GSec[] = [
  { id: 'm1', title: 'Spreading towers along the road', lead: 'A tower on a straight stretch fires at each balloon once. Clusters at a power spot fire at the same balloons many times.' },
  { id: 'm2', title: 'Hoarding cash early', lead: 'Cash that is not working is not earning. In the first rounds a tower that pops balloons pays for itself many times over.' },
  { id: 'm3', title: 'No detection until camo arrives', lead: 'Check the round preview and buy detection one round before the first camo balloons appear.' },
  { id: 'm4', title: 'Using only one damage type', lead: 'Lead, Black, White and Purple each resist something. A single damage type will meet a wall sooner or later. Cover at least three of the five types.' },
  { id: 'm5', title: 'Spreading upgrades too thin', lead: 'Take one path to tier 4 and no more than two upgrades in a second path. Three medium towers on straights lose to one fully upgraded tower at a power spot.' },
  { id: 'm6', title: 'Ignoring targeting on blimps', lead: 'Switch to Strong when blimps arrive. First targeting wastes shots on small balloons riding in front.' },
  { id: 'm7', title: 'Calling rounds early too soon', lead: 'The early send bonus is tempting, but a leak costs more than the bonus pays. Call early only when your defence is clearly safe.' },
  { id: 'm8', title: 'Taking a challenge you cannot survive', lead: 'A handicap is a bet. If you are already close to leaking, skip it.' },
];

/** Tower Defense page: sub-genre atlas. */
export const SUBGENRES: { id: string; name: string; what: string; ex: string; sky: string }[] = [
  { id: 'path', name: 'Fixed path', what: 'Enemies follow a set road and towers line it. The puzzle is where and what to build.', ex: 'Bloons TD, Kingdom Rush, Fieldrunners', sky: 'Skyburst is a fixed-path game, with maps scored for power spots.' },
  { id: 'maze', name: 'Mazing', what: 'Towers are walls and you shape the enemy\'s route across an open grid.', ex: 'Desktop Tower Defense, Element TD 2 (Mazing expansion)', sky: 'Not used: Skyburst roads are fixed, so the generator makes the maps interesting.' },
  { id: 'lane', name: 'Lanes', what: 'Rows or lanes replace the path; each lane is its own tactic.', ex: 'Plants vs. Zombies', sky: 'Not used. The lesson that a readable board matters carries over.' },
  { id: 'action', name: 'Action hybrid', what: 'You fight on the battlefield beside your defences.', ex: 'Dungeon Defenders, Orcs Must Die!, Sanctum, Thronefall', sky: 'Heroes and abilities give your hands something to do during a wave.' },
  { id: 'reverse', name: 'Reverse', what: 'You attack and the towers are the enemy.', ex: 'Anomaly: Warzone Earth, Thronefall\'s Reverse Siege', sky: 'Not used.' },
  { id: 'rogue', name: 'Roguelite', what: 'Every run is randomised and you draft towers and upgrades.', ex: 'Rogue Tower, Dungeon of the Endless, Orcs Must Die! Deathtrap, Bloons Rogue Legends', sky: 'The Roguelite mode drafts towers and rules on top of the classic game.' },
  { id: 'pvp', name: 'Competitive / PvP', what: 'Players defend and attack each other, often with merging or mercenaries.', ex: 'Legion TD 2, Rush Royale, Bloons TD Battles', sky: 'Not used: Skyburst is single-player, with local bests and a weekly challenge.' },
  { id: 'gacha', name: 'Collectible characters', what: 'Defenders are named characters you collect, often through gacha.', ex: 'Arknights, All Star Tower Defense, Anime Vanguards', sky: 'Heroes are named characters with levels, but there is no gacha.' },
  { id: 'coop', name: 'Co-op', what: 'Friends defend together and pool resources.', ex: 'Tower Defense Simulator, Dungeon Defenders, Bloons TD 6 co-op', sky: 'Not used.' },
  { id: 'factory', name: 'Factory defence', what: 'You build a supply chain that feeds your defences.', ex: 'Mindustry, Arknights: Endfield\'s base ideas', sky: 'Not used. The economy is cash and income towers.' },
];

/** Skyburst compared with the top 10, by the ten patterns. */
export const COMPARE_ROWS: { dim: string; top: string; sky: string }[] = [
  { dim: 'Signature twist', top: 'Blocking soldiers, merging, lanes, traps, characters or a hero.', sky: 'Round goals: optional handicaps and bonus goals for cash.' },
  { dim: 'Readable at a glance', top: 'Colour-coded balloons, lanes and minimal interfaces.', sky: 'Colour-coded balloons, scored map shapes, info panel on every tower and balloon.' },
  { dim: 'Something to do mid-wave', top: 'Heroes, spells, traps and summoning.', sky: 'Twelve heroes, two ability slots, Freeze, Supply Drop and early send.' },
  { dim: 'Long-term ladder', top: 'Paragons, CHIMPS, raids, events, ranked play.', sky: 'Legend tier 5, per-map bests, Workshop perks, weekly challenge and territory report. No online ladder yet.' },
  { dim: 'Live updates', top: 'Years of updates and seasons.', sky: 'Daily run and weekly challenge; updates come from one developer.' },
  { dim: 'Reach', top: 'Mobile, PC, consoles or Roblox.', sky: 'One self-contained web page that runs in a browser or on a phone.' },
];

/** Design: difficulty and economy case studies for the Tower Defense page. */
export const DESIGN_CASES: GSec[] = [
  { id: 'dc-diff', title: 'Difficulty is four dials, not one', lead: 'Skyburst turns four dials between Easy and Expert: rounds, lives, prices and balloon speed and health.',
    points: DIFF_ROWS.map((r) => `${r.name}: ${r.lives} lives, towers ${r.cost <= 0 ? (r.cost === 0 ? 'at standard price' : `${-r.cost}% cheaper`) : `${r.cost}% dearer`}, balloons ${spd(r.speed)}${r.hp > 0 ? `, blimps ${r.hp}% tougher` : ''}.`),
    tip: 'Lives swing hardest: 200 on Easy and 25 on Expert is an eightfold change in how much a leak matters.' },
  { id: 'dc-econ', title: 'Why the early send is a bet', lead: 'Calling a round early trades safety for cash. The bonus shrinks over the round, so the reward is for confidence.',
    points: ['Games like Kingdom Rush and Bloons TD 6 use the same idea.', 'It gives experienced players a way to go faster and be rewarded, without making the game easier for beginners.'] },
  { id: 'dc-goals', title: 'Round goals as risk and reward', lead: 'Arknights\' Contingency Contracts and Thronefall\'s mutators let players add handicaps for a higher score. Skyburst\'s round goals do the same per round.',
    points: ['Bonus goals reward good play at no risk.', 'Challenges let a confident player earn more cash, and a struggling player skip them.', 'Skipping for a round or for the map keeps the choice with the player.'] },
];
