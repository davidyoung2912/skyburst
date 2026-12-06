import { BALLOONS, SEEK_COL, PARENT_OF, TR_BACK, TR_FORM, TR_HOP, TR_SHY, TR_SPRINT } from './balloons';
import { audio } from './audio';
import { RAIDERS, type Raider, type RaiderDef } from './raiders';
import { DIFFICULTIES, setBoard, getMap, H, pathPos, PATH_W, THEMES, W, distToPaths, railPos, regionInset, segDist, FEATURE_INFO, PAD_R } from './maps';
import { ACTIVES, ACTIVE_BY, activeLimit, activeReward, GoalOffer, GoalResult, PASSIVES, PASSIVE_BY, starNeed, saveNeed } from './goals';
import { HERO_BY_ID, heroLevel, isHero } from './heroes';
import { canUpgrade, computeStats, TOWERS, upAt, LEGEND_TIER, MAX_TIER, REFUND_CAP, DISCOUNT_TIER_CAP } from './towers';
import { AbilityId, BalloonDef, Difficulty, DmgType, MapDef, Stats, TargetMode, TowerDef } from './types';
import { CARD_BY_ID } from './mission';
import { applyScheduleMods, genSchedule, genWave, roundIntro, RoundPlan, withPace } from './waves';
import { genStyledSchedule, styledIntro } from './styledWaves';
import { DraftOffer, draftRounds, makeDraft } from './drafts';
import { DIRECT_ATTACKS, lineBlocked, segSegDist } from './sight';
import { roundXpPool, upgradeXpReq, xpFor, ECON_TOWERS } from './towerxp';
import { styleTier } from './styles';
import { Mods, PERKS } from './challenges';
import { FIELD_BY_ID, fieldUpCost } from './field';
import { STRIKE_BY_ID, STRIKE_MAX, strikeRadius, strikeUpCost } from './ordnance';
import { EVENT_BY_ID, EVENTS, EventDef } from './events';
import { twistFor, Twist, forecastFor, Forecast } from './twists';
/** Income multipliers by run band (see incomeBand): pop pay, tower income, round bonus. */
const POP_BAND = [1, 0.8, 0.5], TOWER_INCOME_BAND = [1, 0.9, 0.75], ROUND_BONUS_BAND = [1, 1, 0.85];
/** Freeplay blimp/ceramic health rise per round past the win: [rounds in band, rise per round]. The last band is open-ended. */
const FREEPLAY_HP: [number, number][] = [[20, 0.08], [30, 0.12], [50, 0.25], [Infinity, 0.5]];
function bandSum(n: number, bands: [number, number][]) { let s = 0; for (const [len, k] of bands) { const m = Math.min(n, len); s += m * k; n -= m; if (n <= 0) break; } return s; }

export const PARA_HP = 6;
const BASE_SPEED = 70;
const mulberry = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const CHAIN_SET = new Set(['red', 'blue', 'green', 'yellow', 'pink']);
const CERAMIC_CLASS = new Set(['ceramic', 'armored', 'shield', 'healer', 'splitter']);

export interface Balloon {
  uid: number; line: number; def: BalloonDef; lane: number; dist: number;
  x: number; y: number; ang: number; hp: number; maxHp: number;
  camo: boolean; regen: boolean; fort: boolean; regenT: number;
  slowT: number; slowF: number; stunT: number; burnT: number; burnDps: number; burnTick: number; burnSrc: Tower | null;
  shield: number; shieldT: number; healT: number; dead: boolean; hitT: number; bob: number; auraSlow: number; frozen: number;
  exposedT: number; gold: boolean; webT: number; forkMask: number; hitA: number;
  // cunning-balloon state
  tr: number; sprintT: number; backT: number; backUsed: boolean; formShield: boolean; formN: number; formCd: number; formT: number;
  shyState: number; shyT: number; stolen: number; stealAcc: number; mirrorUp: boolean; life: number; broodN: number; broodT: number;
  degT: number; oilT: number; wardT: number; phase: number; stormCamo: boolean; plunge: boolean; mag: number;
  pmask: number; under: boolean;
  chained: boolean; link: number; mimicT: number; mimicType: string; digT: number; dig: boolean; para: number; sapT: number; revealed: boolean; markT: number; markF: number; cloudT: number; mirT: number;
  popIn: number; kx: number; sx: number; sy: number;   // spawn-in animation (children of a pop)
}
export interface Drone { x: number; y: number; a: number; cd: number; vx: number; vy: number; st?: number; tgt?: number; }
export interface Unit { x: number; y: number; ang: number; idx: number; dir: number; }
export interface Lock { uid: number; ramp: number; }
export interface Tower {
  uid: number; def: TowerDef; x: number; y: number; tiers: number[]; s: Stats; e: Stats;
  cd: number; angle: number; target: TargetMode; pops: number; spent: number;
  abilityCd: number; abilityMax: number; barrageT: number; overT: number; recoil: number; flash: number; anim: number;
  drones: Drone[]; orbitA: number; hitMap: Map<number, number>; spikeSpots: number[][]; radialA: number; extraCd: number;
  eCamo: boolean; discount: number; placedT: number;
  unit: Unit | null; locks: Lock[]; sweepPh: number; rail: number;
  stunT: number; stunMax: number; stunCol: string; stormed: boolean; haunted: boolean;
  pylCd: number; kegN: number; kegMax: number;
  level: number; ab2: string; ab2Cd: number; ab2Max: number; born?: number;
  rc?: number;
  /** Reserve (Cash Vault): money stored in the tower, withdrawn on demand */
  balance?: number;
  /** Orchard: crates still to grow this round, and seconds until the next one */
  fruitLeft?: number; fruitT?: number;
}
export interface Fruit { uid: number; tw: number; x: number; y: number; v: number; life: number; max: number; age: number; }
export interface Cloud { x: number; y: number; r: number; life: number; max: number; tw: Tower; s: Stats; tick: number; seed: number; }
export interface Proj {
  x: number; y: number; vx: number; vy: number; speed: number; dmg: number; pierce: number; life: number;
  kind: string; tw: Tower; hit: Set<number>; splash: number; homing: number; bounce: number; size: number;
  rot: number; dmgType: DmgType; split: number; isShard: boolean; dead: boolean; trail: number;
  skips?: number; max?: number; boomer?: number; hx?: number; hy?: number; maxD?: number; travelled?: number; zapCd?: number;
}
export interface Tether { tw: Tower; b: Balloon; t: number; dur: number; reel: number; }
export interface IceField { x: number; y: number; r: number; life: number; max: number; tw: Tower; tick: number; seed: number; }
export interface Roller { lane: number; dist: number; x: number; y: number; life: number; max: number; tw: Tower; hit: Set<number>; pierce: number; r: number; rot: number; }
export interface Net { lane: number; dist: number; x: number; y: number; ang: number; life: number; max: number; tw: Tower; hit: Set<number>; pierce: number; }
export interface Lob { x0: number; y0: number; x1: number; y1: number; t: number; dur: number; tw: Tower; kind: string; dmgMul: number; }
export interface Spike { x: number; y: number; pierce: number; life: number; max: number; tw: Tower; kind: string; rot: number; hit: Set<number>; seed: number; }
export interface Strike { x: number; y: number; t: number; delay: number; tw: Tower; big: number; }
export interface Particle {
  x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; size1: number;
  color: string; kind: number; rot: number; vr: number; grav: number; drag: number; add: boolean;
}
export interface Ring { x: number; y: number; r0: number; r1: number; life: number; max: number; color: string; w: number; add: boolean; }
export interface Beam { x1: number; y1: number; x2: number; y2: number; life: number; max: number; color: string; w: number; kind: string; }
export interface Bolt { pts: number[]; life: number; max: number; color: string; w: number; }
export interface FText { x: number; y: number; text: string; life: number; max: number; color: string; size: number; }
export interface Unit2 { uid: number; id: string; x: number; y: number; lane: number; dist: number; d0: number; dir: number; hp: number; maxHp: number; cd: number; cd2: number; charges: number; face: number; born: number; used: Record<number, number>; }
export interface Beacon { x: number; y: number; lane: number; d: number; flash: number; }
export interface Cart { x: number; y: number; ang: number; dist: number; hp: number; maxHp: number; hit: number; born: number; }
/** Mission objective state: Defend a Point (beacons on the track) or Escort (a supply cart that crosses every other round). */
export interface Objective { kind: 'defend' | 'escort' | 'clock'; t: number; hp: number; max: number; beacons: Beacon[]; cart: Cart | null; done: number; lost: number; maxLost: number; emitT: number; }
export interface Zone { id: string; kind: string; x: number; y: number; r: number; t: number; dur: number; tier: number; n: number; a: number; list?: { x: number; y: number; t: number }[]; }
export interface Decal { x: number; y: number; r: number; life: number; max: number; kind: number; rot: number; }
export interface Vortex { x: number; y: number; life: number; max: number; r: number; }

export interface Snapshot {
  cash: number; debt: number; banked: number; lives: number; round: number; total: number; roundActive: boolean; speed: number; paused: boolean;
  obj: { kind: 'defend' | 'escort' | 'clock'; t: number; hp: number; max: number; done: number; lost: number; maxLost: number; cart: number } | null;
  caps: { spent: number; spendCap: number; tiers: number; tierCap: number } | null;
  over: '' | 'win' | 'lose'; selected: number; selBalloon: number; pops: number; auto: boolean; intro: string | null; freeplay: boolean; notices: { id: number; text: string }[]; draft: DraftOffer | null;
}

type Listener = () => void;


// ── round-start checkpoint: a cycle-safe deep copy of the run state ──
/** The combo bonus stops growing at this streak length (the streak itself keeps counting). */
const COMBO_PAY_CAP = 30;
const CK_SKIP = new Set(['towerXp', 'runXp', 'runUnlocks', 'xpAwardedRound', 'onXp', 'notices', 'noteId', 'ghost', 'reloc', 'lastPlace', 'previewRange', 'calm', 'cbSafe', 'combo', 'comboT', 'bossT', 'bossName', 'bannerT', 'bannerText', 'bannerSub', 'bannerCol', 'lastBlast', 'aim', 'hitStopT', 'autoPending', 'cheerBusy', 'listeners', 'map', 'schedule', 'diff', 'mods', 'onTip', 'onRoundEnd', 'checkpoint', 'goalOffer', 'goalResult', 'goalsOn', 'grid', 'tmp', 'tmp2', 'moments', 'storm', 'glitch', 'fork', 'bossWarn', 'momT', 'glitchT', 'heroWinT', 'rescueT', 'forkT', 'twist', 'twistSpd', 'bossWarnRound', 'slowT', 'autoT', 'momentsOn', 'momUid', 'momCool', 'momOff', 'momGap', 'raidMul', 'streak', 'rocks', 'mood', 'moodT', 'bountyLine', 'bountyT', 'escortLine', 'escortT', 'escortAt', 'rally', 'flare', 'flareT', 'chain', 'chainT', 'merchantT', 'merchant', 'roundCombo', 'fcKind', 'fcT']);
const CK_TRANSIENT = ['balloons', 'projs', 'lobs', 'strikes', 'particles', 'rings', 'beams', 'bolts', 'texts', 'vortices', 'clouds', 'chainQ', 'tethers', 'fields', 'rollers', 'nets', 'storms', 'magnets', 'meteors', 'fxQueue', 'zones'];
function deepCopy<T>(v: T, memo: Map<any, any> = new Map()): T {
  if (v === null || typeof v !== 'object') return v;
  const o = v as any;
  if (memo.has(o)) return memo.get(o);
  if (o instanceof Map) { const m = new Map(); memo.set(o, m); o.forEach((val: any, k: any) => m.set(deepCopy(k, memo), deepCopy(val, memo))); return m as any; }
  if (o instanceof Set) { const m = new Set(); memo.set(o, m); o.forEach((val: any) => m.add(deepCopy(val, memo))); return m as any; }
  if (ArrayBuffer.isView(o)) { const c = (o as any).slice(); memo.set(o, c); return c; }
  if (Array.isArray(o)) { const a: any[] = []; memo.set(o, a); for (let i = 0; i < o.length; i++) a[i] = deepCopy(o[i], memo); return a as any; }
  if (typeof (o as any).nodeType === 'number' || o instanceof HTMLElement) return v; // never copy DOM / canvases
  const c = Object.create(Object.getPrototypeOf(o)); memo.set(o, c);
  for (const k of Object.keys(o)) c[k] = deepCopy(o[k], memo);
  return c;
}

export class Game {
  map: MapDef;
  /** difficulty depth: custom maps carry their tier's depth, built-in maps use their own number */
  get dIdx(): number { return this.map.depth ?? this.map.idx; }
  diff: Difficulty;
  cash: number;
  lives: number;
  round = 0;
  total: number;
  roundActive = false;
  freeplay = false;
  time = 0;
  roundTime = 0;
  /** Treasury Advance: what is still owed, repaid out of later income */
  debt = 0;
  /** Orchard crates waiting to be collected */
  fruit: Fruit[] = []; fruitId = 1; autoPick = false;
  speed = 1;
  paused = false;
  /** while the Build menu is open: 'none' keeps playing, 'half' runs at quarter speed, 'full' freezes the game */
  buildPause: 'none' | 'half' | 'full' = 'full';
  buildOpen = false;
  auto = false;
  over: '' | 'win' | 'lose' = '';
  pops = 0;
  balloons: Balloon[] = [];
  towers: Tower[] = [];
  projs: Proj[] = [];
  lobs: Lob[] = [];
  spikes: Spike[] = [];
  strikes: Strike[] = [];
  zones: Zone[] = [];
  calm = false; cbSafe = false;
  combo = 0; comboT = 0; bossT = 0; bossName = ''; bannerT = 0; bannerText = ''; bannerSub = ''; bannerCol = '#ffd23a';
  lastBlast = { x: -999, y: -999, t: -99 };
  ops: Unit2[] = [];
  fieldTier: Record<string, number> = {};
  nextFieldUid = 1;
  strikeStock: Record<string, number> = {};
  strikeTier: Record<string, number> = {};
  aim: { id: string; x: number; y: number; dep?: boolean } | null = null;
  particles: Particle[] = [];
  rings: Ring[] = [];
  beams: Beam[] = [];
  bolts: Bolt[] = [];
  texts: FText[] = [];
  decals: Decal[] = [];
  vortices: Vortex[] = [];
  clouds: Cloud[] = [];
  chainQ: { b: Balloon; t: number; sx: number; sy: number; tw: Tower | null }[] = [];
  tethers: Tether[] = [];
  fields: IceField[] = [];
  rollers: Roller[] = [];
  nets: Net[] = [];
  queue: { s: number; t: number; type: string; camo?: boolean; regen?: boolean; fort?: boolean; lane: number; tr?: number }[] = [];
  storms: Balloon[] = [];
  magnets: Balloon[] = [];
  private stormCloaked = false;
  // ── map gadget state ──
  bridgeBroken: boolean[] = []; bridgeUp: number[] = []; bridgeW: number[] = [];
  leverMode: number[] = []; leverCd: number[] = [];
  cannonCd: number[] = []; cannonFlash: number[] = [];
  crates: { uid: number; x: number; y: number; kind: 'cash' | 'frenzy' | 'life'; life: number; max: number }[] = [];
  rubble: { x: number; y: number; r: number }[] = [];
  crateT = 10; frenzyT = 0; hauntT = 20;
  /** Roaming raiders: rare creatures that walk in and mess with towers until you tap them away. */
  raiders: Raider[] = [];
  // ── round dynamics: golden balloon, supply drops, storm cells, glitches, forks, boss telegraph, hero windows, rescue balloons, wave twists
  userMul = 1; sellMul = 0.7; leakMul = 1;
  /** Player settings (see SettingsPanel). Set from the screen; most are read live. */
  pace = 1;
  rewardMul = 1; tapMul = 1; warnMul = 1; slowOnMoment = false; slowT = 0; floatMode: 'all' | 'key' | 'off' = 'all'; bossMul = 1; raidHpMul = 1; camoMode: 'rare' | 'normal' | 'common' = 'normal'; earlyMode: 'off' | 'normal' | 'boost' = 'normal'; heroXpMul = 1; autoNext = 0; autoT = 0;
  momentsOn = false; momUid = 1; momOff = new Set<string>(); momGap = 1; momCool = 6; raidMul = 1;
  /** Shared cooldown between moments: 'go' when this one may fire, 'off' when the player turned it off, 'wait' when another moment fired recently. */
  private gate(id: string, hold = 9): 'go' | 'off' | 'wait' { if (this.momOff.has(id)) return 'off'; if (this.momCool > 0) return 'wait'; this.momCool = hold * this.momGap * (0.85 + Math.random() * 0.3); if (this.slowOnMoment) this.slowT = 1.4; return 'go'; }
  moments: { uid: number; kind: 'golden' | 'drop' | 'rescue' | 'hero'; x: number; y: number; vx: number; vy: number; life: number; max: number; hp: number; dist: number; ty: number }[] = [];
  storm: { x: number; y: number; vx: number; vy: number; r: number; good: boolean; life: number; max: number } | null = null;
  glitch: { uid: number; t: number } | null = null;
  fork: { id: string; text: string; sub: string; cost: number; t: number; max: number } | null = null;
  bossWarn: { name: string; t: number; x: number; y: number } | null = null;
  bossWarnRound = -1; momT = 14; glitchT = 30; heroWinT = 18; rescueT = 30; forkT = 9; twist: Twist | null = null; twistSpd = 1;
  streak = 0; rocks: { x: number; y: number; t: number; max: number }[] = []; mood: { uid: number; t: number } | null = null; moodT = 35;
  bountyLine = -1; bountyT = 1e9; escortLine = -1; escortT = 1e9; escortAt = 0; rally = 0;
  flare: { d0: number; d1: number; t: number } | null = null; flareT = 30;
  chain: { pts: { x: number; y: number }[]; next: number; t: number } | null = null; chainT = 35;
  merchant: { uid: number; path: number; full: number } | null = null; merchantT = 1e9;
  /** Combo payout level (resolved from the setting and difficulty before the map starts). The meter always runs; only 'classic' keeps the old rich rewards. */
  comboMode: 'off' | 'rare' | 'light' | 'classic' = 'classic'; perfectMode: 'off' | 'light' | 'classic' = 'classic'; roundPopCash = 0; comboPays = 0;
  roundCombo = 0; perfects = 0; perfectBonus = 0; fcKind = ''; fcT = 1e9;
  raidersOn = false; raidT = 14; private raidUid = 1; private raidSeen = 0; private raidRound = -1;
  private rnd: () => number = Math.random;
  nightOn = false; sandOn = false;
  // ── random world events (round-bound) ──
  evActive: { def: EventDef; t: number; dur: number; start: number; d: any; note?: string }[] = [];
  evPlan: { id: string; at: number; dur: number; state: number }[] = [];
  evSet = new Set<string>(); evSpd = 1; evPerk = 1;
  evWarn: { def: EventDef; t: number } | null = null;
  meteors: { x: number; y: number; t: number; delay: number }[] = [];
  craters: { x: number; y: number; r: number }[] = [];
  evFlood: { a: number; b: number } | null = null;
  cloakOn = false;
  fxQueue: { t: number; fn: () => void }[] = [];
  private later(t: number, fn: () => void) { this.fxQueue.push({ t, fn }); }
  hintMark: { x: number; y: number; label: string; uid: number } | null = null;
  get gad() { return this.map.gadgets; }
  private initGadgets() {
    const g = this.map.gadgets;
    this.bridgeBroken = g.bridges.map(() => false); this.bridgeUp = g.bridges.map(() => 0); this.bridgeW = g.bridges.map(() => 0);
    this.leverMode = g.levers.map(() => 0); this.leverCd = g.levers.map(() => 0);
    this.cannonCd = g.cannons.map(() => 4); this.cannonFlash = g.cannons.map(() => 0);
  }
  private dot = false;
  private tmp2 = new Float32Array(3);
  /** On-screen messages stack: new ones appear under the open ones, and the rest shift up as each expires. */
  notices: { id: number; text: string; t: number }[] = []; noteId = 0;
  say(text: string, secs = 3) {
    const old = this.notices.find((n) => n.text === text);
    if (old) old.t = Math.max(old.t, secs); else { this.notices.push({ id: ++this.noteId, text, t: secs }); while (this.notices.length > 3) this.notices.shift(); }
    this.emit();
  }
  shake = 0;
  timeStopT = 0;
  blizzardT = 0;
  selected = -1;
  selBalloon = -1;
  /** range (px) the selected tower would have after the upgrade being hovered, or 0 */
  previewRange = 0;
  /** build log for ghost sharing: every placement, upgrade and sale, by round */
  ghostLog: import('./sharecode').GhostEv[] = [];
  /** a friend's ghost to show beside this run (set by the screen, never saved in checkpoints) */
  ghost: import('./sharecode').Ghost | null = null;
  intro: string | null = null;
  introT = 0;
  private uidc = 1;
  private grid: Balloon[][] = [];
  private gcols = 1;
  private grows = 1;
  private buffDirty = true;
  private listeners: Listener[] = [];
  private tmp = new Float32Array(3);
  costMul: number;
  compress: number;
  flashBudget = 12;

  waveSet: number;
  /** The fixed balloon plan for every round of this map/difficulty/wave set. */
  schedule: RoundPlan[];
  inset: [number, number] = [0, 0];
  insetTarget: [number, number] = [0, 0];
  nextInset: [number, number] | null = null;
  forkCount: Record<number, number> = {};

  mods: Mods;
  startLives: number;
  lostLives = 0;
  // trophy tally: counters flushed to the progress store in batches by the game screen
  tally: Record<string, number> = {};
  runStat = { sells: 0, upgrades: 0, hints: 0, events: new Set<string>(), cats: new Set<string>(), maxTier: 0, portals: 0, crates: 0, cannons: 0, levers: 0, bridges: 0 };
  /** UI hook: first-time tips react to what just happened in the run. */
  onTip?: (id: string) => void;
  /** whole-run tally (never drained), used for per-map / per-challenge stats */
  runTally: Record<string, number> = {};
  st(id: string, n = 1) { this.tally[id] = (this.tally[id] ?? 0) + n; this.runTally[id] = (this.runTally[id] ?? 0) + n; this.onTip?.(id); }
  /** light-weight counter for hot paths: no tip hook */
  cnt(id: string, n = 1) { this.tally[id] = (this.tally[id] ?? 0) + n; this.runTally[id] = (this.runTally[id] ?? 0) + n; }
  /** the esoteric run stats: tracked cheaply every tick, shown on the run recap and rolled into the lifetime stats */
  fx = { peakAlive: 0, closest: Infinity, silence: 0, silenceMax: 0, burstN: 0, burstT: 0, burstMax: 0, travel: 0, regret: 0, ffSaved: 0, maxCash: 0, bins: [] as number[], binAcc: 0, binT: 0, roundPeak: 0, comebacks: 0, lowLives: 0, bigPop: 0 };
  takeTally() { const t = this.tally; this.tally = {}; return t; }
  placedCount = 0;
  spentTotal = 0;
  /** Upgrade tiers bought this run (selling does not give any back: Least Tiers counts what you bought). */
  tiersBought = 0;
  perk = { range: 1, rate: 1, dmg: 0, income: 1, pop: 1 };
  perkChoices: string[] | null = null;
  perksTaken: string[] = [];

  constructor(mapIdx: number, diffId: Difficulty['id'], waveSet = 0, mods: Mods = {}) {
    this.waveSet = waveSet;
    this.mods = mods;
    this.map = getMap(mapIdx);
    setBoard(this.map.scale ?? 1);   // the board size follows the map until another game or screen changes it
    this.initGadgets();
    const base = DIFFICULTIES.find((d) => d.id === diffId)!;
    this.diff = { ...base, hpMul: base.hpMul * (mods.hpMul ?? 1), speedMul: base.speedMul * (mods.speedMul ?? 1), costMul: base.costMul * (mods.costMul ?? 1), rounds: Math.max(5, Math.round((mods.rounds ?? base.rounds) * (mods.roundsMul ?? 1))) };
    this.cash = mods.startCash ?? Math.round(base.cash * (mods.cashMul ?? 1) * (mods.startMul ?? 1));
    this.lives = Math.max(1, Math.round((mods.lives ?? base.lives) * (mods.livesMul ?? 1)));
    this.startLives = this.lives;
    this.initObjective();
    this.total = this.diff.rounds;
    this.costMul = this.diff.costMul;
    this.compress = mods.boss ? 1.4 : 60 / this.total;
    if (mods.blocked) {
      const R = mulberry(((mods.seed ?? 1) + mapIdx * 131) >>> 0);
      const extra: MapDef['obstacles'] = [];
      this.map = { ...this.map, obstacles: [...this.map.obstacles] };
      const kind = 'rock';
      for (let n = 0, tries = 0; n < mods.blocked && tries < 900; tries++) {
        const x = 60 + R() * (W - 120), y = 50 + R() * (H - 100);
        if (!this.canPlace(TOWERS['needle'], x, y)) continue;
        const o = { x, y, r: 30, kind, v: R() };
        this.map.obstacles.push(o); extra.push(o); n++;
      }
    }
    this.gcols = Math.ceil(W / 64); this.grows = Math.ceil(H / 64);   // sized after setBoard() so big maps are fully covered
    for (let i = 0; i < this.gcols * this.grows; i++) this.grid.push([]);
    this.pace = (mods.paceMul ?? 1) * (diffId === 'easy' ? 0.88 : 1);   // Easy also eases the wave pacing a little
    this.schedule = this.baseSchedule();
    if (mods.cunning || mods.storm || mods.gilded || mods.boss || mods.heist || mods.pool || mods.inject) this.schedule = applyScheduleMods(this.schedule, mods, this.dIdx, this.map.entries.length);
    this.insetTarget = regionInset(this.map.region, 1 / this.total);
    this.inset = [...this.insetTarget] as [number, number];
    const feats = this.map.features.map((f) => FEATURE_INFO[f].name);
    if (feats.length) { this.say('Map features: ' + feats.join(' · '), 6); }
  }

  on(l: Listener) { this.listeners.push(l); return () => { this.listeners = this.listeners.filter((x) => x !== l); }; }
  emit() { for (const l of this.listeners) l(); }

  snapshot(): Snapshot {
    return { caps: this.mods.spendCap || this.mods.tierCap ? { spent: this.spentTotal, spendCap: this.mods.spendCap ?? 0, tiers: this.tiersBought, tierCap: this.mods.tierCap ?? 0 } : null, obj: this.obj ? { kind: this.obj.kind, t: Math.max(0, Math.ceil(this.obj.t)), hp: Math.ceil(this.obj.hp), max: this.obj.max, done: this.obj.done, lost: this.obj.lost, maxLost: this.obj.maxLost, cart: this.obj.cart ? Math.max(0, this.obj.cart.hp / this.obj.cart.maxHp) : -1 } : null, cash: Math.floor(this.cash), debt: Math.ceil(this.debt), banked: Math.floor(this.bankedTotal()), lives: this.lives, round: this.round, total: this.total, roundActive: this.roundActive, speed: this.speed, paused: this.paused, over: this.over, selected: this.selected, selBalloon: this.selBalloon, pops: this.pops, auto: this.auto, intro: this.introT > 0 ? this.intro : null, freeplay: this.freeplay, notices: this.notices.map((n) => ({ id: n.id, text: n.text })), draft: this.draftOffer };
  }

  // ───────────── Economy / placement ─────────────
  towerCost(def: TowerDef) { return Math.round((def.cost * this.costMul * (this.evSet.has('tremor') ? 0.8 : 1)) / 5) * 5; }
  legendIds: string[] = [];
  /** Tower XP gate. towerXp is the account's balances (null = no gate: challenges, practice, "unlock all upgrades"). */
  towerXp: Record<string, number> | null = null;
  runXp: Record<string, number> = {}; runUnlocks: string[] = []; xpAwardedRound = 0;
  onXp?: (gain: Record<string, number>) => void;
  /** XP still missing for the next upgrade of this path, or null when it is unlocked. */
  xpLock(t: Tower, path: number): { need: number; have: number } | null {
    if (!this.towerXp) return null;
    const need = upgradeXpReq(t.def, t.tiers[path]), have = xpFor(this.towerXp, t.def.id);
    return have >= need ? null : { need, have };
  }
  /** End of a completed round: split the pool by money invested per tower type, keep it on the account, announce new unlocks. */
  private awardXp() {
    if (!this.towerXp || this.round <= this.xpAwardedRound) return;
    this.xpAwardedRound = this.round;
    const spent: Record<string, number> = {}; let tot = 0;
    for (const t of this.towers) { if (isHero(t.def.id)) continue; spent[t.def.id] = (spent[t.def.id] ?? 0) + t.spent; if (!ECON_TOWERS.has(t.def.id)) tot += t.spent; }
    if (tot <= 0) return;
    const pool = roundXpPool(this.round, this.total, this.diff.id, styleTier(Math.floor(this.map.idx / 5)));
    const gain: Record<string, number> = {};
    for (const id of Object.keys(spent)) {
      const g = pool * spent[id] / tot, def = TOWERS[id], before = xpFor(this.towerXp, id), after = before + g;
      gain[id] = g; this.towerXp[id] = after; this.runXp[id] = (this.runXp[id] ?? 0) + g;
      for (let p = 0; p < 3; p++) for (let k = 0; k < 5; k++) {
        const req = upgradeXpReq(def, k);
        if (req > 0 && before < req && after >= req) { const nm = upAt(def, p, k)?.name; if (nm) this.runUnlocks.push(`${def.name}: ${nm}`); }
      }
    }
    if (this.runUnlocks.length) this.say('New upgrade unlocked: ' + this.runUnlocks[this.runUnlocks.length - 1], 4);
    this.onXp?.(gain);
  }
  /** Can this path be upgraded right now (tier rules plus: one Legend per tower type per game)? */
  canBuy(t: Tower, path: number): boolean {
    const c = canUpgrade(t.tiers, path); if (!c.ok) return false;
    if (this.xpLock(t, path)) return false;
    if (this.capReason(t, path)) return false;
    if (this.restrict === 'noUp' && this.roundActive) return false;
    return !(t.tiers[path] === MAX_TIER && this.legendIds.includes(t.def.id));
  }
  buyReason(t: Tower, path: number): string | undefined {
    const c = canUpgrade(t.tiers, path); if (!c.ok) return c.reason;
    const cr = this.capReason(t, path); if (cr) return cr;
    const xl = this.xpLock(t, path); if (xl) return `Needs ${xl.need.toLocaleString()} ${t.def.name} XP (you have ${Math.floor(xl.have).toLocaleString()})`;
    if (this.restrict === 'noUp' && this.roundActive) return 'Round goal: upgrades are locked until the round ends';
    if (t.tiers[path] === MAX_TIER && this.legendIds.includes(t.def.id)) return 'You already own a ' + t.def.name + ' Legend';
    return undefined;
  }
  /** Least Cash / Least Tiers: why this upgrade is over the run's limit, if it is. */
  capReason(t: Tower, path: number): string | null {
    const m = this.mods;
    if (m.tierCap && this.tiersBought >= m.tierCap) return `Upgrade tier limit reached (${m.tierCap})`;
    if (m.spendCap && this.spentTotal + this.upgradeCost(t, path) > m.spendCap) return `Over the spending limit ($${m.spendCap.toLocaleString()})`;
    return null;
  }
  legendReveal(t: Tower) {
    if (!this.legendIds.includes(t.def.id)) this.legendIds.push(t.def.id);
    this.hitStopT = 0.9; this.shake = Math.max(this.shake, 9);
    this.bannerT = 2.6; this.bannerText = 'LEGEND'; this.bannerSub = t.def.name.toUpperCase() + ' ASCENDS'; this.bannerCol = '#ffd23a';
    for (let i = 0; i < 4; i++) this.ring(t.x, t.y, 6 + i * 6, t.s.size + 120 + i * 40, 0.9 + i * 0.15, i % 2 ? '#fff6c0' : '#ffd23a', 5, true);
    for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, sp = 80 + Math.random() * 260; this.part(t.x, t.y, Math.cos(a) * sp, Math.sin(a) * sp - 60, 1.2, 4, 0, '#ffe066', 4, 60, 1); }
    audio.play('win', 0.8);
  }
  upgradeCost(t: Tower, path: number) {
    const up = upAt(t.def, path, t.tiers[path]);
    if (!up) return 0;
    // aura discounts only reach the cheaper tiers: the big tier-4 and Legend prices are never discounted
    const disc = t.tiers[path] < DISCOUNT_TIER_CAP ? t.discount : 0;
    return Math.round((up.cost * this.costMul * (1 - disc)) / 5) * 5;
  }
  /** true while at least one upgrade on this tower can be bought with the cash in hand */
  upgradable(t: Tower): boolean {
    if (this.mods.noUpgrades) return false;
    for (let p = 0; p < 3; p++) {
      if (!upAt(t.def, p, t.tiers[p]) || !this.canBuy(t, p)) continue;
      if (this.cash >= this.upgradeCost(t, p)) return true;
    }
    return false;
  }
  /** Scales tower income like pop pay and the round bonus (Medium = 1), and tapers it over the last stretch of the run. */
  econMul(): number { if (this.mods.noIncome) return 0; return (this.compress / 1.5) * TOWER_INCOME_BAND[this.incomeBand()]; }
  /** Income eases off in two steps: 0 = first 60% of the run, 1 = up to 83%, 2 = the last 17%. */
  incomeBand(): 0 | 1 | 2 { const f = this.round / this.total; return f > 0.83 ? 2 : f > 0.6 ? 1 : 0; }
  /** Freeplay (past the win): rounds beyond the finish line. */
  freeplayRounds() { return this.freeplay ? Math.max(0, this.round - this.total) : 0; }
  /** Blimp and ceramic health multiplier in freeplay; the per-round rise steepens in bands. */
  freeplayHp(): number { return 1 + bandSum(this.freeplayRounds(), FREEPLAY_HP); }
  /** Balloon speed multiplier in freeplay: +10% at 25 rounds past the win, then every 50 more, capped at 1.6x. */
  fpSpeed(): number { const n = this.freeplayRounds(); return n < 25 ? 1 : Math.min(1.6, 1 + 0.1 * (1 + Math.floor((n - 25) / 50))); }
  bankDeposit(t: Tower) { return Math.round(t.s.bank * this.econMul()); }
  /** Value of one crate from this Orchard. */
  fruitValue(t: Tower) { return Math.max(1, Math.round(t.s.crop * this.econMul() / Math.max(1, t.s.cropN))); }
  private stepFruit(dt: number) {
    if (this.roundActive) {
      for (const t of this.towers) {
        if (!(t.s.crop > 0) || !(t.fruitLeft && t.fruitLeft > 0)) continue;
        t.fruitT = (t.fruitT ?? 0) - dt;
        if (t.fruitT > 0) continue;
        t.fruitLeft--; t.fruitT = 4;
        const a = Math.random() * Math.PI * 2, d = t.s.size + 26 + Math.random() * 30;
        const x = Math.max(24, Math.min(W - 24, t.x + Math.cos(a) * d)), y = Math.max(24, Math.min(H - 24, t.y + Math.sin(a) * d));
        this.fruit.push({ uid: this.fruitId++, tw: t.uid, x, y, v: this.fruitValue(t), life: t.s.cropLife, max: t.s.cropLife, age: 0 });
        this.ring(x, y, 4, 22, 0.4, '#ffc060', 3, true);
      }
    }
    for (let i = this.fruit.length - 1; i >= 0; i--) {
      const f = this.fruit[i], t = this.towers.find((q) => q.uid === f.tw);
      if (!t) { this.fruit.splice(i, 1); continue; }
      f.age += dt; f.life -= dt;
      const pickAt = t.s.pick > 0 ? t.s.pick : this.autoPick ? 8 : 0, pay = t.s.pick > 0 ? t.s.pickPay : 0.7;
      if (pickAt > 0 && f.age >= pickAt) { this.collectFruit(i, pay); continue; }
      if (f.life <= 0) { this.text(f.x, f.y - 10, 'Spoiled', '#b0a090', 13); this.fruit.splice(i, 1); }
    }
  }
  /** Mouse hover collects a crate too (touch has to tap). */
  hoverFruit(x: number, y: number) {
    for (let i = this.fruit.length - 1; i >= 0; i--) if (Math.hypot(this.fruit[i].x - x, this.fruit[i].y - y) <= 28) { this.collectFruit(i); this.emit(); return; }
  }
  private collectFruit(i: number, pay = 1) {
    const f = this.fruit[i]; this.fruit.splice(i, 1);
    const amt = Math.max(1, Math.round(this.skim(f.v * pay))); this.cash += amt; this.st('fruit');
    this.text(f.x, f.y - 14, '+$' + amt, '#ffe066', 17); this.ring(f.x, f.y, 5, 36, 0.4, '#ffc060', 3, true); audio.play('coin', 0.6);
    for (let k = 0; k < 6; k++) this.part(f.x, f.y, (Math.random() - 0.5) * 160, -40 - Math.random() * 100, 0.6, 4, 3, '#ffb040', 6, 300, 0.5);
  }
  /** Income that goes through the Advance repayment: 40% is kept back until the debt is cleared. Returns what the player keeps. */
  skim(amt: number): number {
    if (this.debt <= 0 || amt <= 0) return amt;
    const take = Math.min(this.debt, amt * 0.4); this.debt -= take;
    if (this.debt < 0.5) { this.debt = 0; this.say('Advance repaid. Income is all yours again.', 3); }
    return amt - take;
  }
  advanceAmount() { return Math.round((1200 + 80 * this.round) * (this.compress / 1.5)); }
  bankedTotal() { let n = 0; for (const t of this.towers) n += t.balance ?? 0; return n; }
  /** Move a Reserve's stored balance into cash. */
  withdraw(uid: number) {
    const t = this.towers.find((x) => x.uid === uid);
    if (!t || !(t.balance && t.balance > 0)) return;
    const amt = t.balance; t.balance = 0; this.cash += amt;
    this.text(t.x, t.y - 30, '+$' + amt, '#ffe066', 20); this.ring(t.x, t.y, 6, 60, 0.5, '#ffd23a', 3, true);
    audio.play('coin'); this.emit();
  }
  /** Sell share: the base (70%, or the player's own setting) or the best Salvage Yard, which is capped at REFUND_CAP. */
  refundShare() { let y = 0; for (const q of this.towers) if (q.s.refund > y) y = q.s.refund; return y > this.sellMul ? Math.min(REFUND_CAP, y) : this.sellMul; }
  sellValue(t: Tower) { return Math.floor(t.spent * this.refundShare()); }

  /** Index of an unoccupied moving platform under (x, y), or -1. */
  freePlatformAt(x: number, y: number): number {
    for (let i = 0; i < this.map.rails.length; i++) {
      const [px, py] = railPos(this.map.rails[i], this.time);
      if (Math.hypot(px - x, py - y) < PAD_R && !this.towers.some((t) => t.rail === i)) return i;
    }
    return -1;
  }
  hazardName() { return ['floodwater', 'thornfire', 'sandstorm', 'blizzard', 'bog', 'tide', 'crystal growth', 'lava', 'blackout', 'void'][this.map.theme]; }
  inRegion(x: number, y: number, pad = 0) {
    const [ix, iy] = this.insetTarget;
    return x >= ix + pad && x <= W - ix - pad && y >= iy + pad && y <= H - iy - pad;
  }

  /** Index of the free build pad under (x,y), or -1. */
  padAt(x: number, y: number): number {
    const pads = this.map.gadgets.pads;
    let best = -1, bd = PAD_R;
    for (let i = 0; i < pads.length; i++) {
      const d = Math.hypot(pads[i].x - x, pads[i].y - y);
      if (d < bd && !this.towers.some((t) => Math.hypot(t.x - pads[i].x, t.y - pads[i].y) < 12)) { bd = d; best = i; }
    }
    return best;
  }
  padOf(t: Tower): number { const pads = this.map.gadgets.pads; for (let i = 0; i < pads.length; i++) if (Math.hypot(pads[i].x - t.x, pads[i].y - t.y) < 12) return i; return -1; }
  canPlace(def: TowerDef, x: number, y: number, ignore = -1): boolean {
    const r = (def.base.size ?? 22) * 0.85;
    if (this.freePlatformAt(x, y) >= 0) return true;
    if (this.map.gadgets.pads.length) { const pi = this.padAt(x, y); if (pi < 0) return false; x = this.map.gadgets.pads[pi].x; y = this.map.gadgets.pads[pi].y; }
    for (const cr of this.craters) if (Math.hypot(cr.x - x, cr.y - y) < cr.r + r * 0.6) return false;
    for (const rb of this.rubble) if (Math.hypot(rb.x - x, rb.y - y) < rb.r + r * 0.6) return false;
    if (x < r || y < r || x > W - r || y > H - r) return false;
    if (!this.inRegion(x, y, r * 0.6)) return false;
    for (const rl of this.map.rails) if (segDist(x, y, rl) < PAD_R - 2 + r * 0.6) return false;
    if (distToPaths(this.map, x, y) < PATH_W / 2 + r - 4) return false;
    for (const o of this.map.obstacles) if (Math.hypot(o.x - x, o.y - y) < o.r * 0.8 + r) return false;
    if (this.map.sight) for (const w of this.map.sight) if (segSegDist(x, y, x, y, w.x0, w.y0, w.x1, w.y1) < w.w + r) return false;
    for (const w of this.map.water) {
      const c = Math.cos(-w.rot), s = Math.sin(-w.rot);
      const dx = x - w.x, dy = y - w.y;
      const lx = dx * c - dy * s, ly = dx * s + dy * c;
      if ((lx * lx) / ((w.rx + r * 0.6) ** 2) + (ly * ly) / ((w.ry + r * 0.6) ** 2) < 1) return false;
    }
    for (const t of this.towers) if (t.uid !== ignore && Math.hypot(t.x - x, t.y - y) < (t.s.size + r) * 0.92) return false;
    return true;
  }

  /** Why this tower can't be built under the current challenge rules, or null. */
  heroPlaced = false;
  // ── round goals ──
  goalsOn = false;                       // set by the screen (off in Challenges and Dailies)
  goalsOff = false;                      // player chose to skip goals for the rest of this map
  goalOffer: GoalOffer | null = null; goalResult: GoalResult | null = null;
  goalsFor = 0;                          // the round number the current decision applies to
  roundGoals: { passives: string[]; active: string } | null = null;
  restrict = '';
  gMaxProg = 0; gUpSpend = 0; gAbBase = 0; gPlaced = 0; gSellBase = 0; gSnap: Record<number, number> = {};
  /** Particle budget; the screen lowers it on devices that are struggling. */
  partCap = 2600;
  /** Optimize charges (a few per run, +1 every 5 rounds) and whether this run used any assist. */
  optCharges = 3; assisted = false;
  get rSpeed() { return (this.restrict === 'fast' ? 1.2 : 1) * this.fpSpeed(); }
  makeOffer(): GoalOffer {
    const R = mulberry(((this.round + 1) * 977 + this.map.idx * 31 + this.waveSet) >>> 0);
    const pick = <T,>(a: T[], n: number) => { const c = [...a], o: T[] = []; while (o.length < n && c.length) o.push(c.splice(Math.floor(R() * c.length), 1)[0]); return o; };
    return { round: this.round + 1, passives: pick(PASSIVES.filter((p) => (p.minRound ?? 0) <= this.round + 1).map((p) => p.id), 3), actives: pick(ACTIVES.map((a) => a.id), 3) };
  }
  confirmGoals(active: string | null, skip = false, skipAll = false) {
    const o = this.goalOffer; if (!o) return;
    this.goalOffer = null; this.goalsFor = o.round;
    if (skipAll) this.goalsOff = true;
    if (skip || skipAll) { this.roundGoals = null; this.restrict = ''; }
    else { this.roundGoals = { passives: o.passives, active: active ?? '' }; this.restrict = active ?? ''; }
    this.startRound();
  }
  settleGoals() {
    const g = this.roundGoals; if (!g) return;
    const lost = Math.max(0, this.roundStartLives - this.lives), m = this.mods.cashMul ?? 1, r = this.round;
    const okFor: Record<string, boolean> = { flawless: lost === 0, tight: lost <= 3, hold: this.gMaxProg < 0.6, steady: this.sells === this.gSellBase, minimal: this.gPlaced === 0, star: this.towers.some((t) => t.pops - (this.gSnap[t.uid] ?? 0) >= starNeed(r)), chain: this.roundCombo >= 12, saver: this.cash >= saveNeed(r), invest: this.gUpSpend >= 150, ability: this.abilityUses > this.gAbBase };
    const passives = g.passives.map((id) => { const ok = okFor[id]; return { id, ok, cash: ok ? Math.round(PASSIVE_BY[id].reward(r) * m) : 0 }; });
    let active: GoalResult['active'] = null;
    if (g.active) { const a = ACTIVE_BY[g.active], limit = activeLimit(this.roundStartLives), ok = lost <= limit; active = { id: a.id, ok, cash: ok ? Math.round(activeReward(a, r) * m) : 0, lost, limit }; }
    const total = passives.reduce((x, p) => x + p.cash, 0) + (active?.cash ?? 0);
    this.cash += total;
    this.goalResult = { round: r, passives, active, total };
    this.roundGoals = null; this.restrict = '';
    if (total > 0) this.text(W / 2, 170, '+$' + total + ' goals', '#7bffb0', 24);
  }

  perks = { early: 1, xp: 1, ab: 1 };
  /** Towers still locked by roster pacing (null = no limit). Set by the screen from the player's progress. */
  unlocked: Set<string> | null = null;
  /** Tower drafts (campaign classic): the offer waiting for a choice, and how many have been taken. */
  draftOffer: DraftOffer | null = null; draftsDone = 0;
  draftOn() { return !!this.unlocked && !!this.mods.styled && this.map.idx < 50; }
  pickDraft(ids: string[]) {
    if (!this.draftOffer || !this.unlocked) return;
    for (const id of ids.slice(0, 2)) this.unlocked.add(id);
    this.draftOffer = null; this.draftsDone++;
    this.say('Reinforcements ready: ' + ids.map((i) => TOWERS[i]?.name).join(' and ') + '.', 4);
    this.emit();
  }
  towerBlock(def: TowerDef): string | null {
    const m = this.mods;
    if (this.restrict === 'noPlace' && this.roundActive) return 'Round goal: no new towers until the round ends';
    if (isHero(def.id) && this.towers.some((t) => isHero(t.def.id))) return 'You can field one hero at a time';
    if (isHero(def.id) && (m.cats || m.ids)) return 'Heroes are not allowed in this challenge';
    if (this.unlocked && !isHero(def.id) && !this.unlocked.has(def.id)) return 'Locked: a draft will offer more towers';
    if (m.cats && !m.cats.includes(def.cat)) return 'Not allowed in this challenge';
    if (m.ids && !m.ids.includes(def.id)) return 'Not in your loadout';
    if (m.noIncome && ((def.base.income ?? 0) > 0 || (def.base.crop ?? 0) > 0 || (def.base.bank ?? 0) > 0)) return 'Income towers pay nothing in this mode';
    if (m.towerCap && this.towers.length >= m.towerCap) return `Tower limit reached (${m.towerCap})`;
    if (m.spendCap && this.spentTotal + this.towerCost(def) > m.spendCap) return `Over the spending limit ($${m.spendCap.toLocaleString()})`;
    return null;
  }

  place(defId: string, x: number, y: number): boolean {
    const def = TOWERS[defId];
    const cost = this.towerCost(def);
    if (this.towerBlock(def) || this.cash < cost || !this.canPlace(def, x, y)) return false;
    this.cash -= cost; this.spentTotal += cost; this.placedCount++; this.gPlaced++;
    this.glog('p', def.id, x, y);
    this.st('tPlaced'); this.st('tCat:' + def.cat); this.st('tower:' + def.id); this.runStat.cats.add(def.cat);
    const plat = this.freePlatformAt(x, y);
    if (plat >= 0) [x, y] = railPos(this.map.rails[plat], this.time);
    else if (this.map.gadgets.pads.length) { const pi = this.padAt(x, y); if (pi >= 0) { this.st('pad'); x = this.map.gadgets.pads[pi].x; y = this.map.gadgets.pads[pi].y; } }
    const s = computeStats(def, [0, 0, 0]);
    const t: Tower = {
      uid: this.uidc++, def, x, y, tiers: [0, 0, 0], s, e: { ...s }, cd: 0.2, angle: -Math.PI / 2, target: def.id === 'uplink' || def.id === 'breaker' ? 'strong' : 'first',
      pops: 0, spent: cost, abilityCd: 0, abilityMax: 0, barrageT: 0, overT: 0, recoil: 0, flash: 0, anim: 0, drones: [], orbitA: 0, hitMap: new Map(),
      spikeSpots: [], radialA: 0, extraCd: 0, eCamo: false, discount: 0, placedT: this.time,
      unit: null, locks: [], sweepPh: 0, rail: -1, stunT: 0, stunMax: 0, stunCol: '#aef6ff', stormed: false, haunted: false,
      pylCd: 0, kegN: s.charges, kegMax: s.charges, level: 1, ab2: '', ab2Cd: 0, ab2Max: 0, born: this.time,
    };
    if (isHero(def.id)) this.heroPlaced = true;
    t.rail = plat;
    this.towers.push(t);
    this.refreshTower(t);
    this.buffDirty = true;
    audio.play('place');
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      this.part(x + Math.cos(a) * 14, y + Math.sin(a) * 14, Math.cos(a) * 60, Math.sin(a) * 60, 0.5, 6, 14, 'rgba(200,190,170,0.6)', 2, 0, 1.5);
    }
    this.ring(x, y, 10, t.s.size + 22, 0.35, '#ffffff', 3, false);
    this.selected = -1;   // stay in build flow; tap the tower to see its upgrades
    this.lastPlace = { uid: t.uid, t: this.time, cost };
    this.emit();
    return true;
  }
  /** Undo: the tower you just placed can be taken back for a full refund for a few seconds, until it is upgraded. */
  lastPlace: { uid: number; t: number; cost: number } | null = null;
  undoLeft(): number {
    const lp = this.lastPlace; if (!lp) return 0;
    const t = this.towers.find((q) => q.uid === lp.uid);
    if (!t || t.spent !== lp.cost || t.tiers.some((v) => v > 0)) return 0;
    return Math.max(0, 8 - (this.time - lp.t));
  }
  undoPlace(): boolean {
    const lp = this.lastPlace; if (!lp || this.undoLeft() <= 0) return false;
    const i = this.towers.findIndex((q) => q.uid === lp.uid); if (i < 0) return false;
    const t = this.towers[i];
    this.towers.splice(i, 1);
    this.cash += lp.cost; this.spentTotal -= lp.cost; this.placedCount = Math.max(0, this.placedCount - 1);
    if (isHero(t.def.id)) this.heroPlaced = false;
    this.lastPlace = null; this.selected = -1; this.buffDirty = true;
    this.ring(t.x, t.y, 8, t.s.size + 26, 0.4, '#ffe066', 3, true); this.text(t.x, t.y - 22, 'Undone +$' + lp.cost, '#ffe066', 15);
    audio.play('sell'); this.emit(); return true;
  }

  refreshTower(t: Tower) {
    t.s = computeStats(t.def, t.tiers);
    if (isHero(t.def.id)) {   // levels scale the hero; abilities unlock at 3 and 6
      const H = HERO_BY_ID[t.def.id], L = t.level, s = t.s;
      if (s.dmg > 0) s.dmg = Math.round(s.dmg * (1 + 0.18 * (L - 1)) * 10) / 10;
      if (s.rate > 0) s.rate *= Math.max(0.55, 1 - 0.045 * (L - 1));
      s.range += 5 * (L - 1); if (s.pierce > 1) s.pierce += Math.floor(L / 3);
      s.ability = L >= 3 ? H.a : ''; t.ab2 = L >= 6 ? H.b : '';
      const cds: Record<string, number> = { barrage: 40, meteor: 50, blizzard: 50, overcharge: 45, goldrush: 60, advance: 60, annihilate: 60, timestop: 55, stormcall: 45, minefield: 40, hurricane: 50, relocate: 75 };
      if (s.ability && !t.abilityMax) { t.abilityMax = cds[s.ability] * 0.75; t.abilityCd = t.abilityMax * 0.3; }
      if (t.ab2 && !t.ab2Max) { t.ab2Max = cds[t.ab2] * 0.85; t.ab2Cd = t.ab2Max * 0.3; }
    }
    if (t.s.ability && !t.abilityMax) {
      const cds: Record<AbilityId, number> = { barrage: 40, meteor: 50, blizzard: 50, overcharge: 45, goldrush: 60, advance: 60, annihilate: 60, timestop: 55, stormcall: 45, minefield: 40, hurricane: 50, relocate: 75 };
      t.abilityMax = cds[t.s.ability as AbilityId];
      t.abilityCd = t.s.ability === 'relocate' ? 0 : t.abilityMax * 0.3;
    }
    // drones
    const nd = t.s.attack === 'hawk' ? t.s.count : t.s.drones;
    while (t.drones.length < nd) t.drones.push({ x: t.x, y: t.y, a: Math.random() * 6.28, cd: Math.random(), vx: 0, vy: 0, st: 0 });
    // spike spots: path samples within range
    if (t.s.attack === 'spikes' || t.s.attack === 'crawler' || t.s.ability === 'minefield') {
      t.spikeSpots = [];
      for (let li = 0; li < this.map.paths.length; li++) {
        const p = this.map.paths[li].pts;
        for (let i = 0; i < p.length; i += 12) {
          const dx = p[i] - t.x, dy = p[i + 1] - t.y;
          if (dx * dx + dy * dy < t.s.range * t.s.range) t.spikeSpots.push([p[i], p[i + 1], li, i / 2]);
        }
      }
      if (t.s.attack === 'crawler' && !t.unit && t.spikeSpots.length) { const sp = t.spikeSpots[Math.floor(t.spikeSpots.length / 2)]; t.unit = { x: t.x, y: t.y, ang: 0, idx: Math.floor(t.spikeSpots.length / 2), dir: 1 }; void sp; }
    }
    this.buffDirty = true;
  }

  private glog(k: 'p' | 'u' | 's', id: string, x: number, y: number, a?: number) {
    if (this.ghostLog.length < 400) this.ghostLog.push({ r: this.round, k, id, x: Math.round(x), y: Math.round(y), a });
  }
  upgrade(uid: number, path: number): boolean {
    const t = this.towers.find((x) => x.uid === uid);
    if (!t) return false;
    if (this.mods.noUpgrades) return false;
    if (this.restrict === 'noUp' && this.roundActive) return false;
    if (!this.canBuy(t, path)) return false;
    const cost = this.upgradeCost(t, path);
    if (this.cash < cost) return false;
    this.cash -= cost; this.spentTotal += cost; this.gUpSpend += cost; this.tiersBought++;
    t.spent += cost;
    t.tiers[path]++;
    this.glog('u', t.def.id, t.x, t.y, path);
    this.st('upgrades'); this.runStat.upgrades++; if (t.tiers[path] >= 5) this.st('tier5'); this.runStat.maxTier = Math.max(this.runStat.maxTier, t.tiers[path]);
    this.refreshTower(t);
    audio.play('upgrade');
    const col = ['#ffd23a', '#5affc8', '#ff6aff'][path];
    this.ring(t.x, t.y, 6, t.s.size + 40, 0.5, col, 4, true);
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 140;
      this.part(t.x, t.y, Math.cos(a) * sp, Math.sin(a) * sp - 40, 0.8, 3, 0, col, 4, 60, 1);
    }
    this.text(t.x, t.y - 34, upAt(t.def, path, t.tiers[path] - 1)!.name, col, 15);
    if (t.tiers[path] === LEGEND_TIER) this.legendReveal(t);
    this.ring(t.x, t.y, 4, t.s.size + 70, 0.7, '#ffffff', 3, true);
    this.part(t.x, t.y - 20, 0, 0, 0.5, 12, 26, col, 4, 0, 0, true);
    for (let i = 0; i < 10; i++) { const ox = (Math.random() - 0.5) * t.s.size * 1.6; this.part(t.x + ox, t.y + t.s.size * 0.4, 0, -150 - Math.random() * 160, 0.45 + Math.random() * 0.3, 2.4, 0, i % 2 ? col : '#ffffff', 12, 0, 0.5, true, 0, 0); }
    for (let i = 0; i < 7; i++) this.part(t.x + (Math.random() - 0.5) * 40, t.y + (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 50, -50 - Math.random() * 50, 0.7 + Math.random() * 0.4, 6, 0, i % 2 ? col : '#ffffff', 14, -20, 1, true, Math.random() * 6, 3);
    this.emit();
    return true;
  }

  sell(uid: number) {
    if (this.mods.noSell) return;
    this.sells++;
    const i = this.towers.findIndex((x) => x.uid === uid);
    if (i < 0) return;
    const t = this.towers[i];
    this.glog('s', t.def.id, t.x, t.y);
    this.st('sells'); this.runStat.sells++; if (this.time - (t.born ?? -99) < 10) { this.fx.regret++; this.cnt('regretSell'); }
    const sellVal = this.sellValue(t);
    this.cash += sellVal;
    if (t.balance) { this.cash += t.balance; this.text(t.x, t.y - 58, '+$' + t.balance + ' withdrawn', '#9be8ff', 14); t.balance = 0; }
    { let sp = 0; for (const q of this.towers) if (q.s.scrapPay > sp) sp = q.s.scrapPay; if (sp > 0) { this.cash += sp; this.text(t.x, t.y - 44, '+$' + sp + ' scrap', '#ffcf70', 14); } }
    if (t.rail < 0 && this.map.gadgets.fragile.some((f) => Math.hypot(f.x - t.x, f.y - t.y) < f.r)) {
      this.rubble.push({ x: t.x, y: t.y, r: 30 });
      this.text(t.x, t.y - 36, 'The ground crumbles!', '#d8b080', 14);
      this.explosion(t.x, t.y, 30, 'fire', false); audio.play('boom', 0.35);
    }
    this.towers.splice(i, 1);
    this.selected = -1;
    this.buffDirty = true;
    audio.play('sell');
    for (let k = 0; k < 20; k++) {
      const a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 90;
      this.part(t.x, t.y, Math.cos(a) * sp, Math.sin(a) * sp, 0.7, 5, 12, 'rgba(180,170,150,0.7)', 2, 0, 2);
    }
    this.text(t.x, t.y - 20, '+$' + sellVal, '#ffe066', 16);
    this.emit();
  }

  setTarget(uid: number, mode: TargetMode) {
    const t = this.towers.find((x) => x.uid === uid); if (t) { t.target = mode; this.emit(); }
  }

  // ───────────── Rounds ─────────────
  choosePerk(id: string) {
    if (!this.perkChoices || !this.perkChoices.includes(id)) return;
    this.perkChoices = null; this.perksTaken.push(id);
    const P = this.perk, d = this.diff;
    switch (id) {
      case 'eagle': P.range *= 1.12; d.speedMul *= 1.06; break;
      case 'rapid': P.rate *= 0.9; d.hpMul *= 1.12; break;
      case 'sharp': P.dmg += 1; this.costMul *= 1.08; break;
      case 'bargain': this.costMul *= 0.88; P.pop *= 0.9; break;
      case 'tax': P.income *= 1.25; this.lives = Math.max(1, this.lives - 5); break;
      case 'fort': this.lives += 15; this.startLives += 15; d.speedMul *= 1.08; break;
      case 'touch': P.pop *= 1.15; P.rate *= 1.06; break;
      case 'lucky': this.cash += 900; d.speedMul *= 1.05; break;
      case 'over': P.rate *= 0.8; this.lives = Math.max(1, this.lives - 10); break;
      case 'chaos': P.pop *= 1.2; this.evPerk = 2; break;
      case 'reach': P.range *= 1.18; this.costMul *= 1.1; break;
    }
    audio.play('upgrade'); this.say('Perk: ' + PERKS.find((p) => p.id === id)!.name, 3);
    this.buffDirty = true; this.emit();
  }

  roundRbe = 0; roundProg = 0; roundN = 0; roundLeakRbe = 0;
  /** Share of the round's balloon value that has entered the track, been popped, and escaped (all 0..1 of the whole round; also valid after the round ends). */
  roundSplit(): { rel: number; pop: number; esc: number } {
    if (this.roundRbe <= 0) return { rel: 0, pop: 0, esc: 0 };
    let q = 0, alive = 0;
    for (const x of this.queue) { const d = BALLOONS[x.type]; q += d.rbe * (d.pair ? 2 : 1); }
    for (const b of this.balloons) if (!b.dead && !b.def.fake && !b.def.ghostFx) alive += b.def.rbe;
    const R = this.roundRbe, rel = Math.max(0, Math.min(1, 1 - q / R)), esc = Math.max(0, Math.min(rel, this.roundLeakRbe / R));
    return { rel, esc, pop: Math.max(0, Math.min(rel - esc, rel - esc - alive / R)) };
  }
  /** Balloons from this round's wave that have entered the track so far, and the wave's size. */
  roundCount(): { x: number; y: number } { const y = Math.max(this.roundN, this.queue.length); return { x: Math.max(0, Math.min(y, y - this.queue.length)), y }; }
  /** 0..1 share of the current round's balloon value that has been popped or has left the track. */
  roundProgress(): number {
    if (!this.roundActive || this.roundRbe <= 0) return 0;
    let rem = 0;
    for (const q of this.queue) { const d = BALLOONS[q.type]; rem += d.rbe * (d.pair ? 2 : 1); }
    for (const b of this.balloons) if (!b.dead && !b.def.fake && !b.def.ghostFx) rem += b.def.rbe;
    this.roundProg = Math.max(this.roundProg, Math.max(0, Math.min(1, 1 - rem / this.roundRbe)));
    return this.roundProg;
  }
  /** State captured at the start of the current round so a defeat can be retried from exactly here. */
  checkpoint: { round: number; data: Record<string, any>; obstacles: MapDef['obstacles'] } | null = null;
  private takeCheckpoint() {
    const bag: Record<string, any> = {};
    for (const k of Object.keys(this)) if (!CK_SKIP.has(k) && !CK_TRANSIENT.includes(k)) bag[k] = (this as any)[k];
    this.checkpoint = { round: this.round + 1, data: deepCopy(bag), obstacles: [...this.map.obstacles] };
  }
  /** Rewind to the start of the round that ended the run. The round does not begin until the player starts it, so they can rebuild first. */
  retryRound(): boolean {
    const c = this.checkpoint;
    if (!c) return false;
    const data = deepCopy(c.data);
    for (const k of Object.keys(data)) (this as any)[k] = data[k];
    for (const k of CK_TRANSIENT) (this as any)[k] = [];
    this.map.obstacles.length = 0; this.map.obstacles.push(...c.obstacles);
    for (const row of this.grid) row.length = 0;
    this.over = ''; this.roundActive = false; this.paused = false; this.perkChoices = null;
    this.hintMark = null; this.selected = -1; this.selBalloon = -1; this.buffDirty = true;
    this.notices.length = 0;
    this.autoPending = false; this.goalOffer = null; this.goalResult = null;
    if (this.goalsFor === c.round) { this.goalsFor = 0; this.roundGoals = null; this.restrict = ''; }   // goals were chosen for this round: offer the choice again
    this.say('Round ' + c.round + ' reset. Build, then press Start when you are ready.', 4);
    this.emit();
    return true;
  }
  /** Wipes every in-flight effect and tower animation so the board looks like it is waiting for the next round to start. */
  private settleVisuals() {
    for (const k of ['balloons', 'projs', 'lobs', 'strikes', 'particles', 'rings', 'beams', 'bolts', 'texts', 'vortices', 'clouds', 'chainQ', 'tethers', 'nets', 'storms', 'meteors', 'fxQueue', 'magnets']) { const a = (this as any)[k]; if (Array.isArray(a)) a.length = 0; }
    for (const row of this.grid) row.length = 0;
    for (const t of this.towers) { t.recoil = 0; t.flash = 0; t.anim = 0; t.barrageT = 0; t.overT = 0; }
  }
  autoPending = false; cheerBusy = false;
  cheerFinished() { this.cheerBusy = false; this.doAuto(); }
  private doAuto() {
    if (!this.autoPending || this.cheerBusy) return;
    if (!this.auto || this.roundActive || this.over) { this.autoPending = false; return; }
    if (this.paused) { setTimeout(() => this.doAuto(), 400); return; }
    this.autoPending = false;
    this.startRound();
  }
  startRound(early = false) {
    this.roundT0 = this.time; this.fx.roundPeak = 0;
    if ((this.roundActive && !early) || this.over || this.perkChoices || this.draftOffer) return;
    this.notices.length = 0; this.introT = 0; this.intro = null; this.bannerT = 0;   // every toast closes the moment the next round (or its goals page) begins
    if (!early && this.goalsOn && !this.goalsOff && !this.auto && !this.mods.rush && this.round + 1 >= 3 && this.round < this.total && this.goalsFor !== this.round + 1) { this.goalOffer = this.makeOffer(); this.emit(); return; }
    if (early) this.checkpoint = null; else this.takeCheckpoint();   // early-sent rounds cannot be replayed
    this.round++;
    if (this.round > this.total) this.freeplay = true;
    const groups = this.round <= this.total ? this.schedule[this.round - 1].groups : withPace(this.pace, () => genWave(this.round, this.total, this.dIdx, this.map.entries.length, this.waveSet));
    this.queue = [];
    let qn = 0;
    for (const g of groups) {
      for (let i = 0; i < g.count; i++) this.queue.push({ s: (((this.map.idx + 1) * 7919 + this.round * 104729 + this.waveSet * 2654435 + (this.mods.seed ?? 0) * 31 + (++qn) * 977) >>> 0), t: g.delay + i * g.spacing, type: g.type, camo: g.camo, regen: g.regen, fort: g.fortified, tr: g.traits, lane: this.map.entries[(g.lane ?? 0) % this.map.entries.length] });
    }
    this.queue.sort((a, b) => b.t - a.t);
    this.twist = this.momentsOn && !early && !this.momOff.has('twist') ? twistFor(this.round, this.map.idx + this.waveSet, this.total) : null; this.twistSpd = this.twist?.id === 'swift' ? 1.2 : 1;
    if (this.camoMode !== 'normal') for (const q of this.queue) {
      const r = ((q.s >>> 3) % 1000) / 1000;
      if (this.camoMode === 'rare') { if (q.camo && r < 0.5) q.camo = false; if (q.regen && r > 0.5) q.regen = false; }
      else { const bd = BALLOONS[q.type]; if (bd && !bd.blimp && this.round >= 6 && r < 0.15) q.camo = true; if (bd && !bd.blimp && this.round >= 8 && r > 0.88) q.regen = true; }
    }
    if (this.twist?.id === 'camo' || this.restrict === 'cloak') for (const q of this.queue) q.camo = true;
    if (this.restrict === 'regrow') for (const q of this.queue) q.regen = true;
    if (this.twist?.id === 'regen') for (const q of this.queue) q.regen = true;
    { let lead = '', best = -1, boss = '';
      for (const q of this.queue) { const bd = BALLOONS[q.type]; if (!bd) continue; if (bd.blimp && !boss) boss = bd.name; if (bd.rbe > best) { best = bd.rbe; lead = bd.name; } }
      this.bannerT = 2.2; this.bannerText = 'ROUND ' + this.round; const fac = this.mods.factions?.length ? CARD_BY_ID['enemy:' + this.mods.factions[this.mods.factions.length - 1]] : null;
      this.bannerSub = boss ? boss.toUpperCase() + ' INBOUND' : this.twist ? this.twist.icon + '  ' + this.twist.name.toUpperCase() : fac ? fac.glyph + '  ' + fac.name.toUpperCase() : lead ? 'Lead balloon: ' + lead : ''; this.bannerCol = boss ? '#ff5a5a' : this.twist ? this.twist.color : fac ? fac.color : '#ffd23a';
      if (boss) { this.bossT = 3; this.bossName = boss; } }
    if (early) this.roundSpawned += this.queue.length; else { this.roundSpawned = this.queue.length; this.roundLeaked = 0; this.roundLeakRbe = 0; this.roundLeakTypes = {}; this.roundStartLives = this.lives; this.badRound = null; }
    { const add = this.queue.reduce((a, q) => a + BALLOONS[q.type].rbe * (BALLOONS[q.type].pair ? 2 : 1), 0); if (early) { this.roundProg = this.roundProg * this.roundRbe / (this.roundRbe + add); this.roundRbe += add; this.roundN += this.queue.length; } else { this.roundRbe = add; this.roundProg = 0; this.roundN = this.queue.length; } }
    this.objectiveRound();
    this.applyRegion();
    this.roundTime = 0;
    for (const t of this.towers) if (t.s.crop > 0) { t.fruitLeft = t.s.cropN; t.fruitT = 1.5; }
    if (!early) { this.gMaxProg = 0; this.gPlaced = 0; this.gSellBase = this.sells; this.gSnap = {}; for (const t of this.towers) this.gSnap[t.uid] = t.pops; this.gUpSpend = 0; this.gAbBase = this.abilityUses; this.goalResult = null; if (this.round > 1 && this.round % 5 === 0 && this.optCharges < 5) this.optCharges++; }
    this.roundActive = true;
    this.intro = this.round <= this.total ? (this.mods.styled ? styledIntro(this.map.idx, this.total, this.round) : withPace(this.pace, () => roundIntro(this.round, this.total))) : null;
    if (!this.intro && this.round <= this.total) {
      const nt = this.schedule[this.round - 1].newTypes.find((t) => !BALLOONS[t].hidden && !BALLOONS[t].blimp ? true : BALLOONS[t].mini);
      if (nt && this.round > 1) this.intro = BALLOONS[nt].name;
    }
    this.introT = this.intro ? 5.2 : 0;   // shown after the 2.2s round banner has swept away
    const R2 = Math.random;
    { const R = mulberry((this.map.idx * 31 + this.round * 977 + this.waveSet * 131) >>> 0); this.crateT = 6 + R() * 6; this.hauntT = 14 + R() * 8; }
    this.evPlan = this.planEvents(this.round); this.evWarn = null;
    if (this.momentsOn) { this.momT = 8 + R2() * 8; this.glitchT = 22 + R2() * 14; this.heroWinT = 12 + R2() * 14; this.rescueT = 14 + R2() * 20; this.forkT = 7 + R2() * 6; if (this.round >= 3 && R2() < 0.4) this.forkT = 7 + R2() * 6; else this.forkT = 1e9; if (this.fork) this.fork = null;
      const fc = early ? null : forecastFor(this.round, this.map.idx + this.waveSet, this.total); this.fcKind = fc ? fc.id : ''; this.fcT = 9 + R2() * 9;
      this.moodT = 18 + R2() * 20; this.flareT = 20 + R2() * 14; if (R2() > 0.3 || this.round < 4) this.flareT = 1e9; this.chainT = 14 + R2() * 25; if (this.round < 5 || R2() > 0.6) this.chainT = 1e9;
      this.bountyT = this.round >= 3 && R2() < 0.55 ? 4 + R2() * 6 : 1e9; this.bountyLine = -1; this.escortT = this.round >= 8 && R2() < 0.3 ? 8 + R2() * 14 : 1e9; this.escortLine = -1;
      this.merchantT = this.round >= 4 && R2() < 0.35 ? 12 + R2() * 20 : 1e9; if (!early) { this.roundCombo = 0; this.roundPopCash = 0; this.comboPays = 0; } }
    if (this.twist) this.say(this.twist.icon + ' ' + this.twist.name + ': ' + this.twist.blurb, 4);
    audio.play('wave');
    this.emit();
  }

  /** Cash for calling the next round while the current one is still on the track: bigger the earlier you call it. -1 when not allowed. */
  earlyBonus(): number {
    if (this.earlyMode === 'off' || !this.roundActive || this.over || this.perkChoices || this.queue.length > 0 || this.round >= this.total || this.mods.rush || this.roundGoals) return -1;
    return Math.round((30 + this.round * 3) * (this.earlyMode === 'boost' ? 1.5 : 1) * this.perks.early * Math.max(0.2, 1 - this.roundProgress()));
  }
  sendEarly(): boolean {
    const b = this.earlyBonus(); if (b < 0) return false;
    this.cash += b; this.text(W / 2, 120, '+$' + b + ' early call', '#7bffb0', 20); audio.play('upgrade', 0.6);
    this.stats_early++; this.startRound(true);
    this.say(`Starting round ${this.round} now, +$${b} early call bonus`, 3); return true;
  }
  stats_early = 0; heroTick = 0;

  /** Free abilities: always available, on cooldowns. */
  abCd: Record<string, number> = { freeze: 12, cash: 25 };
  static AB_MAX: Record<string, number> = { freeze: 40, cash: 60 };
  useAbility(id: 'freeze' | 'cash'): boolean {
    if (this.over || (this.abCd[id] ?? 0) > 0 || (this.restrict === 'noAb' && this.roundActive)) return false;
    this.abilityUses++;
    this.abCd[id] = Game.AB_MAX[id];
    if (id === 'freeze') {
      for (const b of this.balloons) { if (b.def.noSlow) continue; b.slowT = Math.max(b.slowT, 4); b.slowF = Math.min(b.slowF, b.def.blimp ? 0.6 : 0.3); this.ring(b.x, b.y, 4, 30, 0.5, '#aef6ff', 3, false); }
      this.shake = Math.max(this.shake, 3); audio.play('freeze', 0.7);
    } else {
      const amt = Math.round((40 + this.round * 6) * (this.mods.cashMul ?? 1)); this.cash += amt; this.text(W / 2, 140, '+$' + amt + ' supply drop', '#ffe066', 22); audio.play('coin', 0.8);
    }
    this.emit(); return true;
  }

  applyRegion() {
    if (!this.map.region) return;
    const nt = regionInset(this.map.region, Math.min(1, this.round / this.total));
    this.nextInset = null;
    if (nt[0] === this.insetTarget[0] && nt[1] === this.insetTarget[1]) return;
    const shrinking = nt[0] > this.insetTarget[0];
    this.insetTarget = nt;
    if (shrinking) {
      for (const t of [...this.towers]) {
        if (t.rail >= 0 || this.inRegion(t.x, t.y, 4)) continue;
        this.cash += t.spent + (t.balance ?? 0);
        this.text(t.x, t.y - 24, 'Refunded $' + t.spent, '#ffe066', 15);
        this.explosion(t.x, t.y, 40, 'fire', false);
        this.towers.splice(this.towers.indexOf(t), 1);
        if (this.selected === t.uid) this.selected = -1;
      }
      this.buffDirty = true;
      this.say(`The ${this.hazardName()} closes in!`, 3.5);
      audio.play('boomBig', 0.6);
    } else { this.say('New land revealed — expand your defenses!', 3.5); audio.play('upgrade'); }
  }

  /** per-round record for the end-of-run stats screen */
  roundLog: { r: number; pops: number; lost: number; lives: number; peak?: number; cash?: number; secs?: number }[] = [];
  onRoundEnd?: (round: number, over: boolean, rough?: boolean) => void;
  roundSpawned = 0; roundLeaked = 0;
  roundLeakTypes: Record<string, number> = {}; runLeakTypes: Record<string, number> = {}; firstLeakRound = 0; cashEnd: number[] = []; abilityUses = 0; sells = 0; roundStartLives = 0;
  /** Set when a round that did not end the run cost a large share of the player's lives: drives the replay offer. */
  badRound: { round: number; lost: number; startLives: number; types: Record<string, number> } | null = null;
  roundT0 = 0; private logPops = 0; private logLost = 0;
  endRound() {
    this.roundActive = false;
    if (!this.over) this.settleGoals();
    this.roundLog.push({ r: this.round, pops: this.pops - this.logPops, lost: this.lostLives - this.logLost, lives: this.lives, peak: this.fx.roundPeak, cash: Math.floor(this.cash), secs: Math.round(this.time - this.roundT0) }); this.fx.roundPeak = 0; this.logPops = this.pops; this.logLost = this.lostLives;
    if (this.map.region) {
      const nx = regionInset(this.map.region, Math.min(1, (this.round + 1) / this.total));
      if (nx[0] !== this.insetTarget[0]) {
        this.nextInset = nx;
        this.say(nx[0] > this.insetTarget[0] ? `Warning: the ${this.hazardName()} advances next round. Towers past the red line will be refunded.` : 'More land opens up next round!', 6);
      }
    }
    const bonus = Math.round((100 + this.round) * this.compress * ROUND_BONUS_BAND[this.incomeBand()] * (this.mods.noIncome ? 0 : 1) * (this.mods.bonusMul ?? 1) * (this.mods.cashMul ?? 1) * this.perk.income) * (this.twist?.id === 'bounty' ? 2 : 1);
    this.clearMoments();
    let perfect = 0;
    if (this.momentsOn && this.perfectMode !== 'off' && !this.momOff.has('perfect') && !this.over && this.roundLeaked === 0 && this.roundCombo >= 20) { this.perfects++; this.perfectBonus = this.perfectMode === 'light' ? Math.min(15, this.perfectBonus + 3) : Math.min(60, this.perfectBonus + 5); perfect = 1; this.st('perfect'); }
    this.cash += this.skim(bonus) + this.perfectBonus + (this.mods.stipend ?? 0);
    if (perfect) { this.say(`PERFECT ROUND! Medal ${this.perfects}: +$${this.perfectBonus} extra every round from now on.`, 4); audio.play('fanfare', 0.7); }
    this.fieldRoundEnd();
    this.objectiveRoundEnd();
    if (this.mods.run && this.round % 10 === 0 && this.round < this.total && !this.perkChoices) {
      const pool = PERKS.filter((p) => !this.perksTaken.includes(p.id)).map((p) => p.id);
      const ch: string[] = [];
      while (ch.length < 3 && pool.length) ch.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      this.perkChoices = ch;
    }
    this.clearEvents();
    this.bridgeBroken.fill(false); this.bridgeW.fill(0); this.bridgeUp.fill(0);
    this.crates.length = 0;
    this.freeRaiders();
    for (const t of this.towers) {
      const pi = this.padOf(t);
      if (pi >= 0 && this.map.gadgets.pads[pi].bonus === 'cash') {
        const amt = Math.round(18 + this.round * 1.6);
        this.cash += amt; this.text(t.x, t.y - 26, '+$' + amt, '#7bffb0', 15);
      }
    }
    for (const t of this.towers) {
      if (t.s.income > 0) {
        const inc = Math.round(this.skim(t.s.income * this.econMul()));
        this.cash += inc;
        this.text(t.x, t.y - 30, '+$' + inc, '#ffe066', 18);
        for (let i = 0; i < 12; i++) this.part(t.x, t.y - 10, (Math.random() - 0.5) * 120, -80 - Math.random() * 120, 1, 6, 6, '#ffd23a', 6, 300, 0.5);
        audio.play('coin');
      }
    }
    for (const t of this.towers) {
      if (t.s.bank > 0) {
        // Reserve: deposit, then interest, up to the cap. Money above the cap is not stored.
        const before = t.balance ?? 0;
        t.balance = Math.min(t.s.bankCap, Math.round((before + this.bankDeposit(t)) * (1 + t.s.interest)));
        const gain = t.balance - before;
        this.text(t.x, t.y - 30, gain > 0 ? '+$' + gain + ' banked' : 'Reserve full', gain > 0 ? '#9be8ff' : '#aab4c0', 16);
      }
    }
    for (const t of this.towers) {
      if (t.s.heal > 0) {
        t.rc = (t.rc ?? 0) + 1;
        const insured = this.towers.some((o) => o.s.scrapPay > 0);   // synergy: a Salvage Yard insures the Net, so it pays out a round sooner
        if (t.rc >= Math.max(1, t.s.healEvery - (insured ? 1 : 0))) {
          t.rc = 0; this.lives += t.s.heal; this.text(t.x, t.y - 30, '+' + t.s.heal + ' lives', '#ff9ab8', 18);
          this.ring(t.x, t.y, 8, 70, 0.7, '#ff7a9a', 4, true); audio.play('coin', 0.5);
        }
      }
    }
    this.spikes = this.spikes.filter((s) => s.life > 5);
    if (!this.over) this.awardXp();
    if (this.draftOn() && !this.freeplay && this.round < this.total) { const dr = draftRounds(this.total); if (dr.includes(this.round + 1)) { this.draftOffer = makeDraft(this.map.idx, this.total, this.waveSet, dr.indexOf(this.round + 1), this.round + 1, this.unlocked!); this.say('Reinforcements: choose two new towers.', 4); } }
    if (this.round === this.total && !this.freeplay) {
      this.over = 'win';
      this.settleVisuals();   // the final round is done: quiet the board before the victory screen
      audio.play('win');
    } else if (this.autoNext > 0 && !this.auto) {
      this.autoT = this.autoNext + 2; this.say(`Next round starts in ${this.autoNext + 2} seconds. Tap Start to go sooner.`, 3);
    } else if (this.auto) {
      // auto-start only once the round-clear toast has finished (the screen calls cheerFinished); the timer is a fallback
      this.autoPending = true; this.cheerBusy = true;
      setTimeout(() => { this.cheerBusy = false; this.doAuto(); }, 6500);
    }
    this.cashEnd.push(this.cash);
    { const lost = Math.max(0, this.roundStartLives - this.lives);
      this.badRound = !this.over && this.checkpoint && lost >= 5 && (lost / Math.max(1, this.roundStartLives) >= 0.3 || this.roundLeaked / Math.max(1, this.roundSpawned) >= 0.5) ? { round: this.round, lost, startLives: this.roundStartLives, types: { ...this.roundLeakTypes } } : null; }
    this.onRoundEnd?.(this.round, !!this.over, this.roundLeaked / Math.max(1, this.roundSpawned) >= 0.1); // 10%+ of the round got through
    this.emit();
  }

  // ───────────── Effects helpers ─────────────
  part(x: number, y: number, vx: number, vy: number, life: number, size: number, size1: number, color: string, kind: number, grav = 0, drag = 0, add = false, rot = 0, vr = 0) {
    if (this.particles.length > this.partCap) return;
    if (kind === 4 && add && life <= 0.16 && this.flashBudget-- <= 0) return;
    this.particles.push({ x, y, vx, vy, life, max: life, size, size1, color, kind, rot, vr, grav, drag, add });
  }
  ring(x: number, y: number, r0: number, r1: number, life: number, color: string, w: number, add: boolean) {
    this.rings.push({ x, y, r0, r1, life, max: life, color, w, add });
  }
  text(x: number, y: number, text: string, color: string, size: number) {
    if (this.floatMode !== 'all' && size < (this.floatMode === 'off' ? 999 : 17)) return;
    this.texts.push({ x, y, text, life: 1.2, max: 1.2, color, size });
  }
  explosion(x: number, y: number, r: number, palette: 'fire' | 'plasma' | 'arcane' | 'frost' | 'gold' = 'fire', sound = true) {
    const pal = {
      fire: ['#fff7c0', '#ffd23a', '#ff8a2a', '#ff4a1a'],
      plasma: ['#e0fff8', '#5affd8', '#2ab8ff', '#1a6aff'],
      arcane: ['#fff0ff', '#e08aff', '#a040ff', '#6020c0'],
      frost: ['#ffffff', '#bff4ff', '#6ad0ff', '#2a8ad8'],
      gold: ['#ffffff', '#fff07a', '#ffd23a', '#ff9a2a'],
    }[palette];
    this.lastBlast = { x, y, t: this.time, r } as any;
    const big = r > 70;
    this.part(x, y, 0, 0, 0.22, r * 1.1, r * 1.5, pal[1], 4, 0, 0, true);
    this.ring(x, y, r * 0.3, r * 1.25, 0.4, pal[1], big ? 6 : 3, true);
    const n = Math.min(40, 8 + r * 0.35);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (0.3 + Math.random()) * r * 2.2;
      this.part(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.35 + Math.random() * 0.35, r * 0.35, r * 0.05, pal[1 + Math.floor(Math.random() * 3)], 4, 0, 3, true);
    }
    for (let i = 0; i < n * 0.6; i++) {
      const a = Math.random() * Math.PI * 2, sp = (0.2 + Math.random()) * r * 1.2;
      this.part(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, Math.cos(a) * sp, Math.sin(a) * sp - 20, 0.9 + Math.random() * 0.8, r * 0.3, r * 0.7, palette === 'fire' ? 'rgba(70,60,60,0.55)' : 'rgba(120,120,160,0.35)', 2, -30, 2);
    }
    for (let i = 0; i < n * 0.5; i++) {
      const a = Math.random() * Math.PI * 2, sp = 200 + Math.random() * 300;
      this.part(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.3 + Math.random() * 0.3, 2.5, 0, pal[1], 3, 200, 2, true);
    }
    this.decals.push({ x, y, r: r * 0.7, life: 8, max: 8, kind: palette === 'fire' ? 0 : 1, rot: Math.random() * 6 });
    if (this.decals.length > 60) this.decals.shift();
    this.shake = Math.max(this.shake, big ? 10 : r > 45 ? 3 : 1);
    if (sound) audio.play(big ? 'boomBig' : 'boom');
  }
  lightning(x1: number, y1: number, x2: number, y2: number, color: string, w = 3, life = 0.18) {
    const pts: number[] = [x1, y1];
    const d = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(3, Math.floor(d / 14));
    const nx = -(y2 - y1) / d, ny = (x2 - x1) / d;
    for (let i = 1; i < n; i++) {
      const t = i / n, off = (Math.random() - 0.5) * Math.min(28, d * 0.25);
      pts.push(x1 + (x2 - x1) * t + nx * off, y1 + (y2 - y1) * t + ny * off);
    }
    pts.push(x2, y2);
    this.bolts.push({ pts, life, max: life, color, w });
  }

  // ───────────── Balloons ─────────────
  spawnBalloon(type: string, lane: number, dist: number, camo = false, regen = false, fort = false, line?: number, tr = 0): Balloon {
    const def = BALLOONS[type];
    let hp = def.hp;
    if (def.blimp || CERAMIC_CLASS.has(type)) hp = Math.round(hp * this.diff.hpMul * (def.blimp ? this.bossMul * (this.restrict === 'armor' ? 1.4 : 1) : 1) * (1 + this.dIdx * 0.004) * this.freeplayHp());
    if (def.mini) hp = Math.round(hp * (0.2 + 2.1 * Math.pow(Math.min(1, this.round / Math.max(1, this.total)), 1.4)));
    if (fort) hp *= 2;
    const b: Balloon = {
      uid: this.uidc++, line: line ?? this.uidc, def, lane, dist, x: -100, y: -100, ang: 0, hp, maxHp: hp,
      camo: camo || !!def.camo || (this.nightOn && !def.blimp && this.rnd() < 0.35), regen: regen || !!def.regen, fort, regenT: 0, slowT: 0, slowF: 1, stunT: 0, burnT: 0, burnDps: 0, burnTick: 0, burnSrc: null,
      shield: def.shield ?? 0, shieldT: 0, healT: this.rnd() * 2, dead: false, hitT: 0, hitA: 0, bob: this.rnd() * 6.28, auraSlow: 1, frozen: 0,
      exposedT: 0, gold: false, webT: 0, forkMask: 0,
      tr, sprintT: this.rnd() * 3.4, backT: 0, backUsed: false, formShield: !!(tr & TR_FORM), formN: 0, formCd: 0, formT: this.rnd() * 0.15,
      shyState: 0, shyT: 0.4 + this.rnd() * 0.6, stolen: 0, stealAcc: 0, mirrorUp: !!def.mirror, life: def.ghostFx ? 2.3 : def.fake ? 13 : 0,
      broodN: def.brood ?? 0, broodT: 1.2, degT: 0, oilT: 0, wardT: 3.5 + this.rnd() * 2, phase: 0, stormCamo: false, plunge: false, mag: 1, pmask: 0, under: false, popIn: 0, kx: 0, sx: 0, sy: 0,
      chained: false, link: 0, mimicT: 0, mimicType: '', digT: 1.2 + this.rnd() * 1.4, dig: false, para: 0, sapT: def.sapper ? 2.4 + this.rnd() * 2 : 0, revealed: false, markT: 0, markF: 0, cloudT: 0, mirT: 2 + this.rnd() * 2,
    };
    if (line === undefined && !def.blimp && this.evSet.has('goldfever') && Math.random() < 0.14) b.gold = true;
    pathPos(this.map.paths[lane].pts, dist, this.tmp);
    b.x = this.tmp[0]; b.y = this.tmp[1]; b.ang = this.tmp[2];
    this.balloons.push(b);
    if (def.pair && line === undefined) {
      const p2 = this.spawnBalloon(type, lane, dist, camo, regen, fort, b.line, tr);
      p2.stunT = 0.3; b.link = p2.uid; p2.link = b.uid;
    }
    if (this.onTip) { this.onTip('spawn:' + type); if (b.camo) this.onTip('spawn:camo'); if (b.regen) this.onTip('spawn:regen'); }
    return b;
  }

  isCeramic(b: Balloon) { return CERAMIC_CLASS.has(b.def.id); }

  /** Returns: 0 = no hit, 1 = hit, 2 = blocked (still consumes pierce) */
  damage(b: Balloon, dmg: number, type: DmgType, tw: Tower | null, s?: Stats): number {
    if (b.dead) return 0;
    const d = b.def;
    if (type !== 'normal' && d.immune.includes(type)) {
      if (Math.random() < 0.3) {
        audio.play('clink');
        for (let i = 0; i < 3; i++) this.part(b.x, b.y, (Math.random() - 0.5) * 160, (Math.random() - 0.5) * 160, 0.25, 2, 0, '#ffffff', 3, 0, 2, true);
      }
      return 2;
    }
    if (d.mimic && tw && !this.dot) {
      const id = tw.def.id;
      if (!this.prismed(tw)) {
        if (b.mimicType === id) {
          b.hitT = 0.1; audio.play('clink', 0.5);
          if (Math.random() < 0.35) { this.ring(b.x, b.y, d.size * 0.6, d.size * 1.8, 0.3, '#d8b8ff', 2.5, true); this.text(b.x, b.y - d.size - 8, 'ADAPTED', '#d8b8ff', 11); }
          return 2;
        }
        b.mimicType = id; b.mimicT = 2.8;
      }
    }
    if (b.mirrorUp && tw && !this.dot && !this.hexed(tw)) {
      // reflect: the first tower hit bounces back and short-circuits the tower that fired
      b.mirrorUp = false; b.hitT = 0.24; b.hitA = Math.atan2(b.y - tw.y, b.x - tw.x);
      this.disable(tw, 1.5, '#9fe8ff');
      this.lightning(b.x, b.y, tw.x, tw.y, '#e8f4ff', 2.2, 0.25);
      this.ring(b.x, b.y, d.size * 0.6, d.size * 2.4, 0.4, '#ffffff', 3, true);
      this.ring(tw.x, tw.y, 8, tw.s.size + 24, 0.45, '#9fe8ff', 3, true);
      this.text(b.x, b.y - d.size - 10, 'REFLECT!', '#e8f4ff', 13);
      audio.play('clink'); audio.play('zap', 0.5);
      return 2;
    }
    if (b.formShield && b.formN > 0 && tw && !this.dot) {
      b.formShield = false; b.formCd = 2.6; b.hitT = 0.15;
      this.ring(b.x, b.y, d.size * 0.8, d.size * 2, 0.3, '#7ae8ff', 2.5, true);
      audio.play('clink', 0.7);
      return 2;
    }
    let amt = dmg;
    if (b.exposedT > 0 && amt > 0) amt += 1;
    if (b.markT > 0 && amt > 0) amt *= 1 + b.markF;
    if (s) {
      if (this.isCeramic(b)) amt += s.ceramicBonus;
      if (d.blimp) amt *= s.blimpMul * (1 + (tw ? tw.e.buffBlimp : 0));
      if (s.crit > 0 && Math.random() < s.crit) {
        amt *= s.critMul;
        this.text(b.x, b.y - 20, 'CRIT', '#ff4a4a', 13);
      }
      if (s.strip) { b.camo = false; b.regen = false; }
    }
    if (d.armor && amt > 0) {
      amt -= d.armor;
      if (amt <= 0) { audio.play('clink'); return 2; }
    }
    if (amt <= 0) return 1;
    if (b.shield > 0) {
      const ab = Math.min(b.shield, amt);
      b.shield -= ab; amt -= ab; b.shieldT = 0;
      if (b.shield <= 0) {
        this.ring(b.x, b.y, d.size, d.size * 2.2, 0.35, '#9fe8ff', 3, true);
        for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28; this.part(b.x + Math.cos(a) * d.size * 1.3, b.y + Math.sin(a) * d.size * 1.3, Math.cos(a) * 90, Math.sin(a) * 90, 0.4, 3, 0, '#bff4ff', 1, 0, 2, true, a, 8); }
      }
      if (amt <= 0) return 1;
    }
    b.hp -= amt;
    // juicy hit: knock-back direction + squash timer + a couple of sparks
    b.hitA = tw ? Math.atan2(b.y - tw.y, b.x - tw.x) : Math.random() * 6.28;
    b.hitT = d.blimp ? 0.16 : 0.24;
    if (b.hp > 0 && this.particles.length < 1600) {
      const n = d.blimp ? 4 : 2;
      for (let i = 0; i < n; i++) {
        const a = b.hitA + Math.PI + (Math.random() - 0.5) * 1.6, sp = 70 + Math.random() * 90;
        this.part(b.x - Math.cos(b.hitA) * d.size * 0.7, b.y - Math.sin(b.hitA) * d.size * 0.7, Math.cos(a) * sp, Math.sin(a) * sp, 0.22, 2.4, 0, i ? d.color : '#fff6c8', 1, 0, 3, true, a, 0);
      }
      if (!d.blimp) this.part(b.x, b.y, 0, 0, 0.1, d.size * 0.9, d.size * 1.5, '#ffffff', 4, 0, 0, true);
    }
    if (b.hp > 0 && tw && !this.dot) { this.hitFx(b, type); if (amt >= 3 && this.particles.length < 1400) this.heavyHitFx(b, type, amt); }
    if ((b.tr & TR_BACK) && !b.backUsed) { b.backUsed = true; b.backT = 1.0; }
    // drawbridge maps: a hit balloon can tumble off the open bridge
    if (b.hp > 0 && tw && !this.dot && !d.blimp) {
      const P = this.map.paths[b.lane];
      if (P.mode === 'shortcut' && P.divergent && this.branchOpen(b.lane) && Math.random() < 0.14) {
        const di = b.dist / 2;
        if (di > P.divergent[0] + 4 && di < P.divergent[1] - 4) {
          b.plunge = true; b.hp = 0;
          this.text(b.x, b.y - d.size - 8, 'PLUNGE!', '#9fe8ff', 13);
          this.ring(b.x, b.y, 6, 34, 0.45, '#7fd0ff', 3, true);
        }
      }
    }
    if (tw) tw.pops += Math.min(amt, b.hp + amt);
    if (b.hp <= 0) this.popBalloon(b, -b.hp, type, tw, s);
    return 1;
  }

  popBalloon(b: Balloon, overflow: number, type: DmgType, tw: Tower | null, s?: Stats) {
    b.dead = true;
    if (this.momentsOn && b.def.children.length === 0) {
      if (b.line === this.bountyLine) { const amt = Math.round((100 + this.round * 14) * this.rewardMul); this.bountyLine = -1; this.cash += amt; this.text(b.x, b.y - 24, 'BOUNTY +$' + amt, '#ffd23a', 22); this.ring(b.x, b.y, 6, 70, 0.6, '#ffd23a', 5, true); audio.play('fanfare', 0.6); this.st('bounty'); }
      if (b.line === this.escortLine) { const amt = Math.round((70 + this.round * 8) * this.rewardMul); this.escortLine = -1; this.cash += amt; this.text(b.x, b.y - 24, 'ESCORT DOWN +$' + amt, '#9dff9d', 20); audio.play('fanfare', 0.5); }
    }
    const d = b.def;
    const p = this.round / this.total;
    const mul = (this.diff.id === 'expert' && p > 0.6) || (this.diff.id === 'hard' && p > 0.8) || this.freeplay ? 0.5 : 1;
    if (d.ghostFx) { this.ring(b.x, b.y, 4, d.size * 1.8, 0.25, '#aef6ff', 2, true); audio.play('tick', 0.5); return; }
    if (d.fake) {
      this.ring(b.x, b.y, 4, d.size * 2, 0.3, '#ffe0a0', 2, true); this.text(b.x, b.y - d.size - 6, 'FAKE', '#ffe0a0', 11); audio.play('tick', 0.5);
      for (let i = 0; i < 6; i++) this.part(b.x, b.y, (Math.random() - 0.5) * 120, (Math.random() - 0.5) * 120, 0.4, 3, 0, '#ffe0a0', 1, 0, 2, true);
      return;
    }
    if (d.pair && b.link) {
      const o = this.balloons.find((q) => q.uid === b.link && !q.dead);
      if (o) {
        const plen = this.map.paths[o.lane].len;
        o.link = 0; o.dist = Math.min(plen - 2, o.dist + 150); o.hitT = 0.2;
        this.lightning(b.x, b.y, o.x, o.y, '#ff6ad0', 3, 0.3); this.ring(o.x, o.y, 6, 40, 0.4, '#ff6ad0', 3, true);
        this.text(o.x, o.y - o.def.size - 8, 'YANK!', '#ff6ad0', 13); audio.play('zap', 0.5);
      }
    }
    if (d.chain || d.domino) {
      let n = 0;
      for (const o of this.balloons) {
        if (o.dead || o === b || o.def.ghostFx || o.def.fake || o.chained) continue;
        if (d.domino ? !(o.def.chain || o.def.domino) : !d.chain!.includes(o.def.id)) continue;
        if (Math.hypot(o.x - b.x, o.y - b.y) > (d.domino ? 120 : 95)) continue;
        o.chained = true; this.chainQ.push({ b: o, t: 0.09 + n * 0.012, sx: b.x, sy: b.y, tw }); n++;
        if (n >= 40) break;
      }
      this.ring(b.x, b.y, 6, d.domino ? 120 : 95, 0.4, d.domino ? '#ffffff' : d.color, 3, true);
      if (n) { this.text(b.x, b.y - d.size - 10, 'CHAIN x' + n, d.domino ? '#ffffff' : d.color, 12); audio.play('boom', 0.25); }
    }
    if (b.para > 0 && !d.blimp) {
      for (let k = 0; k < b.para; k++) {
        const pz = this.spawnBalloon('parasite', b.lane, Math.max(0, b.dist - k * 9), false, false, false, b.line);
        pz.forkMask = b.forkMask; pz.popIn = 1; pz.kx = k - (b.para - 1) / 2; pz.sapT = 0.9;
      }
      this.text(b.x, b.y - d.size - 12, 'PARASITES!', '#9aff6a', 12);
    }
    { const pay = d.cash * mul * this.popTaper() * this.compress * (this.restrict === 'lean' ? 0.5 : 1) * (this.mods.noIncome ? 0 : (this.mods.popMul ?? 1)) * this.perk.pop * (this.evSet.has('lucky') ? 1.5 : 1); this.cash += this.skim(pay); this.roundPopCash += pay; }
    this.pops++;
    { const fx = this.fx; fx.silence = 0; fx.burstN++; fx.binAcc++; const path = this.map.paths[b.lane]; if (path) { const rem = path.len - b.dist; if (rem > 0 && rem < fx.closest) fx.closest = rem; } if (d.hp > fx.bigPop) fx.bigPop = d.hp; this.cnt('popRbe', d.rbe ?? 1); }
    this.st('pop:' + d.id); if (b.gold) this.st('popGold'); if (b.camo) this.st('popCamo'); if (this.isCeramic(b)) this.st('popCeramic');
    if ((d.thief || d.hoard) && b.stolen > 0) {
      const vb = this.vaulted(b.x, b.y);
      const back = Math.round(b.stolen * (d.hoard ? 1.5 : 1.25)) + (vb > 0 ? Math.round(40 * vb) : 0);
      this.cash += back; this.text(b.x, b.y - d.size - 14, '+$' + back + ' RECOVERED', '#ffe066', 14);
      for (let i = 0; i < 14; i++) this.part(b.x, b.y, (Math.random() - 0.5) * 240, -80 - Math.random() * 160, 0.9, 5, 5, '#ffd23a', 6, 320, 0.5);
      audio.play('coin');
    }
    if (d.bomber) {
      let n = 0;
      for (const t of this.towers) {
        if (Math.hypot(t.x - b.x, t.y - b.y) <= d.bomber + t.s.size) {
          if (this.blocks(t)) continue;
          this.disable(t, 3.2, '#ffb24a'); n++;
          this.lightning(b.x, b.y, t.x, t.y, '#ffb24a', 2.4, 0.35);
          this.ring(t.x, t.y, 8, t.s.size + 22, 0.5, '#ff9a2a', 3, true);
        }
      }
      this.ring(b.x, b.y, 10, d.bomber, 0.5, '#ff7a2a', 4, true);
      this.explosion(b.x, b.y, 38, 'fire', false);
      audio.play('boom', 0.6); if (n) { audio.play('zap'); this.text(b.x, b.y - 24, 'SHORT-CIRCUIT!', '#ffb24a', 13); }
      this.shake = Math.max(this.shake, 3);
    }
    if (d.echo) {
      const g = this.spawnBalloon('echoghost', b.lane, b.dist, false, false, false, b.line);
      g.forkMask = b.forkMask;
      this.ring(b.x, b.y, 4, d.size * 2.2, 0.4, '#7ff0ff', 2.5, true);
    }
    if (d.storm || (d.id === 'behemoth' && b.phase >= 2)) this.uncloak();
    if (d.mini) { this.say(`${d.name} down!`, 2.5); audio.play('fanfare', 0.6); }
    if (b.gold) {
      const bonus = Math.round((d.hp > 1 ? 8 : 4) * this.compress);
      this.cash += bonus; this.text(b.x, b.y - 16, '+$' + bonus, '#ffe066', 14);
      for (let i = 0; i < 8; i++) this.part(b.x, b.y, (Math.random() - 0.5) * 160, -60 - Math.random() * 120, 0.8, 5, 5, '#ffd23a', 6, 300, 0.5);
      audio.play('coin');
    }
    if (this.comboT > 0) this.combo++; else this.combo = 1;
    this.comboT = this.comboMode === 'rare' ? 0.8 : this.comboMode === 'light' ? 1.0 : 1.15; if (this.combo > this.roundCombo) this.roundCombo = this.combo;
    if (this.momentsOn && !this.momOff.has('combo') && this.comboMode !== 'off' && (this.comboMode === 'classic' ? this.combo >= 10 && this.combo % 10 === 0 : this.combo === (this.comboMode === 'rare' ? 40 : 25))) this.comboReward(b.x, b.y);
    if (this.combo >= 5 && this.combo % 5 === 0) { this.text(b.x, b.y - 30, 'x' + this.combo + ' COMBO!', '#ffe066', 18 + Math.min(10, this.combo / 5)); this.ring(b.x, b.y, 8, 60 + this.combo, 0.5, '#ffe066', 4, true); for (let i = 0; i < 10; i++) this.part(b.x, b.y, (Math.random() - 0.5) * 260, -80 - Math.random() * 180, 0.9, 6, 4, ['#ffd23a', '#ff6ac8', '#4ad8ff', '#7aff9a'][i % 4], 14, 300, 0.4, true, Math.random() * 6, 6); }
    if (b.def.blimp) { this.hitStopT = Math.max(this.hitStopT, 0.22); this.shake = Math.max(this.shake, 16); this.text(b.x, b.y - b.def.size - 18, b.def.name.toUpperCase() + ' DOWN!', '#ffe066', 22); for (let i = 0; i < 40; i++) this.part(b.x, b.y, (Math.random() - 0.5) * 520, -120 - Math.random() * 360, 1.4, 7, 5, ['#ffd23a', '#ff6ac8', '#4ad8ff', '#7aff9a', '#ffffff'][i % 5], 14, 420, 0.4, true, Math.random() * 6, 8); }
    this.popFx(b);
    if (b.plunge) { for (let i = 0; i < 8; i++) this.part(b.x, b.y, (Math.random() - 0.5) * 80, 40 + Math.random() * 120, 0.7, 4, 1, '#9fe8ff', 1, 400, 1); return; }
    let first = true;
    let kids = d.children;
    if (d.decoy) {
      // become a copy of the nearest balloon ahead on the same track
      let near: Balloon | null = null, nd = 280;
      for (const o of this.balloons) {
        if (o.dead || o === b || o.lane !== b.lane || o.def.ghostFx || o.def.decoy) continue;
        const dd = o.dist - b.dist;
        if (dd > 0 && dd < nd) { nd = dd; near = o; }
      }
      const cid = near ? (near.def.blimp ? 'ceramic' : near.def.id) : 'pink';
      kids = [cid];
      this.ring(b.x, b.y, 4, d.size * 2.2, 0.4, '#c8b0ff', 2.5, true);
      this.text(b.x, b.y - d.size - 8, '?', '#c8b0ff', 16);
    }
    const n = kids.length;
    for (let i = 0; i < n; i++) {
      const cid = kids[i];
      const c = this.spawnBalloon(cid, b.lane, Math.max(0, b.dist - (i - (n - 1) / 2) * (d.blimp ? 18 : 7)), b.camo, b.regen, false, b.line);
      if (d.blimp) c.dist = Math.max(0, b.dist + (Math.random() - 0.5) * d.size);
      c.markT = b.markT; c.markF = b.markF;
      c.slowT = b.slowT; c.slowF = b.slowF; c.stunT = d.blimp ? 0 : b.stunT * 0.5; c.forkMask = b.forkMask;
      c.popIn = 1; c.kx = n > 1 ? (i - (n - 1) / 2) / Math.max(1, (n - 1) / 2) : (Math.random() < 0.5 ? -0.6 : 0.6);
      if (d.blimp) { c.sx = b.x - c.x; c.sy = b.y - c.y; c.kx *= 1.6; }
      if (i < 6) this.ring(c.x, c.y, d.size * 0.3, c.def.size * 1.9, 0.32, c.def.color, 2.5, true); c.pmask = b.pmask; c.under = b.under;
      if (b.tr && !d.blimp) { c.tr = b.tr; c.backUsed = b.backUsed; c.backT = b.backT; c.formShield = !!(b.tr & TR_FORM); c.shyState = b.shyState; c.shyT = b.shyT; c.sprintT = b.sprintT; }
      if (b.stormCamo) c.stormCamo = true;
      if (b.burnT > 0) { c.burnT = b.burnT; c.burnDps = b.burnDps; c.burnSrc = b.burnSrc; }
      if (first && overflow > 0 && !d.blimp) {
        first = false;
        this.damage(c, overflow, type, tw, undefined);
      }
    }
  }

  popFx(b: Balloon) {
    const d = b.def;
    const lite = this.particles.length > 1400;     // thin out the show when the screen is already busy
    if (d.blimp) {
      const R = d.size, X = b.x, Y = b.y;
      const dark = '#2a2622';
      audio.play('blimpPop');
      this.hitStopT = Math.max(this.hitStopT, 0.07 + Math.min(0.06, d.size / 900));
      this.part(X, Y, 0, 0, 0.14, R * 1.1, R * 1.7, '#ffd890', 4, 0, 0, true);
      this.explosion(X, Y, R * 1.0, 'fire', false);
      this.ring(X, Y, R * 0.3, R * 2.8, 0.55, '#ffc880', 4, true);
      this.ring(X, Y, R * 0.5, R * 3.4, 0.8, 'rgba(255,170,90,0.4)', 2, true);
      const nd = lite ? 10 : 20;
      for (let i = 0; i < nd; i++) {
        const a = Math.random() * 6.28, sp = 120 + Math.random() * 300;
        this.part(X + Math.cos(a) * R * 0.3, Y + Math.sin(a) * R * 0.2, Math.cos(a) * sp, Math.sin(a) * sp - 60, 1.1 + Math.random() * 0.8, 4 + Math.random() * 6, 3, i % 3 === 0 ? dark : i % 2 ? d.color : d.color2, 1, 460, 1.1, false, a, (Math.random() - 0.5) * 16);
      }
      for (let i = 0; i < (lite ? 6 : 14); i++) {
        const a = Math.random() * 6.28, sp = 300 + Math.random() * 380;
        this.part(X, Y, Math.cos(a) * sp, Math.sin(a) * sp, 0.25 + Math.random() * 0.3, 2.6, 0, i % 3 ? '#ffd27a' : '#ffffff', 12, 320, 1.6, true);
      }
      for (let i = 0; i < (lite ? 6 : 14); i++) {
        const a = Math.random() * 6.28, sp = 50 + Math.random() * 220;
        this.part(X, Y, Math.cos(a) * sp, Math.sin(a) * sp, 1.1 + Math.random() * 0.9, 3.6, 0, i % 2 ? '#ffb040' : '#ff7a2a', 13, -50, 1, true);
      }
      for (let i = 0; i < (lite ? 4 : 9); i++) {
        const a = Math.random() * 6.28, sp = 30 + Math.random() * 120;
        this.part(X + Math.cos(a) * R * 0.4, Y + Math.sin(a) * R * 0.3, Math.cos(a) * sp, Math.sin(a) * sp - 26, 1.3 + Math.random() * 1.0, R * 0.35, R * 0.95, 'rgba(46,42,42,0.5)', 2, -14, 1);
      }
      this.later(0.11, () => { this.explosion(X + (Math.random() - 0.5) * R, Y + (Math.random() - 0.5) * R * 0.6, R * 0.5, 'fire', false); audio.play('boom', 0.5); });
      this.later(0.24, () => { this.explosion(X + (Math.random() - 0.5) * R * 1.2, Y + (Math.random() - 0.5) * R * 0.8, R * 0.4, 'gold', false); });
      this.shake = Math.max(this.shake, d.size / 5);
      return;
    }
    const big = d.hp > 1;
    audio.play(big ? 'popBig' : 'pop');
    const S = d.size, X = b.x, Y = b.y;
    const rainbow = d.visual === 'rainbow', glass = d.visual === 'glass';
    const RB = ['#ff4a4a', '#ffd23a', '#4aff6a', '#4ab0ff', '#c04aff'];
    // core flash and crisp + soft shockwaves
    this.part(X, Y, 0, 0, 0.1, S * 1.5, S * 0.6, '#ffffff', 4, 0, 0, true);
    this.ring(X, Y, S * 0.4, S * 2.1, 0.22, '#ffffff', 3, true);
    this.ring(X, Y, S * 0.5, S * 2.9, 0.34, rainbow ? RB[(Math.random() * 5) | 0] : d.color, big ? 3.5 : 2, true);
    this.part(X, Y, 0, 0, 0.4, S * 0.8, S * 2.2, 'rgba(255,255,255,0.3)', 2, 0, 0);
    // latex shards in the balloon's own colours, tumbling under gravity
    const ns = (big ? 11 : 7) * (lite ? 0.6 : 1);
    for (let i = 0; i < ns; i++) {
      const a = Math.random() * 6.28, sp = 90 + Math.random() * 190;
      const col = rainbow ? RB[i % 5] : glass ? '#e4fbff' : i % 3 === 0 ? d.color2 : d.color;
      this.part(X, Y, Math.cos(a) * sp, Math.sin(a) * sp - 40, 0.55 + Math.random() * 0.35, S * (0.2 + Math.random() * 0.16), S * 0.1, col, glass ? 15 : 11, 380, 1.8, false, Math.random() * 6.28, (Math.random() - 0.5) * 20);
    }
    // sparkle stars + speed streaks
    for (let i = 0; i < (lite ? 3 : big ? 7 : 5); i++) {
      const a = Math.random() * 6.28, sp = 30 + Math.random() * 110;
      this.part(X, Y, Math.cos(a) * sp, Math.sin(a) * sp - 20, 0.42 + Math.random() * 0.3, 5 + Math.random() * 3, 0, rainbow ? RB[i % 5] : i % 2 ? '#ffffff' : d.color2, 14, -30, 1.5, true, Math.random() * 6, 5);
    }
    for (let i = 0; i < (lite ? 2 : 4); i++) {
      const a = Math.random() * 6.28, sp = 240 + Math.random() * 140;
      this.part(X, Y, Math.cos(a) * sp, Math.sin(a) * sp, 0.15 + Math.random() * 0.08, 2.4, 0, rainbow ? RB[i % 5] : d.color, 12, 0, 4, true);
    }
    // per-type flourishes so each balloon pops in character
    {
      const R = Math.random, v = d.visual;
      if (v === 'lead') { this.part(X, Y + 4, 0, 0, 0.6, S * 0.6, S * 2.2, 'rgba(150,150,160,0.4)', 2, 0, 1); for (let i = 0; i < 5; i++) { const a = Math.random() * 6.28; this.part(X, Y, Math.cos(a) * 160, Math.sin(a) * 160 - 30, 0.35, 2.4, 0, '#e8ecf6', 12, 300, 2, true); } }
      else if (v === 'zebra') { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28, sp = 150 + R() * 80; this.part(X, Y, Math.cos(a) * sp, Math.sin(a) * sp - 30, 0.5, S * 0.3, S * 0.1, i % 2 ? '#ffffff' : '#1d1d24', 11, 380, 1.8, false, R() * 6, (R() - 0.5) * 18); } }
      else if (v === 'gilded' || d.id === 'gold') { for (let i = 0; i < 6; i++) { const a = R() * 6.28; this.part(X, Y, Math.cos(a) * 130, Math.sin(a) * 130 - 80, 0.7, 4, 2, '#ffd23a', 13, 420, 1.2, true); } }
      else if (v === 'regen') { for (let i = 0; i < 5; i++) { this.part(X + (R() - 0.5) * S * 2, Y, (R() - 0.5) * 30, -50 - R() * 40, 0.7, 6, 0, '#7bff9a', 14, -10, 1, true, R() * 6, 4); } }
      else if (v === 'speed') { for (let i = 0; i < 5; i++) { const a = b.hitA + Math.PI + (R() - 0.5) * 0.5; this.part(X, Y, Math.cos(a) * 380, Math.sin(a) * 380, 0.22, 2.6, 0, '#ffe066', 12, 0, 3, true); } }
      else if (v === 'ghost') { for (let i = 0; i < 4; i++) this.part(X + (R() - 0.5) * S, Y, (R() - 0.5) * 24, -40 - R() * 30, 0.9, 8, 14, 'rgba(210,220,255,0.35)', 2, -20, 1); }
      else if (v === 'armored') { for (let i = 0; i < 4; i++) { const a = R() * 6.28; this.part(X, Y, Math.cos(a) * 140, Math.sin(a) * 140 - 40, 0.6, 4, 2, '#8a92a4', 11, 420, 1.5, false, R() * 6, 14); } }
    }
    if (d.visual === 'glass') { audio.play('clink'); for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28; this.part(X, Y, Math.cos(a) * 200, Math.sin(a) * 200, 0.45, 2, 0, '#ffffff', 12, 200, 2, true); } }
    if (this.isCeramic(b) && d.id !== 'splitter') for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28, sp = 80 + Math.random() * 140; this.part(X, Y, Math.cos(a) * sp, Math.sin(a) * sp - 50, 0.7, 4 + Math.random() * 3, 2, i % 2 ? '#c9a07a' : '#e8d2b8', 1, 420, 1.2, false, a, (Math.random() - 0.5) * 18); }
  }

  /** Muzzle flash, kick and smoke at the moment a tower fires. */
  private muzzleFx(t: Tower) {
    if (this.particles.length > 1700) return;
    const q = this.particles.length > 1100 ? 0.5 : 1;
    const a = t.angle, size = t.s.size, glow = t.def.look.glow;
    const tx = t.x + Math.cos(a) * size * 0.85, ty = t.y + Math.sin(a) * size * 0.85;
    const R = Math.random;
    const spark = (n: number, spread: number, lo: number, hi: number, col: string, life: number) => {
      for (let i = 0; i < n * q; i++) { const aa = a + (R() - 0.5) * spread, sp = lo + R() * (hi - lo); this.part(tx, ty, Math.cos(aa) * sp, Math.sin(aa) * sp, life * (0.7 + R() * 0.6), 2.2, 0, col, 12, 180, 2.2, true); }
    };
    // per-weapon flourishes on top of the category flash
    {
      const head = t.def.look.head, ca = Math.cos(a), sa = Math.sin(a);
      const casing = () => this.part(t.x + Math.cos(a + 1.57) * size * 0.45, t.y + Math.sin(a + 1.57) * size * 0.45, Math.cos(a + 1.57) * (70 + R() * 50), -50 - R() * 40, 0.6, 3.2, 2, '#e8c25a', 11, 520, 1, false, R() * 6, (R() - 0.5) * 24);
      if (head === 'gatling') { if (R() < 0.8) casing(); }
      else if (head === 'sniper') { casing(); spark(2, 0.04, 800, 1100, '#ffffff', 0.09); }
      else if (head === 'cannon' || head === 'mortar' || head === 'rocket' || head === 'xbow') {
        this.part(t.x - ca * size * 0.5, t.y - sa * size * 0.5, -ca * 50, -sa * 50, 0.7, 8, 24, 'rgba(120,112,104,0.45)', 2, -6, 1);
        spark(5, 0.55, 220, 520, '#ff9a3a', 0.2);
        this.shake = Math.max(this.shake, head === 'mortar' ? 1.4 : 0.8);
      }
      else if (head === 'coil' || head === 'spire' || head === 'prism' || head === 'plasma' || head === 'void') { this.ring(tx, ty, 28, 4, 0.2, glow, 2, true); }
      else if (head === 'rail') { spark(4, 0.08, 700, 1000, '#9affff', 0.1); this.ring(tx, ty, 3, 30, 0.2, '#9affff', 2, true); }
      // big-upgrade capstones announce themselves: a ring in the path's colour, plus sparks at tier 4
      const mt = Math.max(t.tiers[0], t.tiers[1], t.tiers[2]);
      if (mt >= 3) {
        const pi = t.tiers[0] >= t.tiers[1] && t.tiers[0] >= t.tiers[2] ? 0 : t.tiers[1] >= t.tiers[2] ? 1 : 2;
        const pcol = ['#ffd23a', '#5affc8', '#ff6aff'][pi];
        this.ring(tx, ty, 4, 14 + mt * 5, 0.24, pcol, 2, true);
        if (mt >= 4) for (let i = 0; i < 3 * q; i++) { const aa = a + (R() - 0.5) * 1.2; this.part(tx, ty, Math.cos(aa) * 220, Math.sin(aa) * 220, 0.22, 2.4, 0, pcol, 12, 60, 2.4, true); }
      }
    }
    switch (t.def.cat) {
      case 'ranged':
        this.part(tx, ty, 0, 0, 0.09, 11, 3, '#fff0b8', 4, 0, 0, true);
        spark(3, 0.7, 200, 380, '#ffe9a0', 0.13);
        if (R() < 0.6) this.part(tx, ty, Math.cos(a) * 30, Math.sin(a) * 30 - 18, 0.55, 3, 10, 'rgba(200,200,200,0.3)', 2, -6, 1.2);
        break;
      case 'siege':
        this.part(tx, ty, 0, 0, 0.12, 20, 4, '#ffd070', 4, 0, 0, true);
        spark(5, 1.0, 160, 420, '#ffcf70', 0.18);
        this.part(tx, ty, Math.cos(a) * 24, Math.sin(a) * 24 - 10, 0.8, 7, 22, 'rgba(96,90,86,0.5)', 2, -10, 1);
        this.part(t.x, t.y + size * 0.4, 0, 0, 0.5, 8, 20, 'rgba(210,190,150,0.35)', 2, 0, 1);
        this.ring(t.x, t.y + size * 0.55, 4, size * 1.5, 0.3, 'rgba(230,210,170,0.7)', 3, false);
        break;
      case 'arcane':
        this.part(tx, ty, 0, 0, 0.14, 14, 4, glow, 4, 0, 0, true);
        this.ring(tx, ty, 3, 22, 0.3, glow, 2, true);
        for (let i = 0; i < 4 * q; i++) { const aa = R() * 6.28; this.part(tx, ty, Math.cos(aa) * 60, Math.sin(aa) * 60 - 20, 0.5, 5.5, 0, i % 2 ? '#ffffff' : glow, 14, -20, 1.4, true, R() * 6, 5); }
        break;
      case 'tech':
        this.part(tx, ty, 0, 0, 0.08, 9, 3, '#bffcff', 4, 0, 0, true);
        spark(4, 1.6, 140, 320, '#7affea', 0.12);
        if (R() < 0.5) this.part(t.x, t.y - 4, (R() - 0.5) * 20, -40, 0.3, 2, 0, '#fff7a0', 12, 0, 1, true);
        break;
      case 'area':
        this.ring(t.x, t.y, size * 0.5, size * 1.8, 0.35, glow, 3, true);
        for (let i = 0; i < 4 * q; i++) { const aa = i * 1.57 + R(); this.part(t.x, t.y, Math.cos(aa) * 90, Math.sin(aa) * 90, 0.4, 5, 0, glow, 14, 0, 2, true, R() * 6, 4); }
        break;
      case 'support':
        for (let i = 0; i < 3 * q; i++) this.part(t.x + (R() - 0.5) * size, t.y - size * 0.3, (R() - 0.5) * 30, -60 - R() * 40, 0.6, 5, 0, i % 2 ? '#fff6c0' : glow, 14, -10, 1, true, R() * 6, 4);
        break;
    }
  }

  /** Extra punch for big hits: a shock ring and a fan of sparks in the damage type's colour. */
  private heavyHitFx(b: Balloon, type: DmgType, amt: number) {
    const col = { sharp: '#fff3c8', explosive: '#ffb05a', freeze: '#bff4ff', magic: '#e08aff', energy: '#8affff', normal: '#ffffff' }[type] ?? '#ffffff';
    const X = b.x, Y = b.y, S = b.def.size, k = Math.min(1.8, 0.8 + amt * 0.04), R = Math.random;
    this.ring(X, Y, S * 0.5, S * (2.2 + k), 0.26, col, 3, true);
    const n = Math.round(5 + Math.min(6, amt * 0.3));
    for (let i = 0; i < n; i++) { const a = b.hitA + Math.PI + (R() - 0.5) * 2.2, sp = 160 + R() * 240; this.part(X, Y, Math.cos(a) * sp, Math.sin(a) * sp, 0.2 + R() * 0.12, 2.6, 0, col, 12, 120, 2.5, true); }
    if (amt >= 60) { this.hitStopT = Math.max(this.hitStopT, 0.03); this.shake = Math.max(this.shake, 1); }   // routine pops stay quiet; blimps, bosses and Legends get the big juice
  }

  /** Impact flavour by damage type: kept small because hits are frequent. */
  private hitFx(b: Balloon, type: DmgType) {
    if (this.particles.length > 1500) return;
    const d = b.def, X = b.x, Y = b.y, R = Math.random, back = b.hitA + Math.PI;
    switch (type) {
      case 'sharp':
        for (let i = 0; i < 3; i++) { const a = back + (R() - 0.5) * 1.1, sp = 180 + R() * 160; this.part(X, Y, Math.cos(a) * sp, Math.sin(a) * sp, 0.14, 2.2, 0, '#fff3c8', 12, 200, 2, true); }
        if (d.immune.includes('sharp') || d.visual === 'lead') { this.part(X, Y, 0, 0, 0.16, 7, 2, '#ffffff', 4, 0, 0, true); this.ring(X, Y, 2, d.size * 1.2, 0.18, '#dfe6f4', 1.5, true); }   // pings off armour
        break;
      case 'explosive':
        this.part(X, Y, 0, 0, 0.14, d.size * 1.0, d.size * 0.3, '#ffb05a', 4, 0, 0, true);
        this.part(X, Y - 4, (R() - 0.5) * 20, -24, 0.55, 5, 13, 'rgba(90,84,80,0.4)', 2, -10, 1);
        for (let i = 0; i < 2; i++) this.part(X, Y, (R() - 0.5) * 120, -40 - R() * 70, 0.5, 3, 0, '#ff9a3a', 13, 200, 1, true);
        break;
      case 'freeze':
        for (let i = 0; i < 3; i++) { const a = R() * 6.28, sp = 60 + R() * 90; this.part(X, Y, Math.cos(a) * sp, Math.sin(a) * sp - 20, 0.5, 4.5, 1.5, '#d6f6ff', 15, 220, 1.4, false, R() * 6, 10); }
        this.ring(X, Y, 3, d.size * 1.4, 0.25, '#bff4ff', 2, true);
        this.part(X, Y, 0, 0, 0.3, 5, d.size * 1.3, 'rgba(210,244,255,0.25)', 2, 0, 0);
        break;
      case 'magic':
        for (let i = 0; i < 3; i++) { const a = R() * 6.28; this.part(X, Y, Math.cos(a) * 70, Math.sin(a) * 70 - 20, 0.5, 5.5, 0, i % 2 ? '#ffffff' : '#e08aff', 14, -20, 1.5, true, R() * 6, 5); }
        this.ring(X, Y, 3, d.size * 1.5, 0.28, '#d080ff', 2, true);
        break;
      case 'energy':
        this.lightning(X, Y, X + (R() - 0.5) * 50, Y + (R() - 0.5) * 50, '#8affff', 1.6, 0.1);
        this.part(X, Y, 0, 0, 0.1, d.size * 0.9, d.size * 0.3, '#9affff', 4, 0, 0, true);
        break;
      default:
        for (let i = 0; i < 2; i++) { const a = back + (R() - 0.5) * 1.6; this.part(X, Y, Math.cos(a) * 90, Math.sin(a) * 90, 0.2, 3, 1, '#ffffff', 0, 120, 2); }
    }
  }

  // ───────────── Spatial grid ─────────────
  private rebuildGrid() {
    for (const c of this.grid) c.length = 0;
    for (const b of this.balloons) {
      if (b.dead || b.under || b.dig) continue;
      const cx = Math.floor(b.x / 64), cy = Math.floor(b.y / 64);
      if (cx < 0 || cy < 0 || cx >= this.gcols || cy >= this.grows) continue;
      this.grid[cy * this.gcols + cx].push(b);
    }
  }
  query(x: number, y: number, r: number, out: Balloon[]): Balloon[] {
    out.length = 0;
    const x0 = Math.max(0, Math.floor((x - r - 40) / 64)), x1 = Math.min(this.gcols - 1, Math.floor((x + r + 40) / 64));
    const y0 = Math.max(0, Math.floor((y - r - 40) / 64)), y1 = Math.min(this.grows - 1, Math.floor((y + r + 40) / 64));
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      for (const b of this.grid[cy * this.gcols + cx]) {
        if (b.dead) continue;
        const dx = b.x - x, dy = b.y - y, rr = r + b.def.size;
        if (dx * dx + dy * dy <= rr * rr) out.push(b);
      }
    }
    return out;
  }
  private qbuf: Balloon[] = [];
  private qbuf2: Balloon[] = [];

  /** Balloon types and counts coming next round (for the preview). */
  /** Forecaster: how many upcoming rounds to show (1 = just the next). */
  get foresight() { let f = 1; for (const t of this.towers) if (t.s.foresight > f) f = t.s.foresight; return Math.floor(f); }
  nextRoundPreview(ahead = 0): { type: string; count: number }[] {
    const plan = this.schedule[this.round + ahead];
    if (!plan) return [];
    const m = new Map<string, number>();
    for (const g of plan.groups) m.set(g.type, (m.get(g.type) ?? 0) + g.count);
    return [...m].map(([type, count]) => ({ type, count })).sort((a, b) => BALLOONS[b.type].rbe - BALLOONS[a.type].rbe);
  }

  progress(b: Balloon) { return b.dist / this.map.paths[b.lane].len; }

  pickTarget(t: Tower, range: number, exclude?: Set<number>): Balloon | null {
    const list = range > 5000 ? this.balloons : this.query(t.x, t.y, range, this.qbuf);
    let best: Balloon | null = null, bestV = -Infinity;
    const sight = this.map.sight, direct = !!sight?.length && DIRECT_ATTACKS.has(t.s.attack);
    for (const b of list) {
      if (b.dead || b.under || b.dig || (b.def.fake && b.revealed) || (b.camo && !t.eCamo && b.exposedT <= 0) || b.x < -10 || b.y < -10 || b.x > W + 10 || b.y > H + 10) continue;
      if (exclude && exclude.has(b.uid)) continue;
      if (direct && lineBlocked(sight, t.x, t.y, b.x, b.y)) continue;
      let v = 0;
      switch (t.target) {
        case 'first': v = this.progress(b); break;
        case 'last': v = -this.progress(b); break;
        case 'strong': v = b.def.rbe * 10 + this.progress(b); break;
        case 'close': v = -Math.hypot(b.x - t.x, b.y - t.y); break;
      }
      if (this.taunters.length) for (const k of this.taunters) if (Math.hypot(b.x - k.x, b.y - k.y) <= k.e.range) { v += 1e6; break; }
      if (v > bestV) { bestV = v; best = b; }
    }
    return best;
  }

  // ───────────── Buffs ─────────────
  private computeBuffs() {
    const rustOld = new Set<number>();
    if (this.evSet.has('rust')) { const by = [...this.towers].sort((a, b) => a.uid - b.uid); by.slice(0, Math.max(1, Math.ceil(by.length * 0.4))).forEach((q) => rustOld.add(q.uid)); }
    for (const t of this.towers) {
      const e = { ...t.s };
      let bRate = 0, bDmg = 0, bPierce = 0, bRange = 0, bBlimp = 0, camo = t.s.camo, lead = false, disc = 0, bHaste = 0;
      for (const o of this.towers) {
        if (o === t) continue;
        const os = o.s;
        if (!(os.buffRate || os.buffDmg || os.buffPierce || os.buffRange || os.buffBlimp || os.grantCamo || os.grantLead || os.discount || os.haste)) continue;
        if (Math.hypot(o.x - t.x, o.y - t.y) > os.range + t.s.size * 0.5) continue;
        bRate = Math.max(bRate, os.buffRate); bDmg = Math.max(bDmg, os.buffDmg); bPierce = Math.max(bPierce, os.buffPierce);
        bRange = Math.max(bRange, os.buffRange); bBlimp = Math.max(bBlimp, os.buffBlimp); disc = Math.max(disc, os.discount);
        bHaste = Math.max(bHaste, os.haste);
        if (os.grantCamo) camo = true;
        if (os.grantLead) lead = true;
      }
      let gRange = 1, gRate = 1, dmgMul = 1;
      if (this.nightOn) gRange *= 0.88;
      if (this.sandOn) gRange *= 0.9;
      const ES = this.evSet;
      if (ES.size) {
        if (ES.has('fog')) gRange *= 0.8;
        if (ES.has('eclipse')) gRange *= 0.85;
        if (ES.has('heat')) gRate *= 1.15;
        if (ES.has('surge')) gRate *= 0.75;
        if (ES.has('static') && (t.s.ward > 0 || t.s.attack === 'net')) gRate *= 0.8;
        if (ES.has('rust')) {
          const st = this.evActive.find((q) => q.def.id === 'rust')?.start ?? 0;
          if (t.placedT >= st) gRate *= 0.85;
          else if (rustOld.has(t.uid)) dmgMul *= 0.8;
        }
      }
      for (const h of this.map.gadgets.hills) if (t.rail < 0 && Math.hypot(h.x - t.x, h.y - t.y) < h.r) { gRange *= 1.18; camo = true; break; }
      const pad = this.padOf(t);
      if (pad >= 0) { const bn = this.map.gadgets.pads[pad].bonus; if (bn === 'range') gRange *= 1.14; else if (bn === 'rate') gRate *= 0.86; }
      if (this.frenzyT > 0) gRate *= 0.74;
      if (this.storm && Math.hypot(t.x - this.storm.x, t.y - this.storm.y) < this.storm.r) gRate *= this.storm.good ? 0.78 : 1.3;
      e.rate = (t.s.rate / (1 + bRate)) * this.perk.rate * gRate;
      if (t.s.dmg > 0) e.dmg += bDmg + this.perk.dmg;
      if (t.s.pierce < 900) e.pierce += bPierce;
      if (t.s.range < 5000) e.range *= (1 + bRange) * this.perk.range * gRange;
      e.buffBlimp = bBlimp; e.hasteIn = bHaste;
      if (dmgMul !== 1 && e.dmg > 0) e.dmg *= dmgMul;
      if (this.evSet.has('tailwind')) e.projSpeed *= 1.3;
      if (lead && e.dmgType === 'sharp') e.dmgType = 'normal';
      t.eCamo = camo;
      t.discount = Math.min(0.35, disc);
      // retain own support values (e holds own buffs for aura logic)
      t.e = e;
    }
    this.taunters = this.towers.filter((q) => q.s.taunt > 0);
    this.buffDirty = false;
  }
  private taunters: Tower[] = [];

  // ───────────── Abilities ─────────────
  activate(uid: number, slot = 1) {
    const t = this.towers.find((x) => x.uid === uid);
    const abId = t ? (slot === 2 ? t.ab2 : t.s.ability) : '';
    if (!t || !abId || (slot === 2 ? t.ab2Cd : t.abilityCd) > 0 || (this.restrict === 'noAb' && this.roundActive)) return;
    if (abId === 'relocate') { this.startReloc(uid); return; }
    if (abId === 'advance' && this.debt > 0) { this.say(`Repay your Advance first ($${Math.ceil(this.debt)} left).`, 2.5); return; }
    if (slot === 2) t.ab2Cd = t.ab2Max; else t.abilityCd = t.abilityMax;
    this.abilityUses++;
    audio.play('ability');
    this.ring(t.x, t.y, 10, 120, 0.6, t.def.look.glow, 6, true);
    for (const o of this.towers) if (o !== t && o.s.haste > 0 && o.s.relayBoost > 0 && Math.hypot(o.x - t.x, o.y - t.y) <= o.s.range + t.s.size * 0.5) { t.overT = Math.max(t.overT, o.s.relayBoost); this.ring(t.x, t.y, 6, 50, 0.5, '#8fe8ff', 3, true); }
    switch (abId) {
      case 'barrage': t.barrageT = 6; break;
      case 'overcharge':
        for (const o of this.towers) if (Math.hypot(o.x - t.x, o.y - t.y) < t.s.range + 40) { o.overT = 8; this.ring(o.x, o.y, 5, 40, 0.5, '#ffe66b', 3, true); }
        break;
      case 'advance': {
        const amt = this.advanceAmount(); this.cash += amt; this.debt = Math.round(amt * 1.1);
        this.text(t.x, t.y - 40, 'ADVANCE +$' + amt, '#9be8ff', 22);
        this.say(`Advance: +$${amt}. You owe $${this.debt}; 40% of pop pay, round bonus, tower income and orchard crates goes to repay it.`, 5);
        for (let i = 0; i < 30; i++) this.part(t.x, t.y, (Math.random() - 0.5) * 260, -100 - Math.random() * 260, 1.2, 6, 6, '#9be8ff', 6, 400, 0.3);
        audio.play('coin');
        break;
      }
      case 'goldrush': {
        const amt = 400 + this.round * 25;
        this.cash += amt; this.text(t.x, t.y - 40, '+$' + amt, '#ffe066', 22);
        for (let i = 0; i < 40; i++) this.part(t.x, t.y, (Math.random() - 0.5) * 300, -100 - Math.random() * 300, 1.4, 7, 7, '#ffd23a', 6, 400, 0.3);
        audio.play('coin');
        break;
      }
      case 'meteor': {
        const targets = [...this.balloons].filter((b) => !b.dead && b.x > 0 && b.x < W).sort((a, b) => b.def.rbe - a.def.rbe).slice(0, 6);
        targets.forEach((b, i) => this.strikes.push({ x: b.x, y: b.y, t: 0, delay: 0.5 + i * 0.2, tw: t, big: i === 0 ? 3 : 1.5 }));
        break;
      }
      case 'blizzard':
        this.blizzardT = 3.5;
        for (const b of this.balloons) if (!b.dead && !b.def.noSlow) {
          if (b.def.blimp) { b.slowT = 4; b.slowF = 0.5; } else if (!b.def.immune.includes('freeze')) b.stunT = 3;
          b.frozen = 3;
        }
        audio.play('freeze');
        for (let i = 0; i < 120; i++) this.part(Math.random() * W, Math.random() * H, -40, 60, 2, 3, 2, '#ffffff', 0, 0, 0, true);
        break;
      case 'annihilate': {
        const tgt = [...this.balloons].filter((b) => !b.dead && b.x > 0).sort((a, b) => b.def.rbe - a.def.rbe)[0];
        if (tgt) {
          this.beams.push({ x1: t.x, y1: t.y, x2: tgt.x, y2: tgt.y, life: 0.6, max: 0.6, color: '#ff3a6a', w: 22, kind: 'laser' });
          this.damage(tgt, 6000, 'normal', t, undefined);
          this.explosion(tgt.x, tgt.y, 90, 'plasma');
        }
        break;
      }
      case 'timestop': this.timeStopT = 3.5; this.ring(W / 2, H / 2, 0, 900, 1, '#5affff', 8, true); break;
      case 'stormcall': {
        const live = this.balloons.filter((b) => !b.dead && b.x > 0 && b.x < W && b.y > 0 && b.y < H);
        for (let i = 0; i < 30; i++) {
          const b = live[Math.floor(Math.random() * live.length)];
          if (!b) break;
          setTimeout(() => {
            if (b.dead) return;
            this.lightning(b.x + (Math.random() - 0.5) * 60, -20, b.x, b.y, '#bfffff', 5, 0.3);
            this.damage(b, 40, 'normal', t, t.e);
            this.part(b.x, b.y, 0, 0, 0.2, 30, 60, '#bfffff', 4, 0, 0, true);
            audio.play('zap');
          }, i * 60 / this.speed);
        }
        this.shake = 6;
        break;
      }
      case 'minefield':
        for (let i = 0; i < 16 && t.spikeSpots.length; i++) {
          const sp = t.spikeSpots[Math.floor(Math.random() * t.spikeSpots.length)];
          this.spikes.push({ x: sp[0] + (Math.random() - 0.5) * 20, y: sp[1] + (Math.random() - 0.5) * 20, pierce: t.e.pierce * 2, life: 30, max: 30, tw: t, kind: t.def.proj, rot: Math.random() * 6, hit: new Set(), seed: Math.random() });
        }
        break;
      case 'hurricane':
        for (const b of this.balloons) if (!b.dead && (!b.def.blimp || t.s.pullBlimp)) b.dist = Math.max(0, b.dist - (b.def.blimp ? 60 : 220));
        for (let i = 0; i < 150; i++) this.part(Math.random() * W, Math.random() * H, -500, (Math.random() - 0.5) * 80, 0.8, 30, 2, 'rgba(220,240,255,0.5)', 7, 0, 0, true);
        audio.play('whoosh');
        break;
    }
    this.emit();
  }

  // ───────────── Main step ─────────────
  /** brief slow-motion on big moments (blimp pops, huge blasts) */
  hitStopT = 0;
  /** Toasts, banners and the round intro run on the wall clock, so they stay up exactly as long on every device: game speed, a slow frame rate or the build-drawer slowdown never shorten or stretch them. */
  private tickToasts(dtReal: number) {
    const d = Math.min(dtReal, 0.25);
    if (this.introT > 0) this.introT -= d;
    if (this.bannerT > 0) this.bannerT -= d;
    if (this.notices.length) { let gone = false; for (const n of this.notices) n.t -= d; const keep = this.notices.filter((n) => n.t > 0); if (keep.length !== this.notices.length) { this.notices = keep; gone = true; } if (gone) this.emit(); }
  }
  update(dtReal: number) {
    if (!this.paused) this.tickToasts(dtReal);
    if (this.hitStopT > 0) { this.hitStopT -= dtReal; dtReal *= 0.12; }
    const hold = this.buildOpen && !this.mods.rush ? this.buildPause : 'none';
    if (this.paused || this.over || hold === 'full') {
      // the world is frozen, but feedback the player just caused (an upgrade burst, a placement ring, floating text) must still play out, or it hangs over the tower
      if (!this.over) this.updateCosmetic(dtReal); else this.updateFx(0);
      return;
    }
    const steps = Math.max(1, Math.round(this.speed));
    if (this.slowT > 0) this.slowT -= Math.min(dtReal, 0.1);
    const dt = Math.min(dtReal, 1 / 30) * (hold === 'half' ? 0.25 : 1) * (this.speed < 1 ? this.speed : 1) * (this.slowT > 0 ? 0.3 : 1);
    if (steps > 1 && this.roundActive) this.fx.ffSaved += dt * (steps - 1) * steps / steps;
    for (let i = 0; i < steps; i++) this.step(dt);
    this.updateFx(dt * steps);
  }

  step(dt: number) {
    this.time += dt;
    this.stepFruit(dt);
    if (this.roundActive) {
      const fx = this.fx, nb = this.balloons.length;
      if (nb > fx.peakAlive) fx.peakAlive = nb;
      if (nb > fx.roundPeak) fx.roundPeak = nb;
      if (nb > 0) { fx.silence += dt; if (fx.silence > fx.silenceMax) fx.silenceMax = fx.silence; }
      fx.burstT += dt; if (fx.burstT >= 0.5) { if (fx.burstN > fx.burstMax) fx.burstMax = fx.burstN; fx.burstN = 0; fx.burstT = 0; }
      fx.binT += dt; if (fx.binT >= 1) { fx.binT -= 1; if (fx.bins.length < 1500) fx.bins.push(fx.binAcc); fx.binAcc = 0; }
      if (this.cash > fx.maxCash) fx.maxCash = this.cash;
    }
    for (const k in this.abCd) if (this.abCd[k] > 0) this.abCd[k] = Math.max(0, this.abCd[k] - dt * this.perks.ab);
    for (const t of this.towers) if (t.ab2Cd > 0) t.ab2Cd = Math.max(0, t.ab2Cd - dt * this.perks.ab * (1 + t.e.hasteIn));
    if (this.heroPlaced && ((this.heroTick += dt) > 0.5)) {
      this.heroTick = 0;
      for (const t of this.towers) if (isHero(t.def.id)) {
        const L = heroLevel(t.pops * this.perks.xp * this.heroXpMul);
        if (L > t.level) {
          t.level = L; this.refreshTower(t);
          this.text(t.x, t.y - 40, 'LEVEL ' + L, '#ffe066', 20); this.ring(t.x, t.y, 6, 90, 0.7, '#ffe066', 5, true); audio.play('upgrade', 0.8);
          if (L === 3 || L === 6) { this.say(HERO_BY_ID[t.def.id].quip + (L === 3 ? ' Ability unlocked: ' + HERO_BY_ID[t.def.id].aName : ' Second ability: ' + HERO_BY_ID[t.def.id].bName), 4); }
          if (L === 10) { this.bannerT = 2.4; this.bannerText = 'HERO MAXED'; this.bannerSub = t.def.name.toUpperCase(); this.bannerCol = '#ffd23a'; }
          this.emit();
        }
      }
    }
    this.flashBudget = 10;
    for (let k = 0; k < 2; k++) {
      const d = this.insetTarget[k] - this.inset[k];
      this.inset[k] += Math.sign(d) * Math.min(Math.abs(d), 90 * dt);
    }
    for (const t of this.towers) if (t.rail >= 0) { const [px, py] = railPos(this.map.rails[t.rail], this.time); t.x = px; t.y = py; }
    if (this.buffDirty || Math.floor(this.time * 4) !== Math.floor((this.time - dt) * 4)) this.computeBuffs();
    if (this.timeStopT > 0) this.timeStopT -= dt;
    if (this.blizzardT > 0) this.blizzardT -= dt;

    // spawn
    if (this.roundActive) {
      this.roundTime += dt;
      while (this.queue.length && this.queue[this.queue.length - 1].t <= this.roundTime) {
        const q = this.queue.pop()!;
        this.rnd = mulberry(q.s);   // every scheduled balloon rolls its own fixed dice, so replays are identical
        this.spawnBalloon(q.type, q.lane, 0, q.camo, q.regen, q.fort, undefined, q.tr ?? 0);
        this.rnd = Math.random;
      }
    }

    this.gadgetTick(dt);
    if (this.obj) this.objectiveStep(dt);

    // aura slows
    for (const b of this.balloons) b.auraSlow = 1;
    for (const t of this.towers) {
      if (t.s.auraSlow < 1) {
        for (const b of this.query(t.x, t.y, t.e.range, this.qbuf)) {
          if (b.def.noSlow || (b.def.blimp && !t.s.auraBlimp)) continue;
          b.auraSlow = Math.min(b.auraSlow, t.s.auraSlow);
        }
      }
    }

    if (this.delayed.length) for (let i = this.delayed.length - 1; i >= 0; i--) {

      const e = this.delayed[i]; e.t -= dt;

      if (e.t <= 0) {

        this.delayed.splice(i, 1);

        if (!e.b.dead) { this.ring(e.b.x, e.b.y, 4, e.b.def.size * 1.8, 0.3, '#d9a8ff', 2.5, true); this.damage(e.b, e.dmg, e.s.dmgType, e.tw, undefined); audio.play('clink', 0.35); }

      }

    }

    this.updateBalloons(dt);
    this.rebuildGrid();
    for (const t of this.towers) this.updateTower(t, dt);
    this.updateProjs(dt);
    this.updateLobs(dt);
    this.updateSpikes(dt);
    this.updateStrikes(dt);
    this.updateZones(dt);
    this.updateField(dt);
    this.updateTethers(dt);
    this.updateFields(dt);
    this.updateRollers(dt);
    this.updateNets(dt);

    if (this.balloons.length > 0 && this.balloons.some((b) => b.dead)) this.balloons = this.balloons.filter((b) => !b.dead);
    if (this.roundActive && this.queue.length === 0 && this.balloons.length === 0) this.endRound();
  }


  // ───────────── Random world events ─────────────
  /** Seeded plan for one round: same map, difficulty and round always give the same events. */
  planEvents(round: number): { id: string; at: number; dur: number; state: number }[] {
    const freq0 = (this.mods.events ?? 1) * this.evPerk;
    if (freq0 <= 0 || round < 4) return [];
    const idx = this.map.idx, di = this.dIdx, depth = di / 49;                      // 0 on the first map, 1 on the last
    const freq = freq0 * (1 + depth * 0.8);                           // later maps: more events…
    const seed = (idx * 7919 + this.waveSet * 1301 + this.total * 17 + (this.mods.seed ?? 0)) >>> 0;
    const g = this.map.gadgets;
    const excl = (id: string) => (id === 'eclipse' && g.night) || (id === 'sandstorm' && g.sand) || (id === 'haunting' && g.haunt);
    const early = Math.floor(di / 8);                                 // …and nastier ones arrive sooner
    let sinceLast = 0, prevHad = false, last1 = '', last2 = '', plan: { id: string; at: number; dur: number; state: number }[] = [];
    for (let r = 4; r <= round; r++) {
      const R = mulberry(seed + r * 7919);
      // rare early in a game, steadily more common later
      const base = r < 8 ? 0.12 : r < 15 ? 0.26 : r < 25 ? 0.36 : r < 40 ? 0.48 : 0.58;
      const p = Math.min(0.9, base * freq);
      const roll = R();
      let had: boolean = r % 10 !== 0 && roll < p && (freq0 > 1 || !prevHad || (depth > 0.5 && r >= 30));
      if (!had && r % 10 !== 0 && r >= 11 && sinceLast >= 7 && freq0 > 0) had = true;   // every map sees some events, even on a cold streak
      sinceLast = had ? 0 : sinceLast + 1;
      prevHad = had;
      const out: { id: string; at: number; dur: number; state: number }[] = [];
      if (had) {
        const pool = EVENTS.filter((e) => Math.max(4, e.minRound - early) <= r && e.id !== last1 && e.id !== last2 && !excl(e.id));
        const w = (e: EventDef) => (e.kind === 'reward' ? 1.2 - depth * 0.6 : 1 + depth * 1.4);   // later maps lean punishing
        const pick = (list: EventDef[]) => { let t = list.reduce((a, e) => a + w(e), 0), x = R() * t; for (const e of list) { x -= w(e); if (x <= 0) return e; } return list[list.length - 1]; };
        const durMul = 1 + depth * 0.35;
        if (pool.length) {
          const e = pick(pool);
          out.push({ id: e.id, at: 3 + R() * 10, dur: e.dur > 900 || e.dur < 3 ? e.dur : Math.round(e.dur * durMul), state: 0 });
          const secondFrom = Math.round(34 - depth * 14);
          if (r >= secondFrom && R() < 0.3 * freq) {
            const rest = pool.filter((x) => x.id !== e.id && (e.kind === 'reward' || (depth > 0.55 && r >= 30) ? true : x.kind === 'reward'));
            if (rest.length) { const x = pick(rest); out.push({ id: x.id, at: 4 + R() * 10, dur: x.dur > 900 || x.dur < 3 ? x.dur : Math.round(x.dur * durMul), state: 0 }); }
          }
          last2 = last1; last1 = e.id;
        }
      }
      if (r === round) plan = out;
    }
    return plan;
  }

  evOn(id: string) { return this.evSet.has(id); }
  private evRefresh() {
    this.evSet = new Set(this.evActive.map((e) => e.def.id));
    this.evSpd = (this.evSet.has('fog') ? 0.9 : 1) * (this.evSet.has('heat') ? 1.1 : 1) * (this.evSet.has('tailwind') ? 1.12 : 1);
    this.buffDirty = true;
  }
  clearEvents() {
    if (!this.evActive.length && !this.evSet.size && !this.evPlan.length && !this.meteors.length && !this.craters.length) return;
    this.evActive.length = 0; this.evPlan = []; this.evWarn = null; this.meteors.length = 0; this.craters.length = 0; this.evFlood = null;
    this.evRefresh(); this.emit();
  }
  private startEvent(p: { id: string; dur: number }) {
    this.st('evt'); this.st('evt:' + p.id); this.runStat.events.add(p.id);
    const def = EVENT_BY_ID[p.id];
    const ev: { def: EventDef; t: number; dur: number; start: number; d: any; note?: string } = { def, t: p.dur, dur: p.dur, start: this.time, d: {} };
    const baseMsg = `${def.icon} ${def.name}! ${def.blurb}`;
    let msg = baseMsg;
    switch (def.id) {
      case 'stampede': {
        if (this.queue.length < 6) return;
        const asc = [...this.queue].reverse(), base = this.roundTime + 2, half = Math.ceil(asc.length / 2);
        asc.forEach((it, i) => { const pack = i < half ? 0 : 1, k = pack ? i - half : i; it.t = base + pack * 9 + k * 0.14; });
        this.queue = asc; this.queue.sort((a, b) => b.t - a.t);
        break;
      }
      case 'mutation': {
        const types = new Set<string>();
        for (const q of this.queue) if (!BALLOONS[q.type].blimp && !BALLOONS[q.type].hidden) types.add(q.type);
        for (const b of this.balloons) if (!b.dead && !b.def.blimp && !b.def.ghostFx) types.add(b.def.id);
        if (!types.size) return;
        const MR = mulberry((this.map.idx * 53 + this.round * 7919 + this.waveSet * 31) >>> 0);
        const list = [...types].sort(), type = list[Math.floor(MR() * list.length)];
        const opts: [number, string][] = [[TR_SPRINT, 'sprinting'], [TR_HOP, 'hopping between routes'], [TR_BACK, 'rewinding when hit']];
        const [tr, word] = opts[Math.floor(MR() * opts.length)];
        for (const q of this.queue) if (q.type === type) q.tr = (q.tr ?? 0) | tr;
        for (const b of this.balloons) if (!b.dead && b.def.id === type) b.tr |= tr;
        msg = `${BALLOONS[type].name} balloons are now ${word}.`; ev.note = msg;
        break;
      }
      case 'goldfever': {
        const live = this.balloons.filter((b) => !b.dead && !b.def.blimp && !b.def.ghostFx);
        for (let i = 0; i < Math.min(6, live.length); i++) live[Math.floor(Math.random() * live.length)].gold = true;
        break;
      }
      case 'flood': {
        const P = this.map.paths[0], a = P.len * (0.18 + Math.random() * 0.5);
        this.evFlood = { a, b: Math.min(P.len - 20, a + 240) };
        break;
      }
      case 'quake':
        if (this.map.gadgets.bridges.length && !this.bridgeBroken[0]) { this.bridgeBroken[0] = true; ev.note = 'The bridge gave way!'; }
        this.shake = Math.max(this.shake, 8); audio.play('boomBig', 0.5);
        break;
      case 'haunting': this.hauntT = 1.5; break;
    }
    this.evActive.push(ev);
    this.evRefresh();
    void baseMsg; void msg;   // no centred toast: the event card carries every detail
    this.ring(W / 2, H / 2, 20, 260, 0.7, def.color, 5, true);
    audio.play(def.kind === 'reward' ? 'upgrade' : 'wave', 0.6);
    this.emit();
  }
  private endEvent(i: number) {
    const e = this.evActive[i];
    this.evActive.splice(i, 1);
    if (e.def.id === 'meteor') this.craters.length = 0;
    if (e.def.id === 'flood') this.evFlood = null;
    if (e.def.id === 'surge' && this.roundActive && this.towers.length) {
      const t = this.towers[Math.floor(Math.random() * this.towers.length)];
      if (t.stunT <= 0) { this.disable(t, 4, '#ff9a3a'); this.text(t.x, t.y - 30, 'OVERHEATED!', '#ff9a3a', 15); this.ring(t.x, t.y, 6, t.s.size + 36, 0.5, '#ff9a3a', 4, true); }
    }
    this.evRefresh();
    if (e.def.dur < 900 && e.def.dur > 2) this.say(`${e.def.name} has passed.`, 1.8);
    this.emit();
  }
  /** Drops a collectable crate beside the main track. Returns false if no spot was found. */
  private dropCrate(life = 9): boolean {
    const P = this.map.paths[0];
    for (let tries = 0; tries < 12; tries++) {
      pathPos(P.pts, P.len * (0.1 + Math.random() * 0.8), this.tmp2);
      const side = Math.random() < 0.5 ? 1 : -1, a = this.tmp2[2] + Math.PI / 2 * side;
      const x = this.tmp2[0] + Math.cos(a) * 50, y = this.tmp2[1] + Math.sin(a) * 50;
      if (x < 40 || y < 40 || x > W - 40 || y > H - 40 || !this.inRegion(x, y, 20)) continue;
      const r = Math.random();
      this.crates.push({ uid: this.uidc++, x, y, kind: r < 0.6 ? 'cash' : r < 0.88 ? 'frenzy' : 'life', life, max: life });
      this.ring(x, y, 6, 30, 0.5, '#ffe066', 3, true);
      return true;
    }
    return false;
  }
  private eventTick(dt: number) {
    const rt = this.roundTime;
    for (const p of this.evPlan) {
      if (p.state === 0 && rt >= p.at - 3) { p.state = 1; this.evWarn = { def: EVENT_BY_ID[p.id], t: 3 }; audio.play('tick', 0.5); this.emit(); }
      if (p.state < 2 && rt >= p.at) { p.state = 2; this.startEvent(p); }
    }
    if (this.evWarn) { this.evWarn.t -= dt; if (this.evWarn.t <= 0) { this.evWarn = null; this.emit(); } }
    for (let i = this.evActive.length - 1; i >= 0; i--) {
      const e = this.evActive[i];
      e.t -= dt;
      const d = e.d;
      switch (e.def.id) {
        case 'static':
          d.c = (d.c ?? 2) - dt;
          if (d.c <= 0) {
            d.c = 4.5;
            const c = this.towers.filter((t) => t.stunT <= 0 && !t.haunted && !this.warded(t));
            if (c.length) { const t = c[Math.floor(Math.random() * c.length)]; this.disable(t, 2, '#fff7a0'); this.lightning(t.x + 20, t.y - 140, t.x, t.y, '#fff7a0', 3, 0.3); this.text(t.x, t.y - 28, 'ZAP', '#fff7a0', 14); audio.play('zap', 0.5); }
          }
          break;
        case 'supplyrain':
          d.c = (d.c ?? 0.5) - dt;
          if (d.c <= 0) { d.c = 2.4; if (this.crates.length < 4) this.dropCrate(8); }
          break;
        case 'meteor':
          d.c = (d.c ?? 0.8) - dt;
          if (d.c <= 0) {
            d.c = 2.2;
            for (let k = 0; k < 8; k++) {
              const x = 80 + Math.random() * (W - 160), y = 80 + Math.random() * (H - 160);
              if (this.inRegion(x, y, 30)) { this.meteors.push({ x, y, t: 0, delay: 1.2 }); break; }
            }
          }
          break;
        case 'quake':
          d.c = (d.c ?? 2.5) - dt;
          if (d.c <= 0) {
            d.c = 5;
            for (const b of this.balloons) if (!b.dead) b.stunT = Math.max(b.stunT, b.def.blimp ? 0.25 : 0.8);
            this.shake = Math.max(this.shake, 7); audio.play('boom', 0.5);
          }
          break;
      }
      if (e.t <= 0) this.endEvent(i);
    }
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.t += dt;
      if (m.t < m.delay) continue;
      this.meteors.splice(i, 1);
      this.explosion(m.x, m.y, 52, 'fire', true);
      this.shake = Math.max(this.shake, 4);
      const dmg = 16 + this.round * 2.5;
      for (const b of this.balloons) if (!b.dead && !b.under && Math.hypot(b.x - m.x, b.y - m.y) < 58) this.damage(b, dmg, 'explosive', null);
      if (this.craters.length < 8 && !this.towers.some((t) => Math.hypot(t.x - m.x, t.y - m.y) < 55)) this.craters.push({ x: m.x, y: m.y, r: 34 });
    }
    if (this.evActive.length && Math.floor(this.time * 2) !== Math.floor((this.time - dt) * 2)) this.emit();
  }

  // ───────────── Map gadgets ─────────────
  private nightNow() { return this.map.gadgets.night && this.roundActive && (this.round % 5 === 4 || this.round % 5 === 0); }
  private sandNow() { if (this.evSet.has('sandstorm')) return true; if (!this.map.gadgets.sand || !this.roundActive) return false; const c = this.roundTime % 36; return c > 24 && c < 34; }
  private gadgetTick(dt: number) {
    const g = this.map.gadgets;
    for (let i = 0; i < this.leverCd.length; i++) if (this.leverCd[i] > 0) this.leverCd[i] -= dt;
    for (let i = 0; i < this.cannonCd.length; i++) { if (this.cannonCd[i] > 0) this.cannonCd[i] -= dt; if (this.cannonFlash[i] > 0) this.cannonFlash[i] -= dt * 3; }
    for (let i = 0; i < this.bridgeUp.length; i++) if (this.bridgeUp[i] > 0) this.bridgeUp[i] -= dt;
    if (this.frenzyT > 0) { this.frenzyT -= dt; if (this.frenzyT <= 0) this.buffDirty = true; }
    const n = this.nightNow();
    if (n !== this.nightOn) { this.nightOn = n; this.buffDirty = true; if (n) this.say('Night falls — ranges shrink and balloons turn camo!', 3.5); else if (this.roundActive) this.say('Dawn breaks.', 2); }
    const sd = this.sandNow();
    if (sd !== this.sandOn) { this.sandOn = sd; this.buffDirty = true; if (sd && !this.evSet.has('sandstorm')) this.say('A sandstorm blows in!', 3); }
    const cl = sd || this.evSet.has('eclipse');
    if (cl !== this.cloakOn) { this.cloakOn = cl; if (!cl) this.uncloak(); }
    if (this.roundActive) this.eventTick(dt);
    else if (this.evActive.length || this.evSet.size) this.clearEvents();
    if (g.crates && this.roundActive) {
      for (let i = this.crates.length - 1; i >= 0; i--) { this.crates[i].life -= dt; if (this.crates[i].life <= 0) this.crates.splice(i, 1); }
      this.crateT -= dt;
      if (this.crateT <= 0) {
        this.crateT = 12 + Math.random() * 8;
        if (this.crates.length < 2) {
          const P = this.map.paths[0];
          for (let tries = 0; tries < 12; tries++) {
            pathPos(P.pts, P.len * (0.1 + Math.random() * 0.8), this.tmp2);
            const side = Math.random() < 0.5 ? 1 : -1, a = this.tmp2[2] + Math.PI / 2 * side;
            const x = this.tmp2[0] + Math.cos(a) * 50, y = this.tmp2[1] + Math.sin(a) * 50;
            if (x < 40 || y < 40 || x > W - 40 || y > H - 40 || !this.inRegion(x, y, 20)) continue;
            const r = Math.random();
            this.crates.push({ uid: this.uidc++, x, y, kind: r < 0.6 ? 'cash' : r < 0.88 ? 'frenzy' : 'life', life: 9, max: 9 });
            this.ring(x, y, 6, 30, 0.5, '#ffe066', 3, true);
            break;
          }
        }
      }
    }
    if ((g.haunt || this.evSet.has('haunting')) && this.roundActive && this.round >= 3 && this.towers.length) {
      this.hauntT -= dt;
      if (this.hauntT <= 0) {
        this.hauntT = this.evSet.has('haunting') ? 8 + Math.random() * 5 : 16 + Math.random() * 10;
        const hauntedN = this.towers.filter((t) => t.haunted).length;
        const cand = this.towers.filter((t) => !t.haunted && t.stunT <= 0 && t.rail < 0);
        if (cand.length && hauntedN < Math.max(1, Math.ceil(this.towers.length / 4))) {
          const t = cand[Math.floor(Math.random() * cand.length)];
          t.haunted = true; t.stunT = 9999; t.stunMax = 0; t.stunCol = '#b07aff';
          this.say(`A ghost haunts your ${t.def.name}! Tap it to scare the ghost away.`, 4);
          this.ring(t.x, t.y, 8, t.s.size + 36, 0.7, '#b8a0ff', 4, true); audio.play('zap', 0.4);
        }
      }
    }
    this.raiderTick(dt);
    this.momentTick(dt);
  }

  private rjam(r: Raider) {
    for (const t of [r.tower, ...r.extra]) { if (t.haunted) continue; t.stunT = 9999; t.stunMax = 0; t.stunCol = r.def.color; }
  }
  private runjam(r: Raider) {
    for (const t of [r.tower, ...r.extra]) if (!t.haunted && t.stunT >= 9000) t.stunT = 0;
  }
  private freeRaiders() {
    for (const r of this.raiders) if (r.latched) this.runjam(r);
    this.raiders.length = 0;
  }
  private freeTowers(except?: Raider) {
    return this.towers.filter((t) => !t.haunted && t.stunT <= 0 && t.rail < 0 && !this.raiders.some((o) => o !== except && (o.tower === t || o.extra.includes(t))));
  }
  private newRaider(def: RaiderDef, t: Tower): Raider {
    const side = Math.floor(Math.random() * 4);
    const x = side === 0 ? -20 : side === 1 ? W + 20 : 40 + Math.random() * (W - 80), y = side === 2 ? -20 : side === 3 ? H + 20 : 40 + Math.random() * (H - 80);
    const hp = Math.max(1, Math.round((def.hp + (this.round >= 25 && def.kind !== 'swarm' && def.kind !== 'king' ? 1 : 0)) * this.raidHpMul));
    return { uid: this.raidUid++, def, x, y, tower: t, extra: [], hp, max: hp, latched: false, flash: 0, ph: Math.random() * 6, t: 0, fleeing: false, loot: 0, tx: 0, ty: 0, lastN: 0 };
  }
  private raiderTick(dt: number) {
    if (!this.raidersOn && !this.raiders.length) return;
    if (!this.roundActive) { if (this.raiders.length) this.freeRaiders(); return; }
    for (let i = this.raiders.length - 1; i >= 0; i--) {
      const r = this.raiders[i], d = r.def; r.ph += dt; r.flash = Math.max(0, r.flash - dt);
      if (r.fleeing) {
        const dx = r.tx - r.x, dy = r.ty - r.y, L = Math.hypot(dx, dy) || 1, sp = (78 + this.round * 0.8) * d.speed * 1.6;
        r.x += (dx / L) * sp * dt; r.y += (dy / L) * sp * dt;
        if (r.x < -40 || r.x > W + 40 || r.y < -40 || r.y > H + 40) { this.raiders.splice(i, 1); this.say(`The ${d.name} escaped with $${Math.round(r.loot)}.`, 3); }
        continue;
      }
      if (!this.towers.includes(r.tower)) { this.runjam(r); this.raiders.splice(i, 1); continue; }
      if (r.latched) {
        r.t += dt;
        r.x = r.tower.x + Math.sin(r.ph * 2.2) * 6; r.y = r.tower.y - r.tower.s.size - 16 + Math.sin(r.ph * 3.1) * 4;
        if (d.kind === 'drain') { const take = Math.min(this.cash, 6 * dt); this.cash -= take; r.loot += take; if (r.t - r.lastN >= 2) { r.lastN = r.t; this.text(r.x, r.y - 22, '-$' + Math.round(r.loot), '#d8b0ff', 14); } }
        else if (d.kind === 'leech') { if (r.t - r.lastN >= 5) { r.lastN = r.t; if (this.lives > 1) { this.lives--; this.text(r.x, r.y - 22, '-1 life', '#ff7a9a', 15); audio.play('leak', 0.4); } } }
        else if (d.kind === 'flicker') { const on = Math.floor(r.t / 1.4) % 2 === 0; for (const t of [r.tower]) if (!t.haunted) t.stunT = on ? 9999 : 0; }
        else if (d.kind === 'bomb' && r.t >= 7) {
          const near = this.towers.filter((t) => Math.hypot(t.x - r.tower.x, t.y - r.tower.y) < 170);
          for (const t of near) { if (t.stunT >= 9000) t.stunT = 0; this.disable(t, 4, d.color); }
          this.ring(r.tower.x, r.tower.y, 8, 190, 0.6, '#ff8a3a', 6, true); this.text(r.tower.x, r.tower.y - 34, 'BOOM!', '#ff9a3a', 20); audio.play('leak', 0.6);
          this.say(`A Fuse Bomber blew up: ${near.length} tower${near.length === 1 ? '' : 's'} shorted out for a few seconds.`, 3.5);
          this.raiders.splice(i, 1);
        }
        continue;
      }
      const dx = r.tower.x - r.x, dy = r.tower.y - 24 - r.y, dist = Math.hypot(dx, dy);
      if (dist < r.tower.s.size + 10) {
        if (r.tower.haunted || r.tower.stunT > 0 || r.tower.rail >= 0) { const c = this.freeTowers(r); if (c.length) r.tower = c[Math.floor(Math.random() * c.length)]; else this.raiders.splice(i, 1); continue; }
        if (d.kind === 'purse') {
          const steal = Math.min(this.cash, Math.max(50, this.cash * 0.08)); this.cash -= steal; r.loot = steal; r.fleeing = true;
          const e = [[-60, r.y], [W + 60, r.y], [r.x, -60], [r.x, H + 60]].sort((p, q) => Math.hypot(p[0] - r.x, p[1] - r.y) - Math.hypot(q[0] - r.x, q[1] - r.y))[0]; r.tx = e[0]; r.ty = e[1];
          this.say(`A Cutpurse grabbed $${Math.round(steal)} and is running! Tap it!`, 3.5); audio.play('clink', 0.5); this.text(r.x, r.y - 20, '-$' + Math.round(steal), '#ff9a6a', 16);
          continue;
        }
        r.latched = true; r.t = 0; r.lastN = 0;
        if (d.kind === 'king') r.extra = this.towers.filter((t) => t !== r.tower && !t.haunted && t.stunT <= 0 && t.rail < 0).sort((p, q) => Math.hypot(p.x - r.tower.x, p.y - r.tower.y) - Math.hypot(q.x - r.tower.x, q.y - r.tower.y)).slice(0, 2);
        if (d.kind !== 'drain' && d.kind !== 'leech' && d.kind !== 'flicker' && d.kind !== 'bomb') this.rjam(r);
        else if (d.kind === 'flicker' || d.kind === 'bomb') this.rjam(r);
        const what = d.kind === 'drain' ? `The ${d.name} is stealing your cash!` : d.kind === 'leech' ? 'The Leech is draining your lives!' : d.kind === 'bomb' ? 'The Fuse Bomber lit its fuse! Pop it in seven seconds!' : `The ${d.name} jammed your ${r.tower.def.name}! Tap it to pop it.`;
        this.say(what, 3.5); audio.play('clink', 0.5);
        this.ring(r.tower.x, r.tower.y, 6, r.tower.s.size + 34, 0.5, d.color, 4, true);
      } else { const sp = (78 + this.round * 0.8) * d.speed; r.x += (dx / dist) * sp * dt; r.y += (dy / dist) * sp * dt; }
    }
    // rounds are short, so the clock only runs while one is active and a raider is never more than ~3 rounds overdue
    if (this.round !== this.raidRound) { this.raidRound = this.round; if (this.round - this.raidSeen >= 3) this.raidT = Math.min(this.raidT, 5); }
    this.raidT -= dt;
    if (this.raidT <= 0) {
      this.raidT = (14 + Math.random() * 16) * this.raidMul;
      const cap = this.round >= 20 ? 2 : 1;
      const cand = this.freeTowers();
      if (this.round >= 5 && this.towers.length >= 3 && cand.length && this.raiders.length < cap && (Math.random() < 0.65 || this.round - this.raidSeen >= 3)) {
        this.raidSeen = this.round;
        const pool = RAIDERS.filter((d) => this.round >= d.minRound && (d.kind !== 'swarm' || cand.length >= 3));
        let tot = 0; for (const d of pool) tot += d.weight;
        let q = Math.random() * tot, def = pool[0]; for (const d of pool) { q -= d.weight; if (q <= 0) { def = d; break; } }
        if (def.kind === 'swarm') {
          const picks = cand.slice().sort(() => Math.random() - 0.5).slice(0, 3);
          for (const t of picks) this.raiders.push(this.newRaider(def, t));
          this.say('Swarmlings! Three raiders are heading for three towers.', 4);
        } else {
          const t = cand[Math.floor(Math.random() * cand.length)];
          this.raiders.push(this.newRaider(def, t));
          this.say(`${def.name === 'Raider King' ? 'The Raider King' : 'A ' + def.name} is heading for your ${t.def.name}! ${def.blurb}`, 4.5);
        }
      }
    }
  }


  // ───────────── Round dynamics ─────────────
  forecastAhead(ahead = 0): Forecast | null { return this.momentsOn && !this.momOff.has('forecast') ? forecastFor(this.round + 1 + ahead, this.map.idx + this.waveSet, this.total) : null; }
  twistAhead(ahead = 0): Twist | null { return this.momentsOn && !this.momOff.has('twist') ? twistFor(this.round + 1 + ahead, this.map.idx + this.waveSet, this.total) : null; }
  /** Pop-income multiplier by run progress (BTD6: 100% to round 50 of 60, then 50%, then steep cuts in Freeplay). */
  popTaper(): number {
    if (this.freeplay) return Math.max(0.05, 0.2 - 0.03 * Math.floor((this.round - this.total) / (this.total * 0.4)));
    return POP_BAND[this.incomeBand()];
  }
  private comboReward(x: number, y: number) {
    const n = this.combo, mode = this.comboMode;
    let amt = Math.round((Math.min(n, COMBO_PAY_CAP) * 3 + this.round * 2) * this.rewardMul);
    if (mode !== 'classic') {
      // rare and light: flat, capped per round and as a share of that round's pop income
      const maxPays = mode === 'rare' ? 1 : 2, share = mode === 'rare' ? 0.02 : 0.04;
      if (this.comboPays >= maxPays) return;
      amt = Math.round(((mode === 'rare' ? 5 + this.round * 0.5 : 8 + this.round * 0.75) * this.rewardMul));
      amt = Math.max(1, Math.min(amt, Math.round(Math.max(5, this.roundPopCash * share))));
      this.comboPays++;
    }
    this.cash += amt; this.text(x, y - 52, 'COMBO BONUS +$' + amt, '#ffd23a', 17);
    if (n >= 30 && mode === 'classic') {
      let k = 0; for (const t of this.towers) { if (t.abilityCd > 0) { t.abilityCd = Math.max(0, t.abilityCd - 6); k++; } if (t.ab2Cd > 0) { t.ab2Cd = Math.max(0, t.ab2Cd - 6); k++; } }
      if (k) this.text(x, y - 74, 'Abilities -6s', '#8fe8ff', 14);
    }
    audio.play('coin', 0.6);
  }
  private spawnMoment(kind: 'golden' | 'drop' | 'rescue' | 'hero', over: Partial<{ x: number; y: number; hp: number }> = {}) {
    const m = { uid: this.momUid++, kind, x: over.x ?? 0, y: over.y ?? 0, vx: 0, vy: 0, life: 8, max: 8, hp: over.hp ?? 1, dist: 0, ty: 0 };
    if (kind === 'golden') { const dir = Math.random() < 0.5 ? 1 : -1; m.x = dir > 0 ? -30 : W + 30; m.y = H * (0.18 + Math.random() * 0.5); m.vx = dir * (W + 60) / 8; m.life = m.max = 8; }
    else if (kind === 'drop') { m.x = W * (0.15 + Math.random() * 0.7); m.y = -24; m.ty = H * (0.4 + Math.random() * 0.45); m.vy = (m.ty + 24) / 7; m.life = m.max = 7; }
    else if (kind === 'hero') { m.life = m.max = 4.5; }
    else if (kind === 'rescue') { m.hp = 3; m.life = m.max = 999; const P = this.map.paths[0]; pathPos(P.pts, 0, this.tmp2); m.x = this.tmp2[0]; m.y = this.tmp2[1]; }
    this.moments.push(m); return m;
  }
  private momentTick(dt: number) {
    if (!this.momentsOn) return;
    if (!this.roundActive) { if (this.moments.length || this.storm || this.glitch || this.fork || this.bossWarn || this.rocks.length || this.mood || this.flare || this.chain || this.rally > 0) this.clearMoments(); return; }
    const rd = this.round;
    if (this.momCool > 0) this.momCool -= dt;
    // timers
    this.momT -= dt;
    if (this.momT <= 0) {
      this.momT = (15 + Math.random() * 14) * this.momGap;
      if (rd >= 2) {
        const r = Math.random();
        const kind: 'golden' | 'drop' | 'storm' = (r < 0.4 || this.streak >= 3) && !this.momOff.has('golden') ? 'golden' : r < 0.8 && !this.momOff.has('drop') ? 'drop' : 'storm';
        const id = kind === 'golden' && this.streak >= 3 ? 'golden' : kind;
        const ok = kind === 'golden' ? !this.moments.some((m) => m.kind === 'golden') : kind === 'drop' ? !this.moments.some((m) => m.kind === 'drop') : !this.storm && rd >= 3;
        if (ok) { const gt = this.gate(id); if (gt === 'wait') this.momT = 1.5 + Math.random() * 2; else if (gt === 'go') {
          if (kind === 'golden') { const gm = this.spawnMoment('golden'); if (this.streak >= 3 && !this.momOff.has('jackpot')) { gm.hp = 2; this.say('JACKPOT balloon! Triple payout. Tap it!', 3); } else { this.streak = Math.min(this.streak, 2); this.say('A golden balloon! Tap it before it escapes.', 3); } audio.play('fanfare', 0.4); }
          else if (kind === 'drop') { this.spawnMoment('drop'); this.say('Supply drop! Tap the parachute crate before it lands.', 3); }
          else this.startStorm(Math.random() < 0.5);
        } }
      }
    }
    for (let i = this.moments.length - 1; i >= 0; i--) {
      const m = this.moments[i]; m.life -= dt;
      if (m.kind === 'golden') { m.x += m.vx * dt; m.y += Math.sin(m.life * 3) * 18 * dt; if (m.life <= 0) { this.text(Math.max(30, Math.min(W - 30, m.x)), m.y, 'Escaped', '#cfcfcf', 14); this.moments.splice(i, 1); } }
      else if (m.kind === 'drop') { m.y = Math.min(m.ty, m.y + m.vy * dt); m.x += Math.sin(m.life * 2) * 10 * dt; if (m.life <= 0) { this.text(m.x, m.y - 10, 'Missed it', '#cfcfcf', 14); this.ring(m.x, m.y, 4, 24, 0.4, '#aaaaaa', 2, true); this.moments.splice(i, 1); } }
      else if (m.kind === 'hero') { const h = this.towers.find((t) => t.uid === m.hp); if (!h || m.life <= 0) { this.moments.splice(i, 1); } else { m.x = h.x; m.y = h.y; } }
      else if (m.kind === 'rescue') {
        const P = this.map.paths[0];
        m.dist += 0.62 * BASE_SPEED * this.diff.speedMul * dt; pathPos(P.pts, Math.min(m.dist, P.len), this.tmp2); m.x = this.tmp2[0]; m.y = this.tmp2[1]; m.life = 999;
        for (const b of this.balloons) { if (b.lane !== 0 || b.dead) continue; if (Math.abs(b.dist - m.dist) < 16 && (m.ty <= 0)) { m.hp--; m.ty = 1.1; this.ring(m.x, m.y, 4, 30, 0.35, '#ff7a9a', 3, true); this.text(m.x, m.y - 18, m.hp > 0 ? 'Ouch!' : 'Lost!', '#ff7a9a', 15); audio.play('leak', 0.4); } }
        if (m.ty > 0) m.ty -= dt;
        if (m.hp <= 0) { this.moments.splice(i, 1); }
        else if (m.dist >= P.len) { const amt = Math.round((120 + rd * 12) * this.rewardMul); this.cash += amt; this.lives += 2; this.text(m.x, m.y - 12, 'RESCUED! +$' + amt + ' +2 lives', '#9dff9d', 18); audio.play('fanfare', 0.6); this.ring(m.x, m.y, 6, 60, 0.6, '#9dff9d', 4, true); this.moments.splice(i, 1); this.st('rescued'); }
      }
    }
    if (this.storm) { const s = this.storm; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (s.life <= 0) { this.storm = null; } this.buffDirty = true; }
    // rescue balloon
    this.rescueT -= dt;
    if (this.rescueT <= 0) {
      this.rescueT = (35 + Math.random() * 25) * this.momGap;
      if (rd >= 6 && this.queue.length > 4 && !this.moments.some((m) => m.kind === 'rescue') && Math.random() < 0.7) { const gt = this.gate('rescue'); if (gt === 'wait') this.rescueT = 2 + Math.random() * 3; else if (gt === 'go') { this.spawnMoment('rescue'); this.say('A friendly balloon is running the track! Pop everything near it. Do not tap it.', 4.5); } }
    }
    // glitch / sabotage
    if (this.glitch) {
      this.glitch.t -= dt;
      if (this.glitch.t <= 0) { const t = this.towers.find((q) => q.uid === this.glitch!.uid); this.glitch = null; if (t) { t.stunT = Math.max(t.stunT, 7); t.stunMax = 7; t.stunCol = '#ff9a2a'; this.text(t.x, t.y - 28, 'OFFLINE', '#ff9a2a', 16); this.ring(t.x, t.y, 6, 50, 0.5, '#ff9a2a', 3, true); audio.play('leak', 0.5); } }
    } else {
      this.glitchT -= dt;
      if (this.glitchT <= 0) {
        this.glitchT = (28 + Math.random() * 20) * this.momGap;
        const cand = this.towers.filter((t) => !t.haunted && t.stunT <= 0 && !isHero(t.def.id));
        if (rd >= 4 && cand.length >= 2) { const gt = this.gate('glitch'); if (gt === 'wait') this.glitchT = 2 + Math.random() * 3; else if (gt === 'go') { const t = cand[Math.floor(Math.random() * cand.length)]; this.glitch = { uid: t.uid, t: 4.5 * this.warnMul }; this.say(`Glitch on your ${t.def.name}! Tap it to patch it.`, 3.5); audio.play('zap', 0.5); } }
      }
    }
    // hero power window
    this.heroWinT -= dt;
    if (this.heroWinT <= 0) {
      this.heroWinT = 1e9;
      const h = this.towers.find((t) => isHero(t.def.id));
      if (h && this.queue.length > 0 && !this.momOff.has('hero')) { this.momCool = Math.max(this.momCool, 3); this.spawnMoment('hero', { x: h.x, y: h.y, hp: h.uid }); this.say(h.def.name + ' power window! Tap the golden ring now.', 3); audio.play('ability', 0.5); }
    }
    // fork prompt
    if (this.fork) { this.fork.t -= dt; if (this.fork.t <= 0) { this.fork = null; this.emit(); } }
    else { this.forkT -= dt; if (this.forkT <= 0) { const gt = this.gate('fork'); if (gt === 'wait') this.forkT = 2 + Math.random() * 3; else { this.forkT = 1e9; if (gt === 'go') this.makeFork(); } } }
    this.extraTick(dt);
    // boss telegraph
    let warn: { name: string; t: number; x: number; y: number } | null = null;
    for (const q of this.queue) { const d = BALLOONS[q.type]; if (!d?.blimp) continue; const left = q.t - this.roundTime; if (left > 0 && left <= 7 * this.warnMul && (!warn || left < warn.t)) { const P = this.map.paths[q.lane] ?? this.map.paths[0]; pathPos(P.pts, 0, this.tmp2); warn = { name: d.name, t: left, x: this.tmp2[0], y: this.tmp2[1] }; } }
    if (warn && this.momOff.has('boss')) warn = null;
    if (warn && this.bossWarnRound !== rd) { this.bossWarnRound = rd; this.say(warn.name + ' arrives in ' + Math.round(7 * this.warnMul) + ' seconds! Place or sell now.', 3.5); audio.play('wave', 0.4); }
    this.bossWarn = warn;
  }

  clearMoments() { this.moments.length = 0; this.storm = null; this.glitch = null; this.fork = null; this.bossWarn = null; this.rocks.length = 0; this.flare = null; this.chain = null; this.rally = 0; this.merchant = null; this.bountyLine = -1; this.escortLine = -1; if (this.mood) this.wake(); this.buffDirty = true; }
  private wake() { const m = this.mood; this.mood = null; if (!m) return; const t = this.towers.find((q) => q.uid === m.uid); if (t && t.stunT > 5000) t.stunT = 0; }
  startStorm(good: boolean) {
    const dir = Math.random() < 0.5 ? 1 : -1, r0 = 90, life = (W + r0 * 2) / 26;
    this.storm = { x: dir > 0 ? -r0 : W + r0, y: H * (0.25 + Math.random() * 0.5), vx: dir * 26, vy: (Math.random() - 0.5) * 8, r: r0, good, life, max: life };
    this.say(good ? 'A tailwind cell drifts in: towers under it fire faster.' : 'A static cell drifts in: towers under it fire slower. Time your placements.', 4);
  }
  private startMeteors() {
    const P = this.map.paths[0], n = 4 + (this.round >= 15 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      let x = 0, y = 0;
      if (i % 3 === 2 && this.towers.length) { const t = this.towers[Math.floor(Math.random() * this.towers.length)]; x = t.x + (Math.random() - 0.5) * 30; y = t.y + (Math.random() - 0.5) * 30; }
      else { pathPos(P.pts, P.len * (0.15 + Math.random() * 0.7), this.tmp2); x = this.tmp2[0] + (Math.random() - 0.5) * 40; y = this.tmp2[1] + (Math.random() - 0.5) * 40; }
      const t0 = (2.6 + i * 0.7) * this.warnMul; this.rocks.push({ x, y, t: t0, max: t0 });
    }
    this.say('Meteor shower! Red marks show where rocks will land. Move or sell any tower under one.', 4.5); audio.play('wave', 0.4);
  }
  private extraTick(dt: number) {
    const rd = this.round;
    if (this.rally > 0) this.rally -= dt;
    if (this.fcKind) { this.fcT -= dt; if (this.fcT <= 0) { const k = this.fcKind, mid = k === 'meteor' ? 'meteor' : 'storm'; if (this.momOff.has(mid) || this.momOff.has('forecast')) this.fcKind = ''; else if (this.momCool > 0) this.fcT = 1.5; else { this.fcKind = ''; this.momCool = 6 * this.momGap; if (k === 'meteor') this.startMeteors(); else if (!this.storm) this.startStorm(k === 'storm_good'); } } }
    for (let i = this.rocks.length - 1; i >= 0; i--) {
      const m = this.rocks[i]; m.t -= dt; if (m.t > 0) continue;
      this.rocks.splice(i, 1);
      this.explosion(m.x, m.y, 70, 'fire'); this.shake = Math.max(this.shake, 6); this.ring(m.x, m.y, 8, 74, 0.5, '#ff7a3a', 5, true);
      for (const b of this.balloons.slice()) if (!b.dead && Math.hypot(b.x - m.x, b.y - m.y) < 70 + b.def.size) this.damage(b, 6 + Math.floor(rd / 4), 'explosive', null);
      for (const t of this.towers) if (Math.hypot(t.x - m.x, t.y - m.y) < 46 && !isHero(t.def.id)) { this.disable(t, 6, '#ff6a2a'); this.text(t.x, t.y - 28, 'HIT!', '#ff7a3a', 16); }
    }
    // tower mood
    if (this.mood) { this.mood.t -= dt; if (this.mood.t <= 0) this.wake(); }
    else { this.moodT -= dt; if (this.moodT <= 0) {
      this.moodT = (30 + Math.random() * 25) * this.momGap;
      const cand = this.towers.filter((t) => !t.haunted && t.stunT <= 0 && !isHero(t.def.id) && this.glitch?.uid !== t.uid);
      const gt = rd >= 3 && cand.length >= 2 ? this.gate('mood') : 'off';
      if (gt === 'wait') this.moodT = 2 + Math.random() * 3;
      if (gt === 'go') {
        const t = cand[Math.floor(Math.random() * cand.length)];
        if (Math.random() < 0.55) { t.overT = Math.max(t.overT, 10); this.text(t.x, t.y - 30, 'Fired up!', '#ffb24a', 16); this.ring(t.x, t.y, 6, t.s.size + 30, 0.6, '#ffb24a', 4, true); this.say(`Your ${t.def.name} is fired up: faster for 10 seconds.`, 3); }
        else { t.stunT = 9999; t.stunMax = 0; t.stunCol = '#7ab0ff'; this.mood = { uid: t.uid, t: 11 }; this.say(`Your ${t.def.name} fell asleep! Tap it to wake it.`, 3.5); }
      } } }
    // bounty target
    this.bountyT -= dt;
    if (this.bountyT <= 0) {
      const gt = this.gate('bounty'); if (gt === 'wait') this.bountyT = 2 + Math.random() * 3; else this.bountyT = 1e9; let best: Balloon | null = null;
      for (const b of this.balloons) if (!b.dead && b.lane === 0 && !b.def.blimp && !b.def.goldLeak && b.dist < this.map.paths[0].len * 0.5 && (!best || b.hp > best.hp)) best = b;
      if (best && gt === 'go') { this.bountyLine = best.line; this.say('Bounty target! The crowned balloon pays big. Do not let it escape.', 4); audio.play('wave', 0.4); }
    }
    // escort
    this.escortT -= dt;
    if (this.escortT <= 0) {
      const gt = this.gate('escort'); if (gt === 'wait') { this.escortT = 2 + Math.random() * 3; } else this.escortT = 1e9;
      if (gt === 'go') { let type = 'red', best = -1;
      for (const q of this.queue) { const bd = BALLOONS[q.type]; if (bd && !bd.blimp && !bd.hidden && bd.rbe > best) { best = bd.rbe; type = q.type; } }
      const b = this.spawnBalloon(type, 0, 0, false, false, true); this.escortLine = b.line; this.escortAt = this.map.paths[0].len * 0.6;
      this.say('Escort balloon! Pop the shielded one before the flag or every balloon rallies.', 4.5); audio.play('wave', 0.4); }
    }
    if (this.escortLine >= 0) {
      let alive = false;
      for (const b of this.balloons) { if (b.dead || b.line !== this.escortLine) continue; alive = true; if (b.dist >= this.escortAt) { this.rally = 6; this.escortLine = -1; this.text(b.x, b.y - 24, 'RALLY! Balloons speed up', '#ff7a7a', 18); audio.play('leak', 0.5); break; } }
      if (!alive && this.escortLine >= 0 && !this.queue.some(() => false)) this.escortLine = -1;
    }
    // speed lane
    if (this.flare) { this.flare.t -= dt; if (this.flare.t <= 0) this.flare = null; }
    else { this.flareT -= dt; if (this.flareT <= 0) { const gt = this.gate('lane'); this.flareT = gt === 'wait' ? 2 + Math.random() * 3 : 1e9; if (gt === 'go') { const P = this.map.paths[0], d0 = P.len * (0.25 + Math.random() * 0.4); this.flare = { d0, d1: d0 + P.len * 0.18, t: 11 }; this.say('A speed lane opened! Balloons rush through the glowing stretch. Tap it to close, or bunch them for splash.', 4.5); audio.play('wave', 0.4); } } }
    // chain tap
    if (this.chain) { this.chain.t -= dt; if (this.chain.t <= 0) { this.chain = null; this.text(W / 2, 130, 'Chain missed', '#cfcfcf', 16); } }
    else { this.chainT -= dt; if (this.chainT <= 0) { const gt = this.gate('chain'); this.chainT = gt === 'wait' ? 2 + Math.random() * 3 : 1e9; if (gt === 'go') { const pts: { x: number; y: number }[] = []; for (let i = 0; i < 3; i++) pts.push({ x: W * (0.15 + Math.random() * 0.7), y: H * (0.22 + Math.random() * 0.55) }); this.chain = { pts, next: 0, t: 7 * this.warnMul }; this.say('Chain tap! Tap the three orbs in order, 1, 2, 3.', 3.5); audio.play('ability', 0.4); } } }
    // merchant
    this.merchantT -= dt;
    if (this.merchantT <= 0 && !this.fork) {
      const gt = this.gate('merchant'); this.merchantT = gt === 'wait' ? 2 + Math.random() * 3 : 1e9; let pick: { t: Tower; path: number; full: number; name: string } | null = null;
      for (const t of this.towers) for (let p = 0; p < 3; p++) { if (!this.canBuy(t, p)) continue; const full = this.upgradeCost(t, p); if (full <= 0) continue; const up = upAt(t.def, p, t.tiers[p]); if (!pick || (full > pick.full && full <= this.cash * 2 + 400)) pick = { t, path: p, full, name: (up as any)?.name ?? 'an upgrade' }; }
      if (gt === 'go' && pick && !this.mods.noUpgrades) {
        const cost = Math.round(pick.full * 0.6 / 5) * 5; this.merchant = { uid: pick.t.uid, path: pick.path, full: pick.full };
        this.fork = { id: 'merchant', text: `Merchant: ${pick.name} for your ${pick.t.def.name}, 40% off.`, sub: `Normally $${pick.full}`, cost, t: 15, max: 15 }; audio.play('ability', 0.4); this.emit();
      }
    }
  }
  private extraTap(x: number, y: number): boolean {
    if (this.mood) {
      const t = this.towers.find((q) => q.uid === this.mood!.uid);
      if (t && Math.hypot(t.x - x, t.y - y) < t.s.size + 16 * this.tapMul) { this.wake(); t.stunT = 0; const amt = 15 + this.round * 2; this.cash += amt; this.text(t.x, t.y - 28, 'Awake! +$' + amt, '#9dff9d', 16); audio.play('coin', 0.6); this.emit(); return true; }
    }
    if (this.chain) {
      const c = this.chain, p = c.pts[c.next];
      if (Math.hypot(p.y - y, p.x - x) < 38 * this.tapMul) {
        c.next++; this.ring(p.x, p.y, 6, 44, 0.4, '#8fe8ff', 4, true); audio.play('pop', 0.6);
        if (c.next >= 3) { const amt = Math.round((100 + this.round * 10) * this.rewardMul); this.cash += amt; this.chain = null; this.st('chain'); this.text(p.x, p.y - 20, 'CHAIN! +$' + amt, '#8fe8ff', 22); audio.play('coin'); }
        this.emit(); return true;
      }
    }
    if (this.flare) {
      const P = this.map.paths[0]; pathPos(P.pts, (this.flare.d0 + this.flare.d1) / 2, this.tmp2);
      let near = Math.hypot(this.tmp2[0] - x, this.tmp2[1] - y) < 50 * this.tapMul;
      for (let k = 0; k <= 4 && !near; k++) { pathPos(P.pts, this.flare.d0 + (this.flare.d1 - this.flare.d0) * k / 4, this.tmp2); if (Math.hypot(this.tmp2[0] - x, this.tmp2[1] - y) < 34 * this.tapMul) near = true; }
      if (near) { this.flare = null; this.text(x, y - 16, 'Lane closed', '#cfcfcf', 15); audio.play('click', 0.7); this.emit(); return true; }
    }
    return false;
  }

  private makeFork() {
    const rd = this.round; let lead = '', best = -1;
    for (const q of this.queue) { const bd = BALLOONS[q.type]; if (bd && bd.rbe > best) { best = bd.rbe; lead = bd.name; } }
    const r = Math.random();
    if (r < 0.4) { const cost = Math.round((140 + rd * 9) / 5) * 5; this.fork = { id: 'freeze', text: `${lead || 'Heavy'} balloons ahead. Freeze them for 3.5 seconds?`, sub: 'Time Stop on every balloon', cost, t: 10, max: 10 }; }
    else if (r < 0.75) { const cost = Math.round((110 + rd * 7) / 5) * 5; this.fork = { id: 'boost', text: 'Overcharge your towers for 12 seconds?', sub: 'Every tower fires much faster', cost, t: 10, max: 10 }; }
    else { const cost = Math.round((60 + rd * 4) / 5) * 5; this.fork = { id: 'gamble', text: 'Double or nothing? Pay in, then flip.', sub: '50%: get back 2.5x. 50%: lose it', cost, t: 10, max: 10 }; }
    audio.play('ability', 0.4); this.emit();
  }
  forkAccept() {
    const f = this.fork; if (!f) return;
    if (this.cash < f.cost) { this.say('Not enough cash for that.', 2); return; }
    if (f.id === 'merchant' && this.merchant) {
      const mc = this.merchant, t = this.towers.find((q) => q.uid === mc.uid); this.fork = null; this.merchant = null;
      if (!t) { this.emit(); return; }
      const rebate = mc.full - f.cost; this.cash += rebate;
      if (this.upgrade(mc.uid, mc.path)) { this.text(t.x, t.y - 30, 'Merchant deal! -40%', '#9dff9d', 16); this.st('merchant'); } else { this.cash -= rebate; this.say('That upgrade is not available any more.', 2.5); }
      this.emit(); return;
    }
    this.cash -= f.cost; this.fork = null; this.st('fork');
    if (f.id === 'freeze') { this.timeStopT = 3.5; this.ring(W / 2, H / 2, 0, 900, 1, '#5affff', 8, true); this.say('Frozen!', 2); audio.play('ability', 0.6); }
    else if (f.id === 'boost') { for (const t of this.towers) { t.overT = Math.max(t.overT, 12); this.ring(t.x, t.y, 5, 40, 0.5, '#ffe66b', 3, true); } this.say('Overcharged!', 2); audio.play('ability', 0.6); }
    else if (Math.random() < 0.5) { const win = Math.round(f.cost * 2.5); this.cash += win; this.text(W / 2, 150, 'WIN! +$' + win, '#9dff9d', 26); audio.play('fanfare', 0.7); }
    else { this.text(W / 2, 150, 'Lost it all', '#ff7a7a', 22); audio.play('leak', 0.5); }
    this.emit();
  }
  forkHold() { if (this.fork) { this.fork = null; this.emit(); } }
  private momentTap(x: number, y: number): boolean {
    if (!this.momentsOn) return false;
    if (this.extraTap(x, y)) return true;
    if (this.glitch) {
      const t = this.towers.find((q) => q.uid === this.glitch!.uid);
      if (t && Math.hypot(t.x - x, t.y - y) < t.s.size + 16) {
        this.glitch = null; const amt = 20 + this.round * 3; this.cash += amt; this.text(t.x, t.y - 28, 'Patched! +$' + amt, '#9dff9d', 16); this.ring(t.x, t.y, 6, 50, 0.5, '#9dff9d', 3, true); audio.play('coin', 0.7); this.st('patched'); this.emit(); return true;
      }
    }
    for (let i = this.moments.length - 1; i >= 0; i--) {
      const m = this.moments[i], rad = m.kind === 'hero' ? 44 : m.kind === 'rescue' ? 30 : 42;
      if (Math.hypot(m.x - x, m.y - y) > rad) continue;
      if (m.kind === 'golden') {
        const jp = m.hp === 2; const amt = Math.round(((110 + this.round * 14) * (jp ? 3 : 1)) * this.rewardMul); this.cash += amt; this.moments.splice(i, 1); this.st('golden'); if (jp) { this.streak = 0; this.hitStopT = Math.max(this.hitStopT, 0.3); this.shake = Math.max(this.shake, 8); this.text(m.x, m.y - 44, 'JACKPOT!', '#ff6aff', 28); } else this.streak++;
        this.text(m.x, m.y - 16, '+$' + amt, '#ffd23a', 24); this.ring(m.x, m.y, 6, 70, 0.6, '#ffd23a', 5, true); audio.play('coin');
        for (let k = 0; k < 26; k++) this.part(m.x, m.y, (Math.random() - 0.5) * 320, -80 - Math.random() * 240, 1.0, 6, 6, '#ffd23a', 6, 420, 0.5);
      } else if (m.kind === 'drop') {
        this.moments.splice(i, 1); this.st('supplydrop'); this.streak++; const r = Math.random();
        if (r < 0.45) { const amt = Math.round((90 + this.round * 10) * this.rewardMul); this.cash += amt; this.text(m.x, m.y - 16, '+$' + amt, '#ffd23a', 20); }
        else if (r < 0.75) { const ids = Object.keys(STRIKE_BY_ID); const id = ids[Math.floor(Math.random() * ids.length)]; if (id) { this.strikeStock[id] = Math.min(STRIKE_MAX, (this.strikeStock[id] ?? 0) + 1); this.text(m.x, m.y - 16, 'FREE ' + (STRIKE_BY_ID[id]?.name ?? 'STRIKE').toUpperCase(), '#ffb86b', 17); } }
        else { for (const t of this.towers) t.overT = Math.max(t.overT, 9); this.text(m.x, m.y - 16, 'TOWER BOOST!', '#ff9a3a', 20); }
        this.ring(m.x, m.y, 6, 52, 0.5, '#ffe066', 4, true); audio.play('coin');
        for (let k = 0; k < 14; k++) this.part(m.x, m.y, (Math.random() - 0.5) * 240, -60 - Math.random() * 160, 0.9, 5, 5, '#ffd23a', 6, 300, 0.5);
      } else if (m.kind === 'hero') {
        const h = this.towers.find((t) => t.uid === m.hp); this.moments.splice(i, 1); if (!h) return true; this.st('heropower');
        h.overT = Math.max(h.overT, 10);
        if (h.s.ability && (this.restrict !== 'noAb')) { const was = h.abilityCd; h.abilityCd = 0; this.activate(h.uid, 1); h.abilityCd = Math.min(was, h.abilityCd); }
        const amt = Math.round((60 + this.round * 8) * this.rewardMul); this.cash += amt;
        this.text(h.x, h.y - 40, 'POWER SURGE! +$' + amt, '#ffd23a', 20); this.ring(h.x, h.y, 8, 120, 0.7, '#ffd23a', 6, true); audio.play('ability', 0.8);
      } else if (m.kind === 'rescue') {
        this.moments.splice(i, 1); this.text(m.x, m.y - 14, 'Oops. You popped it.', '#ff9a9a', 16); this.ring(m.x, m.y, 4, 30, 0.4, '#ff9a9a', 3, true); audio.play('pop', 0.5);
      }
      this.emit(); return true;
    }
    return false;
  }

  private portalFx(x: number, y: number, loop: boolean) {
    this.st(loop ? 'loopback' : 'portal'); this.runStat.portals++;
    const c = loop ? '#ff9ae8' : '#8ae8ff';
    this.ring(x, y, 4, 40, 0.5, c, 4, true); this.ring(x, y, 2, 22, 0.35, '#ffffff', 2, true);
    for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28; this.part(x, y, Math.cos(a) * 70, Math.sin(a) * 70, 0.45, 4, 0, c, 4, 0, 2, true); }
  }
  private moveLane(b: Balloon, lane: number, dist: number) {
    const P = this.map.paths[lane];
    b.lane = lane; b.dist = dist;
    for (const bi of P.branches ?? []) if (dist >= (this.map.paths[bi].forkAt ?? 0)) b.forkMask |= 1 << bi;
    pathPos(P.pts, Math.min(P.len - 1, dist), this.tmp); b.x = this.tmp[0]; b.y = this.tmp[1]; b.ang = this.tmp[2];
  }
  private gadgetStep(b: Balloon) {
    const g = this.map.gadgets;
    b.under = false;
    for (let i = 0; i < g.portals.length; i++) {
      const q = g.portals[i];
      if (q.lane !== b.lane || (b.pmask & (1 << i)) || b.dist < q.a || b.dist > q.a + 70) continue;
      b.pmask |= 1 << i;
      this.portalFx(b.x, b.y, q.loop);
      this.moveLane(b, b.lane, q.b);
      this.portalFx(b.x, b.y, q.loop);
      audio.play('clink', 0.25);
    }
    for (const t of g.tunnels) if (t.lane === b.lane && b.dist > t.a + 8 && b.dist < t.b - 8) { if (!b.under) this.st('tunnel'); b.under = true; break; }
    for (let i = 0; i < g.bridges.length; i++) {
      const br = g.bridges[i], bit = 1 << (4 + i);
      if (br.lane !== b.lane || (b.pmask & bit) || b.dist < br.a) continue;
      b.pmask |= bit;
      if (b.def.blimp) {
        if (++this.bridgeW[i] >= 3 && !this.bridgeBroken[i]) {
          this.bridgeBroken[i] = true; this.st('bridgeBreak'); this.runStat.bridges++;
          pathPos(this.map.paths[br.lane].pts, (br.a + br.b) / 2, this.tmp2);
          this.explosion(this.tmp2[0], this.tmp2[1], 50, 'fire', false); this.shake = Math.max(this.shake, 5);
          this.say('The bridge collapsed under the blimps!', 3); audio.play('boomBig', 0.5);
        }
      } else if (b.dist < br.b && (this.bridgeBroken[i] || this.bridgeUp[i] > 0) && Math.random() < (this.bridgeUp[i] > 0 ? 0.65 : 0.45)) {
        b.plunge = true; b.hp = 0;
        this.text(b.x, b.y - b.def.size - 8, 'PLUNGE!', '#9fe8ff', 13);
        this.ring(b.x, b.y, 6, 34, 0.45, '#7fd0ff', 3, true);
        this.popBalloon(b, 0, 'normal', null);
        return;
      }
    }
    const j = g.junction;
    if (j && !(b.pmask & 128)) {
      if (b.lane === j.l0 && b.dist >= j.d0 && b.dist < j.d0 + 70) { b.pmask |= 128; if (Math.random() < 0.5) { this.portalFx(b.x, b.y, false); this.moveLane(b, j.l1, j.d1); } }
      else if (b.lane === j.l1 && b.dist >= j.d1 && b.dist < j.d1 + 70) { b.pmask |= 128; if (Math.random() < 0.5) { this.portalFx(b.x, b.y, false); this.moveLane(b, j.l0, j.d0); } }
    }
  }

  /** Map-object taps (crates, haunted towers, cannons, levers). Returns true when the tap was used. */

  /** Skycrane: while set, taps lift one tower and set it down on a clear spot. */
  reloc: { crane: number; picked: number; left: number; moved: number } | null = null;
  startReloc(uid: number) {
    const t = this.towers.find((x) => x.uid === uid);
    if (!t || t.s.ability !== 'relocate' || t.abilityCd > 0 || (this.restrict === 'noAb' && this.roundActive)) return;
    if (this.towers.length < 2) { this.say('Skycrane needs another tower to lift.', 2.5); return; }
    this.selected = -1; this.selBalloon = -1;
    this.reloc = { crane: uid, picked: -1, left: Math.max(1, Math.round(t.s.relocN)), moved: 0 };
    this.say(`Skycrane: tap a tower to lift (${this.reloc.left} move${this.reloc.left > 1 ? 's' : ''}), then tap a clear spot`, 6);
    audio.play('ability', 0.6); this.emit();
  }
  endReloc() {
    const r = this.reloc; if (!r) return;
    this.reloc = null;
    const c = this.towers.find((x) => x.uid === r.crane);
    if (c && r.moved > 0) { c.abilityCd = c.abilityMax * c.s.relocCd; this.abilityUses++; }
    this.emit();
  }
  private relocTap(x: number, y: number): boolean {
    const r = this.reloc!;
    const crane = this.towers.find((t) => t.uid === r.crane);
    if (!crane) { this.reloc = null; return false; }
    let hit: Tower | null = null, bd = 1e9;
    for (const t of this.towers) { const d = Math.hypot(t.x - x, t.y - y); if (d < t.s.size + 8 && d < bd) { bd = d; hit = t; } }
    if (hit) {
      if (hit.uid === r.crane) { this.endReloc(); return true; }
      r.picked = r.picked === hit.uid ? -1 : hit.uid;
      audio.play('click', 0.7); this.emit(); return true;
    }
    if (r.picked < 0) { this.endReloc(); return true; }
    const t = this.towers.find((q) => q.uid === r.picked);
    if (!t) { r.picked = -1; return true; }
    if (!this.canPlace(t.def, x, y, t.uid)) { this.text(x, y - 18, 'Blocked', '#ff7a7a', 16); audio.play('leak', 0.4); return true; }
    const fromX = t.x, fromY = t.y;
    const plat = this.freePlatformAt(x, y);
    if (plat >= 0) [x, y] = railPos(this.map.rails[plat], this.time);
    else if (this.map.gadgets.pads.length) { const pi = this.padAt(x, y); if (pi >= 0) { x = this.map.gadgets.pads[pi].x; y = this.map.gadgets.pads[pi].y; } }
    t.x = x; t.y = y; t.rail = plat; t.cd = Math.max(t.cd, 0.4);
    if (t.unit) { t.unit.x = x; t.unit.y = y; }
    t.spikeSpots = []; t.hitMap.clear();
    if (crane.s.relocBoost > 0) t.overT = Math.max(t.overT, crane.s.relocBoost);
    // synergy: a Cooldown Relay covering the landing spot gives the tower fresh hands (a few seconds of haste)
    if (this.towers.some((o) => o !== t && o.s.haste > 0 && Math.hypot(o.x - x, o.y - y) <= o.s.range)) { t.overT = Math.max(t.overT, 5); this.text(x, y - 34, 'Fresh hands!', '#9ae0ff', 14); }
    this.buffDirty = true;
    this.ring(fromX, fromY, 6, 36, 0.45, '#ffd27a', 3, true); this.ring(x, y, 6, 46, 0.55, '#ffd27a', 4, true);
    for (let k = 0; k < 10; k++) this.part(x, y, (Math.random() - 0.5) * 160, -40 - Math.random() * 100, 0.7, 4, 4, '#ffd27a', 5, 300, 0.4);
    audio.play('place', 0.7);
    r.moved++; r.left--; r.picked = -1;
    if (r.left <= 0) { this.endReloc(); this.say('Skycrane: set down. Recharging.', 2.2); }
    else { this.say(`Skycrane: ${r.left} more move${r.left > 1 ? 's' : ''}. Tap the crane when done.`, 4); this.emit(); }
    return true;
  }
  tapAt(x: number, y: number): boolean {
    if (this.reloc) return this.relocTap(x, y);
    for (let i = this.fruit.length - 1; i >= 0; i--) { const f = this.fruit[i]; if (Math.hypot(f.x - x, f.y - y) <= 34 * this.tapMul) { this.collectFruit(i); this.emit(); return true; } }
    if (this.momentTap(x, y)) return true;
    const g = this.map.gadgets;
    for (let i = this.crates.length - 1; i >= 0; i--) {
      const c = this.crates[i];
      if (Math.hypot(c.x - x, c.y - y) > 36) continue;
      this.crates.splice(i, 1);
      this.st('crate'); this.st('crate:' + c.kind); this.runStat.crates++;
      if (c.kind === 'cash') { const amt = Math.round(50 + this.round * 7); this.cash += amt; this.text(c.x, c.y - 14, '+$' + amt, '#ffe066', 18); }
      else if (c.kind === 'frenzy') { this.frenzyT = 9; this.buffDirty = true; this.text(c.x, c.y - 14, 'FRENZY!', '#ff9a3a', 18); }
      else { this.lives += 3; this.text(c.x, c.y - 14, '+3 lives', '#ff7a9a', 18); }
      this.ring(c.x, c.y, 6, 44, 0.5, '#ffe066', 4, true); audio.play('coin');
      for (let k = 0; k < 10; k++) this.part(c.x, c.y, (Math.random() - 0.5) * 200, -60 - Math.random() * 140, 0.8, 5, 5, '#ffd23a', 6, 300, 0.5);
      this.emit(); return true;
    }
    for (let i = this.raiders.length - 1; i >= 0; i--) {
      const r = this.raiders[i], d = r.def;
      if (Math.hypot(r.x - x, r.y - y) > 44 * Math.max(1, d.scale * 0.8)) continue;
      r.hp--; r.flash = 0.2; this.st('raiderHit'); audio.play('pop', 0.5);
      if (r.hp > 0) {
        this.text(r.x, r.y - 20, r.hp === 1 ? 'One more!' : 'Pop!', '#9dff9d', 15); this.ring(r.x, r.y, 4, 30, 0.3, '#9dff9d', 3, true);
        if (d.kind === 'blink') {
          if (r.latched) { this.runjam(r); r.latched = false; }
          const c = this.freeTowers(r).filter((t) => t !== r.tower); if (c.length) r.tower = c[Math.floor(Math.random() * c.length)];
          const a = Math.random() * 6.28; r.x = Math.max(20, Math.min(W - 20, r.x + Math.cos(a) * 220)); r.y = Math.max(20, Math.min(H - 20, r.y + Math.sin(a) * 160));
          this.ring(r.x, r.y, 6, 44, 0.4, d.color, 4, true); this.text(r.x, r.y - 24, 'Blink!', d.color, 15);
        }
        this.emit(); return true;
      }
      this.raiders.splice(i, 1);
      if (r.latched) this.runjam(r);
      const amt = Math.round((30 + this.round * 4) * d.pay + r.loot * (d.kind === 'purse' ? 1.5 : 0)); this.cash += amt; this.st('raiderPop'); this.st('raider:' + d.id);
      this.text(r.x, r.y - 20, `${d.name} popped! +$${amt}`, '#ffe066', 16); this.ring(r.x, r.y, 6, 54, 0.5, '#9dff9d', 4, true);
      for (let k = 0; k < 10; k++) this.part(r.x, r.y, (Math.random() - 0.5) * 220, -40 - Math.random() * 120, 0.7, 5, 5, d.color, 6, 300, 0.5);
      this.emit(); return true;
    }
    for (const t of this.towers) {
      if (t.haunted && Math.hypot(t.x - x, t.y - y) < t.s.size + 16) {
        t.haunted = false; t.stunT = 0; this.st('unhaunt');
        this.text(t.x, t.y - 28, 'Boo! Gone.', '#d8c8ff', 15); this.ring(t.x, t.y, 6, t.s.size + 40, 0.5, '#d8c8ff', 4, true); audio.play('upgrade', 0.4);
        this.emit(); return true;
      }
    }
    for (let i = 0; i < g.cannons.length; i++) {
      const c = g.cannons[i];
      if (Math.hypot(c.x - x, c.y - y) > 38) continue;
      this.fireCannon(i); return true;
    }
    for (let i = 0; i < g.levers.length; i++) {
      const l = g.levers[i];
      if (Math.hypot(l.x - x, l.y - y) > 34) continue;
      this.pullLever(i); return true;
    }
    return false;
  }
  private fireCannon(i: number) {
    const c = this.map.gadgets.cannons[i];
    if (this.cannonCd[i] > 0) { this.say(`Cannon recharging… ${Math.ceil(this.cannonCd[i])}s`, 1.4); return; }
    const list = this.balloons.filter((b) => !b.dead && !b.under && b.x > 0 && b.y > 0 && b.x < W && b.y < H && Math.hypot(b.x - c.x, b.y - c.y) < 340)
      .sort((a, b) => b.def.rbe - a.def.rbe).slice(0, 5);
    if (!list.length) { this.say('No balloons in cannon range', 1.4); return; }
    this.cannonCd[i] = 14; this.cannonFlash[i] = 1; this.st('cannon'); this.runStat.cannons++; if (list.length >= 5) this.st('cannon5');
    const dmg = 14 + this.round * 3;
    audio.play('boomBig', 0.5);
    this.explosion(c.x, c.y, 26, 'fire', false);
    for (const b of list) {
      this.lightning(c.x, c.y, b.x, b.y, '#ffd27a', 2.6, 0.22);
      this.explosion(b.x, b.y, 36, 'fire', false);
      this.damage(b, dmg, 'explosive', null);
    }
    this.shake = Math.max(this.shake, 3);
  }
  private pullLever(i: number) {
    const l = this.map.gadgets.levers[i];
    audio.play('click');
    if (l.kind === 'branch') {
      this.leverMode[i] = (this.leverMode[i] + 1) % 3;
      this.say(['Lever: balloons split on their own', 'Lever: balloons take the side route', 'Lever: balloons stay on the main route'][this.leverMode[i]], 2.4);
    } else {
      if (this.leverCd[i] > 0) { this.say(`Lever recharging… ${Math.ceil(this.leverCd[i])}s`, 1.4); return; }
      this.leverCd[i] = 14; this.st('lever'); this.runStat.levers++;
      if (this.bridgeBroken[l.ref]) { this.bridgeBroken[l.ref] = false; this.bridgeW[l.ref] = 0; this.st('bridgeFix'); this.say('Bridge repaired!', 2); }
      else { this.bridgeUp[l.ref] = 5; this.st('bridgeRaise'); this.say('Bridge raised — balloons will tumble off!', 2.4); }
    }
    this.ring(l.x, l.y, 4, 34, 0.4, '#ffffff', 3, true);
  }

  /** Is this tower covered by a Lightning Rod? */
  prismed(t: Tower) { for (const o of this.towers) if (o.s.prism > 0 && o.stunT <= 0 && Math.hypot(o.x - t.x, o.y - t.y) < o.e.range) return true; return false; }
  /** Returns true if a disabling pulse aimed at this tower is stopped (ward aura, or a Shield Pylon's one-time shield). */
  blocks(t: Tower): boolean {
    if (this.warded(t)) { this.ring(t.x, t.y, 8, t.s.size + 22, 0.4, '#ffe96b', 3, true); return true; }
    if (t.pylCd > 0) return false;
    for (const o of this.towers) {
      if (o === t || o.s.pylon <= 0 || o.stunT > 0 || Math.hypot(o.x - t.x, o.y - t.y) >= o.e.range) continue;
      t.pylCd = Math.max(3, o.e.pylon);
      this.ring(t.x, t.y, 8, t.s.size + 26, 0.5, '#7ad0ff', 4, true);
      this.lightning(o.x, o.y, t.x, t.y, '#7ad0ff', 2, 0.3);
      this.text(t.x, t.y - t.s.size - 12, 'BLOCKED', '#7ad0ff', 12); audio.play('clink', 0.6);
      if (o.e.pylonZap > 0) for (const b of this.query(t.x, t.y, 120, this.qbuf2).slice()) { this.lightning(t.x, t.y, b.x, b.y, '#9fe8ff', 2, 0.2); this.damage(b, o.e.pylonZap, 'energy', o, undefined); }
      return true;
    }
    return false;
  }
  cutLink(b: Balloon) {
    const o = this.balloons.find((q) => q.uid === b.link);
    b.link = 0;
    if (o) { o.link = 0; this.lightning(b.x, b.y, o.x, o.y, '#9fd0ff', 2.5, 0.25); this.ring(o.x, o.y, 4, 24, 0.3, '#9fd0ff', 2, true); }
    this.ring(b.x, b.y, 4, 24, 0.3, '#9fd0ff', 2, true); this.text(b.x, b.y - b.def.size - 8, 'SNIP', '#9fd0ff', 11);
  }
  cure(b: Balloon) {
    const x = b.para * PARA_HP;
    b.hp = Math.max(1, b.hp - x); b.maxHp = Math.max(1, b.maxHp - x); b.para = 0;
    this.text(b.x, b.y - b.def.size - 10, 'CURED', '#9affc0', 12);
    for (let i = 0; i < 8; i++) this.part(b.x, b.y, (Math.random() - 0.5) * 120, -40 - Math.random() * 80, 0.6, 4, 0, '#9aff6a', 6, 0, 1, true);
  }
  updateChains(dt: number) {
    if (!this.chainQ.length) return;
    const q = this.chainQ; this.chainQ = [];
    for (const c of q) {
      c.t -= dt;
      if (c.t > 0) { this.chainQ.push(c); continue; }
      const o = c.b;
      if (o.dead) continue;
      this.lightning(c.sx, c.sy, o.x, o.y, o.def.chain || o.def.domino ? '#ffe9a0' : o.def.color, 2.4, 0.2);
      o.hp = 0; this.popBalloon(o, 0, 'normal', c.tw);
    }
  }
  /** Temporarily disables a tower; the colour and duration drive the on-screen status effect. */
  disable(t: Tower, dur: number, col: string) {
    if (Math.max(...t.tiers) >= 3 || isHero(t.def.id)) dur *= 0.5;   // veteran towers shake off disables: a generic answer when no specific counter is handy
    if (t.stunT <= 0 || dur > t.stunT) { t.stunT = Math.max(t.stunT, dur); t.stunMax = Math.max(dur, t.stunT); t.stunCol = col; }
  }
  /** A Seeker blows itself up beside the nearest tower of its category, shorting out that category nearby. */
  detonateSeeker(b: Balloon) {
    const d = b.def, col = SEEK_COL[d.seek!] ?? '#ffffff';
    b.dead = true;
    let n = 0;
    for (const t of this.towers) {
      if (t.def.cat !== d.seek || Math.hypot(t.x - b.x, t.y - b.y) > 140 + t.s.size) continue;
      this.lightning(b.x, b.y, t.x, t.y, col, 3, 0.4);
      if (this.blocks(t)) continue;
      this.disable(t, 3.2, col); n++;
      this.ring(t.x, t.y, 8, t.s.size + 24, 0.5, col, 4, true);
    }
    this.ring(b.x, b.y, 8, 140, 0.55, col, 5, true); this.ring(b.x, b.y, 4, 70, 0.4, '#ffffff', 2, true);
    this.explosion(b.x, b.y, 34, 'plasma', false); this.shake = Math.max(this.shake, 2.5);
    this.text(b.x, b.y - d.size - 12, n ? 'EMP!' : 'FIZZLE', col, 14); audio.play('zap', 0.7);
    this.st('seekerBoom');
  }
  updateClouds(dt: number) {
    for (const c of this.clouds) {
      c.life -= dt; c.tick -= dt;
      const dmgTick = c.tick <= 0; if (dmgTick) c.tick = 1;
      const s = c.s;
      for (const b of this.query(c.x, c.y, c.r, this.qbuf).slice()) {
        const entering = b.cloudT <= 0; b.cloudT = 0.3;
        if (!b.def.noSlow) { b.slowT = Math.max(b.slowT, 0.35); b.slowF = Math.min(b.slowF, b.def.blimp ? Math.max(0.6, s.slow) : s.slow); }
        if (entering && s.stun > 0 && !b.def.noSlow && !b.def.blimp) b.stunT = Math.max(b.stunT, s.stun);
        if (dmgTick && s.dmg > 0) this.damage(b, s.dmg, 'normal', c.tw, s);
      }
    }
    this.clouds = this.clouds.filter((c) => c.life > 0);
  }
  kegSpent(t: Tower) {
    const back = Math.round(t.spent * t.s.salvage);
    if (back > 0) { this.cash += back; this.text(t.x, t.y - 28, '+$' + back, '#ffe066', 14); }
    const i = this.towers.indexOf(t);
    if (i >= 0) this.towers.splice(i, 1);
    if (this.selected === t.uid) this.selected = -1;
    this.buffDirty = true; this.emit();
  }
  warded(t: Tower) { for (const o of this.towers) if (o.s.ward > 0 && o.stunT <= 0 && Math.hypot(o.x - t.x, o.y - t.y) < o.e.range) return true; return false; }
  hexed(t: Tower) { for (const o of this.towers) if (o.s.curse > 0 && o.stunT <= 0 && Math.hypot(o.x - t.x, o.y - t.y) < o.e.range) return true; return false; }
  private vaulted(x: number, y: number) { let n = 0; for (const o of this.towers) if (o.s.vault > 0 && o.stunT <= 0 && Math.hypot(o.x - x, o.y - y) < o.e.range) n += o.s.vault; return n; }
  private delayed: { b: Balloon; dmg: number; t: number; tw: Tower; s: Stats }[] = [];

  uncloak() {
    for (const o of this.balloons) if (o.stormCamo) { o.stormCamo = false; if (!o.def.camo) o.camo = false; }
    this.stormCloaked = false;
  }

  /** Is this balloon about to walk into the range of a long-range tower? (used by shy balloons) */
  private nearHotZone(b: Balloon): boolean {
    const path = this.map.paths[b.lane];
    pathPos(path.pts, Math.min(path.len - 1, b.dist + 95), this.tmp2);
    for (const t of this.towers) {
      const r = t.e.range;
      if (r < 150) continue;
      if (Math.hypot(t.x - this.tmp2[0], t.y - this.tmp2[1]) < r && Math.hypot(t.x - b.x, t.y - b.y) >= r * 0.96) return true;
    }
    return false;
  }

  private updateBalloons(dt: number) {
    const stop = this.timeStopT > 0;
    // ── cunning-balloon pre-pass: storms, magnets ──
    this.storms.length = 0; this.magnets.length = 0;
    for (const b of this.balloons) {
      if (b.dead) continue;
      b.mag = 1; b.revealed = false;
      if (b.def.storm || (b.def.id === 'behemoth' && b.phase >= 2)) this.storms.push(b);
      if (b.def.magnet && b.degT <= 0) this.magnets.push(b);
    }
    for (const t of this.towers) if (t.s.lens > 0 && t.stunT <= 0) for (const o of this.balloons) if (!o.dead && o.def.fake && Math.hypot(o.x - t.x, o.y - t.y) < t.e.range) o.revealed = true;
    for (const sl of this.balloons) {
      if (sl.dead || !sl.def.slip) continue;
      for (const o of this.balloons) {
        if (o.dead || o === sl || o.def.blimp || o.lane !== sl.lane || o.def.slip || o.cloudT > 0) continue;
        const dd = o.dist - sl.dist;
        if (dd < 0 && dd > -110) o.mag = Math.max(o.mag, 1.35);
      }
    }
    for (const sb of this.storms) {
      const r = sb.def.storm ?? 230;
      for (const o of this.balloons) {
        if (o.dead || o.def.blimp || o.camo) continue;
        if (Math.hypot(o.x - sb.x, o.y - sb.y) < r * 0.8) { o.camo = true; o.stormCamo = true; this.stormCloaked = true; }
      }
    }
    if (this.cloakOn) for (const o of this.balloons) if (!o.dead && !o.def.blimp && !o.camo) { o.camo = true; o.stormCamo = true; this.stormCloaked = true; }
    if (this.storms.length === 0 && this.stormCloaked && !this.cloakOn) this.uncloak();
    for (const m of this.magnets) {
      for (const o of this.balloons) {
        if (o.dead || o === m || o.def.blimp || o.lane !== m.lane || o.def.magnet) continue;
        const dd = o.dist - m.dist;
        if (Math.abs(dd) < 120 && Math.hypot(o.x - m.x, o.y - m.y) < 120) o.mag = dd < 0 ? 1.3 : 0.75;
      }
    }
    for (const b of this.balloons) {
      if (b.dead) continue;
      const d = b.def;
      if (b.hitT > 0) b.hitT -= dt;
      if (b.popIn > 0) b.popIn = Math.max(0, b.popIn - dt / 0.34);
      if (b.exposedT > 0) b.exposedT -= dt;
      if (b.webT > 0) b.webT -= dt;
      if (b.frozen > 0) b.frozen -= dt;
      b.bob += dt * 3;
      if (b.degT > 0) b.degT -= dt;
      if (b.oilT > 0) b.oilT -= dt;
      if (d.ghostFx || d.fake) { b.life -= dt; if (b.life <= 0) { this.ring(b.x, b.y, 4, d.size * 1.6, 0.3, d.fake ? '#ffe0a0' : '#aef6ff', 2, true); b.dead = true; continue; } }
      if (b.cloudT > 0) b.cloudT -= dt;
      if (b.markT > 0) b.markT -= dt;
      if (b.mimicT > 0) { b.mimicT -= dt; if (b.mimicT <= 0) b.mimicType = ''; }
      if (d.id === 'mirage' && !stop) {
        b.mirT -= dt;
        if (b.mirT <= 0) {
          b.mirT = 4.2 + Math.random() * 1.6;
          for (let k = 0; k < 2; k++) {
            const f = this.spawnBalloon('miragefake', b.lane, Math.max(0, b.dist + (k ? -1 : 1) * (16 + Math.random() * 14)), false, false, false, b.line);
            f.forkMask = b.forkMask; f.popIn = 1; f.kx = k ? -0.8 : 0.8;
          }
          this.ring(b.x, b.y, 6, 46, 0.5, '#ffe0a0', 3, true);
        }
      }
      if (d.sapper && !stop) {
        b.sapT -= dt;
        if (b.sapT <= 0) {
          let best: Tower | null = null, bd = d.sapper;
          for (const t of this.towers) { const dd = Math.hypot(t.x - b.x, t.y - b.y); if (dd < bd && t.stunT <= 0) { bd = dd; best = t; } }
          if (best) {
            b.sapT = 6.5 + Math.random() * 1.5;
            this.lightning(b.x, b.y, best.x, best.y, '#ffe24a', 3, 0.4);
            if (!this.blocks(best)) {
              this.disable(best, 3.4, '#ffe24a');
              this.ring(best.x, best.y, 8, best.s.size + 24, 0.5, '#ffe24a', 4, true);
              this.text(best.x, best.y - best.s.size - 12, 'SAPPED', '#ffe24a', 12); audio.play('zap', 0.6);
            }
          } else b.sapT = 0.5;
        }
      }
      if (d.burrow && !stop) {
        b.digT -= dt;
        if (b.digT <= 0) {
          b.dig = !b.dig; b.digT = b.dig ? 1.8 : 2.4;
          for (let i = 0; i < 8; i++) this.part(b.x, b.y + d.size * 0.6, (Math.random() - 0.5) * 120, -30 - Math.random() * 60, 0.5, 4, 1, '#a0825a', 2, 220, 1);
          this.ring(b.x, b.y + d.size * 0.5, 4, 26, 0.35, '#a0825a', 2, false);
        }
      }
      if (d.seek && !stop) {
        for (const t of this.towers) if (t.def.cat === d.seek && Math.hypot(t.x - b.x, t.y - b.y) < 70 + t.s.size) { this.detonateSeeker(b); break; }
        if (b.dead) continue;
      }
      if (d.parasite) {
        if (b.sapT > 0) b.sapT -= dt;
        let host: Balloon | null = null, hd = 170;
        for (const o of this.balloons) {
          if (o.dead || o === b || o.lane !== b.lane || o.def.blimp || o.def.parasite || o.def.fake || o.def.ghostFx || o.para >= 3) continue;
          const dd = o.dist - b.dist;
          if (dd > -10 && dd < hd) { hd = dd; host = o; }
        }
        if (host) {
          b.mag = Math.max(b.mag, 1.5);
          if (hd < 22 && b.sapT <= 0) {
            b.dead = true; host.para++; host.hp += PARA_HP; host.maxHp += PARA_HP; host.hitT = 0.15;
            this.ring(host.x, host.y, 4, host.def.size * 2, 0.35, '#9aff6a', 3, true); this.text(host.x, host.y - host.def.size - 8, '+' + PARA_HP + ' HP', '#9aff6a', 11);
            continue;
          }
        }
      }
      if (d.thief || d.hoard) {
        let inRange = false;
        for (const t of this.towers) if (Math.hypot(t.x - b.x, t.y - b.y) < t.e.range) { inRange = true; break; }
        if (inRange && this.cash > 0 && !this.vaulted(b.x, b.y)) {
          const pr = this.round / Math.max(1, this.total);
          const cap = d.hoard ? 1500 : 240;
          const amt = Math.min(this.cash, (d.hoard ? 16 + 26 * pr : 3 + 8 * pr) * dt, Math.max(0, cap - b.stolen));
          if (amt > 0) {
            this.cash -= amt; b.stolen += amt; b.stealAcc += amt;
            if (Math.random() < dt * 14) { const a = Math.random() * 6.28; this.part(b.x + Math.cos(a) * 34, b.y + Math.sin(a) * 34, -Math.cos(a) * 80, -Math.sin(a) * 80, 0.4, 4, 2, '#ffd23a', 6, 0, 0, true); }
            if (b.stealAcc >= 12) { this.text(b.x, b.y - d.size - 10, '-$' + Math.round(b.stealAcc), '#ff7a7a', 12); b.stealAcc = 0; }
          }
        }
      }
      if (d.brood && b.broodN > 0 && this.roundActive) {
        b.broodT -= dt;
        if (b.broodT <= 0) {
          b.broodT = 0.85; b.broodN--;
          const sw = this.spawnBalloon('swarmling', b.lane, Math.max(0, b.dist - 16), false, false, false, b.line);
          sw.forkMask = b.forkMask;
          this.part(b.x - Math.cos(b.ang) * d.size, b.y - Math.sin(b.ang) * d.size, 0, 0, 0.25, 10, 2, '#ffe14a', 4, 0, 0, true);
          audio.play('whoosh', 0.2);
        }
      }
      if (d.warden || (d.id === 'behemoth' && b.phase >= 1)) {
        b.wardT -= dt;
        if (b.wardT <= 0) {
          b.wardT = d.warden ? 6.5 : 7;
          let pick: Tower | null = null;
          const bait = this.towers.find((t) => t.s.bait > 0 && t.stunT <= 0);
          if (bait) pick = bait;
          else if (d.warden) { for (const t of this.towers) if (t.stunT <= 0 && !this.warded(t) && (!pick || t.spent > pick.spent)) pick = t; }
          else if (this.towers.length) { const c = this.towers.filter((t) => !this.warded(t)); if (c.length) pick = c[Math.floor(Math.random() * c.length)]; }
          if (pick) {
            this.disable(pick, 3.5, d.warden ? '#2affc8' : '#d05aff');
            this.lightning(b.x, b.y, pick.x, pick.y, d.warden ? '#2affc8' : '#d05aff', 3.5, 0.5);
            this.ring(pick.x, pick.y, 8, pick.s.size + 30, 0.6, d.warden ? '#2affc8' : '#d05aff', 4, true);
            this.text(pick.x, pick.y - pick.s.size - 14, 'DISABLED', '#ff7a7a', 13);
            this.shake = Math.max(this.shake, 3); audio.play('zap');
          }
        }
      }
      if (d.id === 'behemoth') {
        const fr = b.hp / b.maxHp, tgt = fr <= 0.25 ? 3 : fr <= 0.5 ? 2 : fr <= 0.75 ? 1 : 0;
        if (tgt > b.phase) {
          b.phase = tgt;
          this.shake = Math.max(this.shake, 9); audio.play('boomBig', 0.7);
          this.ring(b.x, b.y, 20, 360, 0.9, '#d05aff', 6, true);
          if (tgt === 1) this.say('The Behemoth is ENRAGED — it speeds up and fries your towers!', 3.5);
          else if (tgt === 2) this.say('The Behemoth summons a STORM — towers slow, balloons cloak!', 3.5);
          else { this.say('LAST STAND — the Behemoth shields itself and unleashes a swarm!', 4); b.mirrorUp = true; b.broodN = 40; b.broodT = 0.4; }
        }
        if (b.phase >= 3 && b.broodN > 0 && this.roundActive) {
          b.broodT -= dt;
          if (b.broodT <= 0) { b.broodT = 0.7; b.broodN--; const sw = this.spawnBalloon('swarmling', b.lane, Math.max(0, b.dist - 20), false, false, false, b.line); sw.forkMask = b.forkMask; }
        }
      }
      if (b.tr & TR_FORM) {
        b.formT -= dt;
        if (b.formT <= 0) {
          b.formT = 0.15;
          let n = 0;
          for (const o of this.query(b.x, b.y, 42, this.qbuf2)) if (o !== b && (o.tr & TR_FORM) && !o.dead) n++;
          b.formN = n;
        }
        if (!b.formShield && b.formN > 0) { b.formCd -= dt; if (b.formCd <= 0) { b.formShield = true; this.ring(b.x, b.y, 4, d.size * 1.8, 0.3, '#7ae8ff', 2, true); } }
      }
      // status
      if (b.burnT > 0) {
        b.burnT -= dt; b.burnTick += dt;
        if (this.particles.length < 1500 && Math.random() < dt * 16) this.part(b.x + (Math.random() - 0.5) * d.size, b.y - d.size * 0.2, (Math.random() - 0.5) * 24, -46 - Math.random() * 34, 0.55 + Math.random() * 0.4, 3.6, 0, Math.random() < 0.5 ? '#ffb040' : '#ff6a20', 13, -28, 1, true);
        if (b.burnTick >= 0.5) {
          b.burnTick -= 0.5;
          this.dot = true; this.damage(b, b.burnDps * 0.5 * (b.oilT > 0 ? 2 : 1), 'normal', b.burnSrc, undefined); this.dot = false;
          if (b.oilT > 0 && Math.random() < 0.4) for (const o of this.query(b.x, b.y, 38, this.qbuf2)) if (o !== b && o.oilT > 0 && o.burnT < 1) { o.burnT = 2; o.burnDps = Math.max(o.burnDps, b.burnDps); o.burnSrc = b.burnSrc; }
          if (Math.random() < 0.6) this.part(b.x + (Math.random() - 0.5) * d.size, b.y - d.size * 0.5, 0, -40, 0.5, d.size * 0.4, 1, '#ff8a2a', 4, -40, 1, true);
          if (b.dead) continue;
        }
      }
      if (b.regen && b.regenT >= 0 && CHAIN_SET.has(d.id) && d.id !== 'pink') {
        b.regenT += dt;
        if (b.regenT > 2.2) {
          b.regenT = 0;
          const pid = PARENT_OF[d.id];
          if (pid) { b.def = BALLOONS[pid]; b.hp = b.def.hp; b.maxHp = b.hp; b.popIn = 1; b.kx = 0; this.ring(b.x, b.y, 4, 30, 0.35, '#ff7b9c', 3, true); for (let k = 0; k < 5; k++) this.part(b.x, b.y, Math.cos(k * 1.26) * 60, Math.sin(k * 1.26) * 60 - 20, 0.5, 5, 0, '#ffd0dc', 14, 0, 2, true, Math.random() * 6, 4); this.part(b.x, b.y - 12, 0, -30, 0.7, 6, 6, '#ff7b9c', 8, 0, 0); }
        }
      }
      if (d.shield) {
        b.shieldT += dt;
        if (b.shieldT > 3 && b.shield < d.shield) b.shield = Math.min(d.shield, b.shield + 6 * dt);
      }
      if (d.heal) {
        b.healT += dt;
        if (b.healT > 2.2) {
          b.healT = 0;
          let any = false;
          for (const o of this.query(b.x, b.y, 90, this.qbuf2)) {
            if (o === b || o.hp >= o.maxHp) continue;
            if (o.def.blimp || this.isCeramic(o)) { o.hp = Math.min(o.maxHp, o.hp + d.heal); any = true; this.part(o.x, o.y - 10, 0, -40, 0.7, 5, 5, '#5aff8a', 9, 0, 0, true); }
          }
          this.ring(b.x, b.y, 6, 90, 0.5, any ? '#5aff8a' : 'rgba(90,255,138,0.5)', 2, true);
        }
      }
      // movement
      let sp = d.speed * BASE_SPEED * this.diff.speedMul * this.rSpeed;
      if (b.slowT > 0) { b.slowT -= dt; sp *= b.slowF; if (b.slowT <= 0) b.slowF = 1; }
      sp *= b.auraSlow;
      sp *= b.mag; sp *= this.evSpd * this.twistSpd * (this.rally > 0 ? 1.3 : 1);
      if (this.flare && b.lane === 0 && b.dist >= this.flare.d0 && b.dist <= this.flare.d1) sp *= 1.7;
      if (b.dig) sp *= 1.2;
      if (d.id === 'behemoth' && b.phase >= 1) sp *= 1.25;
      if (b.oilT > 0) sp *= 1.25;
      if (b.tr & TR_SPRINT) {
        b.sprintT += dt;
        const cyc = b.sprintT % 3.4;
        if (cyc < 1) sp *= 2.5; else if (cyc < 1.8) sp *= 0.25;
      }
      if (b.tr & TR_SHY) {
        b.shyT -= dt;
        if (b.shyState === 2) { sp *= 2.3; if (b.shyT <= 0) { b.shyState = 0; b.shyT = 1.3; } }
        else if (b.shyState === 1) {
          sp *= 0.12;
          let mates = 0;
          for (const o of this.query(b.x, b.y, 90, this.qbuf2)) if (o !== b && (o.tr & TR_SHY) && !o.dead) mates++;
          if (b.shyT <= 0 || mates >= 4) { b.shyState = 2; b.shyT = 2.6; }
        } else if (b.shyT <= 0 && this.nearHotZone(b)) { b.shyState = 1; b.shyT = 2; }
        else if (b.shyT <= 0) b.shyT = 0.25;
      }
      if (b.stunT > 0) { b.stunT -= dt; sp = 0; }
      if (stop && !d.noSlow) sp = 0;
      else if (stop) sp *= 0.3;
      const P0 = this.map.paths[b.lane];
      if (P0.zone) {
        const zm = P0.zone[Math.min(P0.zone.length - 1, Math.max(0, Math.floor(b.dist / 2)))];
        if (zm === 1) sp *= d.visual === 'speed' ? 2.3 : 1.7; else if (zm === 2 && !d.noSlow) sp *= 0.5;
      }
      if (this.evFlood && b.lane === 0 && b.dist > this.evFlood.a && b.dist < this.evFlood.b && !d.noSlow) sp *= 0.55;
      const dPrev = b.dist;
      if (b.backT > 0) { b.backT -= dt; b.dist = Math.max(0, b.dist - sp * 0.8 * dt); if (Math.random() < 0.25) this.part(b.x, b.y, 0, 0, 0.3, 5, 1, '#ff7ab8', 4, 0, 0, true); }
      else { b.dist += sp * dt; this.fx.travel += sp * dt; }
      if (P0.branches && P0.branches.length) {
        for (const bi of P0.branches) {
          const br = this.map.paths[bi];
          if (b.dist >= (br.forkAt ?? 0) && !(b.forkMask & (1 << bi))) {
            b.forkMask |= 1 << bi;
            if (this.takeBranch(bi, b)) { b.lane = bi; break; }
          }
        }
      }
      if (this.obj && this.obj.kind === 'defend') this.beaconCheck(b, dPrev);
      this.gadgetStep(b);
      if (b.dead) continue;
      const path = this.map.paths[b.lane];
      if (this.roundGoals && !d.fake && !d.ghostFx) { const pr = b.dist / path.len; if (pr > this.gMaxProg) this.gMaxProg = pr; }
      if (b.dist >= path.len) {
        b.dead = true;
        if (this.momentsOn && b.line === this.bountyLine && !b.def.goldLeak) { this.bountyLine = -1; this.lives -= 3; this.lostLives += 3; this.text(b.x - 30, b.y, 'BOUNTY ESCAPED -3', '#ff5a5a', 18); audio.play('leak', 0.6); }
        if (b.line === this.escortLine) this.escortLine = -1;
        if (d.ghostFx || d.fake) continue;
        if (d.goldLeak) {
          const loss = Math.min(this.cash, Math.round(60 + 8 * this.round));
          this.cash -= loss; this.text(b.x - 30, b.y, '-$' + Math.round(loss), '#ffd23a', 16);
          audio.play('leak', 0.5); this.emit(); continue;
        }
        let lost = Math.ceil(Math.max(1, b.hp + d.children.reduce((s, c) => s + BALLOONS[c].rbe, 0))) * (this.restrict === 'double' ? 2 : 1);
        { let cut = 0; for (const q of this.towers) if (q.s.leakCut > cut) cut = q.s.leakCut; if (cut > 0) lost = Math.max(1, Math.ceil(lost * (1 - cut))); }
        if (this.leakMul !== 1) lost = Math.max(1, Math.round(lost * this.leakMul));
        this.lives -= lost; this.lostLives += lost; this.st('leaked', lost); this.roundLeaked++; this.roundLeakRbe += d.rbe; this.roundLeakTypes[d.id] = (this.roundLeakTypes[d.id] ?? 0) + lost; this.runLeakTypes[d.id] = (this.runLeakTypes[d.id] ?? 0) + lost; if (!this.firstLeakRound) this.firstLeakRound = this.round;
        audio.play('leak');
        this.shake = Math.max(this.shake, Math.min(8, 2 + lost / 50));
        if (this.lives <= 0) { this.lives = 0; this.over = 'lose'; audio.play('lose'); }
        this.emit();
        continue;
      }
      pathPos(path.pts, b.dist, this.tmp);
      b.x = this.tmp[0]; b.y = this.tmp[1];
      // smooth angle for blimps
      let da = this.tmp[2] - b.ang;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      b.ang += da * Math.min(1, dt * 6);
      if (d.visual === 'speed' && Math.random() < 0.7) this.part(b.x, b.y, 0, 0, 0.3, d.size * 0.7, 1, '#ffb02e', 4, 0, 0, true);
    }
  }

  branchOpen(bi: number) {
    const p = this.map.paths[bi];
    return p.mode !== 'shortcut' || this.freeplay || this.round / this.total >= (p.openFrac ?? 0);
  }
  switchState() { return Math.floor(this.time / 6) % 2; }
  private takeBranch(bi: number, b?: Balloon) {
    const p = this.map.paths[bi];
    if (b && (b.tr & TR_HOP) && this.branchOpen(bi)) return Math.random() < 0.5;   // hoppers ignore the alternation
    const li = this.map.gadgets.levers.findIndex((l) => l.kind === 'branch' && l.ref === bi);
    if (li >= 0 && this.leverMode[li] && this.branchOpen(bi)) return this.leverMode[li] === 1;
    if (p.mode === 'switch') return this.switchState() === 1;
    if (!this.branchOpen(bi)) return false;
    const c = this.forkCount[bi] ?? 0;
    this.forkCount[bi] = c + 1;
    return c % 2 === 1;
  }

  private applyStatus(b: Balloon, s: Stats, tw: Tower) {
    if (b.dead) return;
    const blimp = b.def.blimp;
    const rain = this.evSet.has('rain'), aur = this.evSet.has('aurora');
    const cf = rain ? 1.4 : aur ? 1.6 : 1, af = aur ? 0.8 : 1;
    if (s.burnDps > 0) { b.burnT = Math.max(b.burnT, s.burnDur * (rain ? 0.6 : 1)); b.burnDps = Math.max(b.burnDps, s.burnDps * (rain ? 0.5 : 1)); b.burnSrc = tw; }
    if (s.slow < 1 && s.slowDur > 0 && !b.def.noSlow && (!blimp || s.pullBlimp) && !(s.dmgType === 'freeze' && b.def.immune.includes('freeze'))) {
      b.slowT = Math.max(b.slowT, s.slowDur * cf); b.slowF = Math.min(b.slowF, (blimp ? Math.max(0.5, s.slow) : s.slow) * af);
      if (s.dmgType === 'freeze') b.frozen = Math.max(b.frozen, s.slowDur * cf);
    }
    if (s.stun > 0 && !b.def.noSlow) {
      if (!(s.dmgType === 'freeze' && b.def.immune.includes('freeze'))) b.stunT = Math.max(b.stunT, (blimp ? s.stun * 0.25 : s.stun) * cf);
      if (s.dmgType === 'freeze') b.frozen = Math.max(b.frozen, s.stun * cf);
    }
    if (s.knock > 0 && s.attack !== 'vortex' && s.attack !== 'harpoon' && (!blimp || s.pullBlimp) && !b.def.noSlow) b.dist = Math.max(0, b.dist - (blimp ? s.knock * 0.3 : s.knock));
  }

  private hitWith(b: Balloon, s: Stats, tw: Tower, dmgMul = 1): number {
    const r = this.damage(b, s.dmg * dmgMul, s.dmgType, tw, s);
    if (r === 1) this.applyStatus(b, s, tw);
    if (s.echoHit > 0 && r === 1 && s.attack !== 'pulse') this.delayed.push({ b, dmg: s.dmg * dmgMul * 0.8, t: s.echoHit, tw, s });
    if (s.chain > 0 && s.attack !== 'chain' && r) this.chainFrom(b, s, tw, Math.min(s.chain, 6), new Set([b.uid]));
    return r;
  }

  splashAt(x: number, y: number, s: Stats, tw: Tower, palette: 'fire' | 'plasma' | 'arcane' | 'frost' | 'gold', dmgMul = 1, radiusMul = 1) {
    const r = s.splash * radiusMul;
    this.explosion(x, y, r, palette);
    let n = Math.max(s.pierce, 8);
    const list = this.query(x, y, r, this.qbuf2).slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    for (const b of list) {
      if (n <= 0) break;
      if (b.camo && !tw.eCamo && s.attack !== 'lob' && s.attack !== 'strike' && s.attack !== 'spikes') continue;
      if (this.hitWith(b, s, tw, dmgMul)) n--;
    }
  }

  private chainFrom(start: Balloon, s: Stats, tw: Tower, jumps: number, hit: Set<number>) {
    let cur = start;
    for (let j = 0; j < jumps; j++) {
      let best: Balloon | null = null, bd = 1e9;
      for (const b of this.query(cur.x, cur.y, 110, this.qbuf2)) {
        if (hit.has(b.uid) || (b.camo && !tw.eCamo)) continue;
        const d = Math.hypot(b.x - cur.x, b.y - cur.y);
        if (d < bd) { bd = d; best = b; }
      }
      if (!best) break;
      this.lightning(cur.x, cur.y, best.x, best.y, s.dmgType === 'normal' ? '#e0b0ff' : '#8affff', 2.5);
      hit.add(best.uid);
      this.damage(best, s.dmg, s.dmgType === 'sharp' || s.dmgType === 'explosive' ? 'energy' : s.dmgType, tw, s);
      this.applyStatus(best, s, tw);
      if (s.splash > 0 && s.attack === 'chain') {
        for (const o of this.query(best.x, best.y, s.splash, this.qbuf2)) if (!hit.has(o.uid)) { this.damage(o, s.dmg, s.dmgType, tw, s); }
        this.part(best.x, best.y, 0, 0, 0.15, s.splash, s.splash * 1.4, '#8affff', 4, 0, 0, true);
      }
      cur = best;
    }
  }

  // ───────────── Towers ─────────────
  private fireProj(t: Tower, s: Stats, x: number, y: number, ang: number, kind: string, opts: Partial<Proj> = {}) {
    const sp = s.projSpeed * (opts.isShard ? 0.8 : 1);
    this.cnt('shots'); this.cnt('shot:' + t.def.id);
    this.projs.push({
      x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, speed: sp, dmg: s.dmg, pierce: s.pierce, life: s.life, kind, tw: t, hit: new Set(),
      splash: s.splash, homing: s.homing ? 1 : 0, bounce: s.bounce, size: kind === 'bolt' || kind === 'plasma' ? 10 : kind === 'bomb' ? 8 : 6,
      rot: ang, dmgType: s.dmgType, split: s.split, isShard: false, dead: false, trail: 0, ...opts,
    });
  }

  private muzzle(t: Tower, len: number, color: string, size = 10) {
    const mx = t.x + Math.cos(t.angle) * len, my = t.y + Math.sin(t.angle) * len;
    this.part(mx, my, 0, 0, 0.08, size, size * 1.6, color, 4, 0, 0, true);
    for (let i = 0; i < 3; i++) {
      const a = t.angle + (Math.random() - 0.5) * 0.8, sp = 120 + Math.random() * 160;
      this.part(mx, my, Math.cos(a) * sp, Math.sin(a) * sp, 0.12, 2, 0, color, 3, 0, 4, true);
    }
    t.recoil = 1; t.flash = 1;
    return [mx, my];
  }

  private updateTower(t: Tower, dt: number) {
    const s = t.e;
    if (t.abilityCd > 0) t.abilityCd -= dt * (1 + t.e.hasteIn);
    if (t.barrageT > 0) t.barrageT -= dt;
    if (t.overT > 0) t.overT -= dt;
    if (t.pylCd > 0) t.pylCd -= dt;
    if (t.recoil >= 1 || t.flash >= 1) { t.anim = 1; this.muzzleFx(t); }   // starts the fire animation drawn by the renderer
    t.anim = Math.max(0, t.anim - dt * 3.6);
    t.recoil = Math.max(0, t.recoil - dt * 6);
    t.flash = Math.max(0, t.flash - dt * 8);
    if (t.stunT > 0) {
      t.stunT -= dt;
      if (Math.random() < dt * 18) { const a = Math.random() * 6.28; this.part(t.x + Math.cos(a) * t.s.size * 0.8, t.y + Math.sin(a) * t.s.size * 0.8, Math.cos(a) * 60, Math.sin(a) * 60 - 20, 0.25, 2.5, 0, t.stunCol, 3, 0, 2, true); }
      return;
    }
    let rate = s.rate * (this.restrict === 'cold' && this.roundActive ? 1.25 : 1);
    if (t.barrageT > 0) rate *= 0.25;
    if (t.overT > 0) rate *= 0.5;
    t.stormed = false;
    for (const sb of this.storms) if (Math.hypot(t.x - sb.x, t.y - sb.y) < (sb.def.storm ?? 230)) { if (this.warded(t)) break; rate *= 1.45; t.stormed = true; break; }
    t.cd -= dt;

    // orbiting blades (primary or bonus)
    if (s.orbit > 0) this.updateOrbit(t, s, dt, rate);
    if (s.drones > 0) this.updateDrones(t, s, dt, rate);
    if (s.extraRadial > 0 && s.attack !== 'pulse') {
      t.extraCd -= dt;
      if (t.extraCd <= 0) {
        const tgt = this.pickTarget(t, s.range + 30);
        if (tgt) {
          t.extraCd = Math.max(0.4, rate * 2);
          const a0 = Math.atan2(tgt.y - t.y, tgt.x - t.x);
          for (let i = 0; i < s.extraRadial; i++) this.fireProj(t, { ...s, pierce: 4, dmg: Math.max(1, s.dmg), splash: 0, bounce: 0, split: 0, homing: false, life: 0.8, projSpeed: 600 }, t.x, t.y, a0 + (i - (s.extraRadial - 1) / 2) * 0.25, 'saw');
          audio.play('saw');
        }
      }
    }

    // continuous effects of the track-control towers
    if (s.attack === 'well') {
      for (const b of this.query(t.x, t.y, s.range, this.qbuf)) {
        if (b.camo && !t.eCamo) continue;
        if (b.def.noSlow || (b.def.blimp && !s.pullBlimp)) continue;
        b.dist = Math.max(0, b.dist - s.knock * dt * (b.def.blimp ? 0.35 : 1));
      }
      if (Math.random() < dt * 6) { const a = Math.random() * 6.28, r = s.range * (0.5 + Math.random() * 0.5); this.part(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r, -Math.cos(a) * r * 0.9 - Math.sin(a) * 60, -Math.sin(a) * r * 0.9 + Math.cos(a) * 60, 0.8, 3, 0, '#9a5aff', 0, 0, 0, true); }
    }
    if (s.attack === 'slick') for (const b of this.query(t.x, t.y, s.range, this.qbuf)) if (!b.camo || t.eCamo) b.oilT = Math.max(b.oilT, 0.35);
    // continuously-moving / continuous attacks
    if (s.attack === 'crawler') { this.updateCrawler(t, s, dt, rate); return; }
    if (s.attack === 'hawk') { this.updateHawks(t, s, dt, rate); return; }
    if (s.attack === 'searchlight') { this.updateSearchlight(t, s, dt); return; }
    if (s.attack === 'lockbeam') { this.updateLockbeam(t, s, dt, rate); return; }
    if (s.attack === 'none' || s.attack === 'orbit' || s.attack === 'drone') return;
    if (t.cd > 0) {
      // keep turning towards target for visuals
      if (s.attack !== 'radial' && s.attack !== 'pulse' && s.attack !== 'spikes' && Math.random() < 0.2) {
        const tg = this.pickTarget(t, s.range);
        if (tg) t.angle = turn(t.angle, Math.atan2(tg.y - t.y, tg.x - t.x), dt * 10);
      }
      return;
    }

    const kind = t.def.proj;
    switch (s.attack) {
      case 'proj': case 'flame': case 'wind': {
        const tgt = this.pickTarget(t, s.range);
        if (!tgt) return;
        const lead = Math.hypot(tgt.x - t.x, tgt.y - t.y) / s.projSpeed;
        const fut = this.predict(tgt, lead);
        t.angle = Math.atan2(fut[1] - t.y, fut[0] - t.x);
        const [mx, my] = this.muzzle(t, t.s.size * 0.9, t.def.look.glow, s.attack === 'flame' ? 4 : 10);
        const n = s.count;
        for (let i = 0; i < n; i++) {
          const a = t.angle + (n > 1 ? (i - (n - 1) / 2) * (s.spread / Math.max(1, (n - 1) / 2)) * 0.5 : 0) + (s.attack === 'flame' || kind === 'bullet' ? (Math.random() - 0.5) * s.spread : 0);
          this.fireProj(t, s, mx, my, a, kind, { homing: s.homing ? 1 : 0 });
        }
        t.cd = rate;
        audio.play(kind === 'bullet' ? 'gun' : kind === 'bolt' ? 'bolt' : kind === 'bomb' ? 'thump' : kind === 'rocket' ? 'whoosh' : kind === 'orb' ? 'magic' : kind === 'flame' ? 'flame' : kind === 'plasma' ? 'plasma' : kind === 'glue' ? 'glue' : kind === 'gust' ? 'whoosh' : 'dart', 0.8);
        break;
      }
      case 'sweep': {
        const tgt = this.pickTarget(t, s.range);
        if (!tgt) return;
        t.sweepPh += rate * 7;
        const center = Math.atan2(tgt.y - t.y, tgt.x - t.x);
        t.angle = center + Math.sin(t.sweepPh) * 0.6;
        const [mx, my] = this.muzzle(t, t.s.size * 0.95, t.def.look.glow, 7);
        for (let i = 0; i < s.count; i++) this.fireProj(t, s, mx, my, t.angle + (i - (s.count - 1) / 2) * 0.12 + (Math.random() - 0.5) * s.spread, 'bullet');
        for (let i = 0; i < 1; i++) this.part(t.x, t.y, Math.cos(t.angle + 1.6) * 80, Math.sin(t.angle + 1.6) * 80, 0.5, 2, 1.5, '#e8c060', 1, 300, 1, false, Math.random() * 6, 20);
        t.cd = rate;
        audio.play('gun', 0.7);
        break;
      }
      case 'harpoon': {
        const hitSet = new Set<number>();
        let fired = false;
        for (let k = 0; k < s.count; k++) {
          const tgt = this.pickTarget(t, s.range, hitSet);
          if (!tgt) break;
          hitSet.add(tgt.uid); fired = true;
          const lead = Math.hypot(tgt.x - t.x, tgt.y - t.y) / s.projSpeed;
          const fut = this.predict(tgt, lead);
          const a = Math.atan2(fut[1] - t.y, fut[0] - t.x);
          if (k === 0) t.angle = a;
          this.fireProj(t, s, t.x + Math.cos(a) * 20, t.y + Math.sin(a) * 20, a, 'harpoon', { size: 9 });
        }
        if (!fired) return;
        this.muzzle(t, 24, '#fff0c8', 8);
        t.cd = rate;
        audio.play('bolt');
        break;
      }
      case 'skip': {
        const tgt = this.pickTarget(t, s.range);
        if (!tgt) return;
        const d = Math.hypot(tgt.x - t.x, tgt.y - t.y);
        const fut = this.predict(tgt, d / s.projSpeed);
        t.angle = Math.atan2(fut[1] - t.y, fut[0] - t.x);
        const [mx, my] = this.muzzle(t, t.s.size * 1.1, '#ffb070', 14);
        const life = Math.max(0.15, Math.hypot(fut[0] - mx, fut[1] - my) / s.projSpeed);
        for (let i = 0; i < s.count; i++) this.fireProj(t, s, mx, my, t.angle + (i - (s.count - 1) / 2) * 0.2, 'bomb', { skips: s.bounce, life, max: life, bounce: 0 });
        for (let i = 0; i < 5; i++) this.part(mx, my, Math.cos(t.angle) * 60 + (Math.random() - 0.5) * 40, Math.sin(t.angle) * 60 + (Math.random() - 0.5) * 40, 0.7, 6, 14, 'rgba(140,140,140,0.5)', 2, -20, 2);
        t.cd = rate;
        audio.play('thump');
        break;
      }
      case 'missile': {
        const tgt = this.pickTarget(t, s.range);
        if (!tgt) return;
        t.angle = Math.atan2(tgt.y - t.y, tgt.x - t.x);
        for (let i = 0; i < s.count; i++) {
          const side = i % 2 ? 1 : -1;
          const a = t.angle + side * (1.0 + Math.random() * 0.5);
          this.fireProj(t, s, t.x + Math.cos(a) * 12, t.y + Math.sin(a) * 12, a, 'rocket', { homing: 1, speed: s.projSpeed * 0.6 });
          this.part(t.x, t.y, Math.cos(a) * 40, Math.sin(a) * 40, 0.5, 8, 18, 'rgba(200,200,200,0.5)', 2, -10, 2);
        }
        t.flash = 1;
        t.cd = rate;
        audio.play('whoosh', 0.8);
        break;
      }
      case 'icefield': {
        const hitSet = new Set<number>();
        let fired = false;
        for (let k = 0; k < Math.max(1, s.count); k++) {
          const tgt = this.pickTarget(t, s.range, hitSet);
          if (!tgt) break;
          fired = true; hitSet.add(tgt.uid);
          const fut = this.predict(tgt, 0.55);
          this.lobs.push({ x0: t.x, y0: t.y - 16, x1: fut[0], y1: fut[1], t: 0, dur: 0.5, tw: t, kind: 'snow', dmgMul: 1 });
        }
        if (!fired) return;
        t.flash = 1;
        t.cd = rate;
        audio.play('whoosh', 0.4);
        break;
      }
      case 'wisp': {
        const tgt = this.pickTarget(t, s.range);
        if (!tgt) return;
        for (let i = 0; i < s.count; i++) {
          const a = Math.atan2(tgt.y - t.y, tgt.x - t.x) + (i - (s.count - 1) / 2) * 0.7;
          this.fireProj(t, s, t.x, t.y - 18, a, 'wisp', { homing: 1, zapCd: 0.1, size: 4 });
        }
        t.flash = 1;
        t.cd = rate;
        audio.play('magic');
        break;
      }
      case 'roller': {
        const hitSet = new Set<number>();
        let fired = false;
        for (let k = 0; k < s.count; k++) {
          const tgt = this.pickTarget(t, s.range, hitSet);
          if (!tgt) break;
          fired = true; hitSet.add(tgt.uid);
          const path = this.map.paths[tgt.lane];
          const dist = Math.min(path.len - 20, tgt.dist + 70);
          pathPos(path.pts, dist, this.tmp);
          this.rollers.push({ lane: tgt.lane, dist, x: this.tmp[0], y: this.tmp[1], life: s.life, max: s.life, tw: t, hit: new Set(), pierce: s.pierce, r: s.splash, rot: 0 });
          this.lightning(t.x, t.y - 10, this.tmp[0], this.tmp[1], '#5affd8', 3, 0.25);
          this.part(this.tmp[0], this.tmp[1], 0, 0, 0.3, s.splash * 2, s.splash * 3, '#5affd8', 4, 0, 0, true);
        }
        if (!fired) return;
        t.flash = 1;
        t.cd = rate;
        audio.play('plasma');
        break;
      }
      case 'web': {
        const hitSet = new Set<number>();
        let fired = false;
        for (let k = 0; k < Math.max(1, s.count); k++) {
          const tgt = this.pickTarget(t, s.range, hitSet);
          if (!tgt) break;
          fired = true; hitSet.add(tgt.uid);
          const path = this.map.paths[tgt.lane];
          const dist = Math.min(path.len - 30, tgt.dist + 45 + k * 40);
          pathPos(path.pts, dist, this.tmp);
          this.nets.push({ lane: tgt.lane, dist, x: this.tmp[0], y: this.tmp[1], ang: this.tmp[2], life: s.life, max: s.life, tw: t, hit: new Set(), pierce: s.pierce });
          t.angle = Math.atan2(this.tmp[1] - t.y, this.tmp[0] - t.x);
          for (let i = 0; i < 10; i++) this.part(t.x + (this.tmp[0] - t.x) * (i / 10), t.y + (this.tmp[1] - t.y) * (i / 10), 0, 0, 0.3, 3, 1, '#e8ffb0', 0, 0, 0);
        }
        if (!fired) return;
        this.muzzle(t, 22, '#c8ff5a', 8);
        t.cd = rate;
        audio.play('glue');
        break;
      }
      case 'gild': {
        const list = this.query(t.x, t.y, s.range, this.qbuf).filter((b) => !b.gold && !b.def.blimp && (!b.camo || t.eCamo));
        if (!list.length) return;
        const n = Math.max(1, s.count);
        for (let k = 0; k < n && list.length; k++) {
          const b = list.splice(Math.floor(Math.random() * list.length), 1)[0];
          b.gold = true;
          this.beams.push({ x1: t.x, y1: t.y - 6, x2: b.x, y2: b.y, life: 0.3, max: 0.3, color: '#ffd23a', w: 4, kind: 'laser' });
          for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28; this.part(b.x, b.y, Math.cos(a) * 70, Math.sin(a) * 70, 0.5, 3, 0, '#fff07a', 0, 0, 2, true); }
        }
        t.flash = 1;
        t.cd = rate;
        audio.play('coin');
        break;
      }
      case 'hammer': {
        const tgt = this.pickTarget(t, s.range);
        if (!tgt) return;
        const a = Math.atan2(tgt.y - t.y, tgt.x - t.x);
        t.angle = a;
        const d = Math.min(s.range, Math.hypot(tgt.x - t.x, tgt.y - t.y) + 30);
        for (let i = 0; i < s.count; i++) this.fireProj(t, s, t.x, t.y, a - 0.5 + i * 0.35, 'hammer', { boomer: 1, hx: t.x, hy: t.y, maxD: d, travelled: 0, life: 6, size: 12 });
        t.recoil = 1;
        t.cd = rate;
        audio.play('whoosh', 0.6);
        break;
      }
      case 'radial': {
        const any = this.pickTarget(t, s.range);
        if (!any) return;
        t.radialA += 0.3;
        for (let i = 0; i < s.count; i++) {
          const a = t.radialA + (i / s.count) * Math.PI * 2;
          this.fireProj(t, { ...s, life: Math.max(0.15, s.range / s.projSpeed) }, t.x + Math.cos(a) * 12, t.y + Math.sin(a) * 12, a, kind, { homing: 0 });
        }
        t.recoil = 1; t.flash = 1;
        t.cd = rate;
        audio.play(kind === 'flame' ? 'flame' : 'dart');
        break;
      }
      case 'sniper': {
        const tgt = this.pickTarget(t, s.range);
        if (!tgt) return;
        t.angle = Math.atan2(tgt.y - t.y, tgt.x - t.x);
        const [mx, my] = this.muzzle(t, t.s.size * 1.2, '#fff4c0', 14);
        this.beams.push({ x1: mx, y1: my, x2: tgt.x, y2: tgt.y, life: 0.12, max: 0.12, color: '#fff4c0', w: 2.5, kind: 'tracer' });
        const r = this.hitWith(tgt, s, t);
        this.part(tgt.x, tgt.y, 0, 0, 0.12, 8, 16, '#fff4c0', 4, 0, 0, true);
        if (r && s.split > 0) for (let i = 0; i < s.split; i++) this.fireProj(t, { ...s, pierce: 2, dmg: Math.max(1, Math.round(s.dmg / 3)), split: 0, life: 0.4, projSpeed: 500 }, tgt.x, tgt.y, Math.random() * 6.28, 'shard', { isShard: true, hit: new Set([tgt.line]) });
        t.cd = rate;
        audio.play('snipe', 0.7);
        break;
      }
      case 'lob': {
        const tgt = this.pickTarget(t, s.range);
        if (!tgt) return;
        for (let i = 0; i < s.count; i++) {
          const dur = 0.7 + Math.random() * 0.15;
          const fut = this.predict(tgt, dur);
          const jx = i ? (Math.random() - 0.5) * 50 : 0, jy = i ? (Math.random() - 0.5) * 50 : 0;
          this.lobs.push({ x0: t.x, y0: t.y - 10, x1: fut[0] + jx, y1: fut[1] + jy, t: 0, dur, tw: t, kind, dmgMul: 1 });
        }
        t.angle = Math.atan2(tgt.y - t.y, tgt.x - t.x);
        this.muzzle(t, 14, '#ffcf70', 16);
        for (let i = 0; i < 6; i++) this.part(t.x, t.y - 14, (Math.random() - 0.5) * 40, -60 - Math.random() * 40, 0.8, 6, 16, 'rgba(120,120,120,0.5)', 2, -20, 1);
        t.cd = rate;
        audio.play('thump');
        break;
      }
      case 'beam': {
        const hitSet = new Set<number>();
        let fired = false;
        for (let k = 0; k < s.count; k++) {
          const tgt = this.pickTarget(t, s.range, hitSet);
          if (!tgt) break;
          fired = true;
          hitSet.add(tgt.uid);
          const a = Math.atan2(tgt.y - t.y, tgt.x - t.x);
          if (k === 0) t.angle = a;
          const len = s.range + 20;
          const x2 = t.x + Math.cos(a) * len, y2 = t.y + Math.sin(a) * len;
          this.lineHit(t, s, t.x, t.y, x2, y2, 10);
          const colors = ['#ff3a6a', '#ffb02e', '#ffe24a', '#5aff6a', '#3ab0ff', '#b04aff'];
          const col = t.def.id === 'spire' ? '#d080ff' : s.count >= 6 ? colors[k % 6] : t.def.look.glow;
          this.beams.push({ x1: t.x + Math.cos(a) * 16, y1: t.y + Math.sin(a) * 16, x2, y2, life: 0.15, max: 0.15, color: col, w: 4 + Math.min(10, s.dmg * 0.4), kind: 'laser' });
        }
        if (!fired) return;
        t.flash = 1;
        t.cd = rate;
        audio.play(t.def.id === 'spire' ? 'magic' : 'laser');
        break;
      }
      case 'rail': {
        const hitSet = new Set<number>();
        let fired = false;
        for (let k = 0; k < s.count; k++) {
          const tgt = this.pickTarget(t, s.range, hitSet);
          if (!tgt) break;
          fired = true; hitSet.add(tgt.uid);
          const a = Math.atan2(tgt.y - t.y, tgt.x - t.x);
          t.angle = a;
          const x2 = t.x + Math.cos(a) * 1600, y2 = t.y + Math.sin(a) * 1600;
          this.lineHit(t, s, t.x, t.y, x2, y2, 12);
          this.beams.push({ x1: t.x + Math.cos(a) * 26, y1: t.y + Math.sin(a) * 26, x2, y2, life: 0.35, max: 0.35, color: '#8ad0ff', w: 9, kind: 'rail' });
          for (let i = 0; i < 40; i++) {
            const d = Math.random() * 900;
            this.part(t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, 0.5 + Math.random() * 0.4, 3, 0, '#bfe6ff', 0, 0, 1, true);
          }
          this.muzzle(t, 28, '#bfe6ff', 22);
        }
        if (!fired) return;
        this.shake = Math.max(this.shake, 3);
        t.cd = rate;
        audio.play('rail');
        break;
      }
      case 'chain': {
        const hitSet = new Set<number>();
        let fired = false;
        for (let k = 0; k < s.count; k++) {
          const tgt = this.pickTarget(t, s.range, hitSet);
          if (!tgt) break;
          fired = true;
          hitSet.add(tgt.uid);
          this.lightning(t.x, t.y - 22, tgt.x, tgt.y, '#8affff', 3.5, 0.22);
          this.damage(tgt, s.dmg, s.dmgType, t, s);
          this.applyStatus(tgt, s, t);
          this.part(tgt.x, tgt.y, 0, 0, 0.15, 12, 26, '#bfffff', 4, 0, 0, true);
          this.chainFrom(tgt, s, t, s.chain, hitSet);
        }
        if (!fired) return;
        t.flash = 1;
        this.part(t.x, t.y - 22, 0, 0, 0.15, 14, 30, '#8affff', 4, 0, 0, true);
        t.cd = rate;
        audio.play('zap');
        break;
      }
      case 'pulse': {
        const list = this.query(t.x, t.y, s.range, this.qbuf).filter((b) => !b.camo || t.eCamo);
        if (!list.length) return;
        let n = s.pierce;
        for (const b of list) { if (n <= 0) break; if (this.hitWith(b, s, t)) n--; }
        const frost = s.dmgType === 'freeze' || t.def.id === 'frost';
        const col = frost ? '#bff4ff' : t.def.id === 'tack' ? '#ff8a2a' : t.def.id === 'chrono' ? '#5affff' : '#ffd08a';
        this.ring(t.x, t.y, 10, s.range, 0.45, col, frost ? 5 : 7, true);
        this.ring(t.x, t.y, 5, s.range * 0.7, 0.35, '#ffffff', 2, true);
        const np = frost ? 24 : 16;
        for (let i = 0; i < np; i++) {
          const a = (i / np) * Math.PI * 2 + Math.random() * 0.2, sp = s.range * 2;
          this.part(t.x, t.y, Math.cos(a) * sp, Math.sin(a) * sp, 0.45, frost ? 5 : 8, 1, col, frost ? 1 : 4, 0, 3, true, a, 6);
        }
        if (s.extraRadial > 0) for (let i = 0; i < s.extraRadial; i++) {
          const a = (i / s.extraRadial) * 6.28 + Math.random() * 0.3;
          this.fireProj(t, { ...s, dmgType: 'sharp', dmg: 2, pierce: 3, splash: 0, split: 0, homing: false, life: 0.6, projSpeed: 520 }, t.x, t.y, a, 'iceshard');
        }
        if (t.def.id === 'drum') { this.shake = Math.max(this.shake, 2); }
        t.recoil = 1; t.flash = 1;
        t.cd = rate;
        audio.play(frost ? 'freeze' : t.def.id === 'tack' ? 'flame' : 'thump');
        break;
      }
      case 'well': {
        if (!(s.dmg > 0)) { t.cd = 0.5; return; }
        const list = this.query(t.x, t.y, s.range, this.qbuf).filter((b) => !b.camo || t.eCamo);
        if (!list.length) return;
        let n = s.pierce; for (const b of list) { if (n <= 0) break; if (this.hitWith(b, s, t)) n--; }
        this.ring(t.x, t.y, s.range, 14, 0.5, '#b07aff', 5, true);
        t.flash = 1; t.cd = rate; audio.play('magic', 0.5);
        break;
      }
      case 'slick': {
        if (!(s.burnDps > 0)) { t.cd = 0.5; return; }
        let n = 0;
        for (const b of this.query(t.x, t.y, s.range, this.qbuf)) if (b.oilT > 0) { this.applyStatus(b, s, t); n++; if (Math.random() < 0.5) this.part(b.x, b.y, 0, -40, 0.4, 8, 1, '#ff8a2a', 4, -40, 1, true); }
        if (!n) return;
        this.ring(t.x, t.y, 10, s.range * 0.8, 0.4, '#ff8a2a', 4, true); t.flash = 1; t.cd = rate; audio.play('flame', 0.6);
        break;
      }
      case 'net': {
        let fired = false;
        for (const o of this.towers) {
          if (o === t || o.s.attack !== 'net' || o.uid < t.uid || o.stunT > 0) continue;
          const dx = o.x - t.x, dy = o.y - t.y, L2 = dx * dx + dy * dy;
          if (L2 > (s.range + o.e.range) * (s.range + o.e.range) * 0.55 || L2 < 1) continue;
          let n = s.pierce;
          const box = this.query((t.x + o.x) / 2, (t.y + o.y) / 2, Math.sqrt(L2) / 2 + 20, this.qbuf2);
          for (const b of box) {
            if (n <= 0) break;
            if (b.camo && !t.eCamo) continue;
            const u = Math.max(0, Math.min(1, ((b.x - t.x) * dx + (b.y - t.y) * dy) / L2));
            if (Math.hypot(t.x + dx * u - b.x, t.y + dy * u - b.y) > 15 + b.def.size * 0.5) continue;
            if (this.hitWith(b, s, t)) { n--; this.part(b.x, b.y, 0, 0, 0.15, 10, 20, '#bfffff', 3, 0, 0, true); }
          }
          this.lightning(t.x, t.y - 8, o.x, o.y - 8, '#7affff', 3, 0.2);
          fired = true;
        }
        if (!fired) { t.cd = 0.3; return; }
        t.flash = 1; t.cd = rate; audio.play('zap', 0.35);
        break;
      }
      case 'hex': {
        const hitSet = new Set<number>(); let fired = false;
        for (let k = 0; k < Math.max(1, s.curse); k++) {
          const tgt = this.pickTarget(t, s.range, hitSet);
          if (!tgt) break;
          fired = true; hitSet.add(tgt.uid);
          tgt.exposedT = Math.max(tgt.exposedT, 2.6);
          this.lightning(t.x, t.y - 14, tgt.x, tgt.y, '#d05aff', 2.5, 0.25);
          if (s.dmg > 0) this.hitWith(tgt, s, t);
          this.part(tgt.x, tgt.y, 0, 0, 0.3, 14, 20, '#d05aff', 4, 0, 0, true);
        }
        if (!fired) return;
        t.flash = 1; t.cd = rate; audio.play('magic', 0.6);
        break;
      }
      case 'chime': {
        const list = this.query(t.x, t.y, s.range, this.qbuf).filter((b) => !b.camo || t.eCamo);
        if (!list.length) return;
        for (const b of list) {
          if (b.tr & TR_SHY) { b.shyState = 2; b.shyT = 2.6; }
          if (b.tr & TR_SPRINT) b.sprintT = Math.max(b.sprintT, Math.floor(b.sprintT / 3.4) * 3.4 + 1.0);
          if (s.dmg > 0) this.hitWith(b, s, t); else this.applyStatus(b, s, t);
        }
        this.ring(t.x, t.y, 10, s.range, 0.6, '#bff8ff', 4, true); this.ring(t.x, t.y, 6, s.range * 0.6, 0.45, '#ffffff', 2, true);
        t.flash = 1; t.recoil = 1; t.cd = rate; audio.play('clink', 0.8);
        break;
      }
      case 'tether': {
        const list = this.query(t.x, t.y, s.range, this.qbuf).filter((b) => b.link && (!b.camo || t.eCamo)).slice();
        if (!list.length) return;
        for (const b of list) {
          const o = this.balloons.find((q) => q.uid === b.link);
          this.cutLink(b);
          this.hitWith(b, s, t); if (o && !o.dead) this.hitWith(o, s, t);
        }
        t.flash = 1; t.recoil = 1; t.cd = rate; audio.play('zap', 0.4);
        break;
      }
      case 'cloud': {
        const tgt = this.pickTarget(t, s.range);
        if (!tgt) return;
        const fut = this.predict(tgt, 0.5);
        t.angle = Math.atan2(fut[1] - t.y, fut[0] - t.x);
        if (this.clouds.length > 16) this.clouds.shift();
        this.clouds.push({ x: fut[0], y: fut[1], r: s.splash, life: s.life, max: s.life, tw: t, s, tick: 0.6, seed: Math.random() * 6.28 });
        this.ring(fut[0], fut[1], 6, s.splash, 0.5, '#dff0ff', 3, true);
        t.flash = 1; t.recoil = 1; t.cd = rate; audio.play('tick', 0.5);
        break;
      }
      case 'quake': {
        const hit: Balloon[] = [];
        for (const b of this.balloons) {
          if (b.dead || (b.camo && !t.eCamo && b.exposedT <= 0)) continue;
          if (Math.hypot(b.x - t.x, b.y - t.y) <= s.range + b.def.size) hit.push(b);
        }
        if (!hit.length) return;
        let n = 24;
        for (const b of hit) {
          if (n-- <= 0) break;
          if (b.dig) { b.dig = false; b.digT = 1.8; b.stunT = Math.max(b.stunT, 0.7); this.text(b.x, b.y - 18, 'SURFACED!', '#ffcf8a', 12); }
          this.hitWith(b, s, t);
        }
        this.ring(t.x, t.y, 10, s.range, 0.55, '#ffcf8a', 5, true); this.ring(t.x, t.y, 4, s.range * 0.6, 0.4, '#a0825a', 3, false);
        for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, r = Math.random() * s.range * 0.9; this.part(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r, 0, -30 - Math.random() * 50, 0.5, 4, 1, '#a0825a', 2, 200, 1); }
        this.shake = Math.max(this.shake, 1.6);
        t.flash = 1; t.recoil = 1; t.cd = rate; audio.play('boom', 0.35);
        break;
      }
      case 'mist': {
        const list = this.query(t.x, t.y, s.range, this.qbuf).filter((b) => !b.camo || t.eCamo || b.stormCamo).slice(0, 30);
        if (!list.length) return;
        for (const b of list) { if (b.para > 0) this.cure(b); this.hitWith(b, s, t); }
        this.ring(t.x, t.y, 8, s.range, 0.6, '#9affc0', 4, true);
        for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, r = Math.random() * s.range; this.part(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r, Math.cos(a) * 20, -20, 0.8, 6, 12, 'rgba(154,255,192,0.35)', 2, 0, 1); }
        t.flash = 1; t.recoil = 1; t.cd = rate; audio.play('tick', 0.5);
        break;
      }
      case 'repel': {
        const tgt = this.pickTarget(t, s.range);
        if (!tgt) return;
        t.angle = Math.atan2(tgt.y - t.y, tgt.x - t.x);
        const list = this.query(tgt.x, tgt.y, s.splash, this.qbuf2).filter((b) => !b.camo || t.eCamo || b.stormCamo).slice();
        for (const b of list) this.hitWith(b, s, t);
        this.ring(tgt.x, tgt.y, 8, s.splash, 0.45, '#8affff', 4, true); this.ring(tgt.x, tgt.y, 4, s.splash * 0.6, 0.3, '#ffffff', 2, true);
        this.lightning(t.x, t.y, tgt.x, tgt.y, '#6ad8ff', 2.5, 0.2);
        t.flash = 1; t.recoil = 1; t.cd = rate; audio.play('zap', 0.5);
        break;
      }
      case 'paint': {
        const ex = new Set<number>(); let n = s.count, did = false;
        while (n-- > 0) {
          const b = this.pickTarget(t, s.range, ex);
          if (!b) break;
          ex.add(b.uid); did = true;
          b.markT = Math.max(b.markT, s.life); b.markF = Math.max(b.markF, s.mark);
          if (s.strip) { b.camo = false; b.regen = false; }
          this.lightning(t.x, t.y, b.x, b.y, '#ff6a9a', 1.8, 0.15);
          this.ring(b.x, b.y, 4, b.def.size * 2.2, 0.35, '#ff6a9a', 2.5, true);
        }
        if (!did) return;
        t.flash = 1; t.cd = rate; audio.play('tick', 0.6);
        break;
      }
      case 'keg': {
        if (t.kegMax !== s.charges) { t.kegN += s.charges - t.kegMax; t.kegMax = s.charges; }
        const tgt = this.pickTarget(t, s.range);
        if (!tgt) return;
        this.splashAt(t.x, t.y, s, t, 'fire');
        this.shake = Math.max(this.shake, 3); t.flash = 1;
        t.kegN--; t.cd = rate;
        if (t.kegN <= 0) this.kegSpent(t);
        return;
      }
      case 'breaker': {
        const tgt = this.pickTarget(t, s.range);
        if (!tgt) return;
        t.angle = Math.atan2(tgt.y - t.y, tgt.x - t.x);
        const extra = Math.min(2500, tgt.maxHp * s.pct);
        const r = this.damage(tgt, s.dmg + extra, s.dmgType, t, s);
        if (r === 1) this.applyStatus(tgt, s, t);
        this.lightning(t.x, t.y, tgt.x, tgt.y, '#ff9a6a', 5, 0.22);
        this.explosion(tgt.x, tgt.y, 26, 'fire', false); this.shake = Math.max(this.shake, 2);
        t.flash = 1; t.recoil = 1; t.cd = rate; audio.play('boom', 0.5);
        break;
      }
      case 'degauss': {
        const list = this.query(t.x, t.y, s.range, this.qbuf).filter((b) => !b.camo || t.eCamo || b.stormCamo);
        if (!list.length) return;
        for (const b of list) {
          if (b.mirrorUp && b.def.id !== 'behemoth') b.mirrorUp = false;
          if (b.formShield) { b.formShield = false; b.formCd = 4; }
          if (b.stormCamo) { b.stormCamo = false; if (!b.def.camo) b.camo = false; }
          if (b.def.magnet) b.degT = 4;
          if (s.dmg > 0) this.hitWith(b, s, t); else this.applyStatus(b, s, t);
        }
        this.ring(t.x, t.y, 10, s.range, 0.5, '#7affea', 5, true); this.ring(t.x, t.y, 4, s.range * 0.7, 0.4, '#ffffff', 2, true);
        t.flash = 1; t.recoil = 1; t.cd = rate; audio.play('zap', 0.7);
        break;
      }
      case 'spikes': {
        if (!t.spikeSpots.length || !this.roundActive) return;
        for (let i = 0; i < s.count; i++) {
          // prefer spots further along the path
          const sp = t.spikeSpots[Math.floor(Math.pow(Math.random(), 0.6) * t.spikeSpots.length)];
          const tx = sp[0] + (Math.random() - 0.5) * 22, ty = sp[1] + (Math.random() - 0.5) * 22;
          this.spikes.push({ x: t.x, y: t.y, pierce: s.pierce, life: s.life, max: s.life, tw: t, kind, rot: Math.random() * 6, hit: new Set(), seed: Math.random() });
          const spk = this.spikes[this.spikes.length - 1];
          // animate flight via particle trail; position set immediately after small arc
          (spk as any).fx = t.x; (spk as any).fy = t.y; (spk as any).tx = tx; (spk as any).ty = ty; (spk as any).ft = 0;
        }
        t.recoil = 1;
        t.cd = rate;
        audio.play('click', 0.5);
        if (this.spikes.length > 220) this.spikes.splice(0, this.spikes.length - 220);
        break;
      }
      case 'strike': {
        const hitSet = new Set<number>();
        let fired = false;
        for (let k = 0; k < s.count; k++) {
          const tgt = this.pickTarget(t, s.range, hitSet);
          if (!tgt) break;
          fired = true; hitSet.add(tgt.uid);
          const fut = this.predict(tgt, 0.6 + k * 0.1);
          this.strikes.push({ x: fut[0], y: fut[1], t: 0, delay: 0.6 + k * 0.1, tw: t, big: 1 });
        }
        if (!fired) return;
        t.flash = 1;
        t.cd = rate;
        audio.play('orbital', 0.7);
        break;
      }
      case 'vortex': {
        const hitSet = new Set<number>();
        let fired = false;
        for (let k = 0; k < s.count; k++) {
          const tgt = this.pickTarget(t, s.range, hitSet);
          if (!tgt) break;
          fired = true;
          const x = tgt.x, y = tgt.y;
          this.vortices.push({ x, y, life: 0.9, max: 0.9, r: 60 });
          let n = s.pierce;
          for (const b of this.query(x, y, 60, this.qbuf2)) {
            if (n <= 0) break;
            if (b.camo && !t.eCamo) continue;
            hitSet.add(b.uid);
            if (!b.def.blimp || s.pullBlimp) { if (!b.def.noSlow) b.dist = Math.max(0, b.dist - (b.def.blimp ? s.knock * 0.4 : s.knock)); }
            this.hitWith(b, s, t);
            n--;
          }
          for (let i = 0; i < 30; i++) {
            const a = Math.random() * 6.28, r = 40 + Math.random() * 40;
            this.part(x + Math.cos(a) * r, y + Math.sin(a) * r, -Math.cos(a) * r * 2 - Math.sin(a) * 120, -Math.sin(a) * r * 2 + Math.cos(a) * 120, 0.5, 3, 0, Math.random() < 0.5 ? '#c03cff' : '#ff7ae8', 0, 0, 0, true);
          }
          this.lightning(t.x, t.y - 20, x, y, '#c03cff', 2, 0.25);
        }
        if (!fired) return;
        t.flash = 1;
        t.cd = rate;
        audio.play('magic');
        audio.play('whoosh', 0.5);
        break;
      }
    }
  }

  private predict(b: Balloon, dt: number): [number, number] {
    const sp = b.stunT > 0 || this.timeStopT > 0 ? 0 : b.def.speed * BASE_SPEED * this.diff.speedMul * this.rSpeed * (b.slowT > 0 ? b.slowF : 1) * b.auraSlow;
    pathPos(this.map.paths[b.lane].pts, Math.min(this.map.paths[b.lane].len, b.dist + sp * dt), this.tmp);
    return [this.tmp[0], this.tmp[1]];
  }

  private lineHit(t: Tower, s: Stats, x1: number, y1: number, x2: number, y2: number, width: number) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
    const nx = dx / L, ny = dy / L;
    const hits: [number, Balloon][] = [];
    for (const b of this.balloons) {
      if (b.dead || (b.camo && !t.eCamo)) continue;
      const px = b.x - x1, py = b.y - y1;
      const along = px * nx + py * ny;
      if (along < 0 || along > L) continue;
      const perp = Math.abs(px * ny - py * nx);
      if (perp < width + b.def.size) hits.push([along, b]);
    }
    hits.sort((a, b) => a[0] - b[0]);
    let n = s.pierce;
    for (const [, b] of hits) {
      if (n <= 0) break;
      if (this.hitWith(b, s, t)) n--;
      if (Math.random() < 0.4) this.part(b.x, b.y, 0, 0, 0.12, 6, 12, t.def.look.glow, 4, 0, 0, true);
    }
  }

  private updateOrbit(t: Tower, s: Stats, dt: number, rate: number) {
    const spin = s.spin * (t.barrageT > 0 ? 2.2 : 1);
    t.orbitA += spin * dt;
    const primary = s.attack === 'orbit';
    const R = primary ? s.range * 0.8 : 46;
    const n = s.orbit;
    const cd = primary ? rate : 0.35;
    for (let i = 0; i < n; i++) {
      const a = t.orbitA + (i / n) * Math.PI * 2;
      const bx = t.x + Math.cos(a) * R, by = t.y + Math.sin(a) * R;
      for (const b of this.query(bx, by, 14, this.qbuf2)) {
        const next = t.hitMap.get(b.uid) ?? 0;
        if (next > this.time) continue;
        t.hitMap.set(b.uid, this.time + cd);
        this.hitWith(b, s, t, primary ? 1 : 1);
        for (let k = 0; k < 3; k++) this.part(bx, by, (Math.random() - 0.5) * 200, (Math.random() - 0.5) * 200, 0.2, 2, 0, primary ? '#ffffff' : '#ffb03a', 3, 0, 3, true);
        if (primary) audio.play('saw');
      }
    }
    if (t.hitMap.size > 400) for (const [k, v] of t.hitMap) if (v < this.time) t.hitMap.delete(k);
  }

  private updateDrones(t: Tower, s: Stats, dt: number, rate: number) {
    const R = s.range;
    for (let i = 0; i < t.drones.length && i < s.drones; i++) {
      const d = t.drones[i];
      // pick a target near the tower
      const tgt = this.pickTarget(t, R);
      let gx: number, gy: number;
      if (tgt) {
        const a = this.time * 1.5 + (i / s.drones) * 6.28;
        gx = tgt.x + Math.cos(a) * 60; gy = tgt.y + Math.sin(a) * 60;
      } else {
        const a = this.time * 0.8 + (i / s.drones) * 6.28;
        gx = t.x + Math.cos(a) * 50; gy = t.y + Math.sin(a) * 50;
      }
      const dx = gx - d.x, dy = gy - d.y;
      d.vx += dx * dt * 4; d.vy += dy * dt * 4;
      d.vx *= 1 - dt * 2.5; d.vy *= 1 - dt * 2.5;
      d.x += d.vx * dt; d.y += d.vy * dt;
      d.cd -= dt * (t.barrageT > 0 ? 4 : 1);
      if (tgt && d.cd <= 0 && Math.hypot(tgt.x - d.x, tgt.y - d.y) < 160) {
        d.a = Math.atan2(tgt.y - d.y, tgt.x - d.x);
        this.fireProj(t, s, d.x, d.y, d.a, 'dronebullet');
        this.part(d.x + Math.cos(d.a) * 8, d.y + Math.sin(d.a) * 8, 0, 0, 0.06, 5, 9, '#7affa0', 4, 0, 0, true);
        d.cd = rate;
        audio.play('gun', 0.5);
      } else if (!tgt) d.a = turn(d.a, Math.atan2(d.vy, d.vx), dt * 5);
    }
  }

  private updateProjs(dt: number) {
    for (const p of this.projs) {
      if (p.dead) continue;
      p.life -= dt;
      if (p.homing) {
        const tw = p.tw;
        let best: Balloon | null = null, bd = 220 * 220;
        for (const b of this.query(p.x, p.y, 220, this.qbuf2)) {
          if (p.hit.has(b.line) || (b.camo && !tw.eCamo)) continue;
          const d = (b.x - p.x) ** 2 + (b.y - p.y) ** 2;
          if (d < bd) { bd = d; best = b; }
        }
        if (best) {
          const want = Math.atan2(best.y - p.y, best.x - p.x);
          const cur = Math.atan2(p.vy, p.vx);
          const na = turn(cur, want, dt * (p.kind === 'rocket' ? 6 : 9));
          p.vx = Math.cos(na) * p.speed; p.vy = Math.sin(na) * p.speed;
        }
      }
      if (p.boomer) {
        p.travelled = (p.travelled ?? 0) + p.speed * dt;
        if (p.boomer === 1) {
          const a = Math.atan2(p.vy, p.vx) + dt * 1.4;
          p.vx = Math.cos(a) * p.speed; p.vy = Math.sin(a) * p.speed;
          if (p.travelled >= (p.maxD ?? 100)) { p.boomer = 2; p.hit.clear(); p.pierce = p.tw.e.pierce; }
        } else {
          const dx = (p.hx ?? 0) - p.x, dy = (p.hy ?? 0) - p.y, d = Math.hypot(dx, dy);
          if (d < 16) { p.dead = true; continue; }
          const want = Math.atan2(dy, dx), cur = Math.atan2(p.vy, p.vx);
          const na = turn(cur, want, dt * 7);
          p.vx = Math.cos(na) * p.speed; p.vy = Math.sin(na) * p.speed;
        }
        if (Math.random() < 0.6) this.part(p.x, p.y, 0, 0, 0.3, 7, 2, '#ff7a2a', 4, 0, 0, true);
      }
      if (p.kind === 'rocket' && p.speed < p.tw.e.projSpeed * 1.4) { p.speed += dt * 500; const k = p.speed / Math.hypot(p.vx, p.vy); p.vx *= k; p.vy *= k; }
      if (this.magnets.length && p.kind !== 'wisp') {
        for (const m of this.magnets) {
          const dx = m.x - p.x, dy = m.y - p.y, dd = Math.hypot(dx, dy);
          if (dd < 85 && dd > 1) {
            const k = Math.max(0.5, 1 - dt * 3);
            p.vx = p.vx * k + (dx / dd) * 420 * dt; p.vy = p.vy * k + (dy / dd) * 420 * dt;
            p.speed = Math.max(60, p.speed * k);
          }
        }
      }
      if (this.map.gadgets.wells.length && p.kind !== 'wisp') {
        for (const w of this.map.gadgets.wells) {
          const dx = w.x - p.x, dy = w.y - p.y, dd = Math.hypot(dx, dy);
          if (dd < w.r && dd > 6) {
            const sp0 = Math.hypot(p.vx, p.vy), k = (1 - dd / w.r) * 2600 * dt;
            p.vx += (dx / dd) * k; p.vy += (dy / dd) * k;
            const sp1 = Math.hypot(p.vx, p.vy) || 1; p.vx *= sp0 / sp1; p.vy *= sp0 / sp1;
          }
        }
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot = p.kind === 'glaive' || p.kind === 'saw' || p.kind === 'hammer' ? p.rot + dt * (p.kind === 'hammer' ? 14 : 20) : Math.atan2(p.vy, p.vx);
      if (p.kind === 'wisp') {
        if (Math.random() < 0.7) this.part(p.x, p.y, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, 0.4, 5, 0, Math.random() < 0.5 ? '#d080ff' : '#ffffff', 4, 0, 0, true);
        if (p.x < -40 || p.y < -40 || p.x > W + 40 || p.y > H + 40) p.life = 0;
        if (p.life <= 0) { this.killProj(p); continue; }
        p.zapCd = (p.zapCd ?? 0) - dt;
        if (p.zapCd <= 0) {
          p.zapCd = 0.22;
          let n = 0;
          const tw = p.tw, s = tw.e;
          for (const b of this.query(p.x, p.y, 70, this.qbuf2)) {
            if (n >= 2 || p.pierce <= 0) break;
            if (b.camo && !tw.eCamo && b.exposedT <= 0) continue;
            this.lightning(p.x, p.y, b.x, b.y, '#e0a0ff', 1.6, 0.12);
            if (this.hitWith(b, s, tw)) { p.pierce--; n++; }
          }
          if (n) audio.play('zap', 0.3);
        }
        if (p.pierce <= 0) this.killProj(p);
        continue;
      }
      if (p.skips !== undefined && p.zapCd && p.zapCd > 0) p.zapCd -= dt;
      // trails
      p.trail += dt;
      if (p.kind === 'rocket' && p.trail > 0.015) { p.trail = 0; this.part(p.x - p.vx * 0.02, p.y - p.vy * 0.02, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, 0.6, 4, 12, 'rgba(200,200,200,0.45)', 2, -10, 1); this.part(p.x, p.y, 0, 0, 0.12, 6, 2, '#ffb03a', 4, 0, 0, true); }
      if (p.kind === 'flame' && Math.random() < 0.5) this.part(p.x, p.y, p.vx * 0.2, p.vy * 0.2 - 20, 0.25, 10, 2, Math.random() < 0.5 ? '#ffd23a' : '#ff5a1a', 4, -50, 2, true);
      if ((p.kind === 'orb' || p.kind === 'plasma') && p.trail > 0.02) { p.trail = 0; this.part(p.x, p.y, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, 0.3, p.kind === 'plasma' ? 7 : 5, 0, p.kind === 'plasma' ? '#5affd8' : '#d080ff', 4, 0, 0, true); }
      if (this.particles.length < 1700) {
        const R = Math.random;
        if (p.kind === 'iceshard' && R() < 0.5) { this.part(p.x, p.y, (R() - 0.5) * 30, (R() - 0.5) * 30, 0.4, 4.5, 0, '#d6f6ff', 14, 0, 1, true, R() * 6, 4); if (R() < 0.4) this.part(p.x, p.y, 0, 0, 0.5, 4, 11, 'rgba(200,240,255,0.25)', 2, 0, 1); }
        else if ((p.kind === 'glaive' || p.kind === 'saw') && R() < 0.7) this.part(p.x, p.y, 0, 0, 0.2, 9, 3, '#bff4ff', 4, 0, 0, true);
        else if (p.kind === 'hammer' && R() < 0.8) { const a = Math.atan2(p.vy, p.vx) + Math.PI + (R() - 0.5) * 1.4; this.part(p.x, p.y, Math.cos(a) * 140, Math.sin(a) * 140, 0.22, 2.2, 0, '#ffb060', 12, 120, 2, true); }
        else if (p.kind === 'orb' && R() < 0.5) this.part(p.x, p.y, (R() - 0.5) * 40, (R() - 0.5) * 40 - 10, 0.5, 5, 0, R() < 0.5 ? '#e8a8ff' : '#ffffff', 14, 0, 1, true, R() * 6, 5);
        else if (p.kind === 'plasma' && R() < 0.45) { const a = R() * 6.28; this.part(p.x, p.y, Math.cos(a) * 160, Math.sin(a) * 160, 0.16, 1.8, 0, '#9affee', 12, 0, 3, true); }
        else if (p.kind === 'flame' && R() < 0.2) this.part(p.x, p.y, p.vx * 0.1, p.vy * 0.1 - 40, 0.7, 2.6, 0, R() < 0.5 ? '#ffb040' : '#ff6a20', 13, -40, 1, true);
        else if (p.kind === 'rocket' && R() < 0.4) { const a = Math.atan2(p.vy, p.vx) + Math.PI + (R() - 0.5) * 0.9; this.part(p.x, p.y, Math.cos(a) * 120, Math.sin(a) * 120, 0.3, 2.2, 0, '#ffd070', 12, 80, 2, true); }
        else if (p.kind === 'glue' && R() < 0.25) this.part(p.x, p.y, (R() - 0.5) * 20, 0, 0.5, 2.4, 1, '#c8ff5a', 0, 220, 0.5);
      }
      if (this.particles.length < 1500) {   // distinctive trails for the plain shots, so you can tell units apart by what they fire
        const R = Math.random, back = Math.atan2(p.vy, p.vx) + Math.PI;
        const streak = (col: string, sp: number, life: number, sz = 2.2) => this.part(p.x, p.y, Math.cos(back) * sp, Math.sin(back) * sp, life, sz, 0, col, 12, 0, 3, true);
        switch (p.kind) {
          case 'needle': if (R() < 0.4) streak('#ffe9a0', 90, 0.12); break;
          case 'arrow': if (R() < 0.5) streak('#ffffff', 150, 0.1); break;
          case 'bolt': case 'harpoon': if (R() < 0.3) this.part(p.x, p.y, (R() - 0.5) * 16, (R() - 0.5) * 16, 0.35, 3, 8, 'rgba(210,198,170,0.3)', 2, 0, 1); break;
          case 'bullet': case 'dronebullet': if (R() < 0.6) streak('#ffb050', 140, 0.09, 2.6); break;
          case 'tack': case 'shard': if (R() < 0.3) this.part(p.x, p.y, (R() - 0.5) * 30, (R() - 0.5) * 30, 0.3, 4, 0, '#ffffff', 14, 0, 2, true, R() * 6, 6); break;
          case 'bomblet': if (R() < 0.4) this.part(p.x, p.y, (R() - 0.5) * 14, -10, 0.45, 3, 9, 'rgba(110,104,100,0.4)', 2, -8, 1); break;
        }
      }
      if (p.kind === 'bomb' && p.trail > 0.03) { p.trail = 0; this.part(p.x, p.y - 6, 0, -20, 0.2, 3, 0, '#ffd23a', 3, 0, 0, true); }
      if (p.kind === 'gust' && Math.random() < 0.6) this.part(p.x + (Math.random() - 0.5) * 30, p.y + (Math.random() - 0.5) * 30, p.vx * 0.3, p.vy * 0.3, 0.3, 14, 3, 'rgba(230,248,255,0.35)', 7, 0, 0, true, Math.random() * 6, 10);
      if (p.x < -40 || p.y < -40 || p.x > W + 40 || p.y > H + 40) p.life = 0;
      if (p.life <= 0 && p.skips !== undefined) { this.skipExplode(p); if (p.dead || p.life <= 0) continue; }
      if (p.life <= 0) { this.killProj(p); continue; }
      const tw = p.tw;
      if (p.skips !== undefined && (p.zapCd ?? 0) > 0) continue;
      const s = tw.e;
      const list = this.query(p.x, p.y, p.size, this.qbuf2);
      for (const b of list) {
        if (p.hit.has(b.line) || b.dead) continue;
        if (b.camo && !tw.eCamo) continue;
        if (p.skips !== undefined) { this.skipExplode(p); break; }
        if (p.splash > 0 && !p.isShard) {
          p.hit.add(b.line);
          this.splashAt(p.x, p.y, { ...s, splash: p.splash, dmg: p.dmg, pierce: p.pierce, dmgType: p.dmgType }, tw, p.kind === 'plasma' ? 'plasma' : p.kind === 'orb' ? 'arcane' : p.kind === 'glue' ? 'gold' : 'fire');
          if (p.kind === 'glue') this.glueSplash(p.x, p.y, p.splash);
          p.pierce = 0;
          break;
        }
        p.hit.add(b.line);
        const ps = p.isShard ? { ...s, dmg: p.dmg, chain: 0, split: 0 } : { ...s, dmg: p.dmg, dmgType: p.dmgType };
        const r = this.hitWith(b, ps, tw);
        if (p.kind === 'harpoon' && r === 1) {
          this.tethers.push({ tw, b, t: 0, dur: 0.9, reel: s.knock });
          this.part(b.x, b.y, 0, 0, 0.15, 10, 20, '#fff0c8', 4, 0, 0, true);
          p.pierce = 0;
          break;
        }
        if (p.kind === 'gust' && (!b.def.blimp || s.pullBlimp)) { /* knock applied in status */ }
        if (p.kind === 'glue') this.glueSplash(b.x, b.y, 12);
        if (r) p.pierce--;
        if (r === 1 && p.kind !== 'flame' && Math.random() < 0.35) this.part(p.x, p.y, 0, 0, 0.08, 5, 9, '#ffffff', 4, 0, 0, true);
        if (p.bounce > 0 && p.pierce > 0) {
          let nb: Balloon | null = null, nd = 1e9;
          for (const o of this.query(b.x, b.y, 150, this.qbuf)) {
            if (p.hit.has(o.line) || (o.camo && !tw.eCamo)) continue;
            const d = Math.hypot(o.x - b.x, o.y - b.y);
            if (d < nd) { nd = d; nb = o; }
          }
          if (nb) {
            p.bounce--;
            const a = Math.atan2(nb.y - p.y, nb.x - p.x);
            p.vx = Math.cos(a) * p.speed; p.vy = Math.sin(a) * p.speed;
            p.life = Math.max(p.life, 0.6);
            break;
          }
        }
        if (p.pierce <= 0) break;
      }
      if (p.pierce <= 0) this.killProj(p);
    }
    if (this.projs.length) this.projs = this.projs.filter((p) => !p.dead);
  }

  private skipExplode(p: Proj) {
    const tw = p.tw, s = tw.e;
    this.splashAt(p.x, p.y, { ...s, splash: p.splash, dmg: p.dmg, pierce: p.pierce }, tw, 'fire');
    if ((p.skips ?? 0) > 0) {
      p.skips = (p.skips ?? 0) - 1;
      p.life = p.max = 0.34; p.hit = new Set(); p.zapCd = 0.12;
      p.vx *= 0.8; p.vy *= 0.8; p.speed *= 0.8;
    } else { p.pierce = 0; this.killProj(p); }
  }

  // ───────────── New continuous attacks ─────────────
  private updateCrawler(t: Tower, s: Stats, dt: number, rate: number) {
    const u = t.unit;
    if (!u || !t.spikeSpots.length) return;
    const sp = t.spikeSpots[Math.max(0, Math.min(t.spikeSpots.length - 1, u.idx))];
    const dx = sp[0] - u.x, dy = sp[1] - u.y, d = Math.hypot(dx, dy);
    const speed = 60 * (t.barrageT > 0 ? 2.5 : 1);
    if (d < 4) {
      u.idx += u.dir;
      if (u.idx >= t.spikeSpots.length || u.idx < 0) { u.dir *= -1; u.idx += u.dir * 2; }
    } else {
      const want = Math.atan2(dy, dx);
      u.ang = turn(u.ang, want, dt * 6);
      u.x += Math.cos(u.ang) * Math.min(d, speed * dt);
      u.y += Math.sin(u.ang) * Math.min(d, speed * dt);
      if (Math.random() < 0.15) this.part(u.x - Math.cos(u.ang) * 10, u.y - Math.sin(u.ang) * 10, 0, 0, 0.6, 3, 8, 'rgba(120,110,90,0.4)', 2, -10, 0);
    }
    if (t.cd <= 0 && this.roundActive && this.balloons.length) {
      for (let i = 0; i < s.count; i++) {
        this.spikes.push({ x: u.x - Math.cos(u.ang) * (12 + i * 10), y: u.y - Math.sin(u.ang) * (12 + i * 10), pierce: s.pierce, life: s.life, max: s.life, tw: t, kind: 'mine', rot: 0, hit: new Set(), seed: Math.random() });
      }
      t.cd = rate;
      audio.play('click', 0.4);
      if (this.spikes.length > 220) this.spikes.splice(0, this.spikes.length - 220);
    }
  }

  private updateHawks(t: Tower, s: Stats, dt: number, rate: number) {
    const n = Math.min(s.count, t.drones.length);
    for (let i = 0; i < n; i++) {
      const d = t.drones[i];
      d.st = d.st ?? 0;
      if (d.st === 0) {
        const a = this.time * 2.2 + (i / n) * 6.28;
        const gx = t.x + Math.cos(a) * 46, gy = t.y + Math.sin(a) * 40 - 12;
        const k = Math.min(1, dt * 5);
        const nx = d.x + (gx - d.x) * k, ny = d.y + (gy - d.y) * k;
        d.a = Math.atan2(ny - d.y, nx - d.x); d.x = nx; d.y = ny;
        d.cd -= dt * (t.barrageT > 0 ? 4 : 1);
        if (d.cd <= 0) {
          const tgt = this.pickTarget(t, s.range);
          if (tgt) { d.st = 1; d.tgt = tgt.uid; audio.play('whoosh', 0.3); }
        }
      } else if (d.st === 1) {
        const b = this.balloons.find((x) => x.uid === d.tgt && !x.dead);
        if (!b) { d.st = 2; continue; }
        const dx = b.x - d.x, dy = b.y - d.y, dist = Math.hypot(dx, dy);
        d.a = Math.atan2(dy, dx);
        const step = 560 * dt;
        if (dist < b.def.size + 8 || dist < step) {
          let left = s.pierce;
          if (this.hitWith(b, s, t)) left--;
          for (const o of this.query(b.x, b.y, 28, this.qbuf2)) { if (left <= 0) break; if (o === b) continue; if (this.hitWith(o, s, t)) left--; }
          for (let k = 0; k < 6; k++) { const a = Math.random() * 6.28; this.part(b.x, b.y, Math.cos(a) * 90, Math.sin(a) * 90, 0.6, 3, 2, k % 2 ? '#8a5a2a' : '#f0e0c0', 1, 60, 2, false, a, 6); }
          audio.play('dart');
          d.st = 2;
        } else { d.x += (dx / dist) * step; d.y += (dy / dist) * step; }
      } else {
        const dx = t.x - d.x, dy = t.y - 12 - d.y, dist = Math.hypot(dx, dy);
        d.a = Math.atan2(dy, dx);
        if (dist < 16) { d.st = 0; d.cd = rate; }
        else { const step = 380 * dt; d.x += (dx / dist) * step; d.y += (dy / dist) * step; }
      }
    }
  }

  private updateSearchlight(t: Tower, s: Stats, dt: number) {
    t.angle += dt * (t.overT > 0 ? 2.5 : 1.1);
    for (const b of this.query(t.x, t.y, s.range, this.qbuf)) {
      let da = Math.atan2(b.y - t.y, b.x - t.x) - t.angle;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      if (Math.abs(da) < 0.38) {
        if (b.exposedT <= 0) this.part(b.x, b.y - b.def.size - 4, 0, -20, 0.5, 4, 2, '#ffe66b', 4, 0, 0, true);
        b.exposedT = 1.4;
      }
    }
  }

  private updateLockbeam(t: Tower, s: Stats, dt: number, rate: number) {
    void dt;
    // validate locks
    t.locks = t.locks.filter((l) => {
      const b = this.balloons.find((x) => x.uid === l.uid);
      return b && !b.dead && Math.hypot(b.x - t.x, b.y - t.y) <= s.range + b.def.size && (!b.camo || t.eCamo || b.exposedT > 0);
    });
    if (t.locks.length < s.count) {
      const ex = new Set(t.locks.map((l) => l.uid));
      for (let k = t.locks.length; k < s.count; k++) {
        const tgt = this.pickTarget(t, s.range, ex);
        if (!tgt) break;
        ex.add(tgt.uid); t.locks.push({ uid: tgt.uid, ramp: 0 });
      }
    }
    if (!t.locks.length) return;
    const b0 = this.balloons.find((x) => x.uid === t.locks[0].uid);
    if (b0) t.angle = turn(t.angle, Math.atan2(b0.y - t.y, b0.x - t.x), 0.3);
    if (t.cd > 0) return;
    for (const l of t.locks) {
      const b = this.balloons.find((x) => x.uid === l.uid);
      if (!b) continue;
      const mult = 1 + Math.min(2, l.ramp * 0.12);
      l.ramp++;
      const a = Math.atan2(b.y - t.y, b.x - t.x);
      const len = Math.hypot(b.x - t.x, b.y - t.y) + 10;
      this.lineHit(t, { ...s, dmg: s.dmg * mult }, t.x, t.y, t.x + Math.cos(a) * len, t.y + Math.sin(a) * len, 8);
    }
    t.flash = 1;
    t.cd = rate;
    audio.play('laser', 0.35);
  }

  private updateTethers(dt: number) {
    for (const th of this.tethers) {
      th.t += dt;
      const b = th.b;
      if (b.dead) { th.t = th.dur; continue; }
      const s = th.tw.e;
      const f = b.def.noSlow ? 0.1 : b.def.blimp && !s.pullBlimp ? 0.3 : 1;
      b.dist = Math.max(0, b.dist - (th.reel / th.dur) * dt * f);
      if (!b.def.noSlow) b.stunT = Math.max(b.stunT, 0.05);
      if (th.t >= th.dur && s.splash > 0) this.splashAt(b.x, b.y, s, th.tw, 'fire');
    }
    this.tethers = this.tethers.filter((th) => th.t < th.dur);
  }

  private updateFields(dt: number) {
    for (const f of this.fields) {
      f.life -= dt; f.tick -= dt;
      if (f.tick <= 0) {
        f.tick = 0.6;
        const s = f.tw.e;
        for (const b of this.query(f.x, f.y, f.r, this.qbuf2)) this.hitWith(b, s, f.tw);
      }
      if (Math.random() < 0.3) { const a = Math.random() * 6.28, r = Math.random() * f.r; this.part(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, 0, -15, 0.8, 2.5, 0, '#ffffff', 4, 0, 0, true); }
    }
    this.fields = this.fields.filter((f) => f.life > 0);
  }

  private updateRollers(dt: number) {
    for (const r of this.rollers) {
      const s = r.tw.e;
      r.life -= dt;
      r.dist -= s.projSpeed * dt;
      r.rot += dt * 8;
      const path = this.map.paths[r.lane];
      pathPos(path.pts, Math.max(0, r.dist), this.tmp);
      r.x = this.tmp[0]; r.y = this.tmp[1];
      if (Math.random() < 0.8) this.part(r.x, r.y, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, 0.4, r.r * 0.6, 2, Math.random() < 0.5 ? '#5affd8' : '#2ab8ff', 4, 0, 1, true);
      for (const b of this.query(r.x, r.y, r.r, this.qbuf2)) {
        if (r.pierce <= 0) break;
        if (r.hit.has(b.uid) || (b.camo && !r.tw.eCamo && b.exposedT <= 0)) continue;
        r.hit.add(b.uid);
        if (this.hitWith(b, s, r.tw)) { r.pierce--; this.part(b.x, b.y, 0, 0, 0.12, 10, 18, '#bfffee', 4, 0, 0, true); }
      }
      if (r.life <= 0 || r.dist <= 0 || r.pierce <= 0) {
        r.life = 0;
        this.explosion(r.x, r.y, r.r * 1.6, 'plasma', false);
        audio.play('plasma');
        if (s.split > 0) for (let i = 0; i < s.split; i++) this.fireProj(r.tw, { ...s, split: 0, splash: 0, pierce: 3, life: 0.5, projSpeed: 420, homing: true }, r.x, r.y, (i / s.split) * 6.28, 'plasmalet');
      }
    }
    this.rollers = this.rollers.filter((r) => r.life > 0);
  }

  private updateNets(dt: number) {
    for (const n of this.nets) {
      n.life -= dt;
      const s = n.tw.e;
      for (const b of this.balloons) {
        if (n.pierce <= 0) break;
        if (b.dead || b.lane !== n.lane || n.hit.has(b.uid)) continue;
        if (b.dist < n.dist - 8 || b.dist > n.dist + 6) continue;
        if (b.camo && !n.tw.eCamo && b.exposedT <= 0) continue;
        n.hit.add(b.uid);
        this.hitWith(b, s, n.tw);
        b.webT = s.stun;
        n.pierce -= b.def.blimp ? 4 : 1;
        this.part(b.x, b.y, 0, 0, 0.2, 8, 14, '#e8ffb0', 4, 0, 0, true);
      }
      if (n.pierce <= 0 && n.life > 0.4) n.life = 0.4;
    }
    this.nets = this.nets.filter((n) => n.life > 0);
  }

  private glueSplash(x: number, y: number, r: number) {
    for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28; this.part(x, y, Math.cos(a) * r * 3, Math.sin(a) * r * 3, 0.4, 4, 2, '#c8ff5a', 0, 0, 4); }
  }

  private killProj(p: Proj) {
    if (p.dead) return;
    p.dead = true;
    if (p.kind === 'wisp' && p.splash > 0) this.splashAt(p.x, p.y, { ...p.tw.e, splash: p.splash }, p.tw, 'arcane');
    if (p.kind === 'wisp') this.part(p.x, p.y, 0, 0, 0.3, 10, 24, '#d080ff', 4, 0, 0, true);
    if (p.split > 0 && !p.isShard) {
      const tw = p.tw, s = tw.e;
      const isBomb = p.kind === 'bomb' || p.kind === 'rocket' || p.kind === 'mine';
      for (let i = 0; i < p.split; i++) {
        const a = (i / p.split) * Math.PI * 2 + Math.random() * 0.4;
        this.fireProj(tw, { ...s, dmg: Math.max(1, Math.ceil(p.dmg * 0.5)), pierce: isBomb ? 6 : 2, splash: isBomb ? Math.max(22, p.splash * 0.5) : 0, split: 0, bounce: 0, homing: p.kind === 'rocket', life: 0.35, projSpeed: 380 },
          p.x, p.y, a, isBomb ? (p.kind === 'rocket' ? 'minirocket' : 'bomblet') : p.kind === 'plasma' ? 'plasmalet' : 'shard', { isShard: !isBomb, hit: new Set(p.hit) });
      }
    }
  }

  private updateLobs(dt: number) {
    for (const l of this.lobs) {
      l.t += dt;
      if (Math.random() < 0.5) {
        const k = l.t / l.dur, x = l.x0 + (l.x1 - l.x0) * k, y = l.y0 + (l.y1 - l.y0) * k - Math.sin(k * Math.PI) * 160;
        this.part(x, y, 0, 0, 0.35, 3, 6, 'rgba(160,160,160,0.4)', 2, 0, 0);
      }
      if (l.t >= l.dur && l.kind === 'snow') {
        const s = l.tw.e;
        this.fields.push({ x: l.x1, y: l.y1, r: s.splash, life: s.life, max: s.life, tw: l.tw, tick: 0, seed: Math.random() });
        this.ring(l.x1, l.y1, 4, s.splash * 1.2, 0.4, '#bff4ff', 4, true);
        for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, sp = 60 + Math.random() * 120; this.part(l.x1, l.y1, Math.cos(a) * sp, Math.sin(a) * sp, 0.5, 4, 1, '#e0faff', 1, 0, 3, true, a, 8); }
        if (s.extraRadial > 0) for (let i = 0; i < s.extraRadial; i++) this.fireProj(l.tw, { ...s, dmgType: 'sharp', dmg: 2, pierce: 3, splash: 0, split: 0, homing: false, life: 0.5, projSpeed: 520 }, l.x1, l.y1, (i / s.extraRadial) * 6.28, 'iceshard');
        audio.play('freeze');
        continue;
      }
      if (l.t >= l.dur) {
        const s = l.tw.e;
        this.splashAt(l.x1, l.y1, s, l.tw, s.burnDps > 10 ? 'fire' : 'fire', l.dmgMul);
        if (s.burnDps > 0) for (let i = 0; i < 10; i++) this.part(l.x1 + (Math.random() - 0.5) * s.splash, l.y1 + (Math.random() - 0.5) * s.splash, 0, -30, 1.2, 8, 2, '#ff6a1a', 4, -30, 0, true);
        if (s.split > 0) {
          for (let i = 0; i < s.split; i++) { const a = Math.random() * 6.28; this.fireProj(l.tw, { ...s, split: 0, splash: 25, pierce: 6, life: 0.3, projSpeed: 300 }, l.x1, l.y1, a, 'bomblet'); }
        }
      }
    }
    this.lobs = this.lobs.filter((l) => l.t < l.dur);
  }

  private updateSpikes(dt: number) {
    for (const sp of this.spikes) {
      const a = sp as any;
      if (a.ft !== undefined && a.ft < 1) {
        a.ft = Math.min(1, a.ft + dt * 3);
        sp.x = a.fx + (a.tx - a.fx) * a.ft; sp.y = a.fy + (a.ty - a.fy) * a.ft;
        if (a.ft < 1) continue;
        this.part(sp.x, sp.y, 0, 0, 0.2, 4, 14, 'rgba(200,190,160,0.6)', 2, 0, 0);
      }
      sp.life -= dt;
      const tw = sp.tw;
      const s = tw.e;
      const isMine = sp.kind === 'mine';
      for (const b of this.query(sp.x, sp.y, 10, this.qbuf2)) {
        if (sp.pierce <= 0) break;
        if (isMine) {
          this.splashAt(sp.x, sp.y, s, tw, 'fire');
          if (s.split > 0) for (let i = 0; i < s.split; i++) this.fireProj(tw, { ...s, split: 0, splash: 0, pierce: 3, life: 0.35, projSpeed: 420, dmg: Math.max(1, Math.ceil(s.dmg / 2)) }, sp.x, sp.y, Math.random() * 6.28, 'shard', { isShard: true });
          sp.pierce = 0;
          break;
        }
        if (sp.hit.has(b.uid)) continue;
        sp.hit.add(b.uid);
        if (this.hitWith(b, s, tw)) sp.pierce--;
      }
      if (sp.pierce <= 0 && !isMine && s.splash > 0) this.splashAt(sp.x, sp.y, s, tw, 'fire', 1, 1);
    }
    this.spikes = this.spikes.filter((s) => s.life > 0 && s.pierce > 0);
  }

  // ───────────── Strikes (consumable area weapons) ─────────────
  strikeCost(id: string) { return Math.round((STRIKE_BY_ID[id].cost * this.costMul) / 5) * 5; }
  strikeUpPrice(id: string) { return Math.round((strikeUpCost(STRIKE_BY_ID[id], this.strikeTier[id] ?? 0) * this.costMul) / 5) * 5; }
  buyStrike(id: string): boolean {
    const d = STRIKE_BY_ID[id]; if (!d || this.over) return false;
    if ((this.strikeStock[id] ?? 0) >= STRIKE_MAX) return false;
    const c = this.strikeCost(id); if (this.cash < c) return false;
    this.cash -= c; this.strikeStock[id] = (this.strikeStock[id] ?? 0) + 1; audio.play('coin'); return true;
  }
  upgradeStrike(id: string): boolean {
    const tier = this.strikeTier[id] ?? 0; if (tier >= 3 || this.over) return false;
    const c = this.strikeUpPrice(id); if (this.cash < c) return false;
    this.cash -= c; this.strikeTier[id] = tier + 1; audio.play('upgrade'); return true;
  }
  private strikeBase() { return 20 + this.round * 3.2; }
  private zoneHit(x: number, y: number, r: number, dmg: number, type: DmgType = 'explosive') {
    for (const b of [...this.query(x, y, r, []) ]) this.damage(b, dmg, type, null);
  }
  fireStrike(id: string, x: number, y: number): boolean {
    const d = STRIKE_BY_ID[id]; if (!d || this.over) return false;
    if ((this.strikeStock[id] ?? 0) <= 0) return false;
    this.strikeStock[id]--; this.aim = null;
    const tier = this.strikeTier[id] ?? 0, t1 = tier >= 1, t2 = tier >= 2, t3 = tier >= 3;
    const R = d.mode === 'area' ? strikeRadius(d, tier) : d.r * (t1 ? 1.2 : 1);
    const B = this.strikeBase() * (t2 && !['cryo', 'rewind', 'stasis', 'emp', 'shove', 'whiteout', 'nuke', 'meteors'].includes(id) ? 1.4 : 1);
    audio.play('ability');
    const Z = (kind: string, dur: number, extra: Partial<Zone> = {}) => { this.zones.push({ id, kind, x, y, r: R, t: 0, dur, tier, n: 0, a: 0, ...extra }); };
    const inside = () => this.query(x, y, R, []);
    this.ring(x, y, 8, R, 0.5, d.color, 5, true);
    if (d.mode === 'area') { for (let i = 0; i < 10; i++) this.part(x + (Math.random() - 0.5) * 8, y - 40 - i * 36, 0, 900, 0.22, 7 - i * 0.4, 1, i < 3 ? '#ffffff' : d.color, 4, 0, 0, true); this.part(x, y, 0, 0, 0.18, R * 0.5, R * 0.1, d.color2, 4, 0, 0, true); }
    switch (id) {
      case 'cluster': Z('cluster', 0.9); break;
      case 'napalm': Z('napalm', t3 ? 9 : 6); this.beams.push({ x1: x - 160, y1: -30, x2: x, y2: y, life: 0.3, max: 0.3, color: '#ff8a2a', w: 10, kind: 'orbital' } as any); break;
      case 'cryo':
        for (const b of inside()) {
          const dur = t3 ? 5 : 3;
          if (b.def.blimp) { b.slowT = dur; b.slowF = t3 ? 0.15 : 0.35; } else if (!b.def.immune.includes('freeze')) b.stunT = Math.max(b.stunT, dur);
          b.frozen = Math.max(b.frozen, dur); if (t2) this.damage(b, 4, 'freeze', null);
        }
        this.explosion(x, y, R * 0.7, 'frost'); Z('cryo', 1.2); audio.play('freeze'); break;
      case 'rewind': Z('rewind', t3 ? 5 : 3); break;
      case 'stasis': Z('stasis', t3 ? 8 : 5); break;
      case 'thunder': {
        const tg = inside().sort((a, b) => b.def.rbe - a.def.rbe).slice(0, t3 ? 9 : 6);
        tg.forEach((b, i) => setTimeout(() => {
          if (b.dead) return;
          this.lightning(b.x + (Math.random() - 0.5) * 60, -20, b.x, b.y, '#bfe4ff', 5, 0.3); this.lightning(b.x, b.y, b.x + (Math.random() - 0.5) * 120, b.y + (Math.random() - 0.5) * 120, '#fff7a0', 3, 0.2);
          this.explosion(b.x, b.y, 38, 'plasma', false); this.damage(b, B * 2.2, 'energy', null); if (t3) b.stunT = Math.max(b.stunT, 1.5);
        }, i * 90));
        Z('thunder', 1); this.shake = Math.max(this.shake, 6); audio.play('boom'); break;
      }
      case 'emp':
        for (const b of inside()) { b.shield = 0; b.shieldT = 0; b.camo = false; b.regen = false; b.revealed = true; if (!b.def.blimp) b.stunT = Math.max(b.stunT, t2 ? 3.5 : 2); else { b.slowT = 2; b.slowF = 0.3; } if (t3) { b.fort = false; b.mag = 1; } this.part(b.x, b.y, 0, 0, 0.4, 18, 2, '#9af0ff', 4, 0, 0, true); }
        Z('emp', 1); for (let i = 0; i < 3; i++) this.ring(x, y, 8, R * (1 - i * 0.2), 0.5 + i * 0.12, '#9af0ff', 4, true); audio.play('boom'); break;
      case 'singularity': Z('singularity', t3 ? 6 : 4); break;
      case 'pinata': {
        const before = this.pops; const per = t3 ? 25 : 12;
        for (const b of inside()) this.damage(b, B * 1.6 * (t2 ? 1.5 : 1), 'explosive', null);
        const n = this.pops - before; if (n > 0) { this.cash += n * per; this.text(x, y - 30, '+$' + n * per, '#ffe066', 24); audio.play('coin'); }
        Z('pinata', 1.2); this.shake = Math.max(this.shake, 4); audio.play('boom'); break;
      }
      case 'shove':
        for (const b of inside()) { b.dist = Math.max(0, b.dist - 220 * (t2 ? 1.4 : 1) * (b.def.blimp && !t3 ? 0.3 : 1)); if (t3) b.stunT = Math.max(b.stunT, 1); }
        Z('shove', 0.8); this.shake = Math.max(this.shake, 6); audio.play('boomBig'); break;
      case 'carpet': Z('carpet', 1.6, { a: 0 }); break;
      case 'sunbeam': Z('sunbeam', 1.5, { a: 0 }); break;
      case 'nuke': {
        const amt = B * 7 * (t1 ? 1.25 : 1);
        for (const b of [...this.balloons]) {
          if (b.dead || b.x < -20 || b.x > W + 20) continue;
          if (b.def.blimp) this.damage(b, b.maxHp * (t3 ? 0.3 : 0.2), 'explosive', null); else this.damage(b, amt, 'explosive', null);
          if (t2 && !b.dead) { b.burnT = 5; b.burnDps = B * 0.3; b.burnSrc = null; }
        }
        Z('nuke', 1.8, { x: W / 2, y: H / 2 }); this.shake = 26; audio.play('boomBig'); break;
      }
      case 'whiteout':
        for (const b of this.balloons) if (!b.dead) {
          const dur = t1 ? 4 : 2.5;
          if (b.def.blimp) { b.slowT = dur; b.slowF = 0.3; } else if (!b.def.immune.includes('freeze')) b.stunT = Math.max(b.stunT, dur);
          b.frozen = dur; if (t2) this.damage(b, 6, 'freeze', null); if (t3 && !b.dead) { b.slowT = dur + 6; b.slowF = 0.5; }
        }
        Z('whiteout', 2.2, { x: W / 2, y: H / 2 }); audio.play('freeze'); break;
      case 'meteors': {
        const n = t3 ? 16 : 10; const list: { x: number; y: number; t: number }[] = [];
        const live = this.balloons.filter((b) => !b.dead && b.x > 20 && b.x < W - 20);
        for (let i = 0; i < n; i++) {
          const o = live.length && Math.random() < 0.65 ? live[Math.floor(Math.random() * live.length)] : null;
          list.push({ x: o ? o.x + (Math.random() - 0.5) * 50 : 60 + Math.random() * (W - 120), y: o ? o.y + (Math.random() - 0.5) * 50 : 60 + Math.random() * (H - 120), t: (i / n) * 2.6 + 0.4 });
        }
        Z('meteors', 3.8, { x: W / 2, y: H / 2, list }); break;
      }
    }
    return true;
  }

  private updateZones(dt: number) {
    const B = this.strikeBase();
    for (const z of this.zones) {
      z.t += dt;
      const d = STRIKE_BY_ID[z.id]; const t2 = z.tier >= 2, t3 = z.tier >= 3, P = z.tier >= 2 ? 1.4 : 1;
      const live = z.t < z.dur;
      switch (z.kind) {
        case 'cluster': {
          const total = t3 ? 24 : 12; const want = Math.min(total, Math.floor((z.t / 0.9) * total));
          while (z.n < want) {
            z.n++; const a = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * z.r; const bx = z.x + Math.cos(a) * rr, by = z.y + Math.sin(a) * rr, br = t3 ? 52 : 40;
            this.explosion(bx, by, br * 0.7, 'fire', z.n % 3 === 0); this.zoneHit(bx, by, br, B * 0.55 * P);
            this.part(bx, by - 120, 0, 600, 0.12, 4, 2, '#ffd23a', 14, 0, 0, true);
          }
          break;
        }
        case 'napalm': {
          z.a += dt;
          for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * z.r; this.part(z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr, (Math.random() - 0.5) * 20, -50 - Math.random() * 70, 0.6 + Math.random() * 0.4, 10 + Math.random() * 8, 2, Math.random() < 0.5 ? '#ff6a1e' : '#ffc83a', 13, -20, 0.5, true); }
          if (Math.random() < 0.2) { const a = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * z.r; this.part(z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr, 0, -30, 1.2, 14, 26, 'rgba(60,50,50,0.4)', 2, -10, 0.5, false); }
          if (z.a >= 0.25 && live) { z.a = 0; for (const b of this.query(z.x, z.y, z.r, [])) { b.burnT = Math.max(b.burnT, 1.2); b.burnDps = Math.max(b.burnDps, B * 0.9 * P); b.burnSrc = null; if (t3) b.oilT = 0; } }
          break;
        }
        case 'cryo': if (Math.random() < 0.8) { const a = Math.random() * 6.28, rr = Math.random() * z.r; this.part(z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr, 0, -20, 0.8, 6, 0, '#e6fbff', 11, 0, 1, true, Math.random() * 6, 3); } break;
        case 'rewind':
          if (live) {
            for (const b of this.query(z.x, z.y, z.r, [])) { b.backT = Math.max(b.backT, 0.1); if (t2) b.dist = Math.max(0, b.dist - 55 * dt); if (Math.random() < 0.1) this.part(b.x, b.y, 0, 0, 0.35, 6, 1, '#b06aff', 4, 0, 0, true); }
            for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28; this.part(z.x + Math.cos(a) * z.r, z.y + Math.sin(a) * z.r, -Math.sin(a) * 160, Math.cos(a) * 160, 0.6, 5, 0, i ? '#7affea' : '#b06aff', 4, 0, 0, true); }
          }
          break;
        case 'stasis':
          if (live) for (const b of this.query(z.x, z.y, z.r, [])) { b.stunT = Math.max(b.stunT, 0.12); b.frozen = Math.max(b.frozen, 0.12); if (t2) { b.markT = Math.max(b.markT, 0.2); b.markF = Math.max(b.markF, 0.25); } }
          if (live && Math.random() < 0.5) { const a = Math.random() * 6.28; this.part(z.x + Math.cos(a) * z.r * Math.random(), z.y + Math.sin(a) * z.r * Math.random(), 0, -12, 1, 4, 0, '#ffffff', 14, 0, 0.5, true); }
          break;
        case 'singularity': {
          z.a += dt;
          if (live) {
            for (const b of this.query(z.x, z.y, z.r, [])) { b.slowT = Math.max(b.slowT, 0.2); b.slowF = Math.min(b.slowF, 0.12); }
            if (z.a >= 0.3) { z.a = 0; this.zoneHit(z.x, z.y, z.r, B * 0.45 * P); }
            for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28, rr = z.r * (0.5 + Math.random() * 0.5); this.part(z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr, -Math.cos(a) * rr * 2.2 - Math.sin(a) * 80, -Math.sin(a) * rr * 2.2 + Math.cos(a) * 80, 0.5, 4, 1, '#c890ff', 4, 0, 0, true); }
          } else if (z.n === 0) {
            z.n = 1; this.zoneHit(z.x, z.y, z.r * 0.95, B * 3.2 * P * (t3 ? 1.8 : 1)); this.explosion(z.x, z.y, z.r * (t3 ? 0.95 : 0.7), 'arcane'); this.ring(z.x, z.y, 6, z.r * 1.2, 0.5, '#e0b0ff', 6, true);
          }
          break;
        }
        case 'carpet': case 'sunbeam': {
          const h = z.kind === 'carpet';
          const run = (k: number, delay: number) => {
            const u = (z.t - delay) / 1.3; if (u < 0 || u > 1) return;
            const pos = (h ? -40 + (W + 80) * (k ? 1 - u : u) : -30 + (H + 60) * (k ? 1 - u : u));
            z.a += dt;
            if (h) {
              if (z.a >= 0.06) { z.a = 0; const bx = pos, by = z.y + (Math.random() - 0.5) * z.r * 2; this.explosion(bx, by, 30, 'fire', Math.random() < 0.3); this.zoneHit(bx, by, 62, B * 0.8 * P); }
            } else if (z.a >= 0.07) { z.a = 0; this.zoneHit(z.x, pos, 0, 0); for (const b of this.query(z.x, pos, z.r, [])) if (Math.abs(b.y - pos) < 55) this.damage(b, B * 0.45 * P, 'energy', null); this.part(z.x + (Math.random() - 0.5) * z.r * 2, pos, (Math.random() - 0.5) * 80, -20, 0.4, 7, 0, '#fff3a0', 4, 0, 1, true); }
          };
          run(0, 0); if (t3) run(1, 0.35);
          break;
        }
        case 'meteors':
          if (z.list) for (const m of z.list) if (m.t >= 0 && z.t >= m.t) {
            m.t = -1; const R = 70 * (z.tier >= 1 ? 1.25 : 1);
            this.zoneHit(m.x, m.y, R, B * 2.6 * P); this.explosion(m.x, m.y, R * 0.8, 'fire', true); this.shake = Math.max(this.shake, 8);
            for (let i = 0; i < 6; i++) this.part(m.x, m.y, (Math.random() - 0.5) * 300, -200 - Math.random() * 200, 0.8, 6, 2, '#ff8a2a', 13, 500, 0.5, true);
          }
          break;
        case 'nuke': if (z.t < 0.3) this.shake = Math.max(this.shake, 14); break;
      }
      void d;
    }
    this.zones = this.zones.filter((z) => z.t < z.dur + (z.kind === 'meteors' ? 0.2 : 0.3));
  }

  // ───────────── Field units: Summons + Engineering ─────────────
  nearestOnPath(x: number, y: number) {
    let best = 1e9, bl = 0, bd = 0;
    this.map.paths.forEach((P, lane) => { for (let i = 0; i < P.pts.length; i += 6) { const dx = P.pts[i] - x, dy = P.pts[i + 1] - y, d = dx * dx + dy * dy; if (d < best) { best = d; bl = lane; bd = i; } } });
    const P = this.map.paths[bl];
    return { lane: bl, dist: Math.min(P.len - 4, bd), x: P.pts[bd], y: P.pts[bd + 1], d: Math.sqrt(best) };
  }
  fieldCost(id: string) { return Math.round((FIELD_BY_ID[id].cost * this.costMul) / 5) * 5; }
  fieldUpPrice(id: string) { return Math.round((fieldUpCost(FIELD_BY_ID[id], this.fieldTier[id] ?? 0) * this.costMul) / 5) * 5; }
  fieldCount(id: string) { return this.ops.filter((f) => f.id === id).length; }
  /** Where a unit would land if deployed at (x,y), and whether that is allowed. */
  deployCheck(id: string, x: number, y: number): { ok: boolean; x: number; y: number; why: string } {
    const d = FIELD_BY_ID[id];
    if (this.fieldCount(id) >= d.max) return { ok: false, x, y, why: `Already have ${d.max}` };
    if (x < 20 || y < 20 || x > W - 20 || y > H - 20) return { ok: false, x, y, why: 'Out of bounds' };
    const n = this.nearestOnPath(x, y);
    if (d.onTrack) return n.d < PATH_W * 0.9 ? { ok: true, x: n.x, y: n.y, why: '' } : { ok: false, x, y, why: 'Place it on the track' };
    if (n.d < PATH_W * 0.8) return { ok: false, x, y, why: 'Keep it off the track' };
    if (this.towers.some((t) => Math.hypot(t.x - x, t.y - y) < 44)) return { ok: false, x, y, why: 'Too close to a tower' };
    return { ok: true, x, y, why: '' };
  }
  deployField(id: string, x: number, y: number): string | null {
    const d = FIELD_BY_ID[id]; if (!d || this.over) return 'Not now';
    const c = this.deployCheck(id, x, y); if (!c.ok) return c.why;
    const cost = this.fieldCost(id); if (this.cash < cost) return 'Not enough cash';
    this.cash -= cost;
    const n = this.nearestOnPath(c.x, c.y);
    const tier = this.fieldTier[id] ?? 0;
    const hp = id === 'barricade' ? 150 * (tier >= 1 ? 1.6 : 1) * (tier >= 3 ? 2 : 1) : 1;
    this.ops.push({ uid: this.nextFieldUid++, id, x: c.x, y: c.y, lane: n.lane, dist: n.dist, d0: n.dist, dir: Math.random() < 0.5 ? 1 : -1, hp, maxHp: hp, cd: 0.5, cd2: 0, charges: id === 'spikes' ? Math.round(40 * (tier >= 1 ? 1.6 : 1)) : 0, face: 0, born: this.time, used: {} });
    this.ring(c.x, c.y, 8, 60, 0.5, d.color, 5, true); this.explosion(c.x, c.y, 22, 'gold', false); audio.play('upgrade');
    return null;
  }
  upgradeField(id: string): boolean {
    const tier = this.fieldTier[id] ?? 0; if (tier >= 3 || this.over) return false;
    const c = this.fieldUpPrice(id); if (this.cash < c) return false;
    this.cash -= c; this.fieldTier[id] = tier + 1; audio.play('upgrade');
    for (const f of this.ops) if (f.id === id) {
      if (id === 'barricade') { const m = 150 * (tier + 1 >= 1 ? 1.6 : 1) * (tier + 1 >= 3 ? 2 : 1); f.hp += m - f.maxHp; f.maxHp = m; }
      if (id === 'spikes' && tier === 0) f.charges += 24;
      this.ring(f.x, f.y, 6, 54, 0.5, '#ffe27a', 4, true);
    }
    if (id === 'depot' && tier + 1 === 3) { this.cash += 500; this.text(W / 2, 90, '+$500', '#ffe066', 24); }
    return true;
  }
  recallField(id: string): boolean {
    const i = this.ops.map((f) => f.id).lastIndexOf(id); if (i < 0) return false;
    const f = this.ops[i]; this.ops.splice(i, 1); this.cash += Math.round(this.fieldCost(id) * 0.6);
    this.ring(f.x, f.y, 6, 44, 0.4, '#ffffff', 3, true); audio.play('coin'); return true;
  }
  private fieldRoundEnd() {
    const dep = FIELD_BY_ID.depot; void dep;
    for (const f of this.ops) {
      const tier = this.fieldTier[f.id] ?? 0;
      if (f.id === 'depot') { const amt = Math.round((100 + this.round * 4) * [1, 1.5, 2, 3][tier]); this.cash += amt; this.text(f.x, f.y - 34, '+$' + amt, '#7bffb0', 18); for (let i = 0; i < 8; i++) this.part(f.x, f.y - 10, (Math.random() - 0.5) * 140, -90 - Math.random() * 120, 1, 6, 6, '#ffd23a', 6, 380, 0.3); }
      if (f.id === 'barricade' && tier >= 3) f.hp = f.maxHp;
      if (f.id === 'spikes' && tier >= 3) f.charges = Math.round(40 * 1.6);
      f.used = {};
    }
  }
  private updateField(dt: number) {
    if (!this.ops.length) return;
    const B = this.strikeBase();
    const dead: Unit2[] = [];
    for (const f of this.ops) {
      const d = FIELD_BY_ID[f.id]; const tier = this.fieldTier[f.id] ?? 0, t1 = tier >= 1, t2 = tier >= 2, t3 = tier >= 3;
      f.cd -= dt; f.cd2 -= dt;
      // ── movement (summons patrol their stretch of track) ──
      const speed = { jeep: 130, cart: 220 * (t1 ? 1.35 : 1), decoy: 0, recon: 55, hound: 170, golem: 42 }[f.id as 'jeep'] ?? 0;
      if (d.kind === 'summon' && speed > 0 && !this.timeStopT) {
        const P = this.map.paths[f.lane], span = f.id === 'recon' ? 220 : 280;
        const lo = Math.max(2, f.d0 - span), hi = Math.min(P.len - 6, f.d0 + span);
        f.dist += f.dir * speed * dt; if (f.dist > hi) { f.dist = hi; f.dir = -1; } else if (f.dist < lo) { f.dist = lo; f.dir = 1; }
        pathPos(P.pts, f.dist, this.tmp); f.x = this.tmp[0]; f.y = this.tmp[1];
      }
      const R = d.r * (t1 && ['decoy', 'recon', 'golem', 'tarpit'].includes(f.id) ? (f.id === 'recon' ? 1.25 : 1.25) : 1) * (t1 && f.id === 'jeep' ? 1.2 : 1);
      switch (f.id) {
        case 'jeep': {
          if (f.cd > 0) break;
          const tg = this.query(f.x, f.y, R, []).filter((b) => !(b.camo && b.exposedT <= 0 && !b.revealed)).sort((a, b) => b.dist - a.dist).slice(0, t3 ? 2 : 1);
          if (!tg.length) { f.cd = 0.15; break; }
          f.cd = 0.8 / (t1 ? 1.3 : 1);
          for (const b of tg) { f.face = Math.atan2(b.y - f.y, b.x - f.x); this.lightning(f.x, f.y - 18, b.x, b.y, '#ffe27a', 2, 0.09); this.part(b.x, b.y, 0, 0, 0.18, 10, 2, '#fff7c0', 4, 0, 0, true); this.damage(b, B * 0.8 * (t2 ? 1.5 : 1), 'sharp', null); }
          audio.play('clink');
          break;
        }
        case 'cart': {
          if (f.cd > 0) break; f.cd = 0.12;
          for (const b of this.query(f.x, f.y, R, [])) { this.damage(b, B * 0.5 * (t2 ? 1.6 : 1), 'normal', null); if (t3 && !b.dead) { b.burnT = Math.max(b.burnT, 1.5); b.burnDps = Math.max(b.burnDps, B * 0.5); b.burnSrc = null; } this.part(b.x, b.y, (Math.random() - 0.5) * 120, -60, 0.3, 4, 0, '#ffd9a0', 4, 200, 1, true); }
          if (t3) this.part(f.x, f.y + 12, (Math.random() - 0.5) * 30, -40, 0.5, 9, 1, '#ff8a2a', 13, -30, 0.5, true);
          break;
        }
        case 'decoy':
          for (const b of this.query(f.x, f.y, R, [])) { b.slowT = Math.max(b.slowT, 0.25); b.slowF = Math.min(b.slowF, t2 ? 0.18 : 0.5); if (t3) { b.markT = Math.max(b.markT, 0.25); b.markF = Math.max(b.markF, 0.25); } }
          if (Math.random() < 0.15) this.part(f.x, f.y - 30, (Math.random() - 0.5) * 30, -40, 0.8, 5, 0, '#ffe0e8', 9, 0, 0.5, true);
          break;
        case 'recon':
          for (const b of this.query(f.x, f.y, R, [])) { b.exposedT = Math.max(b.exposedT, 0.3); b.revealed = true; if (t2) { b.markT = Math.max(b.markT, 0.3); b.markF = Math.max(b.markF, t3 ? 0.45 : 0.25); } if (t3) { b.shield = 0; b.shieldT = 0; } }
          if (Math.random() < 0.3) { const a = Math.random() * 6.28; this.part(f.x + Math.cos(a) * R, f.y + Math.sin(a) * R, -Math.sin(a) * 60, Math.cos(a) * 60, 0.5, 3, 0, '#9ad8ff', 4, 0, 0, true); }
          break;
        case 'hound': {
          if (f.cd > 0) break;
          const tg = this.query(f.x, f.y, R, []).filter((b) => t3 || (!b.def.blimp && !this.isCeramic(b)))[0];
          if (!tg) { f.cd = 0.1; break; }
          f.cd = 0.55 / (t1 ? 1.4 : 1); const before = this.pops;
          this.damage(tg, t3 ? B * 1.6 : 6, 'sharp', null); this.part(tg.x, tg.y, 0, -30, 0.3, 8, 0, '#fff', 14, 0, 0, true);
          const n = this.pops - before; if (n > 0) { const amt = n * (t3 ? 12 : t2 ? 6 : 3); this.cash += amt; this.text(f.x, f.y - 30, '+$' + amt, '#ffe066', 14); }
          break;
        }
        case 'golem': {
          if (f.cd > 0) break; f.cd = 2.3 / (t3 ? 2 : 1);
          const tg = this.query(f.x, f.y, R, []); if (!tg.length) { f.cd = 0.3; break; }
          for (const b of tg) { this.damage(b, B * 1.8 * (t2 ? 1.6 : 1), 'explosive', null); if (!b.dead && !b.def.blimp) b.stunT = Math.max(b.stunT, t3 ? 1.2 : 0.4); }
          this.ring(f.x, f.y + 10, 10, R, 0.45, '#cfcfe0', 6, false); this.ring(f.x, f.y + 10, 6, R * 0.7, 0.35, '#ffffff', 3, true); this.shake = Math.max(this.shake, 6); audio.play('boom');
          for (let i = 0; i < 10; i++) this.part(f.x, f.y + 14, (Math.random() - 0.5) * 220, -80 - Math.random() * 120, 0.7, 5, 1, '#8a8a98', 11, 500, 0.5, false, Math.random() * 6, 6);
          break;
        }
        case 'barricade': {
          let load = 0;
          for (const b of this.query(f.x, f.y, 26, [])) {
            b.stunT = Math.max(b.stunT, 0.12); load += b.def.blimp ? 70 : 4 + Math.min(30, b.def.rbe * 0.25);
            if (t2 && f.cd <= 0) { this.damage(b, B * 0.45, 'sharp', null); }
          }
          if (f.cd <= 0) f.cd = 0.3;
          f.hp -= load * dt;
          if (load > 0 && Math.random() < 0.3) this.part(f.x + (Math.random() - 0.5) * 30, f.y, (Math.random() - 0.5) * 100, -60, 0.5, 4, 1, '#c8923a', 11, 400, 0.5, false, 0, 5);
          if (f.hp <= 0) { dead.push(f); this.explosion(f.x, f.y, 24, 'gold', true); }
          break;
        }
        case 'rift': {
          const lim = t2 ? 2 : 1;
          for (const b of this.query(f.x, f.y, 30, [])) {
            if ((f.used[b.uid] ?? 0) >= lim || b.def.noSlow && b.def.blimp) continue;
            f.used[b.uid] = (f.used[b.uid] ?? 0) + 1;
            this.ring(b.x, b.y, 4, 34, 0.35, '#9a5aff', 4, true);
            b.dist = Math.max(0, b.dist - 300 * (t1 ? 1.4 : 1) * (b.def.blimp ? 0.5 : 1));
            if (t3) b.stunT = Math.max(b.stunT, 1.5);
            this.part(b.x, b.y, 0, 0, 0.4, 20, 2, '#7affea', 4, 0, 0, true);
          }
          break;
        }
        case 'tarpit':
          for (const b of this.query(f.x, f.y, R, [])) { if (b.def.noSlow) continue; b.slowT = Math.max(b.slowT, 0.2); b.slowF = Math.min(b.slowF, t1 && t2 ? 0.2 : t2 ? 0.2 : 0.5); if (t3 && f.cd <= 0) this.damage(b, B * 0.3, 'normal', null); }
          if (f.cd <= 0) f.cd = 0.4;
          if (Math.random() < 0.08) this.part(f.x + (Math.random() - 0.5) * R, f.y + (Math.random() - 0.5) * R * 0.6, 0, -20, 0.8, 5, 2, '#6a6a8a', 4, 0, 0, false);
          break;
        case 'spikes': {
          for (const b of this.query(f.x, f.y, 28, [])) {
            if (f.charges <= 0) break;
            if (this.time - (f.used[b.uid] ?? -9) < 1.5) continue;
            f.used[b.uid] = this.time; f.charges--;
            this.damage(b, B * 0.9 * (t2 ? 1.5 : 1), 'sharp', null); this.part(b.x, b.y, 0, -50, 0.3, 6, 0, '#e8ecf4', 14, 0, 0, true); audio.play('clink');
          }
          if (f.charges <= 0) { dead.push(f); this.ring(f.x, f.y, 6, 34, 0.3, '#999', 3, false); }
          break;
        }
        case 'fence': {
          if (f.cd > 0) break;
          const tg = this.query(f.x, f.y, R, []).sort((a, b) => b.dist - a.dist).slice(0, t1 ? 6 : 4);
          if (!tg.length) { f.cd = 0.1; break; }
          f.cd = t3 ? 0.8 : 1.2;
          for (const b of tg) { this.lightning(f.x, f.y - 12, b.x, b.y, '#fff7a0', 3, 0.15); this.damage(b, B * 1.0 * (t2 ? 1.5 : 1), 'energy', null); if (!b.dead && !b.def.blimp) b.stunT = Math.max(b.stunT, t3 ? 1.2 : 0.6); }
          audio.play('zap');
          break;
        }
      }
    }
    if (dead.length) this.ops = this.ops.filter((f) => !dead.includes(f));
  }

  private updateStrikes(dt: number) {
    for (const st of this.strikes) {
      st.t += dt;
      if (st.t >= st.delay && st.t - dt < st.delay) {
        const s = st.tw.e;
        const meteor = st.big > 1;
        const ss = meteor ? { ...s, dmg: Math.max(s.dmg, 60) * st.big * 2, splash: Math.max(s.splash, 80) * (st.big > 2 ? 1.6 : 1.1), pierce: 200, dmgType: 'normal' as DmgType } : s;
        this.beams.push({ x1: st.x, y1: -40, x2: st.x, y2: st.y, life: 0.35, max: 0.35, color: meteor ? '#ff8a2a' : '#fff07a', w: meteor ? 28 : 18, kind: 'orbital' });
        this.splashAt(st.x, st.y, ss, st.tw, meteor ? 'fire' : 'gold');
        this.shake = Math.max(this.shake, meteor ? 12 : 5);
      }
    }
    this.strikes = this.strikes.filter((s) => s.t < s.delay + 0.05);
  }

  // ───────────── Effects update ─────────────
  /** Campaign maps use their style's authored curriculum; everything else keeps the generic generator. */
  baseSchedule(): RoundPlan[] {
    return withPace(this.pace, () => this.mods.styled && this.map.idx < 50 ? genStyledSchedule(this.total, this.map.idx, this.map.entries.length, this.waveSet) : genSchedule(this.total, this.dIdx, this.map.entries.length, this.waveSet));
  }
  /** Rebuild the rounds that have not started yet after the mods change (Roguelite escalation). */
  refreshSchedule() {
    const base = this.baseSchedule();
    const full = applyScheduleMods(base, this.mods, this.dIdx, this.map.entries.length);
    this.schedule = [...this.schedule.slice(0, this.round), ...full.slice(this.round)];
    this.emit();
  }

  // ───────────── Mission objectives ─────────────
  obj: Objective | null = null;
  private initObjective() {
    const kind = this.mods.objective; if (!kind || kind === 'heist') return;
    const o: Objective = { kind, t: kind === 'clock' ? 40 : 0, hp: 0, max: 0, beacons: [], cart: null, done: 0, lost: 0, maxLost: 3, emitT: 0 };
    if (kind === 'defend') {
      this.map.paths.forEach((P, i) => {
        if (P.parent !== undefined) return;
        let minFork = Infinity; for (const bi of P.branches ?? []) minFork = Math.min(minFork, this.map.paths[bi].forkAt ?? Infinity);
        const d = Math.max(110, Math.min(P.len * 0.6, minFork - 30));
        const tmp = new Float32Array(3); pathPos(P.pts, d, tmp);
        o.beacons.push({ x: tmp[0], y: tmp[1], lane: i, d, flash: 0 });
      });
      o.max = o.hp = Math.max(40, Math.round(this.lives * 0.5));
    }
    this.obj = o;
  }
  private beaconCheck(b: Balloon, prev: number) {
    const o = this.obj!;
    if (b.def.ghostFx || b.def.fake || b.def.goldLeak || b.dead) return;
    for (const bc of o.beacons) {
      if (bc.lane !== b.lane || prev >= bc.d || b.dist < bc.d) continue;
      const dmg = Math.max(1, Math.ceil((b.hp + b.def.children.reduce((s, c) => s + BALLOONS[c].rbe, 0)) * 0.5));
      o.hp = Math.max(0, o.hp - dmg); bc.flash = 1;
      this.text(bc.x + (Math.random() - 0.5) * 20, bc.y - 34, '-' + dmg, '#ff7a7a', 15);
      this.part(bc.x, bc.y, (Math.random() - 0.5) * 120, -60 - Math.random() * 60, 0.5, 5, 1, '#8ae8ff', 4, 160, 0, true);
      this.shake = Math.max(this.shake, Math.min(6, 1.5 + dmg / 40));
      audio.play('leak', 0.35);
      this.emit();
      if (o.hp <= 0 && !this.over) { this.over = 'lose'; this.explosion(bc.x, bc.y, 90, 'arcane'); audio.play('lose'); this.say('The beacon has fallen.', 4); }
    }
  }
  private objectiveRound() {
    const o = this.obj; if (!o) return;
    if (o.kind === 'clock' && o.t > 0) { const bonus = Math.round(o.t * 3); if (bonus > 0 && this.round > 1) { this.cash += bonus; this.text(W / 2, 150, 'Early start +$' + bonus, '#7aff9a', 18); } }
    if (o.kind === 'clock') o.t = 0;
    if (this.round === 1) this.say(o.kind === 'clock' ? 'Beat the clock: the next round starts on its own when the timer ends. Start early for bonus cash.' : o.kind === 'defend' ? 'Defend the beacon: every balloon that passes it damages it. Stop them before they reach it.' : 'Escort: a supply cart crosses every other round. Keep balloons off it. Lose three carts and the mission fails.', 6);
    if (o.kind === 'escort' && this.round % 2 === 0 && !o.cart) {
      const P = this.map.paths[0]; const tmp = new Float32Array(3); pathPos(P.pts, 0, tmp);
      const hp = 140 + this.round * 12;
      o.cart = { x: tmp[0], y: tmp[1], ang: tmp[2], dist: 0, hp, maxHp: hp, hit: 0, born: this.time };
      this.bannerSub = 'SUPPLY CART ON THE ROAD'; this.emit();
    }
  }
  private objectiveRoundEnd() {
    const o = this.obj; if (!o) return;
    if (o.kind === 'clock') { o.t = 22; return; }
    if (o.kind !== 'defend') return;
    const heal = Math.min(o.max - o.hp, Math.round(o.max * 0.12));
    if (heal > 0) { o.hp += heal; for (const bc of o.beacons) this.text(bc.x, bc.y - 30, '+' + heal, '#7aff9a', 15); }
  }
  private objectiveStep(dt: number) {
    const o = this.obj!;
    for (const bc of o.beacons) if (bc.flash > 0) bc.flash = Math.max(0, bc.flash - dt * 3);
    if (o.kind === 'clock') {
      if (!this.roundActive && !this.perkChoices && this.round < this.total && this.introT <= 0) {
        o.t -= dt; o.emitT -= dt; if (o.emitT <= 0) { o.emitT = 0.25; this.emit(); }
        if (o.t <= 0) { o.t = 0; this.startRound(); }
      }
      return;
    }
    const c = o.cart; if (!c) return;
    const P = this.map.paths[0];
    c.dist += (P.len / 30) * dt; if (c.hit > 0) c.hit -= dt;
    const tmp = this.tmp; pathPos(P.pts, Math.min(c.dist, P.len), tmp); c.x = tmp[0]; c.y = tmp[1]; c.ang = tmp[2];
    let dps = 0;
    for (const b of this.query(c.x, c.y, 40, this.qbuf)) {
      if (b.dead || b.def.ghostFx || b.def.fake || b.under || b.dig) continue;
      dps += Math.min(45, 4 + b.def.rbe * 0.3);
    }
    if (dps > 0) {
      c.hp -= dps * dt; c.hit = 0.15;
      if (Math.random() < dt * 14) this.part(c.x, c.y - 6, (Math.random() - 0.5) * 80, -50 - Math.random() * 50, 0.45, 4, 1, '#ffb050', 4, 140, 0, true);
    }
    o.emitT -= dt; if (o.emitT <= 0) { o.emitT = 0.25; this.emit(); }
    if (c.hp <= 0) {
      this.explosion(c.x, c.y, 60, 'fire'); o.cart = null; o.lost++;
      this.text(c.x, c.y - 24, 'Cart lost!', '#ff5a5a', 20);
      this.say(`Cart destroyed (${o.lost}/${o.maxLost}).`, 3);
      if (o.lost >= o.maxLost && !this.over) { this.over = 'lose'; audio.play('lose'); this.say('Three carts lost. The mission has failed.', 5); }
      this.emit();
    } else if (c.dist >= P.len) {
      const pay = Math.round((90 + this.round * 10) * (this.mods.cashMul ?? 1)); this.cash += pay; o.cart = null; o.done++;
      this.text(c.x, c.y - 24, 'Delivered! +$' + pay, '#7aff9a', 20); this.ring(c.x, c.y, 10, 70, 0.6, '#7aff9a', 3, true);
      audio.play('coin'); this.emit();
    }
  }

  /** Purely visual effects keep animating while the game is held (build drawer open, paused): nothing here touches gameplay. */
  updateCosmetic(dt: number) {
    dt = Math.min(dt, 1 / 20);
    if (dt <= 0) return;
    for (const p of this.particles) {
      p.life -= dt; p.vy += p.grav * dt;
      if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const t of this.texts) { t.life -= dt; t.y -= 30 * dt; }
    this.texts = this.texts.filter((t) => t.life > 0);
    this.shake = Math.max(0, this.shake - dt * 30);
  }

  updateFx(dt: number) {
    if (dt <= 0) return;
    if (this.autoT > 0) { if (this.roundActive || this.over || this.goalOffer) this.autoT = 0; else if (!this.paused) { this.autoT -= dt; if (this.autoT <= 0) this.startRound(); } }
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    if (this.bossT > 0) this.bossT -= dt;
    for (let i = this.fxQueue.length - 1; i >= 0; i--) { const q = this.fxQueue[i]; q.t -= dt; if (q.t <= 0) { this.fxQueue.splice(i, 1); q.fn(); } }
    for (const p of this.particles) {
      p.life -= dt;
      p.vy += p.grav * dt;
      if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const b of this.beams) b.life -= dt;
    this.beams = this.beams.filter((b) => b.life > 0);
    for (const b of this.bolts) b.life -= dt;
    this.bolts = this.bolts.filter((b) => b.life > 0);
    for (const t of this.texts) { t.life -= dt; t.y -= 30 * dt; }
    this.texts = this.texts.filter((t) => t.life > 0);
    for (const d of this.decals) d.life -= dt;
    this.decals = this.decals.filter((d) => d.life > 0);
    this.updateClouds(dt);
    this.updateChains(dt);
    for (const v of this.vortices) v.life -= dt;
    this.vortices = this.vortices.filter((v) => v.life > 0);
    this.shake = Math.max(0, this.shake - dt * 30);
  }

  theme() { return THEMES[this.map.theme]; }
}

function turn(cur: number, want: number, maxStep: number) {
  let d = want - cur;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  if (Math.abs(d) <= maxStep) return want;
  return cur + Math.sign(d) * maxStep;
}
(window as any).__towerIds = Object.keys(TOWERS);
