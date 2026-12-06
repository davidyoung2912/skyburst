export type EventKind = 'penalty' | 'reward' | 'mixed';

export interface EventDef {
  id: string; name: string; icon: string; kind: EventKind; color: string;
  minRound: number;
  dur: number;          // seconds (never outlives the round)
  blurb: string;        // one-line effect, shown on the HUD
  tip: string;          // how to play around it (Almanac)
  group: 'Weather' | 'Towers' | 'Balloons' | 'Map';
}

export const EVENTS: EventDef[] = [
  // ── Weather ──
  { id: 'fog', name: 'Fog', icon: '🌫️', kind: 'mixed', color: '#c9d6e4', minRound: 4, dur: 22, group: 'Weather',
    blurb: 'Tower range −20%, balloons 10% slower', tip: 'Short-range towers and anything that sits right on the track cope best. Snipers lose reach, but balloons take longer to arrive.' },
  { id: 'heat', name: 'Heatwave', icon: '🔥', kind: 'mixed', color: '#ff9a4a', minRound: 4, dur: 22, group: 'Weather',
    blurb: 'Towers fire 15% slower, balloons 10% faster', tip: 'Slow, freeze and glue towers are worth more while it lasts. Do not rely on a single fast shooter to hold a corner.' },
  { id: 'rain', name: 'Rain', icon: '🌧️', kind: 'mixed', color: '#7aa8ff', minRound: 6, dur: 22, group: 'Weather',
    blurb: 'Burn is halved; slows and stuns last 40% longer', tip: 'Fire and burn damage is weak in the wet, but freeze, glue and stun towers become much stronger.' },
  { id: 'tailwind', name: 'Tailwind', icon: '💨', kind: 'mixed', color: '#8affd0', minRound: 5, dur: 16, group: 'Weather',
    blurb: 'Projectiles +30% faster, balloons 12% faster', tip: 'Great for slow-shot towers that normally miss. Balloons close in quickly, so watch the finish line.' },
  { id: 'eclipse', name: 'Eclipse', icon: '🌑', kind: 'penalty', color: '#b070ff', minRound: 12, dur: 24, group: 'Weather',
    blurb: 'Every balloon turns camo, tower range −15%', tip: 'Make sure at least a couple of towers can see camo before round 12. A Searchlight or any camo-sight upgrade earns its keep here.' },
  { id: 'aurora', name: 'Aurora', icon: '🌌', kind: 'reward', color: '#5affc8', minRound: 8, dur: 24, group: 'Weather',
    blurb: 'Slow, freeze and stun effects are much stronger', tip: 'The perfect moment for freeze and slow towers. Slowed balloons also bunch up for splash damage.' },
  { id: 'sandstorm', name: 'Sandstorm', icon: '🏜️', kind: 'penalty', color: '#e0b46a', minRound: 8, dur: 18, group: 'Weather',
    blurb: 'Balloons turn camo, tower range −10%', tip: 'Camo sight matters while the sand blows. Towers with long range lose a little less to the penalty.' },
  // ── Towers ──
  { id: 'surge', name: 'Power Surge', icon: '⚡', kind: 'mixed', color: '#ffe14a', minRound: 7, dur: 15, group: 'Towers',
    blurb: 'Every tower fires 25% faster, then one overheats', tip: 'Push hard while it lasts. When it ends, one random tower shuts down for 4 seconds, so do not leave a single tower guarding a gap.' },
  { id: 'static', name: 'Static Storm', icon: '🌩️', kind: 'penalty', color: '#fff7a0', minRound: 8, dur: 20, group: 'Towers',
    blurb: 'Towers randomly short out for 2s; Rods and Tesla Nets fire faster', tip: 'Lightning Rods protect nearby towers from the shocks. Tesla Nets and Rods thrive in a storm.' },
  { id: 'rust', name: 'Rust', icon: '🟠', kind: 'mixed', color: '#d0763a', minRound: 10, dur: 24, group: 'Towers',
    blurb: 'Oldest towers deal 20% less; towers built now fire 15% faster', tip: 'A good time to build something new. Fresh towers beat the rust, so reinforce with additions instead of only upgrading the old ones.' },
  { id: 'tremor', name: 'Tremor Sale', icon: '🏷️', kind: 'reward', color: '#7bffb0', minRound: 6, dur: 22, group: 'Towers',
    blurb: 'New towers cost 20% less', tip: 'The ground shakes the price tags off. Spend now on the tower you were saving for.' },
  // ── Balloons ──
  { id: 'stampede', name: 'Stampede', icon: '🐂', kind: 'penalty', color: '#ff7a7a', minRound: 6, dur: 1, group: 'Balloons',
    blurb: 'The rest of the wave splits into two tight packs', tip: 'Tight packs love splash, pierce and chain damage. The gap between the two packs is your chance to recover.' },
  { id: 'mutation', name: 'Mutation', icon: '🧬', kind: 'penalty', color: '#c08aff', minRound: 11, dur: 999, group: 'Balloons',
    blurb: 'One balloon type gains a trait for the rest of the round', tip: 'The banner names the mutated type and its new behaviour (sprinting, hopping or rewinding). Adjust your targeting for it.' },
  { id: 'lucky', name: 'Lucky Winds', icon: '🍀', kind: 'reward', color: '#6aff8a', minRound: 4, dur: 15, group: 'Balloons',
    blurb: 'Pops pay +50% cash', tip: 'Pure bonus. Pop as much as you can: area and fast-firing towers turn this into serious money.' },
  { id: 'goldfever', name: 'Gold Fever', icon: '💰', kind: 'reward', color: '#ffd23a', minRound: 5, dur: 20, group: 'Balloons',
    blurb: 'Many balloons turn gilded and drop bonus cash', tip: 'Gilded balloons shimmer. Make sure none of them leak, because the bonus only pays when you pop them.' },
  // ── Map ──
  { id: 'flood', name: 'Flood', icon: '🌊', kind: 'mixed', color: '#5ab8ff', minRound: 9, dur: 22, group: 'Map',
    blurb: 'A stretch of track floods and slows balloons by 45%', tip: 'Put your damage on the flooded stretch: balloons linger there. The banner glows on the exact section.' },
  { id: 'meteor', name: 'Meteor Shower', icon: '☄️', kind: 'mixed', color: '#ff8a3a', minRound: 9, dur: 18, group: 'Map',
    blurb: 'Meteors pop balloons but leave craters you cannot build on', tip: 'Watch the red reticles: meteors hurt balloons beneath them. Craters block building until the shower ends.' },
  { id: 'haunting', name: 'Haunting', icon: '👻', kind: 'penalty', color: '#c8b8ff', minRound: 10, dur: 28, group: 'Map',
    blurb: 'Ghosts switch towers off until you tap them', tip: 'Tap a haunted tower to scare the ghost away. Keep an eye out for the TAP! label.' },
  { id: 'supplyrain', name: 'Supply Rain', icon: '📦', kind: 'reward', color: '#ffcf70', minRound: 7, dur: 18, group: 'Map',
    blurb: 'Crates drop beside the track every few seconds', tip: 'Tap each crate before it fades: cash, a burst of fire rate, or a few lives. A good moment to keep your fingers free instead of building.' },
  { id: 'quake', name: 'Earthquake', icon: '🫨', kind: 'mixed', color: '#d0a070', minRound: 14, dur: 16, group: 'Map',
    blurb: 'Balloons stumble every few seconds; a bridge may collapse', tip: 'Stumbling balloons stop dead for a moment, so burst damage lands well. If the map has a bridge it may collapse early.' },
];

export const EVENT_BY_ID: Record<string, EventDef> = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
