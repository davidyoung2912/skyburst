import { Category, PathDef, Stats, TowerDef, UpgradeDef } from './types';

export const DEFAULT_STATS: Stats = {
  attack: 'proj', range: 150, rate: 1, dmg: 1, pierce: 1, projSpeed: 700, count: 1, spread: 0.15,
  dmgType: 'sharp', camo: false, splash: 0, blimpMul: 1, ceramicBonus: 0, burnDps: 0, burnDur: 0,
  slow: 1, slowDur: 0, stun: 0, chain: 0, homing: false, knock: 0, split: 0, bounce: 0, crit: 0,
  critMul: 1, life: 1.2, orbit: 0, drones: 0, strip: false, pullBlimp: false, extraRadial: 0,
  income: 0, buffRate: 0, buffDmg: 0, buffPierce: 0, buffRange: 0, buffBlimp: 0, grantCamo: false,
  grantLead: false, discount: 0, auraSlow: 1, auraBlimp: false, spin: 2.5, ability: '', size: 22, ward: 0, vault: 0, degauss: 0, curse: 0, echoHit: 0, bait: 0, oil: 0, prism: 0, pylon: 0, pylonZap: 0, mark: 0, pct: 0, charges: 0, lens: 0, tether: 0, salvage: 0, relocN: 1, relocCd: 1, relocBoost: 0, haste: 0, hasteIn: 0, relayBoost: 0, heal: 0, healEvery: 5, leakCut: 0, taunt: 0, foresight: 0, refund: 0, scrapPay: 0, bank: 0, interest: 0, bankCap: 0, crop: 0, cropN: 0, cropLife: 0, pick: 0, pickPay: 0,
};

type N = Partial<Record<keyof Stats, number>>;
const u = (name: string, desc: string, add?: N, mul?: N, set?: Partial<Stats>): UpgradeDef => ({ name, desc, add, mul, set, cost: 0 });
const p = (name: string, ...ups: UpgradeDef[]): PathDef => ({ name, ups });

export const CATEGORIES: { id: Category; name: string; color: string; blurb: string }[] = [
  { id: 'ranged', name: 'Ranged', color: '#ffb02e', blurb: 'Precise sharp projectiles' },
  { id: 'siege', name: 'Siege', color: '#ff5a36', blurb: 'Explosives and area blasts' },
  { id: 'arcane', name: 'Arcane', color: '#b46bff', blurb: 'Magic, frost, fire and storms' },
  { id: 'tech', name: 'Tech', color: '#2ee6ff', blurb: 'Lasers, plasma and satellites' },
  { id: 'area', name: 'Traps', color: '#7bea4a', blurb: 'Track control and radial damage' },
  { id: 'support', name: 'Support', color: '#ffe66b', blurb: 'Buffs, income and detection' },
];

const T: TowerDef[] = [
  // ───────────── RANGED ─────────────
  { id: 'needle', name: 'Needle Turret', cat: 'ranged', cost: 200, desc: 'Cheap, reliable needle shooter.', proj: 'needle',
    look: { head: 'needle', body: '#c8913f', accent: '#ffe08a', glow: '#ffd36b' },
    base: { range: 150, rate: 0.75, dmg: 1, pierce: 3, projSpeed: 720 },
    paths: [
      p('Sharpness', u('Razor Needles', '+1 pierce.', { pierce: 1 }), u('Tungsten Tips', '+1 damage, +1 pierce.', { dmg: 1, pierce: 1 }),
        u('Spike Volley', 'Fires 3 needles in a spread.', { pierce: 2 }, undefined, { count: 3, spread: 0.22 }),
        u('Needle Storm', 'Becomes a spinning storm firing 16 needles in all directions.', { dmg: 2, pierce: 4 }, { rate: 0.55 }, { attack: 'radial', count: 16 })),
      p('Tempo', u('Quick Load', '20% faster attacks.', undefined, { rate: 0.8 }), u('Twin Feed', '25% faster attacks.', undefined, { rate: 0.75 }),
        u('Auto-Loader', 'Much faster, +1 damage.', { dmg: 1 }, { rate: 0.6 }),
        u('Hyper Cycle', 'Ability: Barrage – fires 4× faster for 6 seconds.', { dmg: 1 }, { rate: 0.55 }, { ability: 'barrage' })),
      p('Optics', u('Long Barrel', '+40 range.', { range: 40 }), u('Tracer Sight', 'Detects camo. +20 range.', { range: 20 }, undefined, { camo: true }),
        u('Seeker Needles', 'Needles home in on targets. +3 pierce.', { pierce: 3 }, undefined, { homing: true }),
        u('Phase Needles', 'Needles phase through anything – pop Lead, triple damage to blimps.', { dmg: 3 }, undefined, { dmgType: 'normal', blimpMul: 3 })),
    ] },
  { id: 'ballista', name: 'Ballista', cat: 'ranged', cost: 360, desc: 'Harpoons a balloon and reels it back up the track.', proj: 'bolt',
    look: { head: 'ballista', body: '#8a5a2b', accent: '#d9d0c0', glow: '#fff0c8' },
    base: { attack: 'harpoon', range: 210, rate: 1.5, dmg: 4, pierce: 4, knock: 110, projSpeed: 900, life: 1.2, size: 24 },
    paths: [
      p('Heavy Bolts', u('Iron Bolts', '+2 damage.', { dmg: 2 }), u('Ceramic Breaker', '+5 damage to Ceramic-class.', { ceramicBonus: 5 }),
        u('Siege Bolts', '+6 damage, +6 pierce.', { dmg: 6, pierce: 6 }),
        u('Leviathan Bolt', 'Colossal bolts: +25 damage, knockback, triple blimp damage.', { dmg: 25, knock: 30 }, undefined, { blimpMul: 3, dmgType: 'normal' })),
      p('Multishot', u('Double Rack', 'Fires 2 bolts.', undefined, undefined, { count: 2, spread: 0.12 }), u('Triple Rack', 'Fires 3 bolts.', undefined, undefined, { count: 3, spread: 0.14 }),
        u('Fan of Bolts', 'Fires 5 bolts, 20% faster.', undefined, { rate: 0.8 }, { count: 5, spread: 0.3 }),
        u('Bolt Tempest', 'Fires 8 bolts in a wide fan, much faster.', { pierce: 4 }, { rate: 0.6 }, { count: 8, spread: 0.45 })),
      p('Payload Tips', u('Shrapnel', 'Bolts burst into 3 shards on expiry.', undefined, undefined, { split: 3 }),
        u('Blast Bolts', 'Bolts explode on impact.', undefined, undefined, { splash: 40 }),
        u('Incendiary', 'Sets balloons ablaze.', { burnDps: 3, burnDur: 3 }),
        u('Thunderbolt', 'Each impact unleashes chain lightning (5 jumps).', { dmg: 4 }, undefined, { chain: 5 })),
    ] },
  { id: 'gatling', name: 'Gatling Turret', cat: 'ranged', cost: 560, desc: 'Hoses bullets in a sweeping arc across the track.', proj: 'bullet',
    look: { head: 'gatling', body: '#4a5566', accent: '#ffcf4a', glow: '#ffde8a' },
    base: { attack: 'sweep', range: 165, rate: 0.09, dmg: 1, pierce: 2, spread: 0.08, projSpeed: 1100, life: 0.5 },
    paths: [
      p('Caliber', u('.50 Rounds', '+1 damage.', { dmg: 1 }), u('AP Rounds', 'Pops Lead. +1 pierce.', { pierce: 1 }, undefined, { dmgType: 'normal' }),
        u('Explosive Rounds', 'Bullets explode on hit.', undefined, undefined, { splash: 26 }),
        u('Depleted Core', '+4 damage, double blimp damage.', { dmg: 4 }, undefined, { blimpMul: 2 })),
      p('Spin Rate', u('Spin-Up', '20% faster.', undefined, { rate: 0.8 }), u('Twin Barrels', 'Fires 2 bullets at once.', undefined, undefined, { count: 2, spread: 0.2 }),
        u('Overdrive Motor', '40% faster.', undefined, { rate: 0.6 }),
        u('Bullet Hell', 'Fires 3 per shot. Ability: Barrage.', undefined, undefined, { count: 3, ability: 'barrage' })),
      p('Targeting', u('Wide Sweep', '+30 range.', { range: 30 }), u('Radar Lock', 'Detects camo.', undefined, undefined, { camo: true }),
        u('Incendiary Belt', 'Bullets ignite balloons.', { burnDps: 2, burnDur: 2 }),
        u('Hellfire Arc', 'Homing bullets with huge range.', { range: 70, dmg: 2 }, undefined, { homing: true })),
    ] },
  { id: 'longshot', name: 'Longshot', cat: 'ranged', cost: 420, desc: 'Sniper that hits anywhere on the map instantly.', proj: 'tracer',
    look: { head: 'sniper', body: '#4d6b3a', accent: '#d1e8a0', glow: '#ffffff' },
    base: { attack: 'sniper', range: 9999, rate: 2.0, dmg: 2, pierce: 1 },
    paths: [
      p('Calibre', u('Full Metal Jacket', '+3 damage. Pops Lead.', { dmg: 3 }, undefined, { dmgType: 'normal' }), u('Point Five', '+6 damage.', { dmg: 6 }),
        u('Deadeye', '30% chance to crit for 4× damage.', undefined, undefined, { crit: 0.3, critMul: 4 }),
        u('Elite Marksman', '+30 damage, triple vs blimps.', { dmg: 30 }, undefined, { blimpMul: 3 })),
      p('Bolt Action', u('Fast Bolt', '25% faster.', undefined, { rate: 0.75 }), u('Semi-Auto', '40% faster.', undefined, { rate: 0.6 }),
        u('Night Vision', 'Detects camo and strips it.', undefined, undefined, { camo: true, strip: true }),
        u('Full Auto', 'Rapid fire sniper: 65% faster.', undefined, { rate: 0.35 })),
      p('Tactics', u('Shrapnel Shot', 'Hits burst into 4 shards.', undefined, undefined, { split: 4 }), u('Stun Rounds', 'Briefly stuns targets.', { stun: 0.35 }),
        u('Cripple', 'Slows targets, +50% blimp damage.', { slowDur: 3 }, undefined, { slow: 0.5, blimpMul: 1.5 }),
        u('Supply Drop', 'Ability: Gold Rush – instant cash.', { dmg: 4 }, undefined, { ability: 'goldrush' })),
    ] },
  { id: 'glaive', name: 'Glaive Thrower', cat: 'ranged', cost: 390, desc: 'Ricocheting glaives that bounce between targets.', proj: 'glaive',
    look: { head: 'glaive', body: '#3a6b8a', accent: '#bfefff', glow: '#9fe8ff' },
    base: { range: 170, rate: 1.1, dmg: 1, pierce: 5, bounce: 3, projSpeed: 600, life: 2 },
    paths: [
      p('Edge', u('Honed Edge', '+3 pierce.', { pierce: 3 }), u('Serrated', '+1 damage.', { dmg: 1 }),
        u('Lead Cleaver', 'Pops Lead. +2 bounces.', { bounce: 2 }, undefined, { dmgType: 'normal' }),
        u('Glaive Lord', 'Three glaives permanently orbit the tower. +3 damage.', { dmg: 3 }, undefined, { orbit: 3 })),
      p('Ricochet', u('More Bounces', '+2 bounces.', { bounce: 2 }), u('Twin Glaive', 'Throws 2 glaives.', undefined, undefined, { count: 2, spread: 0.3 }),
        u('Storm of Blades', 'Throws 4 glaives, 20% faster.', undefined, { rate: 0.8 }, { count: 4, spread: 0.6 }),
        u('Endless Ricochet', '+12 bounces, much faster.', { bounce: 12, pierce: 8 }, { rate: 0.7 })),
      p('Arcana', u('Flaming Glaive', 'Ignites targets.', { burnDps: 2, burnDur: 3 }), u('Frost Edge', 'Slows targets.', { slowDur: 2 }, undefined, { slow: 0.6 }),
        u('Hunter', 'Detects camo, homing glaives.', undefined, undefined, { camo: true, homing: true }),
        u('Sunblade', 'Radiant glaives: +8 dmg, explode, double blimp damage.', { dmg: 8, splash: 30 }, undefined, { dmgType: 'normal', blimpMul: 2 })),
    ] },

  // ───────────── SIEGE ─────────────
  { id: 'cannon', name: 'Bomb Cannon', cat: 'siege', cost: 520, desc: 'Skipping bombs bounce along, exploding on every hop.', proj: 'bomb',
    look: { head: 'cannon', body: '#3a3a44', accent: '#ff8a3a', glow: '#ffb070' },
    base: { attack: 'skip', range: 170, rate: 1.5, dmg: 1, pierce: 14, splash: 40, bounce: 2, dmgType: 'explosive', projSpeed: 480, size: 24 },
    paths: [
      p('Payload', u('Bigger Bombs', 'Bigger blasts, more pierce.', { splash: 15, pierce: 8 }), u('Heavy Charges', '+2 damage.', { dmg: 2 }),
        u('Cluster Bombs', 'Explosions scatter 6 bomblets.', undefined, undefined, { split: 6 }),
        u('Doomsday Shell', 'Cataclysmic blasts: +12 dmg, huge radius, triple blimp damage.', { dmg: 12, splash: 40, pierce: 30 }, undefined, { blimpMul: 3 })),
      p('Fuse', u('Quick Fuse', '20% faster.', undefined, { rate: 0.8 }), u('Rapid Loader', '30% faster.', undefined, { rate: 0.7 }),
        u('Concussion', 'Blasts stun balloons.', { stun: 0.5 }),
        u('Barrage Battery', 'Ability: Barrage. 40% faster.', undefined, { rate: 0.6 }, { ability: 'barrage' })),
      p('Shaped Charges', u('Long Barrel', '+30 range.', { range: 30 }), u('Armor Piercing', '+3 vs Ceramic-class.', { ceramicBonus: 3 }),
        u('Blimp Buster', 'Triple damage vs blimps.', { dmg: 2 }, undefined, { blimpMul: 3 }),
        u('Titan Killer', 'Massive single blasts: +30 dmg, 6× vs blimps.', { dmg: 30 }, undefined, { blimpMul: 6 })),
    ] },
  { id: 'mortar', name: 'Mortar', cat: 'siege', cost: 650, desc: 'Shells anywhere on the map – picks the lead balloon.', proj: 'shell',
    look: { head: 'mortar', body: '#556042', accent: '#e8d38a', glow: '#ffcf70' },
    base: { attack: 'lob', range: 9999, rate: 2.0, dmg: 1, pierce: 25, splash: 50, dmgType: 'explosive', size: 24 },
    paths: [
      p('Shell', u('Wide Blast', '+20 blast radius.', { splash: 20 }), u('Heavy Shell', '+2 damage.', { dmg: 2 }),
        u('Shell Shock', 'Blasts stun.', { stun: 0.45 }),
        u('Earthshaker', '+10 damage, huge radius.', { dmg: 10, splash: 40, pierce: 30 })),
      p('Cadence', u('Rapid Reload', '25% faster.', undefined, { rate: 0.75 }), u('Twin Tubes', 'Fires 2 shells.', undefined, undefined, { count: 2 }),
        u('Artillery Line', '40% faster.', undefined, { rate: 0.6 }),
        u('Shell Rain', 'Ability: Meteor Strike.', { dmg: 3 }, undefined, { ability: 'meteor' })),
      p('Chemistry', u('Napalm', 'Leaves burning ground.', { burnDps: 3, burnDur: 3 }), u('Signal Flares', 'Strips camo from balloons it hits.', undefined, undefined, { strip: true, camo: true }),
        u('White Phosphor', 'Pops Lead, intense burn.', { burnDps: 6 }, undefined, { dmgType: 'normal' }),
        u('Hellstorm', 'Inferno shells: +25 burn, +4 damage.', { burnDps: 25, dmg: 4, splash: 20 })),
    ] },
  { id: 'rocket', name: 'Rocket Pod', cat: 'siege', cost: 800, desc: 'Launches missiles skyward that curve down onto targets.', proj: 'rocket',
    look: { head: 'rocket', body: '#5c2a2a', accent: '#ff5a36', glow: '#ff9a5a' },
    base: { attack: 'missile', range: 190, rate: 1.3, dmg: 2, pierce: 12, splash: 35, count: 2, spread: 0.3, homing: true, dmgType: 'explosive', projSpeed: 400, life: 2.4, size: 24 },
    paths: [
      p('Warheads', u('HE Warheads', '+2 damage.', { dmg: 2 }), u('Thermobaric', '+20 blast radius.', { splash: 20 }),
        u('MIRV', 'Rockets split into 4 mini-rockets.', undefined, undefined, { split: 4 }),
        u('Sunburst', '+15 damage, double vs blimps.', { dmg: 15 }, undefined, { blimpMul: 2 })),
      p('Salvo', u('Bigger Pod', 'Fires 4 rockets.', undefined, undefined, { count: 4 }), u('Quick Launch', '25% faster.', undefined, { rate: 0.75 }),
        u('Swarm', 'Fires 8 rockets.', undefined, undefined, { count: 8, spread: 0.9 }),
        u('Rocket Storm', 'Ability: Barrage.', { dmg: 3 }, undefined, { ability: 'barrage' })),
      p('Guidance', u('Seeker Heads', 'Detects camo.', undefined, undefined, { camo: true }), u('Long Range', '+60 range.', { range: 60 }),
        u('Bunker Buster', 'Triple vs blimps, +5 vs Ceramics.', { ceramicBonus: 5 }, undefined, { blimpMul: 3 }),
        u('Hellfire Missiles', '+40 damage, 4× vs blimps.', { dmg: 40 }, undefined, { blimpMul: 4 })),
    ] },
  { id: 'mines', name: 'Mine Crawler', cat: 'siege', cost: 460, desc: 'A robot tank patrols the track, dropping mines behind it.', proj: 'mine',
    look: { head: 'minelayer', body: '#4b4a2a', accent: '#ff3a3a', glow: '#ff7070' },
    base: { attack: 'crawler', range: 140, rate: 1.6, dmg: 2, pierce: 15, splash: 40, dmgType: 'explosive', life: 30, camo: true },
    paths: [
      p('Yield', u('Bigger Boom', '+15 radius, +1 damage.', { splash: 15, dmg: 1 }), u('Shrapnel Mines', 'Explosions spray 6 shards.', undefined, undefined, { split: 6 }),
        u('Seismic Charges', 'Blasts stun.', { stun: 0.5 }),
        u('Nuclear Mine', '+40 damage, gigantic blast, triple vs blimps.', { dmg: 40, splash: 50, pierce: 40 }, undefined, { blimpMul: 3 })),
      p('Production', u('Faster Arming', '25% faster.', undefined, { rate: 0.75 }), u('Twin Dispenser', 'Drops 2 mines.', undefined, undefined, { count: 2 }),
        u('Assembly Line', '45% faster.', undefined, { rate: 0.55 }),
        u('Minefield', 'Ability: Minefield – carpet the track with mines.', { dmg: 2 }, undefined, { ability: 'minefield' })),
      p('Smart Mines', u('Long Fuse', 'Mines last 20s longer.', { life: 20 }), u('Sticky Charges', 'Blasts slow balloons.', { slowDur: 3 }, undefined, { slow: 0.5 }),
        u('Incendiary', 'Blasts ignite.', { burnDps: 4, burnDur: 3 }),
        u('Magnetic Core', 'Pops Lead, 4× vs blimps.', { dmg: 6 }, undefined, { blimpMul: 4, dmgType: 'normal' })),
    ] },
  { id: 'drum', name: 'Thunder Drum', cat: 'siege', cost: 600, desc: 'Shockwaves hit everything around it.', proj: 'wave',
    look: { head: 'drum', body: '#7a3a1a', accent: '#ffd08a', glow: '#ffcf7a' },
    base: { attack: 'pulse', range: 105, rate: 1.6, dmg: 1, pierce: 40, dmgType: 'explosive', size: 24 },
    paths: [
      p('Resonance', u('Bass Boost', '+1 damage.', { dmg: 1 }), u('Deep Tone', '+25 range.', { range: 25 }),
        u('Earthquake', 'Shockwaves stun.', { stun: 0.6 }),
        u('Seismic Core', '+12 damage, triple vs blimps.', { dmg: 12 }, undefined, { blimpMul: 3 })),
      p('Tempo', u('Drumroll', '25% faster.', undefined, { rate: 0.75 }), u('Double Time', '40% faster.', undefined, { rate: 0.6 }),
        u('Rumble', 'Shockwaves slow.', { slowDur: 1.5 }, undefined, { slow: 0.5 }),
        u('War Drums', 'Ability: Overcharge – nearby towers attack 2× faster.', undefined, undefined, { ability: 'overcharge' })),
      p('Shock', u('Sonic Boom', 'Pops Lead and Black.', undefined, undefined, { dmgType: 'normal' }), u('Knockback', 'Pushes balloons back.', { knock: 16 }),
        u('Shatterwave', '+5 vs Ceramic-class.', { ceramicBonus: 5, dmg: 1 }),
        u('Cataclysm', '+30 damage, blimps are knocked back too.', { dmg: 30, knock: 10 }, undefined, { pullBlimp: true })),
    ] },

  // ───────────── ARCANE ─────────────
  { id: 'spire', name: 'Arcane Spire', cat: 'arcane', cost: 420, desc: 'Releases drifting wisps that zap every balloon they pass.', proj: 'orb',
    look: { head: 'spire', body: '#4a2a7a', accent: '#d9a8ff', glow: '#c98bff' },
    base: { attack: 'wisp', range: 170, rate: 1.2, dmg: 1, pierce: 10, dmgType: 'magic', projSpeed: 210, life: 2.8, homing: true },
    paths: [
      p('Power', u('Charged Orbs', '+1 damage.', { dmg: 1 }), u('Arcane Burst', 'Wisps burst when they fade.', undefined, undefined, { splash: 30 }),
        u('Spellstorm', 'Releases 3 wisps.', undefined, undefined, { count: 3, spread: 0.3 }),
        u('Archmage', '5 wisps, +6 damage, faster.', { dmg: 6 }, { rate: 0.7 }, { count: 5, spread: 0.5 })),
      p('Focus', u('Quicken', '20% faster.', undefined, { rate: 0.8 }), u('Mana Flow', '30% faster.', undefined, { rate: 0.7 }),
        u('Long-Lived', 'Wisps last longer, +6 zaps.', { pierce: 6, life: 1.5 }),
        u('Arcane Barrage', 'Ability: Barrage.', { dmg: 2 }, undefined, { ability: 'barrage' })),
      p('Lore', u('Farsight', 'Detects camo, +30 range.', { range: 30 }, undefined, { camo: true }), u('Dispel', 'Strips camo and regrowth.', undefined, undefined, { strip: true }),
        u('Disintegrate', '+4 damage, triple vs blimps.', { dmg: 4 }, undefined, { blimpMul: 3 }),
        u('Void Lance', 'Channels a piercing arcane beam. +10 damage.', { dmg: 10, pierce: 6 }, undefined, { attack: 'beam' })),
    ] },
  { id: 'frost', name: 'Frost Obelisk', cat: 'arcane', cost: 360, desc: 'Hurls frost orbs that freeze patches of track solid.', proj: 'frost',
    look: { head: 'obelisk', body: '#2a5a8a', accent: '#bff4ff', glow: '#9fe8ff' },
    base: { attack: 'icefield', range: 150, rate: 2.2, dmg: 1, pierce: 999, splash: 44, life: 4, dmgType: 'freeze', slow: 0.55, slowDur: 1.2 },
    paths: [
      p('Chill', u('Deep Freeze', 'Stronger slow.', { slowDur: 1 }, undefined, { slow: 0.35 }), u('Brittle Ice', '+1 damage.', { dmg: 1 }),
        u('Permafrost', 'Freezes balloons solid.', { stun: 0.8 }),
        u('Absolute Zero', 'Ability: Blizzard – freezes the whole map.', { dmg: 2 }, undefined, { ability: 'blizzard' })),
      p('Reach', u('Wider Fields', 'Bigger ice patches.', { splash: 14, range: 20 }), u('Arctic Wind', 'Longer-lasting fields, 20% faster.', { life: 2 }, { rate: 0.8 }),
        u('Ice Shards', 'Each field erupts with 8 ice shards.', undefined, undefined, { extraRadial: 8 }),
        u('Glacier', '+5 damage, slows blimps, double vs blimps.', { dmg: 5 }, undefined, { blimpMul: 2, pullBlimp: true })),
      p('Cold Snap', u('Snap Freeze', '20% faster.', undefined, { rate: 0.8 }), u('Frostbite', 'Damage over time.', { burnDps: 1, burnDur: 3 }),
        u('Shatter', 'Pops White & Zebra, +5 vs Ceramics.', { ceramicBonus: 5 }, undefined, { dmgType: 'normal' }),
        u('Ice Age', '+50 range, extreme slow, +3 damage.', { range: 50, dmg: 3 }, undefined, { slow: 0.2 })),
    ] },
  { id: 'flame', name: 'Flame Totem', cat: 'arcane', cost: 450, desc: 'Sprays sorcerous fire that burns over time.', proj: 'flame',
    look: { head: 'totem', body: '#7a2a1a', accent: '#ffb03a', glow: '#ff8a2a' },
    base: { attack: 'flame', range: 110, rate: 0.14, dmg: 1, pierce: 2, dmgType: 'magic', burnDps: 1, burnDur: 2, projSpeed: 380, life: 0.38, spread: 0.3 },
    paths: [
      p('Heat', u('Hotter', '+1 burn.', { burnDps: 1 }), u('Blue Flame', '+1 damage.', { dmg: 1 }),
        u('Inferno', '+4 burn, +20 range.', { burnDps: 4, range: 20 }),
        u('Phoenix', 'Summons two orbiting phoenix flames. Ability: Meteor.', { dmg: 5 }, undefined, { orbit: 2, ability: 'meteor' })),
      p('Spread', u('Wide Nozzle', 'Wider cone, +1 pierce.', { spread: 0.25, pierce: 1 }), u('Twin Jets', 'Two streams.', undefined, undefined, { count: 2 }),
        u('Firestorm', 'Erupts fire in every direction.', { pierce: 2 }, undefined, { attack: 'radial', count: 14, rate: 0.35 }),
        u("Dragon's Breath", '+60 range, +3 damage, +5 pierce.', { range: 60, dmg: 3, pierce: 5, life: 0.2 })),
      p('Alchemy', u('Long Burn', 'Burns last 2s longer.', { burnDur: 2 }), u('Greek Fire', 'Pops Purple and Lead.', undefined, undefined, { dmgType: 'normal' }),
        u('Melt Armor', '+4 vs Ceramics, double vs blimps.', { ceramicBonus: 4 }, undefined, { blimpMul: 2 }),
        u('Sunfire', '+15 burn, triple vs blimps.', { burnDps: 15 }, undefined, { blimpMul: 3 })),
    ] },
  { id: 'coil', name: 'Storm Coil', cat: 'arcane', cost: 600, desc: 'Lightning arcs between many balloons.', proj: 'lightning',
    look: { head: 'coil', body: '#2a3a6a', accent: '#8affff', glow: '#7ad8ff' },
    base: { attack: 'chain', range: 150, rate: 1.1, dmg: 1, pierce: 1, chain: 4, dmgType: 'energy' },
    paths: [
      p('Voltage', u('High Voltage', '+1 damage.', { dmg: 1 }), u('Arc Flash', '+3 jumps.', { chain: 3 }),
        u('Stormbringer', '+4 damage, +4 jumps.', { dmg: 4, chain: 4 }),
        u("Sky's Wrath", 'Ability: Storm Call – lightning rains everywhere.', { dmg: 4 }, undefined, { ability: 'stormcall' })),
      p('Capacitor', u('Fast Discharge', '20% faster.', undefined, { rate: 0.8 }), u('Twin Coils', 'Strikes 2 targets.', undefined, undefined, { count: 2 }),
        u('Rapid Arc', '40% faster.', undefined, { rate: 0.6 }),
        u('Tesla Overload', 'Strikes 4 targets, 30% faster.', undefined, { rate: 0.7 }, { count: 4 })),
      p('Ionize', u('Static Field', 'Slows targets.', { slowDur: 1 }, undefined, { slow: 0.7 }), u('Overcharge', 'Stuns briefly.', { stun: 0.25 }),
        u('Ion Storm', 'Detects camo, arcs splash.', { splash: 22 }, undefined, { camo: true }),
        u('Plasma Arc', '+8 damage, triple vs blimps. Pops Purple.', { dmg: 8 }, undefined, { blimpMul: 3, dmgType: 'normal' })),
    ] },
  { id: 'void', name: 'Void Crystal', cat: 'arcane', cost: 750, desc: 'Rifts drag balloons backward along the track.', proj: 'void',
    look: { head: 'void', body: '#1a1030', accent: '#c03cff', glow: '#a040ff' },
    base: { attack: 'vortex', range: 130, rate: 3, dmg: 1, pierce: 8, knock: 70, dmgType: 'magic' },
    paths: [
      p('Gravity', u('Heavier Pull', '+40 pull distance.', { knock: 40 }), u('Event Horizon', '+10 targets.', { pierce: 10 }),
        u('Black Hole', 'Pulls blimps too.', { knock: 20 }, undefined, { pullBlimp: true }),
        u('Singularity', 'Ability: Time Stop – freezes all balloons.', { knock: 40 }, undefined, { ability: 'timestop' })),
      p('Entropy', u('Decay', 'Rifts burn balloons.', { burnDps: 1, burnDur: 3 }), u('Wither', '+2 damage.', { dmg: 2 }),
        u('Unmake', '+6 damage, pops Purple.', { dmg: 6 }, undefined, { dmgType: 'normal' }),
        u('Oblivion', '+25 damage, triple vs blimps.', { dmg: 25 }, undefined, { blimpMul: 3 })),
      p('Rift', u('Wider Rift', '+30 range.', { range: 30 }), u('Rift Sight', 'Detects camo.', undefined, undefined, { camo: true }),
        u('Rapid Rifts', '40% faster.', undefined, { rate: 0.6 }),
        u('Rift Storm', 'Opens 3 rifts at once.', undefined, undefined, { count: 3 })),
    ] },

  // ───────────── TECH ─────────────
  { id: 'prism', name: 'Laser Prism', cat: 'tech', cost: 700, desc: 'Locks a continuous laser on a target that ramps up the longer it holds.', proj: 'laser',
    look: { head: 'prism', body: '#2a3a4a', accent: '#ff3a6a', glow: '#ff5a8a' },
    base: { attack: 'lockbeam', range: 175, rate: 0.22, dmg: 1, pierce: 3, dmgType: 'energy' },
    paths: [
      p('Intensity', u('Focused Lens', '+1 damage.', { dmg: 1 }), u('Ruby Core', '+2 damage.', { dmg: 2 }),
        u('Melting Beam', 'Beams burn.', { burnDps: 3, burnDur: 2 }),
        u('Solar Lance', '+10 damage, triple vs blimps.', { dmg: 10 }, undefined, { blimpMul: 3 })),
      p('Refraction', u('Split Beam', '2 beams.', undefined, undefined, { count: 2 }), u('Prism Array', '3 beams.', undefined, undefined, { count: 3 }),
        u('Rapid Pulse', '40% faster.', undefined, { rate: 0.6 }),
        u('Rainbow Cascade', '6 beams, 30% faster.', undefined, { rate: 0.7 }, { count: 6 })),
      p('Optics', u('Wide Beam', '+4 pierce.', { pierce: 4 }), u('Thermal Sight', 'Detects camo.', undefined, undefined, { camo: true }),
        u('Long Focus', '+60 range. Pops Purple.', { range: 60 }, undefined, { dmgType: 'normal' }),
        u('Annihilator', 'Ability: Annihilate – obliterates the strongest blimp.', { dmg: 4 }, undefined, { ability: 'annihilate' })),
    ] },
  { id: 'plasma', name: 'Plasma Cannon', cat: 'tech', cost: 900, desc: 'Drops plasma spheres that roll back up the track, scorching everything.', proj: 'plasma',
    look: { head: 'plasma', body: '#203a3a', accent: '#3affc8', glow: '#5affd8' },
    base: { attack: 'roller', range: 180, rate: 2.2, dmg: 3, pierce: 30, splash: 20, life: 2.6, dmgType: 'energy', projSpeed: 170, size: 24 },
    paths: [
      p('Plasma', u('Hotter Plasma', '+3 damage.', { dmg: 3 }), u('Fusion Core', 'Bigger spheres.', { splash: 10, pierce: 15 }),
        u('Star Fragment', 'Spheres burst into 5 bolts at the end.', undefined, undefined, { split: 5 }),
        u('Nova Cannon', '+40 damage, enormous spheres, double vs blimps.', { dmg: 40, splash: 16, pierce: 40 }, undefined, { blimpMul: 2 })),
      p('Cycling', u('Heat Sinks', '25% faster.', undefined, { rate: 0.75 }), u('Twin Chamber', '2 shots.', undefined, undefined, { count: 2 }),
        u('Rapid Fire', '45% faster.', undefined, { rate: 0.55 }),
        u('Plasma Storm', 'Ability: Barrage.', { dmg: 3 }, undefined, { ability: 'barrage' })),
      p('Containment', u('Magnetic Rails', '+40 range, longer roll.', { range: 40, life: 1.2 }), u('Ion Disruptor', 'Stuns.', { stun: 0.4 }),
        u('Unstable Plasma', 'Burns. Pops Purple.', { burnDps: 5, burnDur: 3 }, undefined, { dmgType: 'normal' }),
        u('Collapse', '4× vs blimps, +10 pierce.', { pierce: 10, dmg: 8 }, undefined, { blimpMul: 4 })),
    ] },
  { id: 'hangar', name: 'Drone Hangar', cat: 'tech', cost: 820, desc: 'Launches drones that hunt balloons.', proj: 'dronebullet',
    look: { head: 'hangar', body: '#3a4250', accent: '#7affa0', glow: '#7affa0' },
    base: { attack: 'drone', range: 230, rate: 0.5, dmg: 1, pierce: 2, drones: 1, dmgType: 'energy', projSpeed: 900, life: 0.6 },
    paths: [
      p('Fleet', u('Second Drone', '2 drones.', undefined, undefined, { drones: 2 }), u('Squadron', '4 drones.', undefined, undefined, { drones: 4 }),
        u('Swarm', '6 drones.', undefined, undefined, { drones: 6 }),
        u('Armada', '10 drones.', undefined, undefined, { drones: 10 })),
      p('Weapons', u('Laser Guns', '+1 damage.', { dmg: 1 }), u('Micro Missiles', 'Shots explode.', { dmg: 1, splash: 25 }),
        u('Plasma Guns', '+4 damage. Pops Purple.', { dmg: 4 }, undefined, { dmgType: 'normal' }),
        u('Doom Drones', '+12 damage, triple vs blimps.', { dmg: 12 }, undefined, { blimpMul: 3 })),
      p('Systems', u('Scanner', 'Detects camo.', undefined, undefined, { camo: true }), u('Afterburners', '30% faster.', undefined, { rate: 0.7 }),
        u('Stun Darts', 'Shots stun.', { stun: 0.25 }),
        u('Mothership', 'Ability: Barrage – drones fire 4× faster.', { range: 60 }, undefined, { ability: 'barrage' })),
    ] },
  { id: 'uplink', name: 'Orbital Uplink', cat: 'tech', cost: 1200, desc: 'Calls down orbital strikes on the strongest balloon.', proj: 'orbital',
    look: { head: 'dish', body: '#3a3f4a', accent: '#ffe24a', glow: '#fff07a' },
    base: { attack: 'strike', range: 9999, rate: 4, dmg: 6, pierce: 30, splash: 60, dmgType: 'energy', size: 24 },
    paths: [
      p('Payload', u('Bigger Blast', '+20 radius.', { splash: 20 }), u('Kinetic Rod', '+10 damage, double vs blimps.', { dmg: 10 }, undefined, { blimpMul: 2 }),
        u('Cluster Strike', '3 strikes per volley.', undefined, undefined, { count: 3 }),
        u('Extinction Event', '+80 damage. Ability: Meteor.', { dmg: 80, splash: 30 }, undefined, { ability: 'meteor' })),
      p('Uplink', u('Faster Sync', '25% faster.', undefined, { rate: 0.75 }), u('Dual Satellites', '2 strikes.', undefined, undefined, { count: 2 }),
        u('Constellation', '45% faster.', undefined, { rate: 0.55 }),
        u('Ion Cannon', 'Strikes burn intensely. Pops Purple.', { burnDps: 30, burnDur: 3, dmg: 10 }, undefined, { dmgType: 'normal' })),
      p('Targeting', u('Thermal Imaging', 'Detects camo.', undefined, undefined, { camo: true }), u('Priority Blimp', 'Triple vs blimps.', undefined, undefined, { blimpMul: 3 }),
        u('Shockwave', 'Strikes stun.', { stun: 0.6 }),
        u('Godspear', '+150 damage, 4× vs blimps.', { dmg: 150 }, undefined, { blimpMul: 4 })),
    ] },
  { id: 'rail', name: 'Railgun', cat: 'tech', cost: 1100, desc: 'Hypersonic slugs pierce an entire line.', proj: 'rail',
    look: { head: 'rail', body: '#2a2f3a', accent: '#5ab0ff', glow: '#8ad0ff' },
    base: { attack: 'rail', range: 300, rate: 2.2, dmg: 8, pierce: 20, dmgType: 'energy', size: 24 },
    paths: [
      p('Velocity', u('Hyper Slug', '+8 damage.', { dmg: 8 }), u('Tungsten Slug', '+20 pierce. Pops Purple.', { pierce: 20 }, undefined, { dmgType: 'normal' }),
        u('Overcharged', '+20 damage.', { dmg: 20 }),
        u('Planet Cracker', '+100 damage, triple vs blimps.', { dmg: 100 }, undefined, { blimpMul: 3 })),
      p('Capacitors', u('Supercap', '25% faster.', undefined, { rate: 0.75 }), u('Rapid Rail', '40% faster.', undefined, { rate: 0.6 }),
        u('Twin Rail', '2 slugs.', undefined, undefined, { count: 2 }),
        u('Machine Rail', '60% faster.', undefined, { rate: 0.4 })),
      p('Sensors', u('Wide Field', '+100 range.', { range: 100 }), u('IR Scope', 'Detects camo.', undefined, undefined, { camo: true }),
        u('Ion Wake', 'Slugs leave burning trails.', { burnDps: 5, burnDur: 3 }),
        u('Shockrail', 'Slugs stun everything they pass.', { stun: 0.5, dmg: 10 })),
    ] },

  // ───────────── AREA / TRAPS ─────────────
  { id: 'spikes', name: 'Spike Factory', cat: 'area', cost: 650, desc: 'Drops spike piles on the track. Hits camo.', proj: 'spike',
    look: { head: 'spikefactory', body: '#6a5a3a', accent: '#d0d0d0', glow: '#ffffff' },
    base: { attack: 'spikes', range: 120, rate: 1.4, dmg: 1, pierce: 6, life: 25, camo: true },
    paths: [
      p('Spikes', u('Bigger Piles', '+4 pierce.', { pierce: 4 }), u('Hot Spikes', 'Pops Lead.', { pierce: 2 }, undefined, { dmgType: 'normal' }),
        u('Spiked Balls', '+2 damage, +3 vs Ceramics.', { dmg: 2, ceramicBonus: 3 }),
        u('Spike Storm', '+30 pierce, +4 damage.', { pierce: 30, dmg: 4 })),
      p('Output', u('Faster Production', '25% faster.', undefined, { rate: 0.75 }), u('Twin Press', '2 piles at a time.', undefined, undefined, { count: 2 }),
        u('Mass Production', '40% faster.', undefined, { rate: 0.6 }),
        u('Carpet of Spikes', 'Ability: Minefield – spike carpet.', { pierce: 4 }, undefined, { ability: 'minefield' })),
      p('Durability', u('Long Life', '+20s life.', { life: 20 }), u('Barbed', 'Spikes slow.', { slowDur: 1.5 }, undefined, { slow: 0.7 }),
        u('Exploding Piles', 'Piles explode when used up.', { splash: 35 }),
        u('Perma-Spike', '+100s life, +15 pierce, double vs blimps.', { life: 100, pierce: 15 }, undefined, { blimpMul: 2 })),
    ] },
  { id: 'tack', name: 'Tack Shooter', cat: 'area', cost: 300, desc: 'Sprays tacks in every direction.', proj: 'tack',
    look: { head: 'tack', body: '#a83a5a', accent: '#ffd0e0', glow: '#ff9ac0' },
    base: { attack: 'radial', range: 95, rate: 0.9, dmg: 1, pierce: 2, count: 8, projSpeed: 520 },
    paths: [
      p('Volume', u('More Tacks', '10 tacks.', undefined, undefined, { count: 10 }), u('Even More Tacks', '14 tacks.', undefined, undefined, { count: 14 }),
        u('Blade Shooter', 'Blades: +1 dmg, +2 pierce.', { dmg: 1, pierce: 2 }),
        u('Blade Maelstrom', 'Ability: Barrage. 20 blades.', { pierce: 2 }, undefined, { count: 20, ability: 'barrage' })),
      p('Rate', u('Faster Shooting', '20% faster.', undefined, { rate: 0.8 }), u('Even Faster', '30% faster.', undefined, { rate: 0.7 }),
        u('Hot Shots', 'Pops Lead.', undefined, undefined, { dmgType: 'normal' }),
        u('Ring of Fire', 'Replaces tacks with a ring of fire that hits all in range.', { dmg: 3, range: 25, pierce: 60 }, undefined, { attack: 'pulse', dmgType: 'normal', burnDps: 3, burnDur: 2 })),
      p('Reach', u('Long Range', '+20 range.', { range: 20 }), u('Barbs', '+2 pierce.', { pierce: 2 }),
        u('Shrapnel Tacks', 'Tacks split on expiry.', undefined, undefined, { split: 2 }),
        u('Inferno Ring', 'Burning tacks, double vs blimps.', { burnDps: 5, burnDur: 3 }, undefined, { blimpMul: 2 })),
    ] },
  { id: 'saw', name: 'Saw Wheel', cat: 'area', cost: 700, desc: 'Spinning blades shred anything nearby. Hits camo.', proj: 'saw',
    look: { head: 'saw', body: '#5a5a5a', accent: '#e0e0e0', glow: '#ffffff' },
    base: { attack: 'orbit', range: 72, rate: 0.3, dmg: 1, pierce: 999, orbit: 2, spin: 3, camo: true },
    paths: [
      p('Blades', u('Third Blade', '3 blades.', undefined, undefined, { orbit: 3 }), u('Quad Blades', '4 blades.', undefined, undefined, { orbit: 4 }),
        u('Diamond Edge', '+3 damage, pops Lead.', { dmg: 3 }, undefined, { dmgType: 'normal' }),
        u('Grinder', '6 blades, +5 damage, double vs blimps.', { dmg: 5 }, undefined, { orbit: 6, blimpMul: 2 })),
      p('Speed', u('Faster Spin', 'Spins faster.', { spin: 1.5 }, { rate: 0.85 }), u('Turbo', 'Spins much faster.', { spin: 2 }, { rate: 0.8 }),
        u('Throwing Saws', 'Also hurls saw blades at targets.', undefined, undefined, { extraRadial: 4 }),
        u('Sawstorm', 'Ability: Barrage – blades go berserk.', { spin: 2 }, undefined, { ability: 'barrage' })),
      p('Reach', u('Longer Arms', '+20 range.', { range: 20 }), u('Heavy Blades', '+1 damage.', { dmg: 1 }),
        u('Molten Saws', 'Blades burn.', { burnDps: 3, burnDur: 2 }),
        u('Buzzsaw Titan', '+20 damage, triple vs blimps, +20 range.', { dmg: 20, range: 20 }, undefined, { blimpMul: 3 })),
    ] },
  { id: 'glue', name: 'Glue Weaver', cat: 'area', cost: 300, desc: 'Strings sticky webs across the track that hold balloons fast.', proj: 'glue',
    look: { head: 'glue', body: '#3a7a3a', accent: '#c8ff5a', glow: '#c8ff5a' },
    base: { attack: 'web', range: 160, rate: 2.2, dmg: 0, pierce: 8, stun: 0.9, slow: 0.5, slowDur: 3, life: 8, dmgType: 'normal' },
    paths: [
      p('Stickiness', u('Stronger Glue', 'Slows more.', undefined, undefined, { slow: 0.35 }), u('Corrosive Glue', 'Glue deals damage.', { burnDps: 1, burnDur: 4 }),
        u('Dissolver', 'Stronger corrosion.', { burnDps: 4 }),
        u('Liquefier', 'Melts anything, including blimps.', { burnDps: 15 }, undefined, { pullBlimp: true })),
      p('Splatter', u('Thick Webs', '+6 balloons per web.', { pierce: 6 }), u('Glue Hose', '40% faster.', undefined, { rate: 0.6 }),
        u('Web Field', '3 webs at once.', undefined, undefined, { count: 3 }),
        u('Glue Strike', 'Ability: Time Stop.', undefined, undefined, { ability: 'timestop' })),
      p('Reach', u('Long Nozzle', '+30 range.', { range: 30 }), u('Camo Glue', 'Detects camo.', undefined, undefined, { camo: true }),
        u('Stun Glue', 'Webs hold longer.', { stun: 0.6 }),
        u('Super Glue', 'Near-total slow, affects blimps.', { slowDur: 2 }, undefined, { slow: 0.2, pullBlimp: true })),
    ] },
  { id: 'vane', name: 'Tornado Vane', cat: 'area', cost: 900, desc: 'Gusts blow balloons back along the track.', proj: 'gust',
    look: { head: 'vane', body: '#4a6a7a', accent: '#d8f8ff', glow: '#c8f0ff' },
    base: { attack: 'wind', range: 140, rate: 2.5, dmg: 0, pierce: 8, knock: 50, projSpeed: 340, life: 1.2, dmgType: 'normal' },
    paths: [
      p('Gale', u('Stronger Gusts', '+30 blowback.', { knock: 30 }), u('Twister', '+8 pierce.', { pierce: 8 }),
        u('Cyclone', '3 gusts, +2 damage.', { dmg: 2 }, undefined, { count: 3, spread: 0.4 }),
        u('Hurricane', 'Ability: Hurricane – blows all balloons back.', { knock: 30 }, undefined, { ability: 'hurricane' })),
      p('Debris', u('Debris', '+1 damage.', { dmg: 1 }), u('Hail', '+2 damage.', { dmg: 2 }),
        u('Stormwall', '40% faster.', undefined, { rate: 0.6 }),
        u('Typhoon', '+10 damage, blows back blimps.', { dmg: 10 }, undefined, { pullBlimp: true })),
      p('Reach', u('Wider Vanes', '+40 range.', { range: 40 }), u('Eye of the Storm', 'Detects camo.', undefined, undefined, { camo: true }),
        u('Lightning Squall', 'Gusts stun.', { stun: 0.3 }),
        u('Tempest', '5 gusts.', { pierce: 4 }, undefined, { count: 5, spread: 0.6 })),
    ] },

  // ───────────── SUPPORT ─────────────
  { id: 'beacon', name: 'Signal Beacon', cat: 'support', cost: 900, desc: 'Sweeping searchlight exposes balloons (revealed, +1 damage taken); nearby towers attack faster.', proj: 'none',
    look: { head: 'beacon', body: '#3a3a5a', accent: '#ffe66b', glow: '#ffe66b' },
    base: { attack: 'searchlight', range: 140, buffRate: 0.15, dmg: 0 },
    paths: [
      p('Frequency', u('Boost', 'Buff to 25% faster.', { buffRate: 0.1 }), u('Overclock', 'Buff to 35%.', { buffRate: 0.1 }),
        u('Hyperdrive', 'Buff to 50%.', { buffRate: 0.15 }),
        u('Overdrive Protocol', 'Ability: Overcharge.', undefined, undefined, { ability: 'overcharge' })),
      p('Amplify', u('Amplifier', '+10% range to nearby towers.', { buffRange: 0.1 }), u('Signal Boost', '+1 pierce to nearby.', { buffPierce: 1 }),
        u('Power Surge', '+1 damage to nearby.', { buffDmg: 1 }),
        u('Ascendance', '+3 damage, +3 pierce to nearby.', { buffDmg: 3, buffPierce: 3 })),
      p('Network', u('Wide Network', '+40 range.', { range: 40 }), u('Bulk Contracts', 'Upgrades for nearby towers 10% cheaper (tiers 1-3).', { discount: 0.1 }),
        u('Supply Chain', 'Upgrades 20% cheaper (tiers 1-3).', { discount: 0.1 }),
        u('Command Hub', '+20% speed, +60 range.', { buffRate: 0.2, range: 60 })),
    ] },
  { id: 'watch', name: 'Hawk Aerie', cat: 'support', cost: 380, desc: 'Trained hawks circle and dive-bomb balloons; nearby towers see camo.', proj: 'arrow',
    look: { head: 'watch', body: '#6a4a2a', accent: '#9fe8ff', glow: '#9fe8ff' },
    base: { attack: 'hawk', range: 180, rate: 0.9, dmg: 1, pierce: 3, count: 1, camo: true, grantCamo: true },
    paths: [
      p('Spotting', u('Spyglass', '+30 range.', { range: 30 }), u('Hunting Cry', 'Hawks strip camo from prey.', undefined, undefined, { strip: true }),
        u('Recon Network', '+15% range to nearby towers.', { buffRange: 0.15 }),
        u('Eagle Eye', '+25% range, +1 damage to nearby.', { buffRange: 0.1, buffDmg: 1 })),
      p('Marksmen', u('Talons', '+1 damage, faster dives.', { dmg: 1 }, { rate: 0.8 }), u('Flock', '3 hawks.', undefined, undefined, { count: 3 }),
        u('Phoenix Hawks', 'Dives set balloons ablaze.', { burnDps: 2, burnDur: 3 }),
        u('Sky Storm', '6 hawks. Ability: Barrage.', { dmg: 2 }, undefined, { count: 6, ability: 'barrage' })),
      p('Signals', u('Alarm Bell', 'Nearby towers can pop Lead.', undefined, undefined, { grantLead: true }), u('Rally', '+1 pierce to nearby.', { buffPierce: 1 }),
        u('War Banner', '+15% speed to nearby.', { buffRate: 0.15 }),
        u('Battle Standard', '+2 damage, +50% blimp dmg to nearby.', { buffDmg: 2, buffBlimp: 0.5 })),
    ] },
  { id: 'mine', name: 'Gold Mine', cat: 'support', cost: 1000, desc: 'Earns cash each round and turns balloons to gold for bonus pop cash.', proj: 'coin',
    look: { head: 'goldmine', body: '#5a4a2a', accent: '#ffd23a', glow: '#ffe07a' },
    base: { attack: 'gild', range: 160, rate: 4, income: 90, dmg: 0 },
    paths: [
      p('Veins', u('Deeper Shafts', '+$40 / round.', { income: 40 }), u('Rich Vein', '+$90 / round.', { income: 90 }),
        u('Mother Lode', '+$220 / round.', { income: 220 }),
        u('Dragon Hoard', '+$600 / round.', { income: 600 })),
      p('Bank', u('Savings', '+$30 / round.', { income: 30 }), u('Vault', '+$70 / round.', { income: 70 }),
        u('Investment', '+$160 / round.', { income: 160 }),
        u('Gold Rush', 'Ability: Gold Rush – instant cash.', { income: 100 }, undefined, { ability: 'goldrush' })),
      p('Prospectors', u('Hired Hands', '+$25 / round.', { income: 25 }), u('Foreman', '+$50 and +5% speed to nearby.', { income: 50, buffRate: 0.05, range: 60 }),
        u('Assay Office', '+$120 / round.', { income: 120 }),
        u('Midas Engine', '+$300, +1 damage to nearby.', { income: 300, buffDmg: 1 })),
    ] },
  { id: 'orchard', name: 'Sunfruit Orchard', cat: 'support', cost: 900, desc: 'Grows sunfruit crates during each round. Tap a crate to collect its cash before it spoils. Out-earns a Gold Mine if you tend it.', proj: 'none',
    look: { head: 'orchard', body: '#5a7a2a', accent: '#ff9a2a', glow: '#ffc060' },
    base: { attack: 'none', range: 90, crop: 100, cropN: 4, cropLife: 12, size: 22 },
    paths: [
      p('Harvest', u('Better Grafts', 'Crates are worth more: $130 a round if you collect them all.', undefined, undefined, { crop: 130 }), u('Orchard Rows', '$170 a round.', undefined, undefined, { crop: 170 }),
        u('Crate Harvest', 'Big crates: $330 a round.', undefined, undefined, { crop: 330 }),
        u('Sunfruit Grove', 'A full grove: $1,150 a round.', undefined, undefined, { crop: 1150 })),
      p('Handling', u('Long-Life Fruit', 'Crates last 18 seconds.', undefined, undefined, { cropLife: 18 }), u('Pickers', 'Pickers collect any crate you leave for 6 seconds, at 85% value.', undefined, undefined, { pick: 6, pickPay: 0.85 }),
        u('Conveyor', 'Crates are collected almost at once, at 90% value.', undefined, undefined, { pick: 0.5, pickPay: 0.9 }),
        u('Greenhouse', 'Conveyor pays 100%, and crops are 40% richer.', undefined, { crop: 1.4 }, { pickPay: 1 })),
      p('Preserves', u('Jam Jars', 'Also pays $20 each round with no tending.', undefined, undefined, { income: 20 }), u('Roadside Stall', 'Pays $35 each round.', undefined, undefined, { income: 35 }),
        u('Cannery', 'Pays $60 each round.', undefined, undefined, { income: 60 }),
        u('Export Contract', 'Pays $110 each round.', undefined, undefined, { income: 110 })),
    ] },
  { id: 'forge', name: 'Armory Forge', cat: 'support', cost: 800, desc: 'Hurls a molten boomerang hammer; nearby towers gain +1 pierce.', proj: 'none',
    look: { head: 'forge', body: '#5a2a1a', accent: '#ff7a2a', glow: '#ff9a4a' },
    base: { attack: 'hammer', range: 140, rate: 2.2, dmg: 2, pierce: 10, projSpeed: 380, dmgType: 'normal', buffPierce: 1 },
    paths: [
      p('Smithing', u('Sharpening', '+1 pierce to nearby.', { buffPierce: 1 }), u('Tempered', '+1 damage to nearby.', { buffDmg: 1 }),
        u('Master Smith', 'Nearby towers pop Lead. +1 damage.', { buffDmg: 1 }, undefined, { grantLead: true }),
        u('Mythic Forge', '+3 damage to nearby.', { buffDmg: 3 })),
      p('Munitions', u('Ammo Crates', '+10% speed to nearby.', { buffRate: 0.1 }), u('Heavy Ammo', '+25% blimp damage.', { buffBlimp: 0.25 }),
        u('Siege Supplies', '+50% blimp damage.', { buffBlimp: 0.5 }),
        u('Arsenal', '+20% speed, +100% blimp damage.', { buffRate: 0.2, buffBlimp: 1 })),
      p('Engineering', u('Range Finders', '+10% range to nearby.', { buffRange: 0.1 }), u('Wider Reach', '+40 range.', { range: 40 }),
        u('Field Engineers', 'Upgrades 10% cheaper nearby (tiers 1-3).', { discount: 0.1 }),
        u('Grand Workshop', '+20% range, 15% cheaper (tiers 1-3).', { buffRange: 0.2, discount: 0.15 })),
    ] },
  { id: 'chrono', name: 'Chrono Field', cat: 'support', cost: 750, desc: 'Balloons inside the field move 30% slower.', proj: 'chrono',
    look: { head: 'chrono', body: '#1a3a4a', accent: '#5affff', glow: '#5affff' },
    base: { attack: 'none', range: 110, auraSlow: 0.7, camo: true },
    paths: [
      p('Dilation', u('Stronger Field', 'Balloons at 55% speed.', undefined, undefined, { auraSlow: 0.55 }), u('Temporal Rift', 'Balloons at 40% speed.', undefined, undefined, { auraSlow: 0.4 }),
        u('Blimp Drag', 'Field slows blimps too.', undefined, undefined, { auraBlimp: true }),
        u('Time Stop', 'Ability: Time Stop.', undefined, undefined, { ability: 'timestop' })),
      p('Paradox', u('Echo', '+10% speed to nearby towers.', { buffRate: 0.1 }), u('Temporal Damage', 'Field pulses for damage.', { dmg: 1, pierce: 50 }, undefined, { attack: 'pulse', rate: 1, dmgType: 'normal' }),
        u('Rewind', 'Pulses push balloons back.', { knock: 25 }),
        u('Paradox Engine', '+10 pulse damage, double vs blimps.', { dmg: 10 }, undefined, { blimpMul: 2 })),
      p('Field', u('Wider Field', '+30 range.', { range: 30 }), u('Revealing Field', 'Nearby towers see camo.', undefined, undefined, { grantCamo: true }),
        u('Vast Field', '+40 range.', { range: 40 }),
        u('Chrono Nexus', '+25% speed to nearby towers.', { buffRate: 0.25 })),
    ] },

  // ───────────── NEW: counters & control ─────────────
  { id: 'hive', name: 'Bee Hive', cat: 'ranged', cost: 480, desc: 'Releases a swarm of bees that harry balloons — great against swarms and Sprinters.', proj: 'dronebullet',
    look: { head: 'hive', body: '#c8901a', accent: '#ffe066', glow: '#ffe066' },
    base: { attack: 'drone', range: 170, rate: 0.7, dmg: 1, pierce: 2, drones: 3, projSpeed: 620, life: 0.7, homing: true, size: 23 },
    paths: [
      p('Colony', u('Bigger Brood', '+1 bee.', undefined, undefined, { drones: 4 }), u('Hive Mind', '+1 bee, +1 pierce.', { pierce: 1 }, undefined, { drones: 5 }),
        u('Swarm Boil', '7 bees, 25% faster stings.', undefined, { rate: 0.75 }, { drones: 7 }),
        u('Queen Bee', '10 bees, +2 damage, +2 pierce.', { dmg: 2, pierce: 2 }, { rate: 0.8 }, { drones: 10 })),
      p('Venom', u('Sting Rate', '20% faster.', undefined, { rate: 0.8 }), u('Lead Stingers', 'Pops Lead balloons.', undefined, undefined, { dmgType: 'normal' }),
        u('Toxic Honey', 'Stings burn balloons.', { burnDps: 3, burnDur: 3 }),
        u('Killer Bees', '+3 damage, double blimp damage, burn.', { dmg: 3, burnDps: 3 }, undefined, { blimpMul: 2 })),
      p('Foraging', u('Far Flight', '+30 range.', { range: 30 }), u('Smell of Camo', 'Bees detect camo.', undefined, undefined, { camo: true }),
        u('Pollen Cloud', 'Stings slow balloons.', undefined, undefined, { slow: 0.7, slowDur: 1.5 }),
        u('Royal Jelly', 'Stings briefly stun, +30 range.', { range: 30, stun: 0.25 })),
    ] },
  { id: 'xbow', name: 'Crossbow Wall', cat: 'siege', cost: 650, desc: 'Looses a whole volley of heavy bolts straight down the track.', proj: 'bolt',
    look: { head: 'xbow', body: '#7a5a3a', accent: '#e8d8b0', glow: '#fff0c8' },
    base: { range: 240, rate: 2.3, dmg: 3, pierce: 6, count: 5, spread: 0.1, projSpeed: 1000, life: 0.9, size: 25 },
    paths: [
      p('Volley', u('Extra Rank', '7 bolts per volley.', undefined, undefined, { count: 7, spread: 0.12 }), u('Double Rank', '9 bolts per volley.', undefined, undefined, { count: 9, spread: 0.14 }),
        u('Portcullis', '13 bolts, 20% faster.', undefined, { rate: 0.8 }, { count: 13, spread: 0.18 }),
        u('Rain of Iron', '20 bolts, +2 damage.', { dmg: 2 }, { rate: 0.8 }, { count: 20, spread: 0.26 })),
      p('Bolts', u('Barbed Heads', '+2 pierce.', { pierce: 2 }), u('Armor Piercers', '+2 damage, pops Lead.', { dmg: 2 }, undefined, { dmgType: 'normal' }),
        u('Explosive Tips', 'Bolts explode on impact.', undefined, undefined, { splash: 34 }),
        u('Dragonbolts', '+8 damage, triple blimp damage, burn.', { dmg: 8, burnDps: 4, burnDur: 3 }, undefined, { blimpMul: 3 })),
      p('Winch', u('Quick Winch', '20% faster.', undefined, { rate: 0.8 }), u('Long Draw', '+50 range.', { range: 50 }),
        u('Scope Slit', 'Detects camo.', undefined, undefined, { camo: true }),
        u('Auto-Winch', '60% faster reload.', undefined, { rate: 0.4 })),
    ] },
  { id: 'bell', name: 'Echo Bell', cat: 'arcane', cost: 520, desc: 'Every hit rings again a moment later, striking the same balloon twice.', proj: 'orb',
    look: { head: 'bell', body: '#8a6ac8', accent: '#e8d8ff', glow: '#d9a8ff' },
    base: { range: 170, rate: 1.0, dmg: 1, pierce: 2, projSpeed: 600, dmgType: 'magic', echoHit: 0.5, life: 1.3, homing: true, size: 22 },
    paths: [
      p('Resonance', u('Deep Toll', '+1 damage.', { dmg: 1 }), u('Double Peal', 'Faster echo, +1 pierce.', { pierce: 1 }, undefined, { echoHit: 0.35 }),
        u('Cathedral', '+2 damage, fires 2 orbs.', { dmg: 2 }, undefined, { count: 2, spread: 0.3 }),
        u('Doomsday Bell', '+8 damage, echoes land almost instantly, triple vs blimps.', { dmg: 8 }, undefined, { echoHit: 0.2, blimpMul: 3 })),
      p('Tempo', u('Quick Strike', '20% faster.', undefined, { rate: 0.8 }), u('Rapid Clang', '25% faster.', undefined, { rate: 0.75 }),
        u('Carillon', '40% faster.', undefined, { rate: 0.6 }),
        u('Ringing Ears', '50% faster, orbs stun briefly.', { stun: 0.2 }, { rate: 0.5 })),
      p('Tone', u('Long Reach', '+30 range.', { range: 30 }), u('Clear Tone', 'Detects camo.', undefined, undefined, { camo: true }),
        u('Shatter Note', 'Orbs burst on impact.', undefined, undefined, { splash: 30 }),
        u('Harmonic Burst', 'Chain lightning (4 jumps) on every hit.', { dmg: 2 }, undefined, { chain: 4 })),
    ] },
  { id: 'well', name: 'Gravity Well', cat: 'arcane', cost: 600, desc: 'A pit of gravity that drags balloons backward along the track.', proj: 'orb',
    look: { head: 'well', body: '#3a2a5a', accent: '#b07aff', glow: '#9a5aff' },
    base: { attack: 'well', range: 105, rate: 1.2, dmg: 0, pierce: 40, knock: 38, dmgType: 'magic', camo: true, size: 22 },
    paths: [
      p('Gravity', u('Heavier Pull', 'Pulls harder.', undefined, undefined, { knock: 55 }), u('Singularity', 'Pulls much harder.', undefined, undefined, { knock: 80 }),
        u('Blimp Anchor', 'Drags blimps too.', undefined, undefined, { pullBlimp: true, knock: 95 }),
        u('Event Horizon', 'Crushing pull.', undefined, undefined, { knock: 140, pullBlimp: true })),
      p('Tidal', u('Wider Well', '+25 range.', { range: 25 }), u('Tidal Force', 'Pulses crush for damage.', { dmg: 1 }, { rate: 0.8 }),
        u('Shear', '+2 damage pulses, faster.', { dmg: 2 }, { rate: 0.7 }),
        u('Spaghettify', '+10 damage, triple vs blimps.', { dmg: 10 }, { rate: 0.7 }, { blimpMul: 3 })),
      p('Distortion', u('Slow Space', 'Balloons in the well slow.', undefined, undefined, { slow: 0.7, slowDur: 1.2 }), u('Time Smear', 'Stronger slow.', undefined, undefined, { slow: 0.5, slowDur: 1.2 }),
        u('Stasis', 'Briefly stuns balloons.', { stun: 0.3 }),
        u('Black Hole', 'Huge range, brutal slow.', { range: 45 }, undefined, { slow: 0.35, slowDur: 1.5 })),
    ] },
  { id: 'hexmirror', name: 'Hex Mirror', cat: 'arcane', cost: 550, desc: 'Curses balloons (+1 damage taken). Nearby towers shrug off Mirror balloons.', proj: 'orb',
    look: { head: 'hexmirror', body: '#5a3a7a', accent: '#d05aff', glow: '#d05aff' },
    base: { attack: 'hex', range: 175, rate: 1.4, dmg: 0, curse: 1, dmgType: 'magic', size: 22 },
    paths: [
      p('Curse', u('Double Hex', 'Curses 2 at once.', undefined, undefined, { curse: 2 }), u('Triple Hex', 'Curses 3 at once.', undefined, undefined, { curse: 3 }),
        u('Plague of Hexes', 'Curses 5 at once.', undefined, undefined, { curse: 5 }), u('Mass Curse', 'Curses 8 at once.', undefined, { rate: 0.8 }, { curse: 8 })),
      p('Tempo', u('Quick Cast', '20% faster.', undefined, { rate: 0.8 }), u('Rapid Cast', '25% faster.', undefined, { rate: 0.75 }),
        u('Fever', '40% faster.', undefined, { rate: 0.6 }), u('Endless Hex', '50% faster.', undefined, { rate: 0.5 })),
      p('Malice', u('Cursed Touch', 'Each curse also deals 1 damage.', { dmg: 1 }), u('Withering', 'Curse also slows.', undefined, undefined, { slow: 0.75, slowDur: 1.5 }),
        u('Hex Bolt', '+3 damage per curse.', { dmg: 3 }), u('Doom', '+12 damage, triple vs blimps.', { dmg: 12 }, undefined, { blimpMul: 3 })),
    ] },
  { id: 'degausser', name: 'Degausser', cat: 'tech', cost: 500, desc: 'EMP pulse: strips Mirror and Formation shields, storm cloaks, and shuts magnets off.', proj: 'none',
    look: { head: 'degausser', body: '#2a5a5a', accent: '#7affea', glow: '#7affea' },
    base: { attack: 'degauss', range: 130, rate: 1.6, dmg: 0, degauss: 1, camo: true, dmgType: 'energy', size: 22 },
    paths: [
      p('Field', u('Wider Pulse', '+25 range.', { range: 25 }), u('Fast Cycle', '25% faster.', undefined, { rate: 0.75 }),
        u('Deep Scan', '+30 range, 20% faster.', { range: 30 }, { rate: 0.8 }), u('Total Blackout', '+40 range, 40% faster.', { range: 40 }, { rate: 0.6 })),
      p('Surge', u('Static Shock', 'Pulse deals 1 damage.', { dmg: 1 }), u('Arc Burst', '+1 damage.', { dmg: 1 }),
        u('Overload', '+3 damage, pierces Lead.', { dmg: 3 }, undefined, { dmgType: 'normal' }), u('Ion Storm', '+12 damage, triple vs blimps.', { dmg: 12 }, undefined, { blimpMul: 3 })),
      p('Disrupt', u('Jammer', 'Pulse slows balloons.', undefined, undefined, { slow: 0.7, slowDur: 1.5 }), u('Short Circuit', 'Briefly stuns.', { stun: 0.4 }),
        u('Relay Boost', 'Nearby towers fire 10% faster.', { buffRate: 0.1 }), u('Mainframe', 'Nearby towers 20% faster.', { buffRate: 0.2 })),
    ] },
  { id: 'teslanet', name: 'Tesla Net', cat: 'tech', cost: 450, desc: 'Link two or more Tesla Nets to string a lightning fence that zaps anything crossing it.', proj: 'none',
    look: { head: 'teslanet', body: '#3a5a7a', accent: '#7affff', glow: '#7affff' },
    base: { attack: 'net', range: 150, rate: 0.5, dmg: 1, pierce: 6, dmgType: 'energy', camo: true, size: 21 },
    paths: [
      p('Voltage', u('Hot Wire', '+1 damage.', { dmg: 1 }), u('High Voltage', '+2 damage.', { dmg: 2 }),
        u('Arc Weave', '+3 damage, pierces Lead.', { dmg: 3 }, undefined, { dmgType: 'normal' }), u('Lightning Curtain', '+10 damage, triple vs blimps.', { dmg: 10 }, undefined, { blimpMul: 3 })),
      p('Frequency', u('Fast Pulse', '25% faster.', undefined, { rate: 0.75 }), u('Rapid Pulse', '30% faster.', undefined, { rate: 0.7 }),
        u('Buzz', '40% faster.', undefined, { rate: 0.6 }), u('Continuous Arc', '55% faster.', undefined, { rate: 0.45 })),
      p('Reach', u('Longer Leads', '+50 range for linking.', { range: 50 }), u('Wide Weave', 'Hits +4 per link.', { pierce: 4 }),
        u('Shockweb', 'Links stun briefly.', { stun: 0.25 }), u('Storm Grid', '+60 range, +10 pierce.', { range: 60, pierce: 10 })),
    ] },
  { id: 'dummy', name: 'Decoy Dummy', cat: 'area', cost: 120, desc: 'Cheap bait: Wardens and the Behemoth zap this first. Soaks disables meant for real towers.', proj: 'none',
    look: { head: 'dummy', body: '#a07a4a', accent: '#ffd26a', glow: '#ffd26a' },
    base: { attack: 'none', range: 110, bait: 1, size: 20 },
    paths: [
      p('Stuffing', u('Reinforced Straw', 'Pays $60 each round.', undefined, undefined, { income: 60 }), u('Steel Core', 'Thorns: pulses 1 damage around it.', { dmg: 1, pierce: 8 }, undefined, { attack: 'pulse', rate: 1.2, dmgType: 'normal' }),
        u('Spiked Plating', '+2 damage pulses, faster.', { dmg: 2 }, { rate: 0.8 }), u('Iron Maiden', '+8 damage pulses, double vs blimps.', { dmg: 8, pierce: 20 }, { rate: 0.7 }, { blimpMul: 2 })),
      p('Lure', u('Shiny Bait', '+30 range.', { range: 30 }), u('Taunt', 'Balloons near it slow.', undefined, undefined, { auraSlow: 0.85 }),
        u('Honey Trap', 'Balloons near it slow more.', undefined, undefined, { auraSlow: 0.7 }), u('Siren', 'Balloons near it slow a lot, +30 range.', { range: 30 }, undefined, { auraSlow: 0.55 })),
      p('Support', u('Rally Flag', 'Nearby towers 8% faster.', { buffRate: 0.08 }), u('Banner', 'Nearby towers 12% faster.', { buffRate: 0.12 }),
        u('Camo Cloth', 'Nearby towers detect camo.', undefined, undefined, { grantCamo: true }), u('War Standard', 'Nearby towers 20% faster, +1 damage.', { buffRate: 0.2, buffDmg: 1 })),
    ] },
  { id: 'slick', name: 'Oil Slick', cat: 'area', cost: 380, desc: 'Coats the track in oil: balloons run 25% faster but burn twice as hard — and fire spreads.', proj: 'none',
    look: { head: 'slick', body: '#2a2a2a', accent: '#ff8a2a', glow: '#ff8a2a' },
    base: { attack: 'slick', range: 120, rate: 1.4, oil: 1, burnDps: 0, burnDur: 3, camo: true, size: 21 },
    paths: [
      p('Spark', u('Pilot Light', 'Ignites oiled balloons.', undefined, undefined, { burnDps: 3, burnDur: 3 }), u('Hot Slick', '+3 burn damage.', { burnDps: 3 }),
        u('Napalm', '+6 burn damage, faster pulses.', { burnDps: 6 }, { rate: 0.8 }), u('Firestorm', '+14 burn damage, double vs blimps.', { burnDps: 14, burnDur: 1 }, { rate: 0.7 }, { blimpMul: 2 })),
      p('Spread', u('Wide Slick', '+25 range.', { range: 25 }), u('Deep Oil', '+25 range.', { range: 25 }),
        u('Gusher', '+30 range, faster ignition.', { range: 30 }, { rate: 0.8 }), u('Black Gold', 'Pays $120 each round.', undefined, undefined, { income: 120 })),
      p('Slip', u('Sticky Tar', 'Burning slows balloons.', undefined, undefined, { slow: 0.8, slowDur: 1 }), u('Tar Pit', 'Stronger slow.', undefined, undefined, { slow: 0.65, slowDur: 1 }),
        u('Blinding Smoke', 'Pulses stun briefly.', { stun: 0.25 }), u('Tar Tomb', 'Heavy slow and stun.', { stun: 0.2 }, undefined, { slow: 0.5, slowDur: 1.5 })),
    ] },
  { id: 'rod', name: 'Lightning Rod', cat: 'support', cost: 400, desc: 'Towers in range ignore disables and storm slowdown.', proj: 'none',
    look: { head: 'rod', body: '#8a8a9a', accent: '#ffe96b', glow: '#ffe96b' },
    base: { attack: 'none', range: 150, ward: 1, size: 20 },
    paths: [
      p('Grounding', u('Wide Ward', '+30 range.', { range: 30 }), u('Wider Ward', '+30 range.', { range: 30 }),
        u('Faraday Cage', '+40 range, nearby towers 10% faster.', { range: 40, buffRate: 0.1 }), u('Ward Dome', '+50 range, 15% faster towers.', { range: 50, buffRate: 0.15 })),
      p('Capacitor', u('Stored Charge', 'Zaps 1 balloon in range.', { dmg: 1, chain: 2 }, undefined, { attack: 'chain', rate: 1.6, count: 1, dmgType: 'energy' }), u('Static Bolt', '+1 damage.', { dmg: 1 }),
        u('Chain Bolt', 'Chain to 3 more, 25% faster.', { chain: 3 }, { rate: 0.75 }), u('Thunderlord', '+8 damage, zaps 3.', { dmg: 8 }, { rate: 0.7 }, { count: 3 })),
      p('Insulation', u('Rubber Grips', 'Nearby towers +1 range tier (10%).', { buffRange: 0.1 }), u('Conductive Core', '20% range.', { buffRange: 0.1 }),
        u('Lead Wiring', 'Nearby towers pop Lead.', undefined, undefined, { grantLead: true }), u('Grid Master', '+20% range, camo vision.', { buffRange: 0.1 }, undefined, { grantCamo: true })),
    ] },
  { id: 'vault', name: 'Cash Vault', cat: 'support', cost: 700, desc: 'Balloons cannot steal cash in range, and popped thieves pay a bonus. Its Interest path becomes a Reserve: it stores money, earns interest up to a cap, and you withdraw when you choose.', proj: 'none',
    look: { head: 'vault', body: '#6a6a5a', accent: '#ffd23a', glow: '#ffd23a' },
    base: { attack: 'none', range: 160, vault: 1, income: 40, size: 22 },
    paths: [
      p('Interest', u('Savings', 'Reserve: stores $70 a round at 5% interest (holds up to $500). Tap Withdraw to spend it.', undefined, undefined, { income: 0, bank: 70, interest: 0.05, bankCap: 500 }),
        u('Bonds', 'Stores $110 a round at 7% (holds $1,200).', undefined, undefined, { bank: 110, interest: 0.07, bankCap: 1200 }),
        u('Hedge Fund', 'Stores $170 a round at 9% (holds $3,000).', undefined, undefined, { bank: 170, interest: 0.09, bankCap: 3000 }),
        u('Treasury', 'Stores $260 a round at 12% (holds $7,000). Ability: Advance, a big loan repaid from later income.', undefined, undefined, { bank: 260, interest: 0.12, bankCap: 7000, ability: 'advance' })),
      p('Security', u('Wide Coverage', '+30 range.', { range: 30 }), u('Bounty', 'Thief bonus doubled.', undefined, undefined, { vault: 2 }),
        u('Armed Guards', 'Thief bonus tripled, +30 range.', { range: 30 }, undefined, { vault: 3 }), u('Fort Knox', 'Thief bonus x5, +40 range.', { range: 40 }, undefined, { vault: 5 })),
      p('Discounts', u('Bulk Orders', 'Nearby upgrades 8% cheaper (tiers 1-3).', undefined, undefined, { discount: 0.08 }), u('Trade Deals', '12% cheaper (tiers 1-3).', undefined, undefined, { discount: 0.12 }),
        u('Wholesale', '20% cheaper (tiers 1-3).', undefined, undefined, { discount: 0.2 }), u('Monopoly', '30% cheaper (tiers 1-3).', undefined, undefined, { discount: 0.3 })),
    ] },
  { id: 'chime', name: 'Wind Chime', cat: 'support', cost: 350, desc: 'Ringing pulse forces Shy balloons to rush out and knocks Sprinters into their stall.', proj: 'none',
    look: { head: 'chime', body: '#6a8a9a', accent: '#bff8ff', glow: '#bff8ff' },
    base: { attack: 'chime', range: 135, rate: 1.4, dmg: 0, camo: true, dmgType: 'normal', size: 20 },
    paths: [
      p('Resonance', u('Brighter Tone', '+25 range.', { range: 25 }), u('Rapid Ring', '25% faster.', undefined, { rate: 0.75 }),
        u('Shimmer', '+30 range, 20% faster.', { range: 30 }, { rate: 0.8 }), u('Carillon', '+40 range, 40% faster.', { range: 40 }, { rate: 0.6 })),
      p('Vibration', u('Shaking Notes', 'Pulse deals 1 damage.', { dmg: 1 }), u('Shatter Pitch', '+2 damage.', { dmg: 2 }),
        u('Piercing Pitch', 'Pops Lead. +3 damage.', { dmg: 3 }, undefined, { dmgType: 'normal' }), u('Cacophony', '+12 damage, triple vs blimps.', { dmg: 12 }, undefined, { blimpMul: 3 })),
      p('Harmony', u('Lullaby', 'Pulse slows balloons.', undefined, undefined, { slow: 0.7, slowDur: 1.5 }), u('Dazing Chime', 'Briefly stuns.', { stun: 0.3 }),
        u('Chorus', 'Nearby towers 10% faster.', { buffRate: 0.1 }), u('Symphony', 'Nearby towers 20% faster, camo vision.', { buffRate: 0.2 }, undefined, { grantCamo: true })),
    ] },

  // ───────────── NEW: counters for the cunning balloons, plus crowd control ─────────────
  { id: 'tether', name: 'Tether Pylon', cat: 'support', cost: 400, desc: 'Cuts the cord between Magnetic Pairs so popping one no longer yanks the other forward.', proj: 'none',
    look: { head: 'tether', body: '#5a6a8a', accent: '#9fd0ff', glow: '#9fd0ff' },
    base: { attack: 'tether', range: 130, rate: 1.2, dmg: 0, tether: 1, camo: true, dmgType: 'normal', size: 21 },
    paths: [
      p('Reach', u('Long Lines', '+20 range.', { range: 20 }), u('Wide Net', '+25 range.', { range: 25 }), u('Cable Web', '+30 range, 20% faster.', { range: 30 }, { rate: 0.8 }), u('Skyline', '+40 range, 40% faster.', { range: 40 }, { rate: 0.6 })),
      p('Snare', u('Tangle', 'Cut balloons are stunned briefly.', undefined, undefined, { stun: 0.4 }), u('Knot', 'Cut balloons are also slowed.', undefined, undefined, { slow: 0.6, slowDur: 2 }),
        u('Snap Back', 'Cutting deals 2 damage.', { dmg: 2 }), u('Garrote', '+6 damage, double vs blimps.', { dmg: 6 }, undefined, { blimpMul: 2 })),
      p('Rewire', u('Static Link', 'Nearby towers 8% faster.', { buffRate: 0.08 }), u('Conductive', 'Nearby towers 12% faster.', { buffRate: 0.04 }), u('Relay', 'Nearby towers +10% range.', { buffRange: 0.1, buffRate: 0.02 }),
        u('Network', 'Nearby towers 20% faster, +1 pierce, camo vision.', { buffRate: 0.06, buffPierce: 1 }, undefined, { grantCamo: true })),
    ] },
  { id: 'prismrot', name: 'Prism Rotator', cat: 'tech', cost: 550, desc: 'Refracts the shots of nearby towers so Mimic balloons cannot adapt to them. Also sharpens them.', proj: 'none',
    look: { head: 'prismrot', body: '#4a4a7a', accent: '#ffd8ff', glow: '#e8a8ff' },
    base: { attack: 'none', range: 140, prism: 1, camo: true, size: 21 },
    paths: [
      p('Spectrum', u('Red Filter', 'Nearby towers +1 damage.', { buffDmg: 1 }), u('Amber Filter', 'Nearby towers +1 damage.', { buffDmg: 0 }), u('Green Filter', '+1 more damage.', { buffDmg: 1 }), u('White Light', '+1 more damage, +10% vs blimps.', { buffDmg: 1, buffBlimp: 0.1 })),
      p('Refraction', u('Wider Beam', '+25 range.', { range: 25 }), u('Focus Lens', 'Nearby towers +6% range.', { buffRange: 0.06 }), u('Fan Out', '+30 range, +6% range.', { range: 30, buffRange: 0.06 }), u('Kaleidoscope', 'Nearby towers +1 pierce, +30 range.', { buffPierce: 1, range: 30 })),
      p('Rainbow', u('Warm Glow', 'Nearby towers 6% faster.', { buffRate: 0.06 }), u('Hot Glow', '6% faster.', { buffRate: 0.04 }), u('Full Spectrum', '8% faster, camo vision.', { buffRate: 0.04 }, undefined, { grantCamo: true }), u('Prismatic Surge', 'Nearby towers 10% faster.', { buffRate: 0.06 })),
    ] },
  { id: 'cloudnet', name: 'Cloud Net', cat: 'area', cost: 450, desc: 'Drops a patch of thick cloud on the track that slows balloons and kills Slipstream draft.', proj: 'none',
    look: { head: 'cloudnet', body: '#8a9ab0', accent: '#ffffff', glow: '#dff0ff' },
    base: { attack: 'cloud', range: 170, rate: 3.2, dmg: 0, splash: 55, slow: 0.55, slowDur: 1.2, life: 4, dmgType: 'normal', camo: true, size: 22 },
    paths: [
      p('Density', u('Thick Fog', 'Bigger, longer-lasting clouds.', { splash: 15, life: 1 }), u('Deep Bank', 'Bigger still.', { splash: 20, life: 1 }), u('Overcast', 'Huge clouds, 15% faster.', { splash: 25, life: 1.5 }, { rate: 0.85 }), u('Thunderhead', 'Massive, long-lasting, much stickier.', { splash: 30, life: 2 }, undefined, { slow: 0.35 })),
      p('Static', u('Static Cling', 'Entering balloons are briefly stunned.', undefined, undefined, { stun: 0.25 }), u('Charged Air', 'Clouds zap for 1 damage a second.', { dmg: 1 }), u('Storm Cell', '+2 damage.', { dmg: 2 }), u('Thunderclap', '+6 damage, double vs blimps.', { dmg: 6 }, undefined, { blimpMul: 2 })),
      p('Chill', u('Cold Front', 'Slows more.', undefined, undefined, { slow: 0.45 }), u('Frost Bank', 'Slows much more.', undefined, undefined, { slow: 0.35, slowDur: 1.6 }), u('Whiteout', 'Near standstill.', undefined, undefined, { slow: 0.22 }), u('Blizzard', 'Frozen solid, clouds appear 25% faster.', undefined, { rate: 0.75 }, { slow: 0.12, slowDur: 2 })),
    ] },
  { id: 'pylon', name: 'Shield Pylon', cat: 'support', cost: 500, desc: 'Gives each nearby tower a one-time shield against Sapper pulses and other disables, then recharges.', proj: 'none',
    look: { head: 'pylon', body: '#4a6aa0', accent: '#9fe8ff', glow: '#7ad0ff' },
    base: { attack: 'none', range: 150, pylon: 14, size: 21 },
    paths: [
      p('Recharge', u('Fast Cells', 'Shield recharges 3s faster.', { pylon: -3 }), u('Quick Cells', '3s faster.', { pylon: -3 }), u('Capacitors', '2s faster.', { pylon: -2 }), u('Capacitor Bank', '3s faster.', { pylon: -3 })),
      p('Reach', u('Wider Field', '+20 range.', { range: 20 }), u('Broad Field', '+25 range.', { range: 25 }), u('Huge Field', '+30 range.', { range: 30 }), u('Dome', '+40 range.', { range: 40 })),
      p('Retaliate', u('Static Shell', 'Absorbing a pulse zaps nearby balloons for 2.', { pylonZap: 2 }), u('Arc Shell', 'Zap for 6 total.', { pylonZap: 4 }), u('Overload', 'Zap for 16 total.', { pylonZap: 10 }), u('Aegis Dome', 'Towers in range ignore disables completely.', { pylonZap: 10 }, undefined, { ward: 1 })),
    ] },
  { id: 'quake', name: 'Seismic Pulser', cat: 'siege', cost: 500, desc: 'Ground pulse that hits everything in range, including Burrowers hiding underground, and drags them back into view.', proj: 'none',
    look: { head: 'quake', body: '#7a5a3a', accent: '#ffcf8a', glow: '#ffb060' },
    base: { attack: 'quake', range: 120, rate: 2.4, dmg: 2, dmgType: 'normal', size: 23 },
    paths: [
      p('Magnitude', u('Heavier Thump', '+2 damage.', { dmg: 2 }), u('Rumble', '+3 damage.', { dmg: 3 }), u('Tremor', '+5 damage.', { dmg: 5 }), u('Fault Quake', '+14 damage, double vs blimps.', { dmg: 14 }, undefined, { blimpMul: 2 })),
      p('Tremor', u('Long Waves', '+20 range.', { range: 20 }), u('Quick Drum', '20% faster.', undefined, { rate: 0.8 }), u('Wide Rolling', '+30 range, 15% faster.', { range: 30 }, { rate: 0.85 }), u('Epicenter', '+40 range, 40% faster.', { range: 40 }, { rate: 0.6 })),
      p('Aftershock', u('Jolt', 'Slows balloons caught in it.', undefined, undefined, { slow: 0.7, slowDur: 1.5 }), u('Shake', 'Briefly stuns and shoves back.', { knock: 20 }, undefined, { stun: 0.3 }), u('Rupture', 'Stuns longer, shoves further.', { knock: 20 }, undefined, { stun: 0.5 }), u('Tectonic Shift', 'Stuns for a long time, big shove.', { knock: 30 }, undefined, { stun: 0.9 })),
    ] },
  { id: 'mist', name: 'Antiseptic Mist', cat: 'area', cost: 400, desc: 'Gas cloud that scrubs Parasites off their hosts (removing their extra hit points) and wears balloons down.', proj: 'none',
    look: { head: 'mist', body: '#4a8a6a', accent: '#c8ffd8', glow: '#9affc0' },
    base: { attack: 'mist', range: 105, rate: 1.3, dmg: 1, dmgType: 'normal', camo: true, size: 21 },
    paths: [
      p('Aerosol', u('Fine Spray', '+15 range.', { range: 15 }), u('Fast Fan', '20% faster.', undefined, { rate: 0.8 }), u('Wide Plume', '+20 range, 20% faster.', { range: 20 }, { rate: 0.8 }), u('Fumigator', '+30 range, 40% faster.', { range: 30 }, { rate: 0.6 })),
      p('Toxin', u('Mild Toxin', 'Balloons burn for 1 a second.', undefined, undefined, { burnDps: 1, burnDur: 3 }), u('Strong Toxin', '+1 poison.', { burnDps: 1 }), u('Nerve Agent', '+2 poison, lasts longer.', { burnDps: 2, burnDur: 1 }), u('Plague', '+6 poison, double vs blimps.', { burnDps: 6 }, undefined, { blimpMul: 2 })),
      p('Sanitize', u('Disinfect', 'Strips camo and regrowth.', undefined, undefined, { strip: true }), u('Bleach', '+1 damage.', { dmg: 1 }), u('Quarantine', 'Slows balloons caught in it.', undefined, undefined, { slow: 0.7, slowDur: 2 }), u('Sterile Field', '+3 damage, brief stun.', { dmg: 3 }, undefined, { stun: 0.4 })),
    ] },
  { id: 'lens', name: 'Truesight Lens', cat: 'support', cost: 450, desc: 'Exposes Mirage decoys so nearby towers stop wasting shots on them. Also sharpens nearby sights.', proj: 'none',
    look: { head: 'lens', body: '#6a6a4a', accent: '#fff4a0', glow: '#ffe96b' },
    base: { attack: 'none', range: 160, lens: 1, camo: true, size: 21 },
    paths: [
      p('Focus', u('Wider Lens', '+25 range.', { range: 25 }), u('Broad Lens', '+25 range.', { range: 25 }), u('Panorama', '+30 range.', { range: 30 }), u('All-Seeing', '+40 range.', { range: 40 })),
      p('Clarity', u('Clear View', 'Nearby towers +5% range.', { buffRange: 0.05 }), u('Spotter', 'Nearby towers detect camo.', undefined, undefined, { grantCamo: true }), u('Eagle Eye', 'Nearby towers +10% range.', { buffRange: 0.05 }), u('Omniscient', 'Nearby towers +15% vs blimps.', { buffBlimp: 0.15, buffRange: 0.05 })),
      p('Insight', u('Weak Points', 'Nearby towers +1 pierce.', { buffPierce: 1 }), u('Anatomy', 'Nearby towers +1 damage.', { buffDmg: 1 }), u('Vitals', '+1 pierce.', { buffPierce: 1 }), u('Perfect Aim', '+2 damage, +20% vs blimps.', { buffDmg: 2, buffBlimp: 0.2 })),
    ] },
  { id: 'repel', name: 'Repulsor', cat: 'tech', cost: 600, desc: 'Crowd control: shoves a clump of balloons backwards along the track.', proj: 'none',
    look: { head: 'repel', body: '#3a5a8a', accent: '#8affff', glow: '#6ad8ff' },
    base: { attack: 'repel', range: 140, rate: 2.2, dmg: 0, knock: 70, splash: 50, stun: 0.25, dmgType: 'normal', size: 22 },
    paths: [
      p('Force', u('Stronger Push', '+30 push distance.', { knock: 30 }), u('Hard Push', '+40 push.', { knock: 40 }), u('Shockwave', '+60 push.', { knock: 60 }), u('Gravity Wall', '+100 push, can shove blimps further.', { knock: 100 }, undefined, { pullBlimp: true })),
      p('Field', u('Wider Field', '+20 effect radius.', { splash: 20 }), u('Broad Field', '+25 radius, +15 range.', { splash: 25, range: 15 }), u('Quick Cycle', '15% faster.', { splash: 10 }, { rate: 0.85 }), u('Wall of Force', '+40 radius, 30% faster.', { splash: 40 }, { rate: 0.7 })),
      p('Stasis', u('Brief Freeze', 'Stuns a bit longer.', { stun: 0.3 }), u('Chill', 'Also slows.', { stun: 0.1 }, undefined, { slow: 0.5, slowDur: 2 }), u('Lockdown', 'Longer stun.', { stun: 0.4 }), u('Stasis Field', 'Long stun, 4 damage.', { stun: 0.7, dmg: 4 })),
    ] },
  { id: 'paint', name: 'Target Painter', cat: 'support', cost: 450, desc: 'Tags balloons so every tower deals bonus damage to them. Marks carry over to their children.', proj: 'none',
    look: { head: 'paint', body: '#8a4a5a', accent: '#ffb0c8', glow: '#ff6a9a' },
    base: { attack: 'paint', range: 190, rate: 2.2, count: 1, mark: 0.25, life: 4, dmg: 0, dmgType: 'normal', camo: true, size: 21 },
    paths: [
      p('Potency', u('Bright Dye', 'Marks add +10% damage.', { mark: 0.1 }), u('Bold Dye', '+10% more.', { mark: 0.1 }), u('Neon Dye', '+15% more.', { mark: 0.15 }), u('Death Mark', '+25% more.', { mark: 0.25 })),
      p('Spread', u('Double Tag', 'Marks 2 balloons per shot.', { count: 1 }), u('Triple Tag', 'Marks 3.', { count: 1 }), u('Quad Tag', 'Marks 4.', { count: 1 }), u('Salvo', 'Marks 6.', { count: 2 })),
      p('Persistence', u('Stubborn Paint', 'Marks last 1.5s longer.', { life: 1.5 }), u('Slow Drying', 'Marks last 2s longer.', { life: 2 }), u('Solvent Paint', 'Marks strip camo and regrowth.', { life: 1 }, undefined, { strip: true }), u('Eternal Paint', 'Marks last 3s longer, 20% faster.', { life: 3 }, { rate: 0.8 })),
    ] },
  { id: 'keg', name: 'Powder Keg', cat: 'area', cost: 220, desc: 'One big bang: detonates when a balloon gets close, then is used up. Place it where the track bunches up.', proj: 'none',
    look: { head: 'keg', body: '#7a4a2a', accent: '#ffcf70', glow: '#ff8a2a' },
    base: { attack: 'keg', range: 70, rate: 6, dmg: 25, splash: 95, pierce: 40, charges: 1, dmgType: 'explosive', size: 20 },
    paths: [
      p('Payload', u('Bigger Charge', '+20 damage, wider blast.', { dmg: 20, splash: 10 }), u('Blasting Powder', '+40 damage.', { dmg: 40, splash: 15 }), u('Siege Powder', '+90 damage, double vs blimps.', { dmg: 90, splash: 20 }, undefined, { blimpMul: 2 }),
        u('Megaton', '+300 damage, triple vs blimps, pops explosion-proof balloons.', { dmg: 300, splash: 40 }, undefined, { blimpMul: 3, dmgType: 'normal' })),
      p('Reload', u('Second Barrel', 'Holds 2 charges.', { charges: 1 }), u('Third Barrel', 'Holds 3 charges.', { charges: 1 }), u('Fourth Barrel', '4 charges, reloads faster.', { charges: 1 }, { rate: 0.7 }), u('Arsenal', '6 charges, reloads much faster.', { charges: 2 }, { rate: 0.55 })),
      p('Salvage', u('Scrap', 'Refunds 25% of its cost when used up.', undefined, undefined, { salvage: 0.25 }), u('Reclaim', 'Refunds 40%.', undefined, undefined, { salvage: 0.4 }), u('Recycler', 'Refunds 60%.', undefined, undefined, { salvage: 0.6 }), u('Full Refund', 'Refunds 85%, sensor sees camo.', undefined, undefined, { salvage: 0.85, camo: true })),
    ] },
  { id: 'breaker', name: 'Colossus Breaker', cat: 'siege', cost: 900, desc: 'Slow heavy shot that deals a percentage of the target\'s max health. Made for blimps and bosses.', proj: 'none',
    look: { head: 'breaker', body: '#5a4a4a', accent: '#ffb090', glow: '#ff7a4a' },
    base: { attack: 'breaker', range: 260, rate: 4.5, dmg: 30, pct: 0.03, dmgType: 'normal', size: 25 },
    paths: [
      p('Mass', u('Dense Slug', '+1% max-health damage.', { pct: 0.01 }), u('Heavy Slug', '+1.5% max-health.', { pct: 0.015 }), u('Titan Slug', '+2% max-health.', { pct: 0.02 }), u('World Ender', '+3% max-health.', { pct: 0.03 })),
      p('Loading', u('Quick Breech', '15% faster.', undefined, { rate: 0.85 }), u('Long Barrel', '+30 range.', { range: 30 }), u('Autoloader', '20% faster.', undefined, { rate: 0.8 }), u('Rapid Siege', '40% faster.', undefined, { rate: 0.6 })),
      p('Shatter', u('Cracking Shell', '+10 damage to Ceramic-class.', { ceramicBonus: 10 }), u('Piercing Core', '+40 damage.', { dmg: 40 }), u('Giant Slayer', 'Double damage vs blimps.', undefined, undefined, { blimpMul: 2 }), u('Colossus Slayer', '+150 damage, triple vs blimps.', { dmg: 150 }, undefined, { blimpMul: 3 })),
    ] },
  { id: 'skycrane', name: 'Skycrane', cat: 'support', cost: 1200, desc: 'A hovering rig that lifts your other towers and sets them down somewhere new. Tap its ability, pick a tower, pick a clear spot. Long cooldown.', proj: 'none',
    look: { head: 'skycrane', body: '#5a6a7a', accent: '#ffd27a', glow: '#ffd27a' },
    base: { attack: 'none', range: 150, rate: 1, dmg: 0, camo: true, ability: 'relocate', relocN: 1, size: 23 },
    paths: [
      p('Haul', u('Twin Hook', 'Moves 2 towers per use.', { relocN: 1 }), u('Triple Hook', 'Moves 3 towers per use.', { relocN: 1 }), u('Cargo Net', 'Moves 4 towers per use.', { relocN: 1 }), u('Grand Lift', 'Moves 6 towers per use.', { relocN: 2 })),
      p('Turnaround', u('Quick Winch', 'Cooldown 15% shorter.', undefined, undefined, { relocCd: 0.85 }), u('Fast Pulley', 'Cooldown 30% shorter.', undefined, undefined, { relocCd: 0.7 }), u('Gantry Motor', 'Cooldown 45% shorter.', undefined, undefined, { relocCd: 0.55 }), u('Hyper Winch', 'Cooldown 60% shorter.', undefined, undefined, { relocCd: 0.4 })),
      p('Touchdown', u('Soft Landing', 'Moved towers attack 2x faster for 4s.', { relocBoost: 4 }), u('Shock Landing', 'Boost lasts 8s.', { relocBoost: 4 }), u('Rig Lights', 'Boost lasts 12s. Nearby towers 8% faster.', { relocBoost: 4, buffRate: 0.08 }), u('Launch Pad', 'Boost lasts 20s. Nearby towers 15% faster.', { relocBoost: 8, buffRate: 0.07 })),
    ] },
  { id: 'relay', name: 'Cooldown Relay', cat: 'support', cost: 650, desc: 'Towers and heroes in range recharge their abilities faster. Upgrades add a short overcharge after each ability use.', proj: 'none',
    look: { head: 'relay', body: '#4a5a7a', accent: '#8fe8ff', glow: '#8fe8ff' },
    base: { attack: 'none', range: 150, rate: 1, dmg: 0, camo: true, haste: 0.2, size: 21 },
    paths: [
      p('Tempo', u('Quickened', 'Recharge 30% faster.', { haste: 0.1 }), u('Rapid Cycle', 'Recharge 40% faster.', { haste: 0.1 }), u('Time Loop', 'Recharge 55% faster.', { haste: 0.15 }), u('Perpetual Motion', 'Recharge 80% faster.', { haste: 0.25 })),
      p('Reach', u('Wide Signal', '+25 range.', { range: 25 }), u('Long Signal', '+30 range.', { range: 30 }), u('Broadcast', '+40 range.', { range: 40 }), u('Everywhere', '+70 range.', { range: 70 })),
      p('Overdrive', u('Afterburn', 'Towers attack 2x faster for 3s after using an ability.', undefined, undefined, { relayBoost: 3 }), u('Afterglow', 'Boost lasts 5s.', { relayBoost: 2 }), u('Surge', 'Boost lasts 8s.', { relayBoost: 3 }), u('Overclocked', 'Boost lasts 12s.', { relayBoost: 4 })),
    ] },
  { id: 'lifeline', name: 'Lifeline Net', cat: 'support', cost: 900, desc: 'Restores lives every few rounds and softens leaks. A safety net for runs that go wrong.', proj: 'none',
    look: { head: 'lifeline', body: '#6a4a5a', accent: '#ff9ab8', glow: '#ff7a9a' },
    base: { attack: 'none', range: 120, rate: 1, dmg: 0, camo: true, heal: 2, healEvery: 5, size: 21 },
    paths: [
      p('Mending', u('Stitching', 'Heals 3 lives each time.', { heal: 1 }), u('Patchwork', 'Heals 5 lives.', { heal: 2 }), u('Restoration', 'Heals 8 lives.', { heal: 3 }), u('Second Wind', 'Heals 14 lives.', { heal: 6 })),
      p('Rhythm', u('Steady Beat', 'Heals every 4 rounds.', undefined, undefined, { healEvery: 4 }), u('Quick Pulse', 'Heals every 3 rounds.', undefined, undefined, { healEvery: 3 }), u('Heartbeat', 'Heals every 2 rounds.', undefined, undefined, { healEvery: 2 }), u('Constant Care', 'Heals every round.', undefined, undefined, { healEvery: 1 })),
      p('Cushion', u('Padding', 'Leaks cost 10% fewer lives.', undefined, undefined, { leakCut: 0.1 }), u('Airbag', 'Leaks cost 20% fewer.', undefined, undefined, { leakCut: 0.2 }), u('Shock Absorbers', 'Leaks cost 30% fewer.', undefined, undefined, { leakCut: 0.3 }), u('Safety Harness', 'Leaks cost 45% fewer.', undefined, undefined, { leakCut: 0.45 })),
    ] },
  { id: 'decoy', name: 'Decoy Banner', cat: 'support', cost: 500, desc: 'A taunting banner: towers that can reach a balloon near it shoot that balloon first, whatever their targeting says.', proj: 'none',
    look: { head: 'decoy', body: '#7a4a3a', accent: '#ff8a5a', glow: '#ff8a5a' },
    base: { attack: 'none', range: 150, rate: 1, dmg: 0, camo: true, taunt: 1, size: 21 },
    paths: [
      p('Reach', u('Taller Pole', '+25 range.', { range: 25 }), u('Bigger Flag', '+30 range.', { range: 30 }), u('Wide Banner', '+40 range.', { range: 40 }), u('Grand Standard', '+60 range.', { range: 60 })),
      p('Rally', u('Cheer', 'Nearby towers 4% faster.', { buffRate: 0.04 }), u('Chant', 'Nearby towers 7% faster.', { buffRate: 0.03 }), u('War Cry', 'Nearby towers 10% faster.', { buffRate: 0.03 }), u('Battle Hymn', 'Nearby towers 15% faster.', { buffRate: 0.05 })),
      p('Lookout', u('Spyglass', 'Nearby towers +6% range.', { buffRange: 0.06 }), u('Far Sight', 'Nearby towers +12% range.', { buffRange: 0.06 }), u('Hawk Eyes', 'Nearby towers detect camo.', undefined, undefined, { grantCamo: true }), u('Marksman Flag', 'Nearby towers +1 damage and +1 pierce.', { buffDmg: 1, buffPierce: 1 })),
    ] },
  { id: 'forecaster', name: 'Forecaster', cat: 'support', cost: 600, desc: 'Shows the next two rounds in full between waves, so you can plan builds ahead. Upgrades look further ahead and pay a scouting bonus.', proj: 'none',
    look: { head: 'forecaster', body: '#4a4a7a', accent: '#c8a8ff', glow: '#c8a8ff' },
    base: { attack: 'none', range: 140, rate: 1, dmg: 0, camo: true, foresight: 2, size: 21 },
    paths: [
      p('Lookahead', u('Third Sight', 'Shows 3 rounds ahead.', { foresight: 1 }), u('Fourth Sight', 'Shows 4 rounds ahead.', { foresight: 1 }), u('Far Sight', 'Shows 5 rounds ahead.', { foresight: 1 }), u('Prophecy', 'Shows 6 rounds ahead.', { foresight: 1 })),
      p('Bounty', u('Scout Fee', 'Pays $20 after every round.', { income: 20 }), u('Survey Pay', 'Pays $35 per round.', { income: 15 }), u('Intel Contract', 'Pays $60 per round.', { income: 25 }), u('Oracle Retainer', 'Pays $110 per round.', { income: 50 })),
      p('Briefing', u('Field Notes', 'Nearby towers +5% range.', { buffRange: 0.05 }), u('Threat Brief', 'Nearby towers deal 20% more to blimps.', undefined, undefined, { buffBlimp: 0.2 }), u('War Room', 'Nearby towers +1 damage.', { buffDmg: 1 }), u('Grand Strategy', 'Nearby towers 10% faster, blimp damage +50%.', { buffRate: 0.1 }, undefined, { buffBlimp: 0.5 })),
    ] },
  { id: 'yard', name: 'Salvage Yard', cat: 'support', cost: 700, desc: 'Sell towers for a bigger refund and a flat bonus per sale. Makes rebuilding and rearranging cheap.', proj: 'none',
    look: { head: 'yard', body: '#6a5a3a', accent: '#ffcf70', glow: '#ffcf70' },
    base: { attack: 'none', range: 140, rate: 1, dmg: 0, camo: true, refund: 0.8, size: 22 },
    paths: [
      p('Refund', u('Fair Trade', 'Sales refund 85%.', { refund: 0.05 }), u('Good Deal', 'Sales refund 90%.', { refund: 0.05 }), u('Full Credit', 'Sales refund 95%.', { refund: 0.05 }), u('Total Recall', 'Refunds stay at the 95% cap, and every sale pays $100 more.', { scrapPay: 100 })),
      p('Scrap', u('Loose Change', '+$20 on every sale.', { scrapPay: 20 }), u('Spare Parts', '+$50 on every sale.', { scrapPay: 30 }), u('Scrap Metal', '+$100 on every sale.', { scrapPay: 50 }), u('Salvage Rights', '+$200 on every sale.', { scrapPay: 100 })),
      p('Wholesale', u('Trade Rates', 'Upgrades near it cost 4% less (tiers 1-3).', undefined, undefined, { discount: 0.04 }), u('Bulk Rates', 'Upgrades near it cost 7% less (tiers 1-3).', undefined, undefined, { discount: 0.07 }), u('Contractor Rates', 'Upgrades near it cost 10% less (tiers 1-3).', undefined, undefined, { discount: 0.1 }), u('Owner Rates', 'Upgrades near it cost 15% less (tiers 1-3).', undefined, undefined, { discount: 0.15 })),
    ] },
  { id: 'scatter', name: 'Scattergun', cat: 'ranged', cost: 340, desc: 'Short-range shotgun: five pellets per blast. Ruthless where the track bunches up and bends, useless from far away.', proj: 'bullet',
    look: { head: 'scatter', body: '#6a4a3a', accent: '#ffd070', glow: '#ffe090' },
    base: { range: 125, rate: 1.0, dmg: 1, pierce: 2, count: 5, spread: 0.55, projSpeed: 900, life: 0.22 },
    paths: [
      p('Gauge', u('Heavy Shot', '+1 damage.', { dmg: 1 }), u('Slug Rounds', '+1 damage, +1 pierce.', { dmg: 1, pierce: 1 }),
        u('Dragon Shot', 'Pellets set balloons alight.', { dmg: 1 }, undefined, { burnDps: 2, burnDur: 2 }),
        u('Cannonade', '+4 damage, +25 range, triple damage vs blimps.', { dmg: 4, range: 25, pierce: 2 }, undefined, { blimpMul: 3 })),
      p('Choke', u('Wide Pattern', '+2 pellets.', undefined, undefined, { count: 2 }), u('Double Barrel', 'Fires 20% faster, +2 pellets.', undefined, { rate: 0.8 }, { count: 2 }),
        u('Triple Barrel', '+4 pellets.', undefined, undefined, { count: 4 }), u('Wall of Lead', '+8 pellets, 30% faster, +15 range.', { range: 15 }, { rate: 0.7 }, { count: 8 })),
      p('Rig', u('Quick Pump', '20% faster.', undefined, { rate: 0.8 }), u('Scope', '+25 range.', { range: 25 }), u('Night Sight', 'Sees camo.', undefined, undefined, { camo: true }),
        u('Stopping Power', 'Pellets briefly stun, +1 pierce.', { pierce: 1, stun: 0.5 })),
    ] },
];

const TIER_MUL = [0.5, 1.0, 2.4, 6.5];
const PATH_MUL = [1, 0.95, 1.05];
for (const t of T) {
  t.paths.forEach((path, pi) => path.ups.forEach((up, ti) => {
    up.cost = Math.round((t.cost * TIER_MUL[ti] * PATH_MUL[pi]) / 5) * 5;
  }));
}

/** Towers are drawn and collide 20% larger than their authored size. */
export const UNIT_SCALE = 1.2;
for (const t of T) t.base.size = (t.base.size ?? 22) * UNIT_SCALE;
export const TOWERS: Record<string, TowerDef> = Object.fromEntries(T.map((t) => [t.id, t]));
export const TOWER_LIST = T;

export const MAX_TIER = 4;
/** Sell refund ceiling for Salvage Yards, and the last upgrade tier an aura discount can reach (tiers 1-3; tier 4 and Legends are never discounted). */
export const REFUND_CAP = 0.95;
export const DISCOUNT_TIER_CAP = 3;
export const SECOND_PATH_MAX = 2;

/** Upgrade rule: one path may go to tier 4; one other path to tier 2; the third stays 0. */
export const LEGEND_TIER = 5;
const LEGEND_FLAVOUR = ['Raw power: damage x2.5 and even more splash and burn.', 'Tempo: attacks 45% faster.', 'Reach: +20% range and extra pierce.'];
/** The Legend upgrade (tier 5) of a maxed path. Built from the tower's own numbers so every tower has one. */
export function legendOf(def: TowerDef, path: number): UpgradeDef {
  const cap = def.paths[path].ups[MAX_TIER - 1];
  return { name: 'Legend: ' + cap.name, desc: 'LEGEND (one per tower type per game). Damage x2, 30% faster, +12% range, and a path bonus. ' + LEGEND_FLAVOUR[path], cost: Math.round(cap.cost * 2.5 / 50) * 50 };
}
/** The upgrade a path offers at a given tier, including the Legend after tier 4. */
export function upAt(def: TowerDef, path: number, tier: number): UpgradeDef | undefined {
  return tier === MAX_TIER ? legendOf(def, path) : def.paths[path].ups[tier];
}
function applyLegend(s: Stats, path: number) {
  if (s.dmg > 0) s.dmg = Math.ceil(s.dmg * (path === 0 ? 2.5 : 2));
  if (s.rate > 0) s.rate *= path === 1 ? 0.55 : 0.7;
  s.range = Math.round(s.range * (path === 2 ? 1.2 : 1.12));
  if (s.pierce > 1) s.pierce += path === 2 ? 5 : 3;
  if (s.splash > 0) s.splash *= path === 0 ? 1.5 : 1.3;
  if (s.burnDps > 0) s.burnDps *= path === 0 ? 2.2 : 1.6;
  if (s.slow < 1) s.slow = Math.max(0.15, s.slow * 0.8);
  if (s.stun > 0) s.stun *= 1.4;
  if (s.chain > 0) s.chain += 3;
  if (s.drones > 0) s.drones += 2;
  if (s.count > 1) s.count += 1;
  if (s.income > 0) s.income = Math.round(s.income * 1.6);
  if (s.crop > 0) s.crop = Math.round(s.crop * 1.6);
  if (s.bank > 0) { s.bank = Math.round(s.bank * 1.6); s.bankCap = Math.round(s.bankCap * 1.6); }
  if (s.buffDmg > 0) s.buffDmg *= 1.5;
  if (s.buffRate > 0) s.buffRate *= 1.4;
  if (s.buffRange > 0) s.buffRange *= 1.4;
  if (s.buffPierce > 0) s.buffPierce += 1;
  if (s.discount > 0) s.discount = Math.min(0.5, s.discount * 1.4);
  if (s.auraSlow < 1) s.auraSlow = Math.max(0.2, s.auraSlow * 0.8);
}
export function canUpgrade(tiers: number[], path: number): { ok: boolean; reason?: string } {
  const cur = tiers[path];
  if (cur === MAX_TIER) return tiers.some((x) => x >= LEGEND_TIER) ? { ok: false, reason: 'One Legend path per tower' } : { ok: true };
  if (cur > MAX_TIER) return { ok: false, reason: 'Legend reached' };
  const next = tiers.slice(); next[path]++;
  const used = next.filter((x) => x > 0).length;
  if (used > 2) return { ok: false, reason: 'Only two paths allowed' };
  const over2 = next.filter((x) => x > SECOND_PATH_MAX).length;
  if (over2 > 1) return { ok: false, reason: 'Other path capped at 2' };
  return { ok: true };
}

export function computeStats(def: TowerDef, tiers: number[]): Stats {
  const s: Stats = { ...DEFAULT_STATS, ...def.base } as Stats;
  const sets: Partial<Stats>[] = [];
  // apply in tier order so later tiers win
  for (let ti = 0; ti < MAX_TIER; ti++) {
    for (let pi = 0; pi < 3; pi++) {
      if (tiers[pi] > ti) {
        const up = def.paths[pi].ups[ti];
        if (up.set) Object.assign(s, up.set);
        if (up.add) for (const k in up.add) (s as any)[k] += (up.add as any)[k];
        if (up.mul) for (const k in up.mul) (s as any)[k] *= (up.mul as any)[k];
        if (up.set) sets.push(up.set);
      }
    }
  }
  // blimpMul sets combine multiplicatively when two paths both set it
  for (let pi = 0; pi < 3; pi++) if (tiers[pi] >= LEGEND_TIER) applyLegend(s, pi);
  const bm = sets.filter((x) => x.blimpMul).map((x) => x.blimpMul!);
  if (bm.length > 1) s.blimpMul = bm.reduce((a, b) => a * b, 1);
  return s;
}
