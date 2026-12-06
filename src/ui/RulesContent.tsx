import React from 'react';
import { DIFFICULTIES, LENGTHS, lenRounds, PATH_W, PAD_R } from '../game/maps';
import { TIERS } from '../game/mapscore';
import { STYLES } from '../game/styles';
import { TOWER_LIST, computeStats } from '../game/towers';
import { DIRECT_ATTACKS } from '../game/sight';
import { roundXpPool, upgradeXpReq } from '../game/towerxp';
import { PASSIVES, ACTIVES } from '../game/goals';
import { TWISTS, FORECASTS } from '../game/twists';
import { MODES } from '../game/modes';
import { modChips } from '../game/challenges';

/**
 * The Rulebook: every map and round mechanic with its exact numbers, in one place.
 * Prose numbers are copied from the engine (src/game/engine.ts, maps.ts); tables are built from the live game data, so they cannot drift.
 * When you change a rule in the engine, change its line here too.
 */
interface Rule { id: string; title: string; lead: string; rows?: [string, string][]; notes?: string[] }

const Block = ({ r }: { r: Rule }) => (
  <div className="guide-sec" id={'r-' + r.id}>
    <h4>{r.title}</h4>
    <p>{r.lead}</p>
    {r.rows && <table className="rl-table"><tbody>{r.rows.map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}</tbody></table>}
    {r.notes && <ul>{r.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
  </div>
);

const RUN: Rule[] = [
  { id: 'principles', title: 'How to read this page', lead: 'This is the rulebook. Nothing in Skyburst is hidden: every number below is the number the game uses. Tables are generated from the game data; the rest was written from the code. If something here disagrees with what you see in play, that is a bug and we want to hear about it.',
    notes: ['Distances are in map pixels. The track is ' + PATH_W + ' px wide; a moving pad has a ' + PAD_R + ' px radius.', 'Seconds are game seconds at 1× speed. Pausing stops them; 2× and 3× run them faster.', '"Random" below means a fresh dice roll each time. "Fixed" means the same on every attempt of the same map, difficulty, length and wave set, so you can plan for it.'] },
  { id: 'fairness', title: 'What is fixed and what is random', lead: 'You can learn a map. The things that shape a round are fixed; only small details are rolled live.',
    rows: [
      ['Fixed', 'The 50 campaign map layouts and their features. The balloon waves for a map, difficulty, length and wave set (until you press Shuffle). Which round gets a Wave Twist or a forecast storm or meteor shower. Which map events strike on which round. Draft offers. The goal offer for each round.'],
      ['Random', 'Whether a balloon takes a fork when the road has a Junction, hit-by-hit plunge chances on drawbridges and broken bridges, when and where crates appear, which tower a ghost or Sabotage picks, golden balloon timing, and the contents of a supply crate.'],
    ] },
  { id: 'lives', title: 'Lives and leaks', lead: 'A balloon that reaches the exit costs lives equal to everything still inside it.',
    rows: [
      ['Cost of a leak', 'The balloon\'s remaining health, plus the RBE (red-balloon equivalent) of the balloons it would have released, rounded up, minimum 1. A Blue costs more than a Red; a blimp can cost dozens of lives.'],
      ['Reductions', 'A Lifeline Net cuts leak cost by its listed percentage (the best one on the map counts). The Double Trouble challenge doubles every leak.'],
      ['Gilded balloons', 'A leaked Gilded balloon costs cash (60 + 8 × round, up to what you hold) instead of lives.'],
      ['Bounty Target', 'If the crowned balloon leaks you lose 3 extra lives.'],
      ['Losing', 'At 0 lives the run ends. Winning means surviving every round of the chosen length.'],
    ] },
  { id: 'money', title: 'Cash: income and selling', lead: 'Every pop pays; every round pays a bonus; towers can pay too.',
    rows: [
      ['Round bonus', '100 + round number, multiplied by your difficulty and pace settings and your Workshop income perk. Doubled on a Bounty Round twist.'],
      ['Perfect Round medals', 'Finish with no leaks and a combo of 20+ to earn a medal. Each medal adds $5 (Light setting: $3, capped at $15) to every later round bonus, up to $60.'],
      ['Selling', 'Returns 70% of everything you spent on the tower (upgrades included). A Salvage Yard raises the share, but never above 95%; Scrap upgrades add a flat bonus per sale. Only the best Yard on the map counts, and it does not stack with a second one.'],
      ['Aura discounts', 'Discount auras (Bulk Contracts, Wholesale, Field Engineers and others) take money off upgrade tiers 1 to 3 only. Tier 4 and Legend prices are never discounted. Only the best discount in range counts, up to 35%.'],
      ['Stacking rule', 'Support auras do not stack with themselves: when several of the same kind cover a tower (range, fire rate, damage, pierce, discount, haste) only the strongest one applies. Different kinds apply together.'],
      ['Undo', 'Z undoes a tower you just placed (a few seconds) for a full refund.'],
      ['Supply Drop ability', '$40 + $6 × round, on a cooldown.'],
      ['Freeze ability', 'Slows every balloon on the map for 4 seconds (blimps are slowed less, and unslowable balloons ignore it).'],
      ['Income towers', 'Pay out once at the end of every round (the amount is on the upgrade).'],
      ['Sunfruit Orchard', 'Grows crates of cash during a round (4 at first, one every few seconds). Tap a crate to collect it; crates spoil after 12 seconds (the ring shows the time left). Handling upgrades add pickers that collect for you at a discount, and the Auto-collect setting does the same at 70%.'],
      ['Income scaling', 'Tower income (mines, vaults, orchards, Reserve deposits) is scaled to the run length like pop pay: Medium pays the listed amounts, shorter runs pay more per round and longer runs less. Income eases off in two steps (see Income bands). Upgrade text shows Medium amounts.'],
      ['Income bands', 'First 60% of the run: pop pay, tower income and the round bonus are at full value. Up to 83%: pop pay x0.8, tower income x0.9, round bonus unchanged. Last 17%: pop pay x0.5, tower income x0.75, round bonus x0.85. What you build early is what funds the end.'],
      ['Freeplay (past the win)', 'Pop pay drops further each stretch. Blimp and ceramic health rise by 8% of base per round for 20 rounds, then 12% for 30, 25% for 50 and 50% after. Balloons also speed up: +10% at 25 rounds past the win and +10% every 50 rounds after, up to x1.6.'],
      ['Advance (Treasury ability)', 'Pays $1,200 + $80 × round now (Medium amounts). You then owe 110% of it, and 40% of pop pay, the round bonus, tower income and orchard crates goes to the debt until it is cleared. Bounties, chains, golden moments and sales are not touched. Only one Advance can be open at a time. Selling the Treasury does not cancel the debt.'],
      ['Reserve (Cash Vault, Interest path)', 'Stores its deposit instead of paying it out. At the end of each round the deposit is added, then interest, up to a cap; anything above the cap is not stored. Select the tower and tap Withdraw to move the balance into your cash. Selling it pays out the balance too. Leaving money in earns more; withdrawing every round earns almost nothing.'],
    ] },
  { id: 'modes', title: 'Modes and rule switches', lead: 'Modes (Challenges, Modes tab) are rule overlays on a map. Each switch below is exactly what the game checks.',
    rows: [
      ...MODES.map((m): [string, string] => [m.name + (m.medal ? ' (medal)' : ''), m.blurb + ' Rules: ' + modChips(m.mods).join(', ') + '.']),
      ['Curses (Perk Run)', 'Optional handicaps taken before a Perk Run: Thin Purse (start cash x0.7, +20%), Armoured (blimp and ceramic health x1.25, +25%), Hasty (balloon speed x1.1, +15%), Silent Market (round bonus x0.5, +20%), Locked Hand (no selling, +25%). The bonuses add up to at most +100% on the run score and on Command XP.'],
      ['Command Rank', 'Every finished run earns Command XP: (400 for a win + 12 per round) x difficulty (Easy 1, Medium 1.25, Hard 1.5, Expert 2) x (1 + curse bonus). Total XP for rank r is 300 x r^1.8, up to rank 30. Every two ranks add one more starting tower on campaign maps. Ranks never add power: damage, cash and lives are unchanged.'],
      ['Quests', 'Ten primers, one per map style: a fixed starting roster, 20 rounds on Easy and that style\'s own balloon curriculum.'],
      ['Pure', 'Workshop perks and Mastery bonuses are ignored. Every Challenge, Weekly Gauntlet, Daily and Mode run is already pure; only campaign maps use perks.'],
      ['Spend and tier limits', 'Money spent on towers and upgrades, and upgrade tiers bought, count up for the whole run. Selling and undoing a placement do not hand them back (an undone placement never counted).'],
    ] },
  { id: 'upgrades', title: 'Upgrade rules', lead: 'Every tower has three paths. You cannot take everything.',
    notes: ['One path can go to tier 4. One other path can go to tier 2. The third stays at 0.', 'A tier-4 path unlocks a tier-5 Legend upgrade. Each tower type may have only one Legend per game.', 'On campaign maps in Classic mode, every upgrade also needs Tower XP: see "Tower XP" below. Cash still pays for the purchase.', 'Targeting: First (closest to the exit), Last, Strong (toughest) and Close (nearest the tower).'] },
];

const MAPS: Rule[] = [
  { id: 'placing', title: 'Where you can build', lead: 'A tower can be placed when every one of these is true. The red range circle while dragging means one of them failed.',
    notes: [
      'It is on the board, inside any region the map is currently closing or opening (see Expanding land and Closing hazard).',
      'It does not overlap the road (the track is ' + PATH_W + ' px wide, plus the tower\'s own radius), a rock, tree or building, a pond or lake, another tower, a crater or rubble.',
      'It does not overlap a line-of-sight wall (see below).',
      'On maps with Build pads it is on a free pad. On maps with Moving pads it can instead sit on a free moving pad.',
      'Meteor craters and fragile-ground rubble are permanent for the run. You cannot build on them.',
    ] },
  { id: 'tiers', title: 'Map tiers and how maps are built', lead: 'The 50 campaign maps are generated once, scored, and shipped fixed (npm run premaps). The score rewards maps that teach a position, then punishes the ones that make every position obvious. Later tiers have shorter roads, less open ground and more walls.',
    rows: TIERS.map((t, i) => [`${t.name} (${['maps 1-10', 'maps 11-25', 'maps 26-40', 'maps 41-50'][i]})`, `Road length ${t.len[0].toLocaleString()}-${t.len[1].toLocaleString()} px. Open ground ${Math.round(t.open[0] * 100)}-100%. No single tower may cover more than ${Math.round(t.bestCap * 100)}% of the road. Sight walls ${t.sight[0]}-${t.sight[1]}.`] as [string, string]),
    notes: ['Within each 5-map style the wall count climbs from the low to the high number.', 'Extra features per map: none on the first 3, one on maps 4-8, one or two on 9-20, two or three on 21-35, three on the rest (one fewer on the easier "breather" maps).', 'Maps 12-50 can have two or three entrances (see Multiple entrances).'] },
  { id: 'sight', title: 'Line of sight: walls', lead: 'Some campaign maps have walls (hedges, ridges, dunes, ice walls and the like) that block direct shots. They are drawn on the map, and while you drag a direct-fire tower the stretches of road it cannot see are marked.',
    rows: [
      ['What a wall blocks', 'A straight line from a tower to a balloon is blocked if it passes within the wall\'s width of the wall segment. The tower will not pick a balloon it cannot see, so it does not waste shots.'],
      ['What is blocked', 'Direct shots: ' + [...DIRECT_ATTACKS].join(', ') + '. Towers whose basic attack is direct: ' + TOWER_LIST.filter((t) => DIRECT_ATTACKS.has(String(computeStats(t, [0, 0, 0]).attack))).map((t) => t.name).join(', ') + '. Upgrades can change an attack type, and then the new type\'s rule applies.'],
      ['What ignores walls', 'Lobbed shells, global and whole-map attacks, on-track traps, summons and engineering units, strikes, and support auras.'],
      ['Building on a wall', 'You cannot place a tower on one.'],
      ['Fairness guarantee', 'The generator drops any wall that would leave a stretch of road visible from fewer than 3 buildable points. A wall is also never placed on top of one of the map\'s best spots: it sits between a good spot and the road it would cover.'],
    ] },
  { id: 'pads', title: 'Build pads and moving pads', lead: 'On pad maps you may only build on the glowing pads.',
    rows: [
      ['Range pad', 'Tower range +14%.'],
      ['Rate pad', 'Tower fires 14% faster (attack interval ×0.86).'],
      ['Cash pad', 'Pays $18 + 1.6 × round to the tower on it when each round ends.'],
      ['Count', '14-17 pads, rotating through range, rate and cash. Pads at the centre of hills are cash pads; pads on fragile ground are rate pads.'],
      ['Moving pads', 'A tower on a rail slides back and forth along a fixed line; its position at time t is a sine wave with its own period (about 6-15 seconds end to end) and phase. It reaches different stretches of road as it moves. Hills and fragile ground do not affect a moving tower, the closing hazard never swallows it, and ghosts do not haunt it.'],
    ] },
  { id: 'hills', title: 'High ground (hills)', lead: 'A tower standing in a hill\'s circle gets two bonuses.',
    rows: [['Range', '+18%.'], ['Detection', 'It can see camo balloons even without a detection upgrade.'], ['Size', 'Hills are 54-76 px in radius; a map has up to 3 (more on large maps). They never apply to moving-pad towers.']] },
  { id: 'fragile', title: 'Fragile ground', lead: 'Cracked ground that remembers being sold.',
    rows: [['Rule', 'Selling a tower standing in a fragile circle (46 px) leaves 30 px of rubble that blocks building there for the rest of the run.'], ['Plan', 'Place a tower you intend to keep. An Undo within a few seconds of placing is the only safe takeback.']] },
  { id: 'forks', title: 'Forks, switches and drawbridges', lead: 'Three ways a road splits. A balloon commits to a branch when it passes the split point.',
    rows: [
      ['Forked road', 'Balloons alternate: the 1st takes the main road, the 2nd the branch, the 3rd the main road, and so on. Two groups of identical balloons therefore split evenly.'],
      ['Switch track', 'A switch flips every 6 seconds of game time. Balloons arriving while it is set to the branch take the branch.'],
      ['Drawbridge', 'The shortcut branch is closed until 40% of the run has passed (in Freeplay it is always open). Once open, balloons alternate onto it like a fork. Any balloon that is hit while on the open bridge has a 14% chance of tumbling off and popping. Blimps and bosses never fall.'],
      ['Hoppers', 'Some balloons ignore the alternation and choose a branch at random.'],
      ['Levers', 'A branch lever cycles between three states: balloons split normally, always take the side route, always stay on the main route. It has no cooldown. Drawbridge levers are covered under Levers.'],
    ] },
  { id: 'conveyor', title: 'Conveyors and mud', lead: 'Zones painted on straight stretches of the first entrance\'s road. They also affect any branch road that passes through them.',
    rows: [['Boost belt', 'Balloons move 70% faster inside it (Speedsters 130% faster).'], ['Mud', 'Balloons move at half speed inside it. Unslowable balloons ignore mud.'], ['Count', '2 or 3 zones, alternating belt and mud, 30-65 points (about 60-130 px) long.'], ['Plan', 'Mud in front of a tower is free slow; a belt in front of it removes time on target. A belt just before a bend can bunch balloons for splash.']] },
  { id: 'region', title: 'Expanding land and Closing hazard', lead: 'The buildable rectangle changes as the run progresses. Progress p = current round ÷ total rounds.',
    rows: [
      ['Expanding land (fog)', 'p < 0.20: build inside the middle only (300 px in from the sides, 170 px from top and bottom). 0.20-0.45: 150 / 85 px. After 0.45: the full board. A banner announces new land at the end of the round before.'],
      ['Closing hazard', 'p < 0.30: whole board. 0.30-0.60: 130 / 75 px in from the edges. 0.60 on: 230 / 130 px. The hazard\'s name follows the map theme (floodwater, thornfire, sandstorm, blizzard, bog, tide, crystal growth, lava, blackout, void).'],
      ['Refund', 'A tower swallowed when the hazard advances is refunded 100% of everything you spent on it, immediately. You get a red-line warning at the end of the round before.'],
      ['Moving pads', 'Towers on rails are never swallowed.'],
    ] },
  { id: 'lanes', title: 'Multiple entrances', lead: 'Maps 12-50 may send balloons from two or three entrances, each with its own road and exit.',
    notes: ['Each wave is split across the entrances by the wave generator; a lane is not "optional".', 'A tower covers whatever of any lane falls inside its range, so the best spots are where two roads run close together.', 'A Crossroads (Junction) lets a balloon swap to the other lane once, with a 50% chance, in a 70 px window.', 'Spots that see several lanes are marked on the map card as power spots.'] },
  { id: 'portals', title: 'Teleporters, loop-backs and tunnels', lead: 'Three ways the road is cut, lengthened or hidden.',
    rows: [
      ['Teleporter', 'A balloon passing the entrance portal jumps further down the road, skipping 16-30% of its length (tower shots at the skipped stretch find nothing). The portal triggers once per balloon.'],
      ['Loop-back portal', 'A portal in the later half of the road sends the balloon back 22-32% of the road length, once. It runs that stretch twice.'],
      ['Tunnel', 'Between 8 px after the tunnel mouth and 8 px before its exit a balloon is underground: towers cannot target it, and the cannon, meteors and other targeted effects skip it. Tunnels are 110-160 px long.'],
    ] },
  { id: 'bridge', title: 'Collapsing bridge and drawbridge levers', lead: 'A 130 px bridge section of the first road.',
    rows: [
      ['Collapse', 'When 3 blimps have crossed, the bridge breaks. Afterwards each non-blimp balloon on the broken span has a 45% chance of plunging and popping. The bridge is repaired automatically when the round ends.'],
      ['Bridge lever', 'Tap the lever to raise the bridge for 5 seconds: balloons on it have a 65% chance of plunging. If the bridge is already broken, the lever repairs it instead. 14 second cooldown.'],
    ] },
  { id: 'night', title: 'Night rounds, sandstorms and eclipse', lead: 'Three ways the whole map goes camo and short-sighted.',
    rows: [
      ['Night', 'On a Night map, every round whose number ends in 4 or 0 (round 4, 5, 9, 10, 14, 15 and so on) is dark for the whole round: tower range −12%, and 35% of non-blimp balloons spawn camo. Dawn ends it.'],
      ['Sandstorm', 'Desert maps with sandstorms: from 24 s to 34 s into each round (repeating every 36 s) tower range is −10% and every non-blimp balloon is camo. The Sandstorm event does the same for its whole duration.'],
      ['Eclipse (event)', 'Every balloon camo and range −15% for the event.'],
      ['Answer', 'Detection: hills, Searchlight, Lens, Hawk and the camo-sight upgrades. Dawn and the end of the storm remove the camo from balloons that were uncloaked by it.'],
    ] },
  { id: 'interactive', title: 'Cannons, crates and haunting', lead: 'Map objects you tap during a round.',
    rows: [
      ['Cannon mount', 'Tap to fire at the 5 balloons within 340 px that have the highest RBE. Each takes 14 + 3 × round explosive damage. 14 second cooldown; the first shot is ready 4 seconds into the run. Balloons underground are not targeted.'],
      ['Supply crates', 'On a Crates map: every 12-20 s a crate drops 50 px beside the first road if fewer than 2 are out. It lasts 9 seconds. Tap it: 60% cash ($50 + 7 × round), 28% a 9-second frenzy (towers fire 26% faster), 12% +3 lives.'],
      ['Haunting', 'On a Haunted map, from round 3: every 16-26 s a ghost haunts one tower (never one on a moving pad). The tower is off until you tap it. At most one quarter of your towers (minimum 1) can be haunted at once.'],
      ['Gravity wells', 'Two wells of radius 120 px bend the path of every projectile that passes through them toward the centre. Projectile speed is kept; only the direction changes. Wisps are unaffected.'],
    ] },
];

const PROGRESSION: Rule[] = [
  { id: 'rounds', title: 'Difficulty and run length', lead: 'Four difficulties and three lengths.',
    rows: [
      ...DIFFICULTIES.map((d) => [d.name, `${d.rounds} rounds · ${d.lives} lives · $${d.cash} start · prices ×${d.costMul} · speed ×${d.speedMul} · health ×${d.hpMul}`] as [string, string]),
      ...LENGTHS.filter((l) => l.mul < 1).map((l) => [`${l.name} length`, `Easy ${lenRounds('easy', l.id)} / Medium ${lenRounds('medium', l.id)} / Hard ${lenRounds('hard', l.id)} / Expert ${lenRounds('expert', l.id)} rounds.`] as [string, string]),
    ],
    notes: ['Your own difficulty settings (Settings → Difficulty) stack on top, and scale your score by the multiplier shown on that tab.'] },
  { id: 'styles', title: 'The ten map styles', lead: 'Maps come in ten styles of five. Each style is about a slice of the balloon roster. The wave generator and the pre-map briefing both read this table, so what the briefing shows is what you will face.',
    rows: STYLES.map((s) => [`${s.id + 1}. ${s.name}`, `${s.tagline}. Signature: ${s.signature.join(', ')}. Boss: ${s.miniBoss ?? 'none'}. Finale: ${s.finale.map(([id, n]) => `${n}× ${id}`).join(', ')}. Camo ${Math.round(s.props.camo * 100)}%, regrow ${Math.round(s.props.regen * 100)}%, fortified ${Math.round(s.props.fortified * 100)}%.`] as [string, string]),
    notes: ['The four style slots of the starting roster: each style\'s four chosen towers are in the briefing screen.', 'The first appearance of every balloon type, and the round it is first tested, is listed on the pre-map briefing.'] },
  { id: 'drafts', title: 'Tower drafts', lead: 'Four times a run, at 20, 40, 60 and 80% of the rounds (never earlier than round 2 or later than 2 before the end), the game offers three locked towers and you keep two.',
    notes: ['Offers are fixed for a given map, length, wave set and roster, so a restart sees the same cards.', 'Card 1 answers the first threat arriving within 9 rounds that you are not already covered against. Card 2 fills a tower category you have none of.', 'The strongest-per-dollar towers (Slick, Chime, Chrono, Spire) are never offered by a draft.'] },
  { id: 'xp', title: 'Tower XP: the upgrade gate', lead: 'On the 50 campaign maps in Classic mode, an upgrade needs both cash and enough Tower XP for that tower type. XP is permanent and belongs to your account. Challenges, Daily, Practice and "unlock all upgrades" skip the gate.',
    rows: [
      ['Earning', 'At the end of every completed round an XP pool is created and split between your tower types in proportion to how much you have spent on each (heroes excluded). A round is only paid once.'],
      ['Pool size', 'Scaled so a full win pays about what the equivalent Bloons TD 6 run does. Each of your rounds is worth this many BTD6 rounds: ' + [30, 40, 50, 60].map((w, i) => `${['Easy', 'Medium', 'Hard', 'Expert'][i]} ×${(([40, 60, 80, 100][i]) / w).toFixed(2)}`).join(', ') + ' BTD6 rounds. Later map tiers pay +10%, +20%, +30%. Rounds past the end (Freeplay) pay far less.'],
      ['Example (Medium, tier 0)', [1, 10, 20, 30, 40].map((r) => `round ${r}: ${Math.round(roundXpPool(r, 40, 'medium', 0)).toLocaleString()}`).join(' · ')],
      ['Needed per upgrade', 'Tier 1: free. Tier 2: 800. Tier 3: 4,000. Tier 4: 16,000. Legend: 60,000. Multiplied by 0.6 for towers costing ≤350, 1 for ≤700, 1.6 for ≤1000, 2.5 above.'],
      ['Example (cost class ×1)', [1, 2, 3, 4].map((k) => `tier ${k + 1}: ${upgradeXpReq({ cost: 500 } as any, k).toLocaleString()}`).join(' · ')],
      ['Unlocking', 'XP is per tower type, not per path: unlocking tier 3 of a tower unlocks tier 3 on all its paths. A locked upgrade shows how much XP is still missing.'],
    ] },
  { id: 'goals', title: 'Round goals and challenges', lead: 'From round 3, before each round you are offered goals. Bonus goals are free; a challenge is an optional handicap that pays much more.',
    rows: [
      ...PASSIVES.map((p) => [p.name, `${p.text ? p.text(10) : p.desc} Pays $${p.reward(10)} at round 10 (20 + 3 × round for most).`] as [string, string]),
      ...ACTIVES.map((a) => [`Challenge: ${a.name}`, `${a.desc} Pays $${Math.round((80 + 10 * 12) * a.sev)} at round 10.`] as [string, string]),
    ],
    notes: ['A challenge pays only if you lose no more than 8% of your starting lives (minimum 3) during the round.'] },
  { id: 'twists', title: 'Wave twists and forecasts', lead: 'Fixed per map, so the next-round card can tell you in advance.',
    rows: [
      ...TWISTS.map((t) => [t.name, t.blurb] as [string, string]),
      ['How often', 'From round 4, about 26% of rounds roll a twist, never two in a row, never on the last round.'],
      ...FORECASTS.map((f) => [f.name, f.blurb] as [string, string]),
      ['Forecast odds', 'From round 3, about a third of rounds are guaranteed one of these.'],
    ] },
];

export function RulesContent() {
  return (
    <>
      <h3 style={{ color: '#ffd23a' }}>Round and economy <small>Lives, cash, upgrades</small></h3>
      {RUN.map((r) => <Block key={r.id} r={r} />)}
      <h3 style={{ color: '#7bffb0' }}>Map mechanics <small>Where to build, and how the board behaves</small></h3>
      {MAPS.map((r) => <Block key={r.id} r={r} />)}
      <h3 style={{ color: '#7ad8ff' }}>Progression and structure <small>Difficulty, styles, drafts, XP, goals</small></h3>
      {PROGRESSION.map((r) => <Block key={r.id} r={r} />)}
      <p className="muted" style={{ fontSize: 12, margin: '10px 4px 20px' }}>Events, moments and raiders each have their own tabs with their start rounds, durations and effects. The balloon and tower tabs list health, speed, immunities and every upgrade.</p>
    </>
  );
}
