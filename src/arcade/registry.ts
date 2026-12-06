import { ArcadeGame } from './engine';
import { BalloonMatch, DartAlley, MemoryPops, PopRush, PumpIt, SkyshipSiege, SkySlicer, TowerPop } from './games';
import { EmpDefense, MirageHunt } from './games3';
import { RaiderRush, VaultGuard } from './games4';
import { HeistChase, LockpickDefense, LootRoulette } from './games5';
import { KeepyUppy, MirrorMatch } from './games6';
import { BeatPop, Breakout, ChainReaction, DartDash, OrbitDefense, SkySerpent, SkySorter, WhackAPop } from './games2';

export interface Mode { id: string; name: string; desc: string; }
export type Level = 'easy' | 'medium' | 'hard' | 'expert';
export const LEVELS: { id: Level; name: string; blurb: string; color: string }[] = [
  { id: 'easy', name: 'Easy', blurb: 'Quick pick-up-and-play', color: '#7dff9a' },
  { id: 'medium', name: 'Medium', blurb: 'Some timing and planning', color: '#ffd23a' },
  { id: 'hard', name: 'Hard', blurb: 'Real skill required', color: '#ff9a4a' },
  { id: 'expert', name: 'Expert', blurb: 'Unforgiving. Good luck', color: '#ff5a7a' },
];
export interface ArcadeEntry { level: Level; id: string; name: string; desc: string; icon: string; tag: string; modes: Mode[]; make: (mode: string) => ArcadeGame; }

const M = (id: string, name: string, desc: string): Mode => ({ id, name, desc });

export const ARCADE_GAMES: ArcadeEntry[] = [
  { level: 'easy', id: 'rush', name: 'Pop Rush', tag: 'Reflex', icon: 'yellow', desc: 'Pop everything before time runs out.', make: (m) => new PopRush(m),
    modes: [M('classic', 'Classic', '30s · gold buys time, bombs steal it'), M('zen', 'Zen', '60s · no bombs, just popping'), M('endless', 'Endless', 'No timer · 10 escaped balloons ends it'), M('blitz', 'Blitz', '15s · everything is 55% faster'), M('minefield', 'Minefield', '40s · bombs everywhere, more gold'), M('fuse', 'Fuse Run', '30s · Fuse balloons pop their neighbours'), M('mirage', 'Mirage', '35s · shimmering fakes cost 2s')] },
  { level: 'easy', id: 'slicer', name: 'Sky Slicer', tag: 'Reflex', icon: 'lead', desc: 'Swipe through tossed balloons.', make: (m) => new SkySlicer(m),
    modes: [M('classic', 'Classic', '3 lives · drops and Lead cost a life'), M('zen', 'Zen', '90s · no Lead, no lives, just slice'), M('timed', 'Timed', '60s · no lives, Lead costs 3 points'), M('fury', 'Fury', 'Starts at full chaos · 3 lives')] },
  { level: 'easy', id: 'towerpop', name: 'Tower Pop', tag: 'Aim', icon: 'rainbow', desc: 'Aim six different tower shots.', make: (m) => new TowerPop(m),
    modes: [M('classic', 'Classic', '10 shots'), M('marathon', 'Marathon', '20 shots'), M('sniper', 'Sniper', '6 shots · tiny balloons'), M('drift', 'Drift', '12 shots · balloons whirl around fast')] },
  { level: 'medium', id: 'siege', name: 'Skyship Siege', tag: 'Boss rush', icon: 'blimp', desc: 'Tap airships down before they escape.', make: (m) => new SkyshipSiege(m),
    modes: [M('normal', 'Normal', '3 lives'), M('relaxed', 'Relaxed', 'Slower ships · 5 lives'), M('hard', 'Hard', 'Faster ships · 1 life'), M('nightmare', 'Nightmare', '1 life · ships are faster and tougher')] },
  { level: 'medium', id: 'match', name: 'Balloon Match', tag: 'Puzzle', icon: 'purple', desc: 'Pop clusters of 3+ before the stack overflows.', make: (m) => new BalloonMatch(m),
    modes: [M('classic', 'Classic', 'Survive as long as you can'), M('relaxed', 'Relaxed', 'Rows come slowly'), M('timed', 'Blitz', '90s · rows come faster'), M('frenzy', 'Frenzy', 'Rows come twice as fast')] },
  { level: 'medium', id: 'darts', name: 'Dart Alley', tag: 'Timing', icon: 'red', desc: 'Time your shots as the turret sweeps.', make: (m) => new DartAlley(m),
    modes: [M('classic', 'Classic', '25 darts'), M('wind', 'Crosswind', 'Wind pushes your darts — aim off'), M('sprint', 'Sprint', '12 darts · fast balloons'), M('turbo', 'Turbo', '20 darts · the turret sweeps super fast')] },
  { level: 'hard', id: 'pump', name: 'Pump It', tag: 'Nerve', icon: 'pink', desc: 'Inflate into the zone without popping.', make: (m) => new PumpIt(m),
    modes: [M('classic', 'Classic', '8 balloons'), M('gentle', 'Gentle', 'Wide zones · safe margin'), M('hardcore', 'Hardcore', 'Tiny zones · pops without warning'), M('marathon', 'Marathon', '16 balloons · it only gets harder')] },
  { level: 'medium', id: 'memory', name: 'Memory Pops', tag: 'Memory', icon: 'green', desc: 'Repeat the tune the balloons sing.', make: (m) => new MemoryPops(m),
    modes: [M('classic', 'Classic', 'Repeat the tune'), M('speed', 'Speed', 'Played twice as fast'), M('reverse', 'Reverse', 'Play it back backwards')] },
  { level: 'hard', id: 'breakout', name: 'Balloon Breakout', tag: 'Skill', icon: 'ceramic', desc: 'Bounce a spike ball through walls of balloons.', make: (m) => new Breakout(m), modes: [M('classic', 'Classic', '3 lives · levels get tougher'), M('practice', 'Practice', '6 lives · slower ball'), M('overdrive', 'Overdrive', '2 lives · fast ball')] },
  { level: 'expert', id: 'dash', name: 'Dart Dash', tag: 'Hard', icon: 'speedster', desc: 'Flap a dart through gaps in Lead walls.', make: (m) => new DartDash(m), modes: [M('classic', 'Classic', 'One hit and you\'re out'), M('cruise', 'Cruise', 'Slower walls · wider gaps'), M('storm', 'Storm', 'Faster walls · tighter gaps')] },
  { level: 'hard', id: 'orbit', name: 'Orbit Defense', tag: 'Survival', icon: 'zebra', desc: 'Spin your turret to defend the core from all sides.', make: (m) => new OrbitDefense(m), modes: [M('classic', 'Classic', 'Endless waves, boss every 4th'), M('bunker', 'Bunker', '20 core health · slower enemies'), M('siege', 'Siege', '6 core health · fast, dense waves')] },
  { level: 'hard', id: 'serpent', name: 'Sky Serpent', tag: 'Steering', icon: 'regen', desc: 'Steer a growing serpent, avoid Lead and your tail.', make: (m) => new SkySerpent(m), modes: [M('classic', 'Classic', 'Grow as long as you can'), M('zen', 'Zen', 'No Lead rocks · just eat and grow'), M('rush', 'Rush', 'Everything is 35% faster')] },
  { level: 'medium', id: 'beat', name: 'Beat Pop', tag: 'Rhythm', icon: 'blue', desc: 'Tap balloons on the beat.', make: (m) => new BeatPop(m),
    modes: [M('normal', 'Normal', '112 BPM'), M('easy', 'Easy', '96 BPM · sparse notes'), M('hard', 'Hard', '132 BPM · more doubles'), M('expert', 'Expert', '150 BPM · note storms')] },
  { level: 'medium', id: 'chain', name: 'Chain Reaction', tag: 'Strategy', icon: 'black', desc: 'One tap. Set off the biggest chain.', make: (m) => new ChainReaction(m), modes: [M('classic', 'Classic', 'Hit each level\'s goal · 3 tries'), M('forgiving', 'Forgiving', '5 tries · lower goals'), M('tight', 'Tight', '2 tries · higher goals')] },
  { level: 'easy', id: 'whack', name: 'Whack-a-Pop', tag: 'Frantic', icon: 'white', desc: 'Pop balloons as they peek from the clouds.', make: (m) => new WhackAPop(m), modes: [M('classic', 'Classic', '45s · avoid bombs'), M('zen', 'Zen', '75s · no bombs, gentle pace'), M('frenzy', 'Frenzy', '30s · fast and bomb-heavy')] },
  { level: 'medium', id: 'emp', name: 'EMP Defense', tag: 'Defense', icon: 'sk_tech', desc: 'Pop Seekers before they short out your towers.', make: (m) => new EmpDefense(m),
    modes: [M('classic', 'Classic', '5 lives · each EMP costs one'), M('zen', 'Zen', '90s · no lives, just points'), M('swarm', 'Swarm', '3 lives · twice the Seekers'), M('nightmare', 'Nightmare', '2 lives · fast, relentless Seekers')] },
  { level: 'medium', id: 'mirage', name: 'Mirage Hunt', tag: 'Spotting', icon: 'mirage', desc: 'Pop the real balloons. Shimmering fakes cost you.', make: (m) => new MirageHunt(m),
    modes: [M('classic', 'Classic', '40s · fakes cost 2s'), M('zen', 'Zen', '60s · no penalty for fakes'), M('blur', 'Blur', '30s · fakes are almost solid'), M('endless', 'Endless', '3 lives · escapes and fakes both cost one')] },
  { level: 'easy', id: 'raid', name: 'Raider Rush', tag: 'Reflex', icon: 'thief', desc: 'Pop the raiders running off with your loot.', make: (m) => new RaiderRush(m),
    modes: [M('classic', 'Classic', '45s · pop raiders for their loot, Lead balloons cost cash'), M('zen', 'Zen', '60s · no decoys, just popping'), M('endless', 'Endless', 'No timer · 6 lives, escapes and decoys cost one'), M('heist', 'Heist', '35s · faster raiders, escapes cost cash')] },
  { level: 'medium', id: 'vault', name: 'Vault Guard', tag: 'Defense', icon: 'hoarder', desc: 'Pop raiders before they drain the vault.', make: (m) => new VaultGuard(m),
    modes: [M('classic', 'Classic', 'Survive as long as the vault holds'), M('zen', 'Zen', '90s · slower drain, score what is left'), M('siege', 'Siege', 'Bigger vault · raiders arrive in swarms'), M('nightmare', 'Nightmare', 'Faster raiders, faster drain')] },
  { level: 'easy', id: 'roulette', name: 'Loot Roulette', tag: 'Push your luck', icon: 'gilded', desc: 'Open raider crates, but cash out before a bomb.', make: (m) => new LootRoulette(m),
    modes: [M('classic', 'Classic', '3 lives · a bomb wipes your bank'), M('quick', 'Quick', '60s · bank as much as you can'), M('zen', 'Zen', 'No lives · bombs only wipe the bank'), M('hardcore', 'Hardcore', '1 life · extra bombs')] },
  { level: 'medium', id: 'heist', name: 'Heist Chase', tag: 'Steering', icon: 'pilferer', desc: 'Drag a tower to keep a runaway thief in range.', make: (m) => new HeistChase(m),
    modes: [M('classic', 'Classic', '3 lives · each thief is tougher'), M('sprint', 'Sprint', '2 lives · faster thieves'), M('twisty', 'Twisty', '3 lives · a winding escape route'), M('zen', 'Zen', 'No lives · slower thieves')] },
  { level: 'hard', id: 'lockpick', name: 'Lockpick Defense', tag: 'Defense', icon: 'hoarder', desc: 'Stop raiders picking the locks on five lanes.', make: (m) => new LockpickDefense(m),
    modes: [M('classic', 'Classic', 'Five lanes · survive the waves'), M('rush', 'Rush', 'Faster raiders'), M('bank', 'Bank', 'Seven lanes · bigger wallet'), M('zen', 'Zen', '90s · slower lockpicking, score what is left')] },
  { level: 'expert', id: 'sorter', name: 'Sky Sorter', tag: 'Hard', icon: 'glass', desc: 'Fling balloons into matching gates. Gates change!', make: (m) => new SkySorter(m), modes: [M('classic', 'Classic', '3 lives'), M('calm', 'Calm', '5 lives · slower rise'), M('rapid', 'Rapid', '2 lives · quick rise, gates change often')] },
  { level: 'expert', id: 'juggle', name: 'Keepy Uppy', tag: 'Juggle', icon: 'pink', desc: 'Bop balloons back up before any of them land.', make: (m) => new KeepyUppy(m),
    modes: [M('classic', 'Classic', '3 lives · a new balloon every 13s'), M('calm', 'Calm', '5 lives · slower fall, fewer balloons'), M('frenzy', 'Frenzy', '2 lives · heavy fall, balloons keep coming')] },
  { level: 'expert', id: 'mirror', name: 'Mirror Match', tag: 'Coordination', icon: 'lead', desc: 'Aim two linked crosshairs at once. Skip the Lead.', make: (m) => new MirrorMatch(m),
    modes: [M('classic', 'Classic', '5 lives · the twin mirrors you through the centre'), M('side', 'Side by Side', '5 lives · the twin mirrors left to right only'), M('calm', 'Calm', '8 lives · slower balloons'), M('insane', 'Insane', '2 lives · fast balloons')] },
];

export const bestKey = (g: string, mode: string) => {
  const e = ARCADE_GAMES.find((x) => x.id === g);
  return !e || e.modes[0].id === mode ? g : `${g}:${mode}`;
};
