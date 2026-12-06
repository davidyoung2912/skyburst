import type { BalloonDef, Category, FeatureId } from '../game/types';

/** Written content for the How to Play guide. Balloon and tower entries are generated from the game data; this file holds everything that needs a human voice. */

export interface GSec { id: string; title: string; lead: string; points?: string[]; tip?: string }

export const BASICS: GSec[] = [
  { id: 'goal', title: 'Your goal', lead: 'Balloons march along a track from an entrance to an exit. Every balloon that reaches the exit costs you lives, so stop them before they get there. Run out of lives and the run is over; survive every round and you win.',
    points: ['Pop balloons by placing towers beside the track. Towers shoot automatically; you decide where they stand and how they grow.', 'Each balloon you pop earns cash. Cash buys more towers and upgrades. That loop is the whole game.', 'Pops often release smaller balloons (a Blue pops into a Red), so a tough balloon is really a small crowd arriving in sequence.'],
    tip: 'Press Space to start a round, and again to cycle game speed (1×, 2×, 3×).' },
  { id: 'keys', title: 'Keyboard shortcuts', lead: 'On a computer you can run the whole game from the keyboard.',
    points: ['Space starts a round, then cycles game speed. B opens or closes the build drawer. Escape cancels placing, moving or a selection.', '1, 2 and 3 buy the first, second or third upgrade path of the selected tower. U buys the cheapest upgrade you can afford.', 'Tab and Shift+Tab step through your towers. Z undoes a tower you just placed (a few seconds, full refund).', 'H asks for a hint. F shows a small frame-rate readout.'],
    tip: 'Long-pressing the logo on the title screen also toggles the frame-rate readout on phones.' },
  { id: 'synergy', title: 'Support synergies', lead: 'Some support units are stronger together. The game tells you in each unit\'s intel panel; these are the pairings.',
    points: ['Skycrane + Cooldown Relay: a tower set down inside a Relay\'s range gets fresh hands, five seconds of haste.', 'Lifeline Net + Salvage Yard: with a Yard on the map the Net pays out one round sooner.', 'Decoy Banner works best beside strong towers: the taunt pulls balloons into the strongest crossfire.', 'Forecaster pairs with everything: knowing the next rounds lets you time Skycrane moves and Yard sales.'],
    tip: 'Two supports that cover each other are usually worth more than a third damage tower.' },
  { id: 'round', title: 'How a round works', lead: 'Between rounds the game waits for you. Build, upgrade, sell and plan as long as you like, then press Play to release the next wave.',
    points: ['At the end of a round you receive a round bonus (100 plus the round number, scaled by your difficulty and any modifiers).', 'Mini-bosses appear every 10th round. Blimps arrive later and need real firepower.', 'Rounds are the same every time you replay a map on the same difficulty, until you press Shuffle on the difficulty sheet for a new balloon sequence. That makes them learnable.', 'The build drawer can pause, slow or leave the game running while it is open. Pick Paused, Slow or Live at the top of the drawer.'] },
  { id: 'cash', title: 'Cash and the economy', lead: 'Every purchase is a trade between power now and growth later. Early on, spend nearly everything: a tower that pops balloons in round 3 pays for itself many times over.',
    points: ['Selling a tower returns 70% of everything you spent on it. Mistakes are cheap, so move towers that are not working.', 'Banks and income towers (Support tab) cost money up front and pay back every round. Buy them early, not late.', 'Leaking a Gilded balloon costs cash instead of lives, and popping it pays a fortune. Thieves and Hoarders drain cash while they live inside your range.', 'Difficulty changes prices, speed and balloon health. Easy towers cost 15% less; Expert towers cost 20% more.'],
    tip: 'If you are unsure what to buy, the ✨ Optimize button in the build drawer picks the best next purchase for the balloons on screen.' },
  { id: 'place', title: 'Placing and upgrading towers', lead: 'Open the build drawer (tap the edge tab or press B), pick a tower and drag it onto the map. The range circle shows what it can hit. Green means you can build there; red means you cannot.',
    points: ['Tap a placed tower to open its upgrade panel. Each tower has three upgrade paths.', 'Upgrade rule: take one path all the way to tier 4, plus up to two upgrades in one other path. You cannot mix everything.', 'Targeting modes change who a tower shoots at: First (closest to the exit), Last, Strong (toughest) and Close (nearest the tower). First is the safe default; Strong is better against blimps.', 'Towers that cannot attack on their own (Support) need other towers nearby to be useful.'] },
  { id: 'info', title: 'Reading the information the game gives you', lead: 'Almost everything has an information panel. Use it. Tap a balloon to see its health, what it is immune to and which towers counter it.',
    points: ['Tap any balloon or tower while the game runs or is paused to see strengths, weaknesses and "Best counter units". Tap a counter unit to jump straight to it in the build drawer.', 'The small green dots on build drawer category tabs mean that category contains towers that are effective against the balloons on screen right now.', 'The Field Guide (pause menu) lists every balloon and tower currently in play, ranked.', 'The Encyclopedia on the title screen lists every tower, upgrade path, balloon, map feature and event in the game.'] },
  { id: 'modes', title: 'Game modes and difficulty', lead: 'Classic is the pure game. Mission and Roguelite add rules, objectives and drafting on top of it, and unlock after you earn medals.',
    points: ['Easy: 30 rounds, 200 lives, cheaper towers. Medium: 40 rounds, 150 lives. Hard: 50 rounds, 100 lives, tougher blimps. Expert: 60 rounds, only 25 lives, and the Behemoth awaits.', 'Quick, Short and Normal map lengths scale the number of rounds so you can play a run in a few minutes or a long evening.', 'Mission mode gives each map an objective (defend a beacon, escort a cart, beat the clock, stop thieves), a rule and an enemy faction.', 'Roguelite lets you draft your rule and enemy faction, and offers an escalation every ten rounds.', 'Story mode (button on the title screen) links the 50 maps into ten chapters. Each has a featured hero, a briefing for every map and a longer backstory. Finish a chapter to read that hero\'s secret, and the whole story for the villain\'s. Progress comes from your normal map clears.'] },
  { id: 'raiders', title: 'Raiders: tap them away', lead: 'From round 5 in Campaign and Story, creatures that are not balloons walk in from the edge of the map and latch onto your towers. There are twelve types: gremlins, sprinters, pickpockets, cutpurses, blinkers, brutes, swarmlings, leeches, fuse bombers, ghouls and the Raider King.',
    points: ['Tap a raider to pop it. Most have one hit point, brutes and the King have more, and swarmlings split into three.', 'Jammers switch a tower off until the raider is gone. Pickpockets drain cash, cutpurses grab money and flee, and leeches drain lives.', 'A fuse bomber explodes when its countdown ends and jams towers nearby, so tap it first. Ghouls are faint and hard to see.', 'Popping a raider pays cash. The Raiders chip on the game screen switches them off, and the Almanac Raiders tab lists every type.'] },
  { id: 'moments', title: 'Map moments: golden balloons, drops and more', lead: 'Rounds in Campaign and Story are not just balloons on a track. Twenty kinds of moment pop up during play, and most of them reward a quick tap or a quick decision. They share a cooldown, so two never fire at once, and they are off in Challenges, Daily and Practice. Settings, Moments tab, lets you set how often they appear (Off to Chaos), switch any of them off, or pick a preset such as Calm or Rewards only.',
    points: ['Tap-only prizes: a Golden Balloon crossing the map and a parachute Supply Drop. Miss them and they are gone.', 'Weather and trouble: Storm cells speed up or slow down the towers under them, and a Sabotage warning on a tower needs a tap within a few seconds or it goes offline.', 'Decisions: a Quick Decision card offers a freeze, an overcharge or a gamble for cash, and a Boss Warning gives seven seconds of notice, with a countdown at the entrance.', 'Skill rewards: pop balloons fast to build the Combo meter (a bonus every ten) and earn a medal for a perfect round, tap your hero when its golden ring appears, tap three orbs in order for a Chain Tap, and guard the pink Rescue Balloon without tapping it.', 'Pressure and trade-offs: a Meteor Shower marks landing spots you can dodge, a sleeping tower needs a tap, a crowned Bounty Target pays big but costs lives if it leaks, an Escort Balloon must be popped before its flag, a Speed Lane can be closed with a tap, and a Merchant offers an upgrade at 40% off. Three golden prizes in a row bring a Jackpot balloon.', 'About one round in four has a Wave Twist, shown as a tag on the next-round card, and some rounds are forecast a storm or meteor shower the same way. The Almanac Moments tab explains every one.'] },
  { id: 'difficulty', title: 'Your own difficulty', lead: 'Settings, Difficulty tab: choose a preset (Relaxed, Standard, Tough, Brutal) or tune fourteen things one by one, including wave pacing, starting cash, run length, boss strength, camo frequency and hero level-up speed. Other tabs add starting speed, auto-start next round, confirm before selling, moment reward size, tap forgiveness, warning time, larger tap targets and Casual/Hardcore profiles.',
    points: ['The settings stack on top of the Easy to Expert choice and apply from the next map you start.', 'Your score is scaled by a multiplier shown on the tab, so easier settings score less and harder ones score more.', 'Challenges, Daily and Practice always use their own fixed rules.', 'Settings, Moments tab, controls how busy the rounds feel, and Gameplay controls raiders, goals, bonus rounds and the quiz.'] },
  { id: 'events', title: 'Map events and Supply Rain', lead: 'Some rounds trigger a map event for a short time: twenty kinds, from storms to fog to bonus rushes. The banner at the top says what is happening.',
    points: ['Supply Rain (from round 7) drops crates on the map for about 18 seconds. Tap a crate before it vanishes to collect cash.', 'The Almanac Events tab lists every event, when it can start and what it does.'] },
  { id: 'scatter', title: 'The Scattergun', lead: 'A short-range tower that fires a fan of five pellets. It is cheap to place close to the road and is strong against groups and fast balloons.',
    points: ['Gauge makes each shot heavier, Choke widens the pattern and adds barrels, and Rig speeds up and sharpens it.', 'Pellets are sharp damage, so keep another damage type for Lead balloons and Bulwarks.'] },
];

export const MAP_BASICS: GSec[] = [
  { id: 'power', title: 'Power spots: the most important idea', lead: 'A power spot is a place where one tower can reach several stretches of track. A tower in a hairpin bend, in the pocket of a U-turn, or beside a pond that the road wraps around fires at the same balloons again and again. A tower on a long straight fires at each balloon once.',
    points: ['Before you buy anything on a new map, look at the track. Find the places where the road doubles back or curls around open ground. Those are your power spots.', 'Put your best towers there. Put cheap or short-range towers on the edges of the pocket.', 'Many maps have two or three power spots. Fill the best one first, and build your second defence at the next.', 'Skyburst scores its own maps for power spots when it generates them, and shows each map\'s "set piece" (Pond Loop, Hairpin Alley, The Wraparound...) on the map card so you know what to look for.'],
    tip: 'Drop a tower on the map without confirming and drag it around. The range circle shows how much track it covers. Look for places where the circle crosses the road more than once.' },
  { id: 'range', title: 'Range, coverage and time on target', lead: 'Range decides how long a tower can shoot a balloon. A longer circle on the track means more shots. Inside a bend the circle covers more road than on a straight, so bends are worth more than straights.',
    points: ['Long-range towers can sit back from the track and still cover a lot. Short-range towers need to be right on the road, ideally at a bend.', 'Slowing balloons (frost, glue, nets) multiplies the time they spend inside every other tower\'s range.', 'Hills give +18% range and reveal camo balloons. If a map has them, a hill is almost always a power spot.', 'Fog, Eclipse and Sandstorm cut tower range for a while. Short-range towers cope best.'] },
  { id: 'lanes', title: 'Multiple entrances, forks and switches', lead: 'Some maps send balloons down several routes. Each route needs its own defence, or a tower placed where routes come together.',
    points: ['Forks split the road: balloons alternate between both branches. Defend the part they share, before the split or after the rejoin, and each tower covers everything.', 'Switch tracks flip every few seconds. Do not rely on one branch; cover where both of them rejoin.', 'Drawbridges open partway through the game and shorten the track. Re-check your power spots when the map changes.', 'With separate entrances, an early tower at each entrance buys you time while you build up the main defence.'] },
  { id: 'terrain', title: 'Terrain, water and obstacles', lead: 'Rocks, trees and buildings take up space where you could build. Ponds and lakes cannot hold ordinary towers, but some units only work on water.',
    points: ['A pond that the road wraps around is a gift: the shore gives you many positions that all cover the same stretch.', 'Buildable ground is a limited resource on harder maps. Plan your layout before you place towers, and sell towers that are no longer pulling their weight.', 'Moving pads carry your tower along a rail. A tower on a pad covers different stretches of road as it moves: great for short-range towers.', 'Expanding land opens more ground as rounds pass; closing hazards swallow towers (you are refunded in full).'] },
];

/** Systems added to deepen the game: each one is a decision, not a chore. */
export const POWER_GUIDE: GSec[] = [
  { id: 'goals', title: 'Round goals', lead: 'From round 3, pressing Play first opens an offer: three bonus goals and three challenges. Bonus goals are always tracked and cost you nothing. A challenge is an optional handicap that pays much more if you survive it.',
    points: ['Bonus goals include Flawless, Tight Ship, Hold the Line, Reinvestor, Hands On, Steady Hands (no selling), Minimalist (no new towers) and, from round 4 or 5, Star Player (one tower pops a lot), Chain Reaction (combo of 12) and Nest Egg (finish holding cash). Cash arrives when the round ends.', 'Challenges: No Upgrades, No New Towers, Hands Off, Rush Hour, Lean Pickings, Double Trouble, Cloaked Skies (all camo), Regrowth, Armored Blimps and Cold Snap (towers fire slower). Pick one or none.', 'A challenge pays only if you lose no more than about 8% of your starting lives (at least 3) during the round.', 'You cannot call a round early while goals are active, and goals are skipped in Auto mode.', 'A report after the round shows what you earned. Skip goals for one round, or for the rest of the map, from the offer; the pause menu has an On/Off switch.', 'Challenges and Dailies never use round goals, because their rules are already fixed.'],
    tip: 'Take Hold the Line on easy rounds: it rewards building where the road is longest.' },
  { id: 'early', title: 'Call rounds early for bonus cash', lead: 'Once the round has finished spawning, a "Send next + $" button appears. Press it and the next round starts straight away, and you pocket a bonus that shrinks as the current round nears its end.',
    points: ['It is a risk-and-reward choice: you get paid for being confident.', 'The bonus is bigger the earlier you press it, and it grows with the round number.', 'A round called early cannot be replayed, because the game has no clean checkpoint to return to.', 'Skip it the moment leaks start. The Sharp Timing Workshop perk pays 25% more.'],
    tip: 'Strong defences press it every round to snowball the economy. Weak ones should not.' },
  { id: 'legend', title: 'Tier 5 Legend upgrades', lead: 'Max out a tower\'s main path (tier 4) and a fifth, golden "Legend" upgrade appears. Each tower type can have only one Legend per game, so choose the tower that most deserves it.',
    points: ['Legends cost a lot and transform the tower: a golden halo, orbiting stars and a slow-motion reveal.', 'Legends are your late-game answer to blimps and bosses.', 'Only one tower of each type may become a Legend, which makes the choice meaningful.'] },
  { id: 'heroes', title: 'Heroes', lead: 'In the build drawer, the Heroes tab offers six characters. You may field one hero per run. They level from 1 to 10 as their shots deal damage, and each brings a personality.',
    points: ['Level 3 unlocks the first free ability and level 6 unlocks a second.', 'Higher levels give more damage, range, speed and pierce, up to level 10.', 'Heroes are not allowed in Challenges, where the rules are fixed.', 'Veteran Training in the Workshop levels heroes 25% faster.'],
    tip: 'Put your hero where it will see the most track, then leave it alone. It is a power spot hog.' },
  { id: 'free', title: 'Free abilities: Freeze and Supply Drop', lead: 'Two buttons sit on the left of the screen from the start. Freeze slows every balloon on the map for four seconds. Supply Drop gives you cash that grows with the round.',
    points: ['Both recharge on their own, so using them is always correct.', 'Save Freeze for the round that scares you. Use Supply Drop when you are one purchase short.', 'Tower abilities (Barrage, Meteor, Time Stop and more) appear in the same strip.'] },
  { id: 'slow', title: 'Slow motion and speed', lead: 'The speed button cycles 0.5×, 1×, 2× and 3×. The slowest setting is for tense moments when you want to watch and react.',
    points: ['Use 0.5× to place or sell during a crisis without pausing.', 'Use 2× or 3× on rounds you are comfortable with.'] },
  { id: 'roster', title: 'Roster pacing: unlock towers by playing', lead: 'You start with twelve towers. Clearing a map for the first time unlocks two more, and a "New towers unlocked" notice appears on the victory screen.',
    points: ['Fewer towers at the start means each one teaches you something.', 'Unlock everything at once from the Workshop checkbox if you already know the game.', 'Heroes, challenges and dailies are never locked by this.'] },
  { id: 'scores', title: 'Scores, bests and territory', lead: 'Every run is scored from rounds survived, lives left, cash in hand, pops and early calls, then multiplied by difficulty. Your best is on each map card and the end screen tells you how far off it you were.',
    points: ['"Territory saved" counts the maps you have cleared, out of 50.', 'The end-of-map report is written by someone who has seen every defence fail and finds it funny.'] },
  { id: 'workshop', title: 'Workshop: small permanent perks', lead: 'Medals are the currency. Spend them on six small perks, such as Head Start (+$100), Sturdy Base (+10% lives) and Bulk Orders (3% cheaper towers).',
    points: ['Perks are small on purpose: they smooth the early game and never replace skill.', 'They do not apply in Challenges or Dailies, so those stay fair.'] },
  { id: 'veterans', title: 'Veteran towers shrug off disables', lead: 'Seekers, Wardens and Mirrors can switch towers off, and the game gives them several answers. Any tower with a tier-3 upgrade (and any hero) takes half-length disables.',
    points: ['Specific counters (Pylons, Longshot, Dummy) still work best.', 'The generic answer means you are never fully locked out of a round by one missing tower.'] },
];

/** One piece of practical advice per map feature, shown beside the feature's description. */
export const FEATURE_ADVICE: Record<FeatureId, string> = {
  fork: 'Build where the two routes share road, before the split or after the rejoin. A tower there covers every balloon.',
  switch: 'Do not bet on one branch. Cover the shared stretch and use splash damage near the rejoin.',
  shortcut: 'Build your core defence on the part of the track that stays open once the bridge drops, not on the part it skips.',
  conveyor: 'Belts speed balloons up and mud slows them. Put short-range towers by the mud, and stand back from belts: balloons cross your range quickly there.',
  platforms: 'Put short-range towers on the moving pads. As the pad slides along the road it covers more track than a fixed tower could.',
  grow: 'Start with what you can see. New land opens as rounds pass, so keep cash for the best new spots.',
  shrink: 'Build away from the edge of the hazard, or expect to rebuild. Towers it swallows are refunded in full, so it is a delay, not a loss.',
  lanes: 'Put one cheap tower at each entrance early, then build the main defence where the lanes pass closest together.',
  portal: 'Towers on the skipped stretch get no shots. Build before the portal entrance, and after the exit.',
  loopback: 'Each balloon runs the same gauntlet twice, so towers on that stretch work twice as hard. Prioritise it.',
  tunnel: 'Cover the tunnel entrance and the exit. Balloons cannot be hit underground, so towers in between do nothing.',
  bridge: 'Blimps can break the bridge. Put your strongest damage before the span, so tough balloons are dead before they cross.',
  junction: 'Balloons can switch lanes at a junction. A tower beside it covers both lanes at once.',
  pads: 'You can only build on pads. Pick pads by their bonus: range for long-range towers, rate for fast-firing ones, cash for banks.',
  hills: 'Hills give +18% range and reveal camo. Put your best long-range towers on them first.',
  fragile: 'Cracked ground collapses when you sell. Do not build a temporary tower on it.',
  night: 'At night your range shrinks and many balloons turn camo. Make sure you own camo detection before round 8.',
  levers: 'Tap a lever to flip the track. Time it so that balloons take the longer route past your best towers.',
  cannons: 'Tap a map cannon for a free salvo at the toughest balloons nearby. Save it for blimps and mini-bosses.',
  crates: 'Tap crates before they fade for cash, a fire-rate frenzy or bonus lives. Tapping during a rush is worth it.',
  gravity: 'Wells bend your shots. Place projectiles-based towers so that shots curve towards the road, or use beams and instant-hit towers.',
  haunt: 'Ghosts switch a tower off. Tap the tower to scare the ghost away, and do not rely on a single tower for one job.',
  sand: 'Sandstorms shrink range and cloak balloons. Keep detection and short-range towers in your defence.',
};

export const CAT_GUIDE: Record<Category, { title: string; role: string; place: string; pair: string; avoid: string; tips: string[] }> = {
  ranged: { title: 'Ranged: reliable and precise', role: 'Fast, accurate single-target damage. Ranged towers are the backbone of most defences in the early game.',
    place: 'Anywhere with a good view of the road. Their range lets them sit back from the track and still cover bends.', pair: 'Pair with a Support tower that reveals camo, and with Siege for armoured balloons.',
    avoid: 'Sharp damage cannot pop Lead balloons or Phantoms. Keep a different damage type in your defence.', tips: ['Needle-style shooters scale well when upgraded down one path.', 'Long-range snipers are wasted on tiny balloons. Use them for blimps and mini-bosses.', 'Always put at least one ranged tower on a hill if the map has one.'] },
  siege: { title: 'Siege: explosions and area damage', role: 'Slow but heavy. Siege towers hit groups and crack armour, so they handle crowds and tough balloons that ranged towers cannot.',
    place: 'At bends, where balloons bunch up and one blast hits many. Corners and pockets are ideal.', pair: 'Pair with a slowing tower so balloons stay bunched inside the blast radius.',
    avoid: 'Explosive damage cannot pop Black, Zebra or Phantom balloons, and slow shots miss fast balloons.', tips: ['Splash weapons are best where the road folds back on itself.', 'Heavy hitters are the answer to Lead and Ceramic.', 'Do not spend a siege tower on a straight stretch where balloons arrive one at a time.'] },
  arcane: { title: 'Arcane: magic, frost, fire and storms', role: 'Specialists. Frost slows, fire burns, storms chain between balloons, and magic hurts balloons that resist everything else.',
    place: 'Slow and crowd-control towers near the start of your defence; damage towers at your power spot.', pair: 'Frost with anything. A slowed balloon is in everybody\'s range for longer.',
    avoid: 'Purple balloons shrug off magic. Freeze does nothing to White and Zebra balloons.', tips: ['Put a frost tower before your power spot so that balloons arrive slowed.', 'Chain lightning loves bunched balloons: magnets and jelly make it much stronger.', 'Some arcane towers need nearby towers to benefit from their auras.'] },
  tech: { title: 'Tech: lasers, plasma and satellites', role: 'High-end damage with long reach. Tech towers are expensive, but they carry the late game, particularly against blimps.',
    place: 'Central positions with long lines of sight. Many tech towers do not care about corners.', pair: 'Pair with support auras and income so that you can afford the upgrades.',
    avoid: 'Energy damage can be resisted by some balloons. Check the information panel before you commit to one.', tips: ['Satellites and beams hit anything in range, so put them near the middle of the map.', 'Save for tier 4 on one path. A half-upgraded tech tower is expensive for what it does.', 'Tech towers do well on hills.'] },
  area: { title: 'Traps: track control and radial damage', role: 'Cheap, placed right on or beside the road. Traps damage everything around them, or alter the track itself.',
    place: 'Directly beside the road at a bend or at your power spot. Many traps have short range.', pair: 'Pair with a long-range tower that does the main damage while traps clean up what leaks.',
    avoid: 'Short range means traps do little on a straight stretch far from the road.', tips: ['Traps are the best value in the first few rounds.', 'Put radial damage inside a hairpin, where balloons on both sides are in range.', 'Used-up traps (like the Powder Keg) need replacing, so keep a little cash in reserve.'] },
  support: { title: 'Support: buffs, income and detection', role: 'Support towers do not pop balloons themselves. They make other towers better, earn money, or reveal what other towers cannot see.',
    place: 'Near the towers they buff. Banks and income towers can sit anywhere safe.', pair: 'Every defence needs at least one detection tower before camo balloons arrive.',
    avoid: 'A support tower on its own does nothing. Never buy one before you have something to support.', tips: ['Buy income early. It compounds all game.', 'Camo detection (Truesight Lens, Hawk Aerie, Signal Beacon) matters from round 8. Do not leave it late.', 'Shield pylons and Wards protect against Sappers, Bombers and Seekers.', 'The Skycrane is the one support tower that moves other towers: tap its ability, pick a tower, then a clear spot. Use it to fix a bad layout or to chase a changing path.', 'Cooldown Relay speeds up ability recharge, Lifeline Net heals lives and softens leaks, Decoy Banner pulls fire onto the balloons you choose, Forecaster shows rounds ahead, and Salvage Yard makes selling and rebuilding cheap.'] },
};

export const STRATEGY: GSec[] = [
  { id: 'opening', title: 'A strong opening', lead: 'The first five rounds set up the whole game. Aim to have two or three towers at your best power spot before round 3, and an income tower before round 6.',
    points: ['Spend almost all your starting cash. Early cash that sits idle earns nothing.', 'Start with one or two cheap damage towers beside the road at the first bend.', 'Build your second and third towers at the same bend. A cluster beats a scattering of towers along the track.', 'Never upgrade a tower beyond what the next few rounds need. A second tower in a good spot is stronger than the first tower\'s third upgrade.'] },
  { id: 'scale', title: 'Scaling: upgrade or add another tower?', lead: 'Early on, more towers. Later, deeper upgrades.',
    points: ['Add towers until your best power spot is full. After that, put money into upgrades.', 'Commit to one path per tower. Mixed paths are expensive and weak.', 'A fully upgraded tower at a power spot is worth far more than three medium ones on straights.', 'If a round leaks badly, ask what leaked. If it was fast balloons, you need slows. If tough ones, you need heavy hitters. If camo, you need detection.'] },
  { id: 'mix', title: 'A balanced defence', lead: 'Every balloon type is countered by at least a few kinds of tower and resisted by a few more. A good defence covers all five damage types.',
    points: ['Sharp: Ranged. Explosive: Siege. Freeze and magic: Arcane. Energy: Tech.', 'Keep at least one tower that can pop Lead (not sharp), one that can pop Black and Zebra (not explosive), one that handles Purple (not magic) and one that reveals camo.', 'Plan for the next ten rounds, not the next one. The information panel and the Encyclopedia tell you what is coming.'] },
  { id: 'blimps', title: 'Dealing with blimps and bosses', lead: 'Blimps are huge, slow and armoured, and they hold smaller balloons inside. They need damage in big chunks.',
    points: ['Switch tower targeting to Strong when blimps arrive.', 'Percentage-damage and high single-hit towers are the answer. Small fast shots barely scratch armour.', 'Kill blimps before they release their children, if you can; otherwise have splash ready for the swarm afterwards.', 'Mini-bosses arrive every 10th round. Save cash and cannon salvos for them.'] },
  { id: 'rushes', title: 'Surviving fast rounds', lead: 'Rush rounds send many fast balloons at once. Slow them, then kill them.',
    points: ['Put slows before your damage towers, so that every other tower gets more shots.', 'Splash and piercing towers excel against a crowd.', 'Pause the game (set the build drawer to Paused) to rearrange before the round begins, not during it.'] },
  { id: 'retry', title: 'When a round goes badly', lead: 'If you lose a lot of lives in one round, the game offers you a replay from the same starting position, with advice about what leaked.',
    points: ['Retrying a round does not cost you anything but time. Use it. (Rounds you called early cannot be replayed.)', 'Read the advice: it is based on the balloons that actually got through.', 'Change one thing at a time so you can tell what helped.'] },
];

/** Advice sentences for a balloon, built from what it actually does. */
export function balloonAdvice(b: BalloonDef): string[] {
  const out: string[] = [];
  if (b.camo) out.push('Camo balloons are invisible to ordinary towers. You need a detection tower (Truesight Lens, Hawk Aerie or Signal Beacon), a hill, or a tower with built-in detection.');
  if (b.regen) out.push('It regrows lost layers. Damage it quickly in one burst, rather than chipping at it.');
  if (b.blimp) out.push('Blimps are slow and tough. Set towers to Strong and use big-hit or percentage damage.');
  if (b.armor) out.push(`Armour cancels ${b.armor} damage from every hit, so small shots do nothing. Use heavy hitters.`);
  if (b.shield) out.push('An energy shield soaks up damage first and recharges. Burst it down, or strip it with a Degausser.');
  if (b.heal) out.push('It heals nearby Ceramics and Blimps. Kill it first.');
  if (b.noSlow) out.push('It cannot be slowed. Kill it with damage, not with frost or glue.');
  if (b.speed >= 3) out.push('It is very fast. Use slows before your damage towers, and towers with fast shots or area damage.');
  else if (b.speed >= 2) out.push('It is fast. A slow ahead of your main defence gives every tower more shots.');
  if (b.magnet) out.push('Magnets clump balloons together. Punish the clump with splash or chain damage.');
  if (b.decoy) out.push('A Decoy pops into a copy of the balloon just ahead of it. Pop it when the balloon ahead is weak.');
  if (b.mirror) out.push('A Mirror reflects the first hit and stuns the tower that fired it. Spend a cheap tower on that first hit.');
  if (b.bomber) out.push('Bombers short out nearby towers when they pop. Kill them at long range, or shield your towers with a Pylon or Ward.');
  if (b.thief) out.push('Thieves steal cash while they are in range of your towers. Pop them quickly and the coins return.');
  if (b.goldLeak) out.push('If it escapes it costs cash, not lives. It pays a fortune when popped, so it is worth hunting.');
  if (b.storm) out.push('Storm balloons slow your towers and cloak balloons around them. Kill them early.');
  if (b.brood) out.push('A Brood releases swarmlings. Splash and piercing damage clean the swarm up.');
  if (b.warden) out.push('A Warden periodically switches off your most expensive tower. Spread your damage between several towers.');
  if (b.hoard) out.push('A Hoarder drains cash while it lives in range of towers. It pays it back when popped.');
  if (b.pair) out.push('They arrive linked. Popping one yanks its partner forward, so pop them together or cut the link with a Tether Pylon.');
  if (b.mimic) out.push('A Mimic becomes immune to the damage type that hit it last. Mix damage types.');
  if (b.slip) out.push('A Slipstream speeds up the balloons behind it. Slow or pop it early.');
  if (b.sapper) out.push('A Sapper pulses your nearest tower offline. Out-range it, or shield your towers.');
  if (b.burrow) out.push('A Burrower dives underground. Only quakes can hit it while it is buried; other towers wait for it to resurface.');
  if (b.parasite) out.push('A Parasite latches onto another balloon and gives it extra health. Pop it before it attaches.');
  if (b.fake) out.push('A decoy balloon. It costs no lives and pays nothing. A Truesight Lens makes towers ignore it.');
  if (b.seek) out.push(`A Seeker. It blows up beside ${b.seek} towers and disables them. It is slow, so pop it early. Pylons and Wards block the blast.`);
  if (b.chain || b.domino) out.push('A chain balloon sets off nearby balloons. Pop it where the explosion helps you.');
  if (b.mini) out.push('A mini-boss. Save cannon salvos and cash for these.');
  if (b.immune.length) out.push(`It is immune to ${b.immune.join(', ')} damage. Bring a different damage type.`);
  if (!out.length) out.push('A plain balloon. Almost any tower pops it. Its danger is numbers, not toughness.');
  return out.slice(0, 5);
}

/** Which balloon family a type belongs to, for grouping and for context-aware advice after a bad round. */
export function balloonFamily(b: BalloonDef): { id: string; name: string } {
  if (b.seek) return { id: 'seekers', name: 'Seekers' };
  if (b.chain || b.domino) return { id: 'chain', name: 'Chain balloons' };
  if (b.blimp || b.mini) return { id: 'blimps', name: 'Blimps and bosses' };
  if (b.camo) return { id: 'camo', name: 'Camo' };
  if (b.magnet || b.decoy || b.mirror || b.bomber || b.echo || b.thief || b.goldLeak || b.storm || b.brood || b.warden || b.hoard || b.pair || b.mimic || b.slip || b.sapper || b.burrow || b.parasite || b.fake) return { id: 'specials', name: 'Special behaviours' };
  if (b.immune.length || b.armor || b.shield || b.heal || b.regen) return { id: 'armoured', name: 'Armoured and resistant' };
  return { id: 'basic', name: 'Basic' };
}

export const BALLOON_GROUPS: { name: string; blurb: string; color: string; ids: string[] }[] = [
  { name: 'Basic', blurb: 'The everyday balloon family', color: '#ff7a7a', ids: ['red', 'blue', 'green', 'yellow', 'pink', 'black', 'white', 'purple'] },
  { name: 'Specials', blurb: 'Armour, immunities and tricks', color: '#7ad8ff', ids: ['lead', 'zebra', 'rainbow', 'ceramic', 'glass', 'ghost', 'regen', 'armored', 'splitter', 'speedster', 'shield', 'healer'] },
  { name: 'Cunning', blurb: 'Balloons that fight back', color: '#c08aff', ids: ['magnet', 'decoy', 'mirror', 'bomber', 'echo', 'jelly', 'thief', 'gilded', 'magpair', 'mimic', 'slipstream', 'sapper', 'burrower', 'parasite', 'mirage', 'glacier', 'bulwark', 'wraith', 'pilferer'] },
  { name: 'Seekers', blurb: 'Slow EMPs that hunt one tower category', color: '#4adfff', ids: ['sk_ranged', 'sk_siege', 'sk_arcane', 'sk_tech', 'sk_trap', 'sk_support'] },
  { name: 'Chain balloons', blurb: 'Fast, and they take their neighbours with them', color: '#ff9a3a', ids: ['fuse', 'powder', 'crystal', 'domino', 'ember', 'spark'] },
  { name: 'Blimps', blurb: 'Heavy flyers that carry others inside', color: '#ffd23a', ids: ['blimp', 'titan', 'dreadnought', 'phantom', 'behemoth'] },
  { name: 'Mini-bosses', blurb: 'Arrive every 10th round once the early game is over', color: '#5affc8', ids: ['queen', 'storm', 'warden', 'hoarder'] },
];

export const MAP_GROUPS: { name: string; blurb: string; color: string; ids: FeatureId[] }[] = [
  { name: 'Routes', blurb: 'How balloons travel', color: '#ffd23a', ids: ['lanes', 'fork', 'switch', 'shortcut', 'junction', 'portal', 'loopback', 'tunnel', 'bridge'] },
  { name: 'Ground', blurb: 'Where and how you can build', color: '#7bffb0', ids: ['pads', 'hills', 'fragile', 'platforms', 'conveyor'] },
  { name: 'Interactive', blurb: 'Tap these during the round', color: '#ff9a5a', ids: ['levers', 'cannons', 'crates'] },
  { name: 'Hazards & weather', blurb: 'The map fights back', color: '#c08aff', ids: ['grow', 'shrink', 'night', 'sand', 'gravity', 'haunt'] },
];
