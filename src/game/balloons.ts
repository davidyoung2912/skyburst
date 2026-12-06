import { BalloonDef } from './types';

type B = Omit<BalloonDef, 'rbe' | 'color2' | 'cash'> & { color2?: string; cash?: number };

const raw: B[] = [
  { id: 'red', name: 'Red', color: '#ff3b3b', hp: 1, speed: 1, children: [], immune: [], size: 13, visual: 'basic', desc: 'The humble starter. One hit pops it.' },
  { id: 'blue', name: 'Blue', color: '#2f8fff', hp: 1, speed: 1.4, children: ['red'], immune: [], size: 13.5, visual: 'basic', desc: 'A bit quicker. Pops into a Red.' },
  { id: 'green', name: 'Green', color: '#2fd15a', hp: 1, speed: 1.8, children: ['blue'], immune: [], size: 14, visual: 'basic', desc: 'Faster still. Pops into a Blue.' },
  { id: 'yellow', name: 'Yellow', color: '#ffd52e', hp: 1, speed: 3.2, children: ['green'], immune: [], size: 14.5, visual: 'basic', desc: 'Zippy. Pops into a Green.' },
  { id: 'pink', name: 'Pink', color: '#ff6fc8', hp: 1, speed: 3.5, children: ['yellow'], immune: [], size: 14.5, visual: 'basic', desc: 'The fastest of the basic layers.' },
  { id: 'black', name: 'Black', color: '#2a2a35', color2: '#55566a', hp: 1, speed: 1.8, children: ['pink', 'pink'], immune: ['explosive'], size: 10.5, visual: 'basic', desc: 'Small and dense. Immune to explosions.' },
  { id: 'white', name: 'White', color: '#f4f6ff', color2: '#c6cbe0', hp: 1, speed: 2, children: ['pink', 'pink'], immune: ['freeze'], size: 10.5, visual: 'basic', desc: 'Cold-blooded. Immune to freezing.' },
  { id: 'purple', name: 'Purple', color: '#9b3dff', hp: 1, speed: 3, children: ['pink', 'pink'], immune: ['magic', 'energy'], size: 12, visual: 'basic', desc: 'Warded skin. Immune to magic and energy.' },
  { id: 'lead', name: 'Lead', color: '#7d8494', color2: '#c9ced9', hp: 1, speed: 1, children: ['black', 'black'], immune: ['sharp'], size: 15, visual: 'lead', desc: 'Metal shell. Sharp attacks bounce off.' },
  { id: 'zebra', name: 'Zebra', color: '#f4f4f4', color2: '#1d1d24', hp: 1, speed: 1.8, children: ['black', 'white'], immune: ['explosive', 'freeze'], size: 15, visual: 'zebra', desc: 'Immune to both explosions and freezing.' },
  { id: 'rainbow', name: 'Rainbow', color: '#ff4fa0', hp: 1, speed: 2.2, children: ['zebra', 'zebra'], immune: [], size: 16, visual: 'rainbow', desc: 'Dense and colorful. Splits into two Zebras.' },
  { id: 'ceramic', name: 'Ceramic', color: '#c8743a', color2: '#7b3f17', hp: 10, speed: 2.5, children: ['rainbow', 'rainbow'], immune: [], size: 17, visual: 'ceramic', desc: 'Hard shell that takes 10 hits to crack.' },
  { id: 'glass', name: 'Glass', color: '#9ff2ff', color2: '#ffffff', hp: 1, speed: 2.8, children: ['speedster', 'speedster', 'speedster'], immune: [], size: 15, visual: 'glass', desc: 'Shatters into three Speedsters.' },
  { id: 'ghost', name: 'Ghost', color: '#d9e6ff', color2: '#7c8cff', hp: 1, speed: 2, children: ['purple'], immune: [], camo: true, size: 14, visual: 'ghost', desc: 'Naturally camouflaged. Needs detection.' },
  { id: 'regen', name: 'Regen', color: '#ff7b9c', color2: '#ffd3df', hp: 1, speed: 1.6, children: ['pink', 'pink'], immune: [], regen: true, size: 14.5, visual: 'regen', desc: 'Its children regrow lost layers over time.' },
  { id: 'armored', name: 'Armored', color: '#5c6a7a', color2: '#d8a548', hp: 25, speed: 1.4, children: ['ceramic', 'ceramic'], immune: [], armor: 1, size: 18, visual: 'armored', desc: 'Plating blocks 1 damage from every hit.' },
  { id: 'splitter', name: 'Splitter', color: '#36e0c2', color2: '#127a6a', hp: 4, speed: 1.8, children: ['glass', 'glass', 'glass', 'glass'], immune: [], size: 17, visual: 'splitter', desc: 'Bursts into four Glass balloons.' },
  { id: 'speedster', name: 'Speedster', color: '#ff8a1f', color2: '#ffe066', hp: 1, speed: 4.5, children: ['yellow'], immune: [], size: 12, visual: 'speed', desc: 'Blindingly fast with a blazing trail.' },
  { id: 'shield', name: 'Shield', color: '#3d6bff', color2: '#9fe8ff', hp: 8, speed: 1.6, children: ['ceramic'], immune: [], shield: 15, size: 16, visual: 'shield', desc: 'Energy bubble absorbs damage and recharges.' },
  { id: 'healer', name: 'Healer', color: '#41e07a', color2: '#ffffff', hp: 12, speed: 1.4, children: ['rainbow', 'rainbow'], immune: [], heal: 6, size: 16, visual: 'healer', desc: 'Pulses to repair nearby Ceramics and Blimps.' },
  { id: 'blimp', name: 'Skyship', color: '#3aa7ff', color2: '#0b4f8a', hp: 200, speed: 1, children: ['ceramic', 'ceramic', 'ceramic', 'ceramic'], immune: [], blimp: true, size: 42, visual: 'blimp', desc: 'Armored airship carrying four Ceramics.', cash: 25 },
  { id: 'titan', name: 'Titan', color: '#ff4040', color2: '#7a0d0d', hp: 700, speed: 0.6, children: ['blimp', 'blimp', 'blimp', 'blimp'], immune: [], blimp: true, size: 56, visual: 'blimp', desc: 'Massive warship carrying four Skyships.', cash: 60 },
  { id: 'dreadnought', name: 'Dreadnought', color: '#a2ff3a', color2: '#2c4d0b', hp: 4000, speed: 0.45, children: ['titan', 'titan', 'titan', 'titan'], immune: [], blimp: true, size: 70, visual: 'blimp', desc: 'Black-green fortress carrying four Titans.', cash: 150 },
  { id: 'phantom', name: 'Phantom', color: '#2b2f3c', color2: '#00ffd0', hp: 400, speed: 2.6, children: ['armored', 'armored', 'armored', 'armored'], immune: ['sharp', 'explosive'], camo: true, blimp: true, size: 44, visual: 'blimp', desc: 'Stealth ship. Camo, sharp- and blast-proof.', cash: 80 },
  { id: 'behemoth', name: 'Behemoth', color: '#c03cff', color2: '#2b0544', hp: 20000, speed: 0.32, children: ['dreadnought', 'dreadnought', 'phantom', 'phantom', 'phantom'], immune: [], blimp: true, noSlow: true, size: 90, visual: 'blimp', desc: 'The final boss. Cannot be slowed or stunned.', cash: 500 },

  // ── Cunning balloons ──
  { id: 'magnet', name: 'Magnet', color: '#4a6cff', color2: '#ff4a4a', hp: 2, speed: 1.8, children: ['zebra'], immune: [], size: 15.5, visual: 'magnet', magnet: true, desc: 'Drags nearby balloons into a clump and bends shots that pass close.' },
  { id: 'decoy', name: 'Decoy', color: '#b9c2d6', color2: '#5a647d', hp: 1, speed: 2.6, children: ['pink'], immune: [], size: 14.5, visual: 'decoy', decoy: true, desc: 'Pops into a copy of whichever balloon was just ahead of it.' },
  { id: 'mirror', name: 'Mirror', color: '#dfe6f2', color2: '#8fa3c8', hp: 2, speed: 2.2, children: ['rainbow'], immune: [], size: 15.5, visual: 'mirror', mirror: true, desc: 'Reflects the first hit, briefly stunning the tower that fired.' },
  { id: 'bomber', name: 'Bomber', color: '#ff5a2a', color2: '#2a1a1a', hp: 1, speed: 3.6, children: ['pink'], immune: [], size: 12.5, visual: 'bomber', bomber: 125, desc: 'Popping it shorts out every tower close by for a few seconds.' },
  { id: 'echo', name: 'Echo', color: '#7ff0ff', color2: '#ffffff', hp: 1, speed: 2.4, children: ['yellow', 'yellow'], immune: [], size: 14.5, visual: 'echo', echo: true, desc: 'Leaves a ghost behind that keeps drifting down the track for a moment.' },
  { id: 'echoghost', name: 'Echo Ghost', color: '#aef6ff', color2: '#ffffff', hp: 1, speed: 2.4, children: [], immune: [], size: 13.5, visual: 'echo', ghostFx: true, hidden: true, cash: 0, desc: 'A fading afterimage. Pops for no reward.' },
  { id: 'magpair', name: 'Magnetic Pair', color: '#ff4fd0', color2: '#5a6cff', hp: 1, speed: 2, children: ['pink'], immune: [], size: 14, visual: 'pair', pair: true, desc: 'Arrives tied to a partner. Pop one and the other is yanked down the track.' },
  { id: 'mimic', name: 'Mimic', color: '#b69cff', color2: '#4b2d9a', hp: 7, speed: 1.9, children: ['rainbow'], immune: [], size: 16, visual: 'mimic', mimic: true, desc: 'Learns from the last tower type that hit it and shrugs that type off for a few seconds.' },
  { id: 'slipstream', name: 'Slipstream', color: '#8affea', color2: '#ffffff', hp: 3, speed: 2.4, children: ['yellow', 'yellow'], immune: [], size: 14.5, visual: 'slip', slip: true, desc: 'Flies point and drafts balloons right behind it up to speed. Thick cloud breaks the draft.' },
  { id: 'sapper', name: 'Sapper', color: '#ffe24a', color2: '#5a4a00', hp: 14, speed: 1.5, children: ['ceramic'], immune: [], size: 16.5, visual: 'sapper', sapper: 240, desc: 'Pulses the nearest tower offline for a few seconds. A Shield Pylon can absorb it.' },
  { id: 'burrower', name: 'Burrower', color: '#b8905a', color2: '#4a3418', hp: 8, speed: 2.1, children: ['ceramic'], immune: [], size: 16, visual: 'burrow', burrow: true, desc: 'Dives underground in cycles where nothing can touch it. Seismic Pulsers drag it back up.' },
  { id: 'parasite', name: 'Parasite', color: '#9aff6a', color2: '#2d6a14', hp: 3, speed: 2.5, children: ['pink'], immune: [], size: 12, visual: 'parasite', parasite: true, desc: 'Latches onto another balloon and lends it extra hit points. Antiseptic Mist scrubs it off.' },
  { id: 'mirage', name: 'Mirage', color: '#ffe0a0', color2: '#d8903a', hp: 4, speed: 1.8, children: ['regen', 'regen'], immune: [], size: 15.5, visual: 'mirage', desc: 'Sheds fake balloons that waste your shots and cost nothing if they leak. Truesight Lens exposes them.' },
  { id: 'miragefake', name: 'Mirage Fake', color: '#ffe0a0', color2: '#d8903a', hp: 2, speed: 1.8, children: [], immune: [], size: 14.5, visual: 'mirage', fake: true, hidden: true, cash: 0, desc: '' },
  // ── Seekers: slow, self-detonating EMPs that hunt one tower category ──
  { id: 'sk_ranged', name: 'Dart Zapper', color: '#ff5a5a', color2: '#5a0a0a', hp: 6, speed: 1.0, children: ['rainbow'], immune: [], size: 16, visual: 'seeker', seek: 'ranged', desc: 'Slow. Detonates beside Ranged towers and shorts out every Ranged tower nearby.' },
  { id: 'sk_siege', name: 'Siege Breaker', color: '#ff9a3a', color2: '#5a2a00', hp: 6, speed: 1.0, children: ['rainbow'], immune: [], size: 16, visual: 'seeker', seek: 'siege', desc: 'Slow. Detonates beside Siege towers and shorts out every Siege tower nearby.' },
  { id: 'sk_arcane', name: 'Hex Jammer', color: '#c070ff', color2: '#340a5a', hp: 6, speed: 1.0, children: ['rainbow'], immune: [], size: 16, visual: 'seeker', seek: 'arcane', desc: 'Slow. Detonates beside Arcane towers and shorts out every Arcane tower nearby.' },
  { id: 'sk_tech', name: 'Circuit Fryer', color: '#4adfff', color2: '#06384a', hp: 6, speed: 1.0, children: ['rainbow'], immune: [], size: 16, visual: 'seeker', seek: 'tech', desc: 'Slow. Detonates beside Tech towers and shorts out every Tech tower nearby.' },
  { id: 'sk_trap', name: 'Trap Sweeper', color: '#6aff8a', color2: '#0a4a1a', hp: 6, speed: 1.0, children: ['rainbow'], immune: [], size: 16, visual: 'seeker', seek: 'area', desc: 'Slow. Detonates beside Trap towers and shorts out every Trap tower nearby.' },
  { id: 'sk_support', name: 'Aura Drainer', color: '#ffd23a', color2: '#5a4600', hp: 6, speed: 1.0, children: ['rainbow'], immune: [], size: 16, visual: 'seeker', seek: 'support', desc: 'Slow. Detonates beside Support towers and shorts out every Support tower nearby.' },
  // ── Chain balloons: fast, and popping one sets off its neighbours ──
  { id: 'fuse', name: 'Fuse', color: '#ff7a3a', color2: '#ffe066', hp: 1, speed: 4.0, children: ['pink'], immune: [], size: 12.5, visual: 'chain', chain: ['red', 'blue', 'green'], desc: 'Fast. Popping it sets off every nearby Red, Blue and Green balloon.' },
  { id: 'powder', name: 'Powder', color: '#4a4a58', color2: '#ffb04a', hp: 1, speed: 4.0, children: ['pink'], immune: [], size: 12.5, visual: 'chain', chain: ['black', 'zebra'], desc: 'Fast. Popping it sets off every nearby Black and Zebra balloon.' },
  { id: 'crystal', name: 'Crystal', color: '#aef0ff', color2: '#ffffff', hp: 1, speed: 4.0, children: ['pink'], immune: [], size: 12.5, visual: 'chain', chain: ['glass', 'ceramic'], desc: 'Fast. Popping it shatters every nearby Glass and Ceramic balloon.' },
  { id: 'domino', name: 'Domino', color: '#f4f4f4', color2: '#d03a3a', hp: 1, speed: 3.8, children: ['pink'], immune: [], size: 12.5, visual: 'chain', domino: true, desc: 'Fast. Popping it sets off other chain balloons nearby, so one pop can run down a whole line.' },
  { id: 'jelly', name: 'Jelly', color: '#ff5fd0', color2: '#a01c8a', hp: 1, speed: 1.8, children: ['jelly2', 'jelly2'], immune: [], size: 16.5, visual: 'jelly', desc: 'Splits into two smaller jellies, then two more, then two more.' },
  { id: 'jelly2', name: 'Jelly (mid)', color: '#ff5fd0', color2: '#a01c8a', hp: 1, speed: 2.1, children: ['jelly3', 'jelly3'], immune: [], size: 13.5, visual: 'jelly', hidden: true, desc: '' },
  { id: 'jelly3', name: 'Jelly (small)', color: '#ff5fd0', color2: '#a01c8a', hp: 1, speed: 2.5, children: ['pink', 'pink'], immune: [], size: 11, visual: 'jelly', hidden: true, desc: '' },
  { id: 'thief', name: 'Thief', color: '#2c2f45', color2: '#ffd23a', hp: 4, speed: 2.2, children: ['pink', 'pink'], immune: [], size: 15, visual: 'thief', thief: true, desc: 'Steals coins while inside a tower\'s range. Pop it to get them back.' },
  { id: 'gilded', name: 'Gilded', color: '#ffd23a', color2: '#fff7b0', hp: 3, speed: 5.2, children: [], immune: [], size: 13.5, visual: 'gilded', goldLeak: true, cash: 40, desc: 'Rare and fast. Worth a fortune; if it escapes it costs cash, not lives.' },
  { id: 'swarmling', name: 'Swarmling', color: '#ffe14a', color2: '#ff9a2e', hp: 1, speed: 3.8, children: [], immune: [], size: 9, visual: 'basic', hidden: true, desc: '' },

  // ── Newer arrivals ──
  { id: 'ember', name: 'Ember', color: '#ff6a2a', color2: '#ffd27a', hp: 1, speed: 3.6, children: ['pink'], immune: [], size: 12.5, visual: 'ember', chain: ['lead', 'armored'], desc: 'Fast. Popping it sets off every nearby Lead and Armored balloon, shell and all.' },
  { id: 'spark', name: 'Spark', color: '#6ad8ff', color2: '#ffffff', hp: 1, speed: 3.8, children: ['pink'], immune: [], size: 12.5, visual: 'spark', chain: ['ghost', 'regen'], desc: 'Fast. Popping it sets off every nearby Ghost and Regen balloon before they can slip away or regrow.' },
  { id: 'glacier', name: 'Glacier', color: '#bfe8ff', color2: '#4a8ac8', hp: 6, speed: 1.6, children: ['glass', 'glass'], immune: ['freeze'], noSlow: true, size: 16.5, visual: 'glacier', desc: 'Cannot be slowed or frozen. Breaks into two Glass balloons.' },
  { id: 'bulwark', name: 'Bulwark', color: '#8a7a5a', color2: '#e0c88a', hp: 10, speed: 0.9, children: ['armored'], immune: ['sharp'], armor: 1, size: 17.5, visual: 'bulwark', desc: 'Heavy plating: sharp attacks bounce off and small hits are reduced. Slow, but it leaves an Armored balloon behind.' },
  { id: 'wraith', name: 'Wraith', color: '#9a7aff', color2: '#e0d4ff', hp: 5, speed: 2.4, children: ['ghost'], immune: [], camo: true, regen: true, size: 15, visual: 'wraith', desc: 'Camo, regrows lost layers, and moves fast. Needs detection and burst damage.' },
  { id: 'pilferer', name: 'Pilferer', color: '#3a3a52', color2: '#ffb347', hp: 3, speed: 2.8, children: ['pink'], immune: [], camo: true, thief: true, size: 14, visual: 'pilferer', desc: 'Camo thief: steals coins while inside tower range. Pop it to get them back.' },

  // ── Mini-bosses (one every 10th round) ──
  { id: 'queen', name: 'Swarm Queen', color: '#ffcf3a', color2: '#7a4a00', hp: 520, speed: 0.9, children: ['ceramic', 'ceramic', 'ceramic', 'ceramic'], immune: [], blimp: true, mini: true, brood: 26, size: 46, visual: 'queen', desc: 'Keeps releasing tiny swarmlings behind her until she is popped.', cash: 70 },
  { id: 'storm', name: 'Storm Cloud', color: '#55658a', color2: '#e0e8ff', hp: 760, speed: 0.9, children: ['blimp', 'ceramic', 'ceramic'], immune: [], blimp: true, mini: true, storm: 190, size: 50, visual: 'storm', desc: 'Brings its own weather: nearby towers fire slower and balloons turn camo.', cash: 90 },
  { id: 'warden', name: 'Warden', color: '#2affc8', color2: '#07423a', hp: 900, speed: 0.8, children: ['blimp', 'blimp'], immune: [], blimp: true, mini: true, warden: true, size: 48, visual: 'warden', desc: 'Sends a pulse that disables your most expensive tower.', cash: 100 },
  { id: 'hoarder', name: 'Hoarder', color: '#ffd23a', color2: '#6a4a00', hp: 1000, speed: 0.85, children: ['blimp', 'blimp', 'blimp'], immune: [], blimp: true, mini: true, hoard: true, size: 52, visual: 'hoarder', desc: 'Drains your cash while in tower range. Pop it for the loot, with interest.', cash: 140 },
];

export const BALLOONS: Record<string, BalloonDef> = {};
for (const b of raw) {
  BALLOONS[b.id] = { ...b, size: b.size * 1.2, color2: b.color2 ?? shade(b.color, -0.35), cash: b.cash ?? 1, rbe: 0 };
}
function rbe(id: string): number {
  const d = BALLOONS[id];
  if (d.rbe) return d.rbe;
  d.rbe = d.hp + d.children.reduce((s, c) => s + rbe(c), 0);
  return d.rbe;
}
for (const id in BALLOONS) rbe(id);

/**
 * Pop pay by strength (Red = $1). A layer pays its hit points times a small premium for properties that make it
 * harder to deal with; blimp-class layers pay 40% (BTD6 pays blimps well below RBE). See docs/style-identity-plan.md §2.
 * CASH_PER_RBE is the global calibration knob (tune with the headless harness).
 */
export const CASH_PER_RBE = 1;
export const BLIMP_PAY_WEIGHT = 0.4;
const KEEP_CASH = new Set(['gilded', 'echoghost', 'miragefake']);
export function layerPremium(d: BalloonDef): number {
  const any = d as any;
  let L = 1 + Math.min(0.25, Math.max(0, (d.speed - 2.5) * 0.08));
  if (d.camo) L += 0.3; if (d.regen) L += 0.2; if (d.noSlow) L += 0.15;
  L += 0.1 * d.immune.length + 0.15 * (d.armor ?? 0);
  if (d.shield) L += 0.3; if (d.heal) L += 0.3;
  if (any.magnet || any.decoy || any.mirror || any.bomber || any.echo || any.pair || any.mimic || any.slip || any.sapper || any.burrow || any.parasite || any.seek || any.thief || any.chain || any.domino || any.storm || any.warden || any.hoard || any.brood) L += 0.25;
  return L;
}
for (const id in BALLOONS) {
  const d = BALLOONS[id];
  if (KEEP_CASH.has(id)) continue;
  d.cash = id === 'behemoth' ? 0 : d.hp * layerPremium(d) * (d.blimp ? BLIMP_PAY_WEIGHT : 1) * CASH_PER_RBE;
}
export const BALLOON_LIST = raw.filter((b) => !b.hidden).map((b) => BALLOONS[b.id]);

/** Behaviour traits that can be attached to a group of regular balloons. */
export const TR_SPRINT = 1, TR_HOP = 2, TR_BACK = 4, TR_FORM = 8, TR_SHY = 16;
export const TRAIT_INFO: [number, string, string, string][] = [
  [TR_SPRINT, 'Sprinter', '#ffd23a', 'Surges forward, then stalls, over and over.'],
  [TR_HOP, 'Lane hopper', '#5aff8a', 'On split tracks it picks a route at random instead of taking turns.'],
  [TR_BACK, 'Backtracker', '#ff7ab8', 'Turns tail for a moment the first time it is hit.'],
  [TR_FORM, 'Formation', '#7ae8ff', 'Linked balloons shield each other while they stay close together.'],
  [TR_SHY, 'Shy', '#c08aff', 'Waits outside long-range towers, bunches up, then rushes through.'],
];

// For regrowth: child -> parent along single-path chains
export const PARENT_OF: Record<string, string> = { red: 'blue', blue: 'green', green: 'yellow', yellow: 'pink' };

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (amt < 0) { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
  else { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
  return '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1);
}

/** Highlight colour for each tower category (seeker balloons and their targets). */
export const SEEK_COL: Record<string, string> = { ranged: '#ff5a5a', siege: '#ff9a3a', arcane: '#c070ff', tech: '#4adfff', area: '#6aff8a', support: '#ffd23a' };
