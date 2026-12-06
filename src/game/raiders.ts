import type { Tower } from './engine';

/** Raiders: rare creatures that walk in from the edge of the map and mess with your towers. Tap them to pop them. */
export type RaiderKind = 'jam' | 'drain' | 'leech' | 'flicker' | 'blink' | 'bomb' | 'purse' | 'swarm' | 'king';
export interface RaiderDef {
  id: string; name: string; kind: RaiderKind; color: string; mark: string;
  hp: number; speed: number; scale: number; minRound: number; weight: number; pay: number;
  blurb: string; tip: string; faint?: boolean;
}
export interface Raider {
  uid: number; def: RaiderDef; x: number; y: number; tower: Tower; extra: Tower[]; hp: number; max: number;
  latched: boolean; flash: number; ph: number; t: number; fleeing: boolean; loot: number; tx: number; ty: number; lastN: number;
}

export const RAIDERS: RaiderDef[] = [
  { id: 'gremlin', name: 'Gremlin', kind: 'jam', color: '#5ec45e', mark: '', hp: 2, speed: 1, scale: 1, minRound: 5, weight: 10, pay: 1,
    blurb: 'Walks to a tower and jams it.', tip: 'Two taps. The tower works again the moment it pops.' },
  { id: 'sprinter', name: 'Sprinter', kind: 'jam', color: '#ffd23a', mark: '»', hp: 1, speed: 2.3, scale: 0.85, minRound: 6, weight: 7, pay: 0.8,
    blurb: 'Fast and fragile. Jams a tower within seconds.', tip: 'One tap, but you have to be quick. Watch the screen edges.' },
  { id: 'flicker', name: 'Flicker', kind: 'flicker', color: '#7ad8ff', mark: '⚡', hp: 2, speed: 1, scale: 1, minRound: 6, weight: 6, pay: 1.1,
    blurb: 'Switches its tower off and on again, every second or so.', tip: 'The tower still works half the time, so a Flicker is annoying, not deadly. Pop it when you have a gap.' },
  { id: 'pickpocket', name: 'Pickpocket', kind: 'drain', color: '#c08aff', mark: '$', hp: 2, speed: 1.1, scale: 1, minRound: 7, weight: 6, pay: 1.3,
    blurb: 'Sits on a tower and steals cash every second.', tip: 'It does not jam anything, so it is easy to ignore, and expensive to ignore.' },
  { id: 'cutpurse', name: 'Cutpurse', kind: 'purse', color: '#ff8a5a', mark: '$', hp: 2, speed: 1.5, scale: 0.95, minRound: 8, weight: 5, pay: 1,
    blurb: 'Grabs a slice of your cash and runs for the edge.', tip: 'Pop it before it escapes and you get the loot back with a bonus.' },
  { id: 'blinker', name: 'Blinker', kind: 'blink', color: '#ff7ad8', mark: '✦', hp: 3, speed: 1, scale: 1, minRound: 9, weight: 5, pay: 1.4,
    blurb: 'Dodges: when hit it lets go, teleports and picks a new tower.', tip: 'Keep tapping. It never stops being a target, but it will make you chase it.' },
  { id: 'brute', name: 'Brute', kind: 'jam', color: '#8a6a4a', mark: '', hp: 5, speed: 0.6, scale: 1.35, minRound: 10, weight: 4, pay: 2,
    blurb: 'Slow, big and stubborn. Takes five taps.', tip: 'You can see it coming for a long time. Tap it as it walks so it is nearly done when it lands.' },
  { id: 'swarmlings', name: 'Swarmlings', kind: 'swarm', color: '#9be86b', mark: '', hp: 1, speed: 1.3, scale: 0.7, minRound: 11, weight: 4, pay: 0.6,
    blurb: 'Three tiny raiders arrive together and head for three different towers.', tip: 'One tap each. Pop the closest first.' },
  { id: 'leech', name: 'Leech', kind: 'leech', color: '#d94a6a', mark: '♥', hp: 3, speed: 0.9, scale: 1.05, minRound: 12, weight: 4, pay: 1.6,
    blurb: 'Sits on a tower and drains a life every few seconds.', tip: 'It never takes your last life, but it adds up. Pop it early.' },
  { id: 'bomber', name: 'Fuse Bomber', kind: 'bomb', color: '#ff5a3a', mark: '●', hp: 2, speed: 1, scale: 1.05, minRound: 14, weight: 4, pay: 1.5,
    blurb: 'Lights a fuse on arrival and blows up, jamming every tower nearby.', tip: 'You have about seven seconds from landing. The countdown is on its back.' },
  { id: 'ghoul', name: 'Ghoul', kind: 'jam', color: '#b8c8ff', mark: '', hp: 3, speed: 1, scale: 1, minRound: 15, weight: 3, pay: 1.5, faint: true,
    blurb: 'Half see-through, so it is hard to spot against the track.', tip: 'The highlighted ring on the jammed tower shows you where to tap.' },
  { id: 'king', name: 'Raider King', kind: 'king', color: '#ffc83a', mark: '♛', hp: 8, speed: 0.75, scale: 1.7, minRound: 22, weight: 2, pay: 4,
    blurb: 'A big crowned raider. Jams its tower and the two nearest towers as well.', tip: 'Eight taps. Pop it and all three towers wake at once.' },
];
export const RAIDER_BY_ID: Record<string, RaiderDef> = Object.fromEntries(RAIDERS.map((r) => [r.id, r]));
