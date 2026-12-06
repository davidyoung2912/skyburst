export type DmgType = 'sharp' | 'explosive' | 'freeze' | 'magic' | 'energy' | 'normal';
export type Category = 'ranged' | 'siege' | 'arcane' | 'tech' | 'area' | 'support';
export type AttackKind =
  | 'proj' | 'sniper' | 'radial' | 'lob' | 'beam' | 'chain' | 'pulse' | 'flame' | 'spikes'
  | 'orbit' | 'drone' | 'strike' | 'rail' | 'vortex' | 'wind' | 'none'
  | 'sweep' | 'harpoon' | 'skip' | 'missile' | 'crawler' | 'icefield' | 'wisp' | 'lockbeam' | 'roller' | 'web' | 'hawk' | 'searchlight' | 'gild' | 'hammer' | 'well' | 'net' | 'slick' | 'hex' | 'chime' | 'degauss'
  | 'tether' | 'cloud' | 'quake' | 'mist' | 'repel' | 'paint' | 'keg' | 'breaker';
export type AbilityId =
  | 'barrage' | 'meteor' | 'blizzard' | 'overcharge' | 'goldrush' | 'advance' | 'annihilate' | 'timestop'
  | 'stormcall' | 'minefield' | 'hurricane' | 'relocate';
export type TargetMode = 'first' | 'last' | 'strong' | 'close';

export type BalloonVisual =
  | 'basic' | 'zebra' | 'rainbow' | 'ceramic' | 'lead' | 'glass' | 'ghost' | 'regen' | 'armored'
  | 'splitter' | 'speed' | 'shield' | 'healer' | 'blimp'
  | 'magnet' | 'decoy' | 'mirror' | 'bomber' | 'echo' | 'jelly' | 'thief' | 'gilded' | 'storm' | 'queen' | 'warden' | 'hoarder'
  | 'pair' | 'mimic' | 'slip' | 'sapper' | 'burrow' | 'parasite' | 'mirage' | 'seeker' | 'chain'
  | 'ember' | 'spark' | 'wraith' | 'bulwark' | 'glacier' | 'pilferer';

export interface BalloonDef {
  id: string;
  name: string;
  color: string;
  color2: string;
  hp: number;
  speed: number;
  children: string[];
  immune: DmgType[];
  camo?: boolean;
  regen?: boolean;
  blimp?: boolean;
  armor?: number;
  shield?: number;
  heal?: number;
  noSlow?: boolean;
  /** hidden from the Almanac / title screen (effect balloons, jelly stages, swarmlings) */
  hidden?: boolean;
  magnet?: boolean;          // bunches nearby balloons and bends passing projectiles
  decoy?: boolean;           // pops into a copy of the balloon just ahead of it
  mirror?: boolean;          // first tower hit is reflected and stuns that tower
  bomber?: number;           // pop radius that disables towers
  echo?: boolean;            // leaves a short-lived ghost when popped
  ghostFx?: boolean;         // the ghost itself: no reward, fades after a moment
  thief?: boolean;           // steals cash while inside tower range (returned if popped)
  goldLeak?: boolean;        // leaking costs cash instead of lives
  storm?: number;            // radius of a storm that slows towers and cloaks balloons
  brood?: number;            // releases up to N swarmlings
  warden?: boolean;          // periodically disables the most expensive tower
  hoard?: boolean;           // drains cash while in range of towers, pays back on pop
  pair?: boolean;            // spawns as a linked pair: popping one yanks the other forward
  mimic?: boolean;           // becomes immune to the damage type that last hit it
  slip?: boolean;            // slipstream: speeds up balloons right behind it
  sapper?: number;           // radius of a periodic pulse that disables the nearest tower
  burrow?: boolean;          // periodically dives underground where only quakes reach it
  parasite?: boolean;        // latches onto another balloon and gives it extra hit points
  fake?: boolean;            // decoy balloon: costs no lives and pays nothing
  seek?: Category;           // seeker: self-destructs near towers of this category, disabling them
  chain?: string[];          // chain: popping it sets off nearby balloons of these types
  domino?: boolean;          // chain: sets off other chain balloons instead
  mini?: boolean;            // mini-boss (appears every 10th round)
  size: number;
  visual: BalloonVisual;
  desc: string;
  cash: number;
  rbe: number; // computed
}

export interface Stats {
  attack: AttackKind;
  range: number;
  rate: number;
  dmg: number;
  pierce: number;
  projSpeed: number;
  count: number;
  spread: number;
  dmgType: DmgType;
  camo: boolean;
  splash: number;
  blimpMul: number;
  ceramicBonus: number;
  burnDps: number;
  burnDur: number;
  slow: number; // speed multiplier while slowed (1 = none)
  slowDur: number;
  stun: number;
  chain: number;
  homing: boolean;
  knock: number;
  split: number;
  bounce: number;
  crit: number;
  critMul: number;
  life: number;
  orbit: number;
  drones: number;
  strip: boolean;
  pullBlimp: boolean;
  extraRadial: number;
  income: number;
  buffRate: number;
  buffDmg: number;
  buffPierce: number;
  buffRange: number;
  buffBlimp: number;
  grantCamo: boolean;
  grantLead: boolean;
  discount: number;
  auraSlow: number;
  auraBlimp: boolean;
  spin: number;
  ability: AbilityId | '';
  size: number;
  ward: number;      // >0: towers in range ignore disables and storm slowdown
  vault: number;     // >0: balloons in range cannot steal cash; thieves pay a bonus
  degauss: number;   // >0: pulse strips shields, mirrors, storm cloak and magnets
  curse: number;     // balloons cursed per pulse; also lets friendly towers pass Mirror balloons
  echoHit: number;   // seconds before a repeat of each hit lands
  bait: number;      // >0: attracts Warden / Behemoth disables and soaks them
  oil: number;       // >0: balloons in range move faster and burn harder
  prism: number;     // >0: shots from towers in range cannot be adapted to by Mimic balloons
  pylon: number;     // >0: recharge seconds of a one-time shield against tower-disabling pulses
  pylonZap: number;  // damage of the shock released when a Pylon shield absorbs a pulse
  mark: number;      // >0: bonus damage fraction taken by marked balloons
  pct: number;       // >0: percent of target max HP dealt as extra damage
  charges: number;   // >0: number of detonations before the tower is used up
  lens: number;      // >0: reveals Mirage decoys in range and makes towers ignore them
  tether: number;    // >0: severs Magnetic Pair links in range
  salvage: number;   // fraction of the tower's cost refunded when a keg detonates
  relocN: number;    // Skycrane: towers it can move per use
  relocCd: number;   // Skycrane: cooldown multiplier
  relocBoost: number; // Skycrane: seconds of overcharge given to a moved tower
  haste: number;     // Cooldown Relay: ability recharge speed-up for towers in range
  hasteIn: number;   // received ability haste (set by the buff pass)
  relayBoost: number; // Cooldown Relay: seconds of overcharge after a tower in range uses an ability
  heal: number;      // Lifeline Net: lives restored each time it fires
  healEvery: number; // Lifeline Net: rounds between heals
  leakCut: number;   // Lifeline Net: fraction less lives lost per leak (min 1)
  taunt: number;     // Decoy Banner: >0 makes towers prefer balloons inside its range
  foresight: number; // Forecaster: how many upcoming rounds are shown
  refund: number;    // Salvage Yard: sell refund fraction
  scrapPay: number;  // Salvage Yard: flat cash on every sale
  bank: number;      // Cash Vault Reserve: deposit stored each round (instead of paid out)
  interest: number;  // Reserve: interest added to the stored balance each round
  bankCap: number;   // Reserve: most the balance can hold
  crop: number;      // Orchard: cash per round if every crate is collected
  cropN: number;     // Orchard: crates grown per round
  cropLife: number;  // Orchard: seconds a crate lasts
  pick: number;      // Orchard: seconds before its pickers collect a crate for you (0 = never)
  pickPay: number;   // Orchard: share of a crate's value paid when pickers collect it
}

export interface UpgradeDef {
  name: string;
  desc: string;
  add?: Partial<Record<keyof Stats, number>>;
  mul?: Partial<Record<keyof Stats, number>>;
  set?: Partial<Stats>;
  cost: number; // computed
}

export interface PathDef { name: string; ups: UpgradeDef[]; }

export type HeadKind = string;

export interface TowerDef {
  id: string;
  name: string;
  cat: Category;
  cost: number;
  desc: string;
  base: Partial<Stats>;
  paths: [PathDef, PathDef, PathDef];
  look: { head: HeadKind; body: string; accent: string; glow: string };
  proj: string; // projectile visual kind
}

export interface Difficulty {
  id: 'easy' | 'medium' | 'hard' | 'expert';
  name: string;
  rounds: number;
  lives: number;
  cash: number;
  costMul: number;
  speedMul: number;
  hpMul: number;
  desc: string;
  color: string;
}

export interface Obstacle { x: number; y: number; r: number; kind: string; v: number; }
export interface WaterBody { x: number; y: number; rx: number; ry: number; rot: number; }

export type FeatureId = 'fork' | 'switch' | 'shortcut' | 'conveyor' | 'platforms' | 'grow' | 'shrink' | 'lanes'
  | 'portal' | 'loopback' | 'tunnel' | 'bridge' | 'junction' | 'pads' | 'hills' | 'fragile' | 'night' | 'levers' | 'cannons' | 'crates' | 'gravity' | 'haunt' | 'sand';

/** Extra map gadgets (all distances are along the lane's track, in px). */
export interface MapGadgets {
  portals: { lane: number; a: number; b: number; loop: boolean }[];
  tunnels: { lane: number; a: number; b: number }[];
  bridges: { lane: number; a: number; b: number }[];
  junction: { l0: number; d0: number; l1: number; d1: number } | null;
  pads: { x: number; y: number; bonus: 'range' | 'rate' | 'cash' }[];
  hills: { x: number; y: number; r: number }[];
  fragile: { x: number; y: number; r: number }[];
  levers: { x: number; y: number; kind: 'branch' | 'bridge'; ref: number }[];
  cannons: { x: number; y: number }[];
  wells: { x: number; y: number; r: number }[];
  night: boolean; crates: boolean; haunt: boolean; sand: boolean;
}

export interface PathInfo {
  pts: Float32Array;
  len: number;
  raw: [number, number][];
  /** Branch info: balloons on `parent` may move onto this path at `forkAt`. */
  parent?: number;
  forkAt?: number;
  mode?: 'alt' | 'switch' | 'shortcut';
  openFrac?: number;
  /** Sample range [a, b) where this branch leaves the parent's geometry. */
  divergent?: [number, number];
  /** Per-sample speed zone: 0 none, 1 boost, 2 slow. */
  zone?: Uint8Array;
  /** Branch indices that fork off this path. */
  branches?: number[];
}

export interface Rail { x0: number; y0: number; x1: number; y1: number; period: number; phase: number; }

/** A wall that blocks the line of fire of direct-fire towers (a capsule: segment plus half-width). */
export interface SightBlocker { x0: number; y0: number; x1: number; y1: number; w: number; kind: string }

export interface MapDef {
  idx: number;
  /** custom maps: difficulty depth (0-49 equivalent) used for scaling instead of idx */
  depth?: number;
  custom?: boolean;
  /** custom maps: bumps on every edit so caches rebuild */
  rev?: number;
  name: string;
  theme: number;
  seed: number;
  paths: PathInfo[];
  /** Paths balloons spawn on (one per entrance). */
  entries: number[];
  obstacles: Obstacle[];
  /** line-of-sight blockers (campaign maps) */
  sight?: SightBlocker[];
  water: WaterBody[];
  rails: Rail[];
  zones: { pts: [number, number][]; kind: 1 | 2 }[];
  region: 'grow' | 'shrink' | null;
  features: FeatureId[];
  gadgets: MapGadgets;
  difficultyLabel: string;
  /** what the layout is built around (see mapscore SET_PIECES) */
  setPiece?: { id: string; name: string; tip: string };
  analysis?: import('./mapscore').Analysis;
  /** an easier map placed between harder ones */
  breather?: boolean;
  score?: number;
  /** board size relative to the standard 1200x720 (1.5 or 2); absent on normal maps */
  scale?: number;
}

export interface WaveGroup {
  type: string;
  count: number;
  spacing: number;
  delay: number;
  camo?: boolean;
  regen?: boolean;
  fortified?: boolean;
  lane?: number;
  /** behaviour bit-flags (see TR_* in balloons.ts) */
  traits?: number;
}

/** Map ids from here up belong to player-made maps (never reused); 0-49 are the built-in maps. */
export const CUSTOM_BASE = 1000;
/** Larger-board maps (1.5x and 2x) live between the 50 campaign maps and the custom maps. */
export const LARGE_BASE = 500;
export const isLargeMap = (idx: number) => idx >= LARGE_BASE && idx < CUSTOM_BASE;
/** The 50 campaign maps: the only ones that count toward roster unlocks, medals for the Workshop and mastery. */
export const isCampaignMap = (idx: number) => idx >= 0 && idx < 50;
