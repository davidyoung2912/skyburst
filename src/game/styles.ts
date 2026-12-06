/**
 * Map-style profiles: each of the 10 themes (5 maps each) is about a different slice of the balloon roster.
 * The styled wave generator (styledWaves.ts) reads these instead of the one global unlock list.
 * See docs/style-identity-plan.md §4.
 */
export interface StyleProfile {
  id: number;
  name: string;
  tagline: string;
  /** types this style is about, in the order they are introduced */
  signature: string[];
  /** types borrowed from earlier styles on later maps of the style (map 2 gets the first, map 4 the second) */
  cameo: string[];
  /** 0..1 rates for the camo / regrow / fortified properties once they are in play */
  props: { camo: number; regen: number; fortified: number };
  /** replaces the every-10th-round rotation; null = none */
  miniBoss: string | null;
  /** blimp ids offered by tier: first is the usual blimp, later ones join late in the run */
  blimps: string[];
  /** final-round group(s): [type, count] */
  finale: [string, number][];
  /** threat id -> tower ids that answer it (curated; used by drafts and the briefing) */
  answers: Record<string, string[]>;
  /** the four style slots of the starting roster */
  slots: string[];
}

export const STYLES: StyleProfile[] = [
  { id: 0, name: 'Verdant Meadows', tagline: 'The classics: one immunity at a time', signature: ['black', 'white', 'lead', 'zebra'], cameo: [], props: { camo: 0.3, regen: 0.3, fortified: 0.3 }, miniBoss: null,
    blimps: ['blimp'], finale: [['blimp', 2]], slots: ['frost', 'drum', 'coil', 'beacon'],
    answers: { black: ['needle', 'glue', 'coil'], white: ['cannon', 'needle', 'drum'], lead: ['cannon', 'mortar', 'coil'], zebra: ['needle', 'coil', 'longshot'] } },
  { id: 1, name: 'Ember Woods', tagline: 'Fast, fused and swarming', signature: ['speedster', 'glass', 'splitter', 'jelly', 'fuse', 'ember'], cameo: ['black'], props: { camo: 0.2, regen: 0.2, fortified: 0.25 }, miniBoss: 'queen',
    blimps: ['blimp'], finale: [['queen', 1], ['blimp', 1]], slots: ['frost', 'drum', 'scatter', 'gatling'],
    answers: { speedster: ['frost', 'glue', 'gatling'], glass: ['tack', 'scatter', 'drum'], splitter: ['tack', 'drum', 'cannon'], jelly: ['tack', 'gatling', 'cannon'], fuse: ['gatling', 'scatter', 'needle'], ember: ['tack', 'frost', 'needle'] } },
  { id: 2, name: 'Sunscorch Dunes', tagline: 'Stealth: see it before you fight it', signature: ['ghost', 'wraith', 'burrower', 'slipstream'], cameo: ['speedster', 'glass'], props: { camo: 0.7, regen: 0.2, fortified: 0.25 }, miniBoss: 'storm',
    blimps: ['blimp'], finale: [['storm', 1], ['blimp', 1]], slots: ['watch', 'lens', 'saw', 'teslanet'],
    answers: { ghost: ['watch', 'lens', 'spikes', 'saw'], wraith: ['lens', 'watch', 'teslanet'], burrower: ['quake', 'mortar', 'cannon'], slipstream: ['cloudnet', 'glue', 'frost'] } },
  { id: 3, name: 'Frostpeak Tundra', tagline: 'Cold-blooded: slows and freezes fail', signature: ['white', 'glacier', 'zebra', 'shield'], cameo: ['ghost', 'jelly'], props: { camo: 0.25, regen: 0.2, fortified: 0.4 }, miniBoss: 'blimp',
    blimps: ['blimp', 'titan'], finale: [['titan', 1]], slots: ['flame', 'ballista', 'vane', 'forge'],
    answers: { white: ['needle', 'cannon', 'flame'], glacier: ['flame', 'ballista', 'rocket'], zebra: ['needle', 'coil', 'longshot'], shield: ['ballista', 'plasma', 'rail'] } },
  { id: 4, name: 'Murkmire Swamp', tagline: 'Regrowth and rot: burst or be undone', signature: ['regen', 'parasite', 'mirage', 'spark'], cameo: ['fuse', 'wraith'], props: { camo: 0.3, regen: 0.7, fortified: 0.3 }, miniBoss: 'queen',
    blimps: ['blimp'], finale: [['blimp', 2], ['healer', 6]], slots: ['mist', 'lens', 'rocket', 'flame'],
    answers: { regen: ['rocket', 'ballista', 'flame', 'gatling'], parasite: ['mist', 'tack', 'needle'], mirage: ['lens', 'longshot', 'watch'], spark: ['mortar', 'cannon', 'rocket'] } },
  { id: 5, name: 'Coral Coast', tagline: 'Pickpockets: time in range costs money', signature: ['thief', 'pilferer', 'magnet', 'magpair', 'decoy'], cameo: ['ghost', 'regen'], props: { camo: 0.35, regen: 0.25, fortified: 0.35 }, miniBoss: 'hoarder',
    blimps: ['blimp', 'titan'], finale: [['hoarder', 2]], slots: ['vault', 'paint', 'gatling', 'ballista'],
    answers: { thief: ['longshot', 'gatling', 'paint', 'vault'], pilferer: ['lens', 'watch', 'longshot'], magnet: ['mortar', 'cannon', 'tack'], magpair: ['tack', 'needle', 'longshot'], decoy: ['tack', 'cannon', 'mortar'] } },
  { id: 6, name: 'Crystal Caverns', tagline: 'Wards and mirrors: magic is useless', signature: ['purple', 'mirror', 'mimic', 'crystal', 'echo'], cameo: ['white', 'speedster'], props: { camo: 0.3, regen: 0.25, fortified: 0.4 }, miniBoss: 'warden',
    blimps: ['blimp', 'titan'], finale: [['warden', 1], ['titan', 1]], slots: ['rocket', 'gatling', 'glaive', 'xbow'],
    answers: { purple: ['needle', 'cannon', 'rocket', 'gatling'], mirror: ['mortar', 'drum', 'spikes'], mimic: ['needle', 'cannon', 'flame', 'rocket'], crystal: ['gatling', 'needle', 'scatter'], echo: ['tack', 'drum', 'cannon'] } },
  { id: 7, name: 'Magma Rift', tagline: 'Armor and blast: heavy shells', signature: ['lead', 'armored', 'bulwark', 'powder'], cameo: ['glacier', 'thief'], props: { camo: 0.3, regen: 0.2, fortified: 0.65 }, miniBoss: 'titan',
    blimps: ['blimp', 'titan'], finale: [['titan', 2], ['blimp', 2]], slots: ['ballista', 'flame', 'prism', 'plasma'],
    answers: { lead: ['cannon', 'mortar', 'coil', 'prism'], armored: ['ballista', 'plasma', 'breaker', 'rail'], bulwark: ['plasma', 'prism', 'breaker', 'flame'], powder: ['gatling', 'needle', 'scatter'] } },
  { id: 8, name: 'Neon Metropolis', tagline: 'Saboteurs: diversify or get switched off', signature: ['bomber', 'sapper', 'domino', 'sk_ranged', 'sk_tech', 'sk_arcane', 'sk_siege'], cameo: ['ghost', 'thief'], props: { camo: 0.35, regen: 0.25, fortified: 0.45 }, miniBoss: 'phantom',
    blimps: ['blimp', 'titan'], finale: [['phantom', 2], ['titan', 1]], slots: ['pylon', 'dummy', 'relay', 'teslanet'],
    answers: { bomber: ['gatling', 'longshot', 'needle'], sapper: ['pylon', 'longshot', 'mortar'], domino: ['gatling', 'needle', 'scatter'], sk_ranged: ['dummy', 'pylon', 'relay'], sk_tech: ['dummy', 'pylon', 'relay'], sk_arcane: ['dummy', 'pylon', 'relay'], sk_siege: ['dummy', 'pylon', 'relay'] } },
  { id: 9, name: 'Astral Citadel', tagline: 'The armada: blimps, healers and a Behemoth', signature: ['healer', 'shield', 'phantom', 'sk_trap', 'sk_support'], cameo: ['wraith', 'sapper'], props: { camo: 0.35, regen: 0.3, fortified: 0.6 }, miniBoss: 'warden',
    blimps: ['blimp', 'titan', 'dreadnought'], finale: [['behemoth', 1]], slots: ['breaker', 'rocket', 'forge', 'prism'],
    answers: { healer: ['longshot', 'ballista', 'rocket', 'prism'], shield: ['ballista', 'plasma', 'rail'], phantom: ['prism', 'plasma', 'lens', 'rail'], sk_trap: ['dummy', 'pylon', 'relay'], sk_support: ['dummy', 'pylon', 'relay'] } },
];

export const styleOfMap = (idx: number): StyleProfile => STYLES[Math.min(9, Math.floor(idx / 5))];
/** 0 Beginner .. 3 Expert, matching mapscore.tierOf for the 50 campaign maps */
export const styleTier = (style: number) => (style < 2 ? 0 : style < 5 ? 1 : style < 8 ? 2 : 3);
