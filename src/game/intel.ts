// Strengths / weaknesses shown on the in-game info panel and in the Almanac.
import { BALLOON_LIST } from './balloons';
import { canUpgrade, computeStats, TOWER_LIST } from './towers';
import { BalloonDef, DmgType, Stats, TowerDef } from './types';

export interface Intel { strengths: string[]; weaknesses: string[] }

const DMG_NAME: Record<DmgType, string> = { sharp: 'sharp', explosive: 'explosive', freeze: 'freezing', magic: 'magic', energy: 'energy', normal: 'standard' };
const BALLOON_BLOCKS: Partial<Record<DmgType, string>> = { sharp: 'Lead and Phantoms', explosive: 'Black, Zebra and Phantom balloons', freeze: 'White and Zebra balloons', magic: 'Purple balloons', energy: 'Purple balloons' };

/** Hand-written notes for balloons whose behaviour is the whole point. [strengths, weaknesses] */
const BALLOON_NOTES: Record<string, [string[], string[]]> = {
  magnet: [['Clumps balloons together so one shot can\'t reach them all', 'Bends passing projectiles off course'], ['Only 2 HP', 'Degausser strips its pull', 'Splash and piercing shots love the clump']],
  decoy: [['Pops into a copy of the balloon ahead of it, undoing your progress'], ['Fragile: one hit', 'Pop it when the balloon ahead is weak']],
  mirror: [['Reflects the first hit and stuns the tower that fired it'], ['Burst it with a cheap tower first', 'Hex Mirror and Degausser neutralise the reflection']],
  bomber: [['Fast', 'Popping it shorts out nearby towers'], ['Only 1 HP', 'Kill it at long range, or put a Shield Pylon or Ward near your towers']],
  echo: [['Leaves a ghost that keeps drifting down the track'], ['Ghost pays nothing and pops in one hit', 'Echo itself is fragile']],
  jelly: [['Splits three times, flooding the track with small balloons'], ['Splash and pierce shred the swarm', 'Every stage is only 1 HP']],
  thief: [['Steals cash while it sits inside tower range'], ['Pop it to get the coins back', 'Cash Vault stops the stealing']],
  gilded: [['Very fast', 'Escaping costs you cash'], ['Only 3 HP', 'Pays out a fortune when popped']],
  magpair: [['Arrives tied to a partner and drags it forward when popped'], ['Pop them together for no yank at all', 'Tether Pylon severs the link']],
  mimic: [['Becomes immune to the tower type that last hit it'], ['Adaptation takes ~3s, so mix damage types', 'Prism Rotator blocks adapting']],
  slipstream: [['Speeds up balloons right behind it'], ['Only 3 HP', 'Slow it with glue or frost before the pack catches up']],
  ember: [['Fast', 'Sets off nearby Lead and Armored balloons when popped'], ['Fragile: one pop', 'Pop it next to a Lead cluster to clear the shells']],
  spark: [['Fast', 'Sets off nearby Ghost and Regen balloons when popped'], ['Fragile: one pop', 'Pop it inside a Ghost or Regen group']],
  glacier: [['Immune to freeze and slows', 'Splits into two Glass balloons'], ['Medium health', 'Fire, plasma and explosives work well']],
  bulwark: [['Sharp attacks bounce off', 'Plating shrugs off small hits', 'Leaves an Armored balloon'], ['Slow', 'Heavy hitters and percentage damage cut through']],
  wraith: [['Camo and regrows layers', 'Fast'], ['Needs camo detection', 'Burst damage beats the regrowth']],
  pilferer: [['Camo thief: steals coins in tower range', 'Fast'], ['Pop it to get the coins back', 'A Vault or a long-range tower catches it']],
  sapper: [['Pulses the nearest tower offline every few seconds', 'Tough: 14 HP'], ['Slow-ish', 'Shield Pylon and Ward block the pulse', 'Out-range it with long range towers']],
  burrower: [['Dives underground where only quakes reach it'], ['Briefly stunned when it resurfaces', 'Seismic Pulser can hit it while buried']],
  parasite: [['Latches onto another balloon and adds hit points'], ['Pop it before it latches', 'Only 3 HP']],
  mirage: [['Sheds fake balloons that soak up your shots'], ['Fakes cost no lives and pay nothing', 'Truesight Lens reveals them and towers ignore them']],
  sk_ranged: [['Flashes red and detonates beside Ranged towers, disabling them ~3s'], ['Very slow, so you get lots of shots at it', 'Popped early it does nothing', 'Shield Pylon and Ward block it']],
  sk_siege: [['Detonates beside Siege towers, disabling them ~3s'], ['Very slow: pop it early', 'Shield Pylon and Ward block it']],
  sk_arcane: [['Detonates beside Arcane towers, disabling them ~3s'], ['Very slow: pop it early', 'Shield Pylon and Ward block it']],
  sk_tech: [['Detonates beside Tech towers, disabling them ~3s'], ['Very slow: pop it early', 'Shield Pylon and Ward block it']],
  sk_trap: [['Detonates beside Trap towers, disabling them ~3s'], ['Very slow: pop it early', 'Shield Pylon and Ward block it']],
  sk_support: [['Detonates beside Support towers, switching their auras off ~3s'], ['Very slow: pop it early', 'Shield Pylon and Ward block it']],
  fuse: [['Very fast', 'Popping it chain-pops nearby Reds, Blues and Greens'], ['Only 1 HP', 'The chain works for you if you pop it in a crowd']],
  powder: [['Very fast', 'Popping it chain-pops nearby Blacks and Zebras'], ['Only 1 HP', 'Pop it inside a crowd and let it do your work']],
  crystal: [['Very fast', 'Popping it shatters nearby Glass and Ceramic'], ['Only 1 HP', 'Great to pop next to ceramics']],
  domino: [['Very fast', 'Sets off other chain balloons, so one pop can ripple'], ['Only 1 HP', 'Pop it early to avoid a runaway chain']],
  blimp: [['Big HP pool', 'Carries four Ceramics'], ['Slow', 'Blimp-bonus towers shred it']],
  titan: [['Huge HP pool', 'Carries four Skyships'], ['Very slow', 'Blimp-bonus towers and slows are great']],
  dreadnought: [['Massive HP pool', 'Carries four Titans'], ['Very slow: lots of time under fire']],
  phantom: [['Camo, fast, and immune to sharp and explosive'], ['Needs detection plus magic, energy or freezing damage']],
  behemoth: [['20,000 HP', 'Immune to slowing and freezing', 'Changes phases mid-fight'], ['Very slow', 'Pure damage output wins']],
  queen: [['Launches swarms of fast Swarmlings'], ['Wide-area towers clear the swarm', 'Slow-moving']],
  storm: [['Storm slows your towers and cloaks balloons nearby'], ['Ward cancels the slowdown', 'Slow-moving']],
  warden: [['Periodically disables your most expensive tower'], ['Decoy Dummy soaks the pulse', 'Ward and Shield Pylon block it']],
  hoarder: [['Drains your cash while in tower range'], ['Pays everything back when popped', 'Cash Vault stops the drain']],
};

export function balloonIntel(d: BalloonDef): Intel {
  const note = BALLOON_NOTES[d.id];
  const st: string[] = [], wk: string[] = [];
  if (note) { st.push(...note[0]); wk.push(...note[1]); }
  if (d.id === 'miragefake') return { strengths: ['Looks just like the real thing'], weaknesses: ['Pays nothing and costs no lives', 'Truesight Lens reveals it'] };
  if (!note) {
    if (d.hp >= 10) st.push(`Tough: ${d.hp} HP`);
    if (d.armor) st.push(`Armour blocks ${d.armor} damage from every hit`);
    if (d.shield) st.push(`Energy shield absorbs ${d.shield} damage and recharges`);
    if (d.heal) st.push('Heals nearby Ceramics and Blimps');
    if (d.regen) st.push('Regrows lost layers');
    if (d.speed >= 3) st.push('Very fast');
    if (d.children.length > 1) st.push(`Splits into ${d.children.length} balloons`);
    if (d.id === 'lead') st.push('Metal shell shrugs off sharp damage');
    if (!st.length) st.push(d.children.length ? 'Layers make it last a little longer' : 'Cheap and plentiful');
  }
  if (d.camo && !note?.[0].some((s) => /camo/i.test(s))) st.unshift('Camo: invisible to towers with no detection');
  for (const im of d.immune) if (!note) st.push(`Immune to ${DMG_NAME[im]} damage`);
  if (!note) {
    if (d.speed <= 1.3) wk.push('Slow, so it spends longer under fire');
    if (d.hp === 1 && !d.children.length) wk.push('Pops in a single hit');
    if (d.hp === 1 && d.children.length) wk.push('Outer layer pops in one hit');
    if (d.armor) wk.push('Weak hits do nothing: use high-damage towers');
    if (d.shield) wk.push('Burst it down or strip the shield with a Degausser');
    if (d.heal) wk.push('Kill it first; its pulse is slow');
    if (d.regen) wk.push('Fast sustained damage stops the regrowth');
    if (d.hp >= 10 && !d.armor && !d.shield) wk.push('Ceramic-bonus and big-hit towers crack it fast');
    if (d.immune.length) wk.push(`Vulnerable to ${(['sharp', 'explosive', 'freeze', 'magic', 'energy'] as DmgType[]).filter((x) => !d.immune.includes(x)).map((x) => DMG_NAME[x]).slice(0, 3).join(', ')} and more`);
    if (!d.camo) wk.push('Visible to every tower');
    if (d.camo) wk.push('Truesight Lens, Hawk Aerie or Signal Beacon reveals it');
    if (d.id === 'rainbow' || d.id === 'zebra') wk.push('Pops into weaker children');
  } else if (!d.camo && !wk.length) wk.push('Visible to every tower');
  return { strengths: st.slice(0, 4), weaknesses: wk.slice(0, 4) };
}

/* ───────── towers ───────── */

const NOTES: Record<string, [string[], string[]]> = {
  tether: [['Severs Magnetic Pair links'], ['Does no damage itself']],
  prismrot: [['Stops Mimic balloons adapting to nearby towers'], ['Does no damage itself']],
  cloudnet: [['Sprays a net-cloud that snares balloons'], ['Little damage: pair it with a hitter']],
  pylon: [['Absorbs one disabling pulse, then zaps back'], ['Takes time to recharge']],
  quake: [['Hits burrowed balloons and everything on the ground'], ['Short range, slow pulse']],
  mist: [['Cures parasites and cleanses sticky effects'], ['Low damage']],
  lens: [['Reveals Mirage fakes and makes towers ignore them'], ['Does no damage itself']],
  repel: [['Pushes balloons back down the track'], ['Low damage: buys time, not pops']],
  relay: [['Towers in range recharge abilities faster'], ['Does no damage itself', 'Only helps towers that have abilities']],
  lifeline: [['Pays out a round sooner when a Salvage Yard is on the map', 'Restores lives every few rounds', 'Leaks cost fewer lives'], ['Does no damage itself', 'Slow: pays off over many rounds']],
  decoy: [['Towers shoot balloons near it first', 'Pulls fire off decoys and onto danger'], ['Does no damage itself', 'Overrides your First/Last targeting nearby']],
  forecaster: [['Shows several rounds ahead so you can plan', 'Upgrades pay a scouting bonus'], ['Does no damage itself']],
  yard: [['Bigger sell refunds and a bonus on every sale', 'Cheaper upgrades nearby'], ['Does no damage itself', 'Only pays off if you rearrange your defence']],
  skycrane: [['Moves your towers anywhere on the map, mid-round', 'With a Relay at the landing spot, the moved tower gets fresh hands (haste)'], ['Does no damage itself', 'Long cooldown, one hand at a time']],
  paint: [['Painted balloons take bonus damage from every tower'], ['Does no damage itself']],
  scatter: [['Five pellets per blast: devastating on bunched balloons', 'Cheap for the damage it can do'], ['Very short range', 'Pellets spread out, so single targets far away are hard to hit']],
  keg: [['Huge burst when it goes off'], ['Used up after a few detonations']],
  breaker: [['Deals a % of max HP: perfect against blimps'], ['Wasted on small balloons']],
};

function pct(sorted: number[], v: number) { let n = 0; for (const s of sorted) if (s <= v) n++; return n / sorted.length; }
let dist: { range: number[]; rate: number[] } | null = null;
function distributions() {
  if (dist) return dist;
  const st = TOWER_LIST.map((t) => computeStats(t, [0, 0, 0])).filter((s) => s.dmg > 0 || s.splash > 0);
  dist = { range: st.map((s) => s.range).sort((a, b) => a - b), rate: st.map((s) => s.rate).sort((a, b) => a - b) };
  return dist;
}

export function towerIntel(def: TowerDef, tiers: number[] = [0, 0, 0]): Intel {
  const s: Stats = computeStats(def, tiers), D = distributions();
  const st: string[] = [], wk: string[] = [];
  const note = NOTES[def.id];
  if (note) { st.push(...note[0]); wk.push(...note[1]); }
  const dmgs = s.dmg > 0 || s.splash > 0 || s.burnDps > 0;
  if (dmgs) {
    const rp = pct(D.range, s.range), fp = pct(D.rate, s.rate);
    if (rp >= 0.75) st.push('Long range'); else if (rp <= 0.25) wk.push('Short range');
    if (fp >= 0.75) st.push('Fast firing'); else if (fp <= 0.25) wk.push('Slow firing');
    if (s.pierce >= 6) st.push('Each shot pops many balloons'); else if (s.pierce <= 1 && !s.splash) wk.push('One balloon per shot');
    if (s.splash > 0) st.push('Area damage hits clusters'); else if (!note) wk.push('No area damage');
    if (s.dmg >= 4) st.push('Hard hitter: good against armour and Ceramics');
    if (s.blimpMul > 1) st.push('Bonus damage to blimps');
    if (s.ceramicBonus > 0) st.push('Bonus damage to Ceramics');
    if (s.burnDps > 0) st.push('Sets balloons on fire');
    if (s.slow < 1) st.push('Slows balloons it hits');
    if (s.stun > 0) st.push('Stuns balloons it hits');
    if (s.chain > 0) st.push('Arcs between balloons');
    if (s.homing) st.push('Homing shots');
    if (s.dmgType !== 'normal' && BALLOON_BLOCKS[s.dmgType]) wk.push(`Useless against ${BALLOON_BLOCKS[s.dmgType]}`);
    if (!s.camo) wk.push('Cannot see camo balloons without help');
    else st.push('Sees camo balloons');
  } else if (!note) wk.push('Deals no damage itself');
  if (s.income > 0) st.push('Earns cash every round');
  if (s.bank > 0) st.push('Stores money and earns interest');
  if (s.crop > 0) st.push('Grows crates of cash you tap to collect');
  if (s.buffRate > 0 || s.buffDmg > 0 || s.buffPierce > 0 || s.buffRange > 0) st.push('Boosts nearby towers');
  if (s.grantCamo) st.push('Gives nearby towers camo sight');
  if (s.grantLead) st.push('Lets nearby towers pop Lead');
  if (s.discount > 0) st.push('Discounts nearby upgrades (tiers 1-3)');
  if (s.auraSlow < 1) st.push('Slows every balloon in its aura');
  if (s.ward > 0) st.push('Ward: nearby towers ignore disables');
  if (s.vault > 0) st.push('Stops cash theft');
  if (s.degauss > 0) st.push('Strips shields, mirrors and magnets');
  if (s.curse > 0) st.push('Curses balloons and passes Mirrors');
  if (s.bait > 0) st.push('Soaks Warden and Behemoth disables');
  if (s.oil > 0) st.push('Balloons in range burn harder');
  if (def.cat === 'support' && !wk.length) wk.push('Does no damage itself');
  if (def.cost >= 1500) wk.push('Expensive');
  if (!st.length) st.push('Reliable all-rounder');
  if (!wk.length) wk.push('Nothing glaring: watch your immunities');
  return { strengths: st.slice(0, 4), weaknesses: wk.slice(0, 4) };
}

export function balloonById(id: string) { return BALLOON_LIST.find((b) => b.id === id); }
export function towerById(id: string) { return TOWER_LIST.find((t) => t.id === id); }

/* ───────── counters & effectiveness ───────── */

/** Hand-picked answers for balloons whose behaviour needs a specific tool. */
const COUNTER_SPECIAL: Record<string, string[]> = {
  magnet: ['degausser', 'cannon', 'drum'], decoy: ['tack', 'gatling'], mirror: ['hexmirror', 'degausser'], bomber: ['longshot', 'pylon'],
  echo: ['tack', 'spire'], jelly: ['cannon', 'drum', 'tack'], thief: ['vault', 'longshot'], gilded: ['longshot', 'rail'], magpair: ['tether'],
  mimic: ['prismrot', 'prism'], slipstream: ['glue', 'frost'], sapper: ['pylon', 'rod', 'longshot'], burrower: ['quake'], parasite: ['mist'],
  mirage: ['lens', 'beacon'], sk_ranged: ['pylon', 'longshot'], sk_siege: ['pylon', 'longshot'], sk_arcane: ['pylon', 'longshot'], sk_tech: ['pylon', 'longshot'],
  sk_trap: ['pylon', 'longshot'], sk_support: ['pylon', 'longshot'], fuse: ['tack', 'cannon'], powder: ['tack', 'cannon'], crystal: ['tack', 'cannon'], domino: ['tack', 'cannon'],
  ember: ['tack', 'cannon'], spark: ['tack', 'cannon'], glacier: ['flame', 'plasma', 'cannon'], bulwark: ['cannon', 'rocket', 'breaker'], wraith: ['beacon', 'spire', 'longshot'], pilferer: ['vault', 'beacon', 'longshot'],
  hoarder: ['vault', 'longshot'], warden: ['dummy', 'rod'], storm: ['rod', 'degausser'], queen: ['drum', 'tack', 'cannon'], behemoth: ['breaker', 'rail', 'uplink'],
  blimp: ['breaker', 'rail', 'uplink'], titan: ['breaker', 'rail', 'uplink'], dreadnought: ['breaker', 'rail', 'uplink'], phantom: ['spire', 'prism', 'frost'],
};

/** How well one set of tower stats deals with one balloon (0 = cannot touch it). */
export function vsBalloon(s: Stats, b: BalloonDef): number {
  const hits = Math.max(1, s.count) / Math.max(0.05, s.rate);
  const area = s.dmg > 0 || s.splash > 0 || s.burnDps > 0 || s.pct > 0;
  if (!area) return 0;
  if (b.immune.includes(s.dmgType)) return 0;
  if (b.camo && !s.camo) return 0;
  let p = Math.max(s.dmg, s.splash > 0 || s.burnDps > 0 ? 0.6 : 0) * hits;
  p += s.burnDps > 0 ? s.burnDps * Math.min(s.burnDur, 3) * 0.3 / Math.max(0.3, s.rate) : 0;
  p *= 1 + 0.12 * Math.min(s.pierce >= 900 ? 10 : s.pierce, 8);
  p *= 1 + s.splash / 90;
  p *= 1 + s.chain * 0.1;
  if (b.armor) p *= s.dmg > b.armor ? (s.dmg - b.armor) / s.dmg : 0.12;
  if (b.blimp) p *= Math.max(1, s.blimpMul) * (s.pct > 0 ? 3 : 1);
  if (b.hp >= 10 && !b.blimp) p *= 1 + s.ceramicBonus * 0.2;
  if (s.slow < 1) p *= 1.15; if (s.stun > 0) p *= 1.1;
  return p;
}

export interface OnScreen { def: BalloonDef; n: number }

/** Weighted effectiveness of tower stats against everything on screen (weights = balloon count x sqrt of power). */
export function vsMix(s: Stats, mix: OnScreen[]): number {
  let tot = 0;
  for (const m of mix) tot += vsBalloon(s, m.def) * m.n * Math.sqrt(Math.max(1, m.def.rbe));
  return tot;
}

/** Up to `n` tower definitions that best counter one balloon type. */
export function counterTowers(b: BalloonDef, n = 3): TowerDef[] {
  const out: TowerDef[] = [];
  for (const id of COUNTER_SPECIAL[b.id] ?? []) { const t = TOWER_LIST.find((x) => x.id === id); if (t && !out.includes(t)) out.push(t); }
  const scored = TOWER_LIST.map((t) => ({ t, v: vsBalloon(computeStats(t, [0, 0, 0]), b) / Math.pow(t.cost, 0.35) })).filter((x) => x.v > 0).sort((a, b2) => b2.v - a.v);
  for (const x of scored) { if (out.length >= n) break; if (!out.includes(x.t)) out.push(x.t); }
  return out.slice(0, n);
}

/** Tower ids that are effective against what is on screen: the top scorers plus any specific answers. */
export function effectiveTowerIds(mix: OnScreen[]): Set<string> {
  const res = new Set<string>();
  if (!mix.length) return res;
  for (const m of mix) for (const id of COUNTER_SPECIAL[m.def.id] ?? []) res.add(id);
  const sc = TOWER_LIST.map((t) => ({ t, v: vsMix(computeStats(t, [0, 0, 0]), mix) / Math.pow(t.cost, 0.35) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const top = sc[0]?.v ?? 0;
  for (const x of sc.slice(0, 8)) if (x.v >= top * 0.4) res.add(x.t.id);
  return res;
}

/** Paths whose next upgrade helps most against what is on screen (at most two, and only if it is a real gain). */
export function effectiveUpgradePaths(def: TowerDef, tiers: number[], mix: OnScreen[]): Set<number> {
  const res = new Set<number>();
  if (!mix.length) return res;
  const cur = vsMix(computeStats(def, tiers), mix);
  const gains: { p: number; g: number }[] = [];
  for (let p = 0; p < 3; p++) {
    if (!def.paths[p].ups[tiers[p]] || !canUpgrade(tiers, p).ok) continue;
    const nt = tiers.slice(); nt[p]++;
    const v = vsMix(computeStats(def, nt), mix);
    gains.push({ p, g: cur > 0 ? v / cur - 1 : v > 0 ? 9 : 0 });
  }
  gains.sort((a, b) => b.g - a.g);
  for (const x of gains.slice(0, 2)) if (x.g >= 0.18) res.add(x.p);
  return res;
}
