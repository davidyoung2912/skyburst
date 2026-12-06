// Strikes: one-shot area weapons you buy (up to 3 of each), keep in a row of buttons and fire on demand.
// This file holds the data and the icons; the effects live in engine.ts (fireStrike / stepZones) and render.ts.

export type StrikeMode = 'area' | 'sweepH' | 'sweepV' | 'screen';

export interface StrikeUp { name: string; desc: string }
export interface StrikeDef {
  id: string; name: string; desc: string; cost: number; mode: StrikeMode;
  r: number;            // blast / field radius in map pixels (0 for whole-screen strikes)
  color: string; color2: string;
  ups: [StrikeUp, StrikeUp, StrikeUp];   // tier 1 = reach, tier 2 = power, tier 3 = signature upgrade
  tag: string;          // short effect label for the card
}

export const STRIKE_MAX = 3;

export const STRIKES: StrikeDef[] = [
  { id: 'cluster', name: 'Cluster Bomb', desc: 'Pops open overhead and showers the target area with a dozen little blasts.', cost: 250, mode: 'area', r: 120, color: '#ff8a2a', color2: '#ffd23a', tag: 'Blast',
    ups: [{ name: 'Wide Dispersal', desc: '+20% radius.' }, { name: 'Fat Bomblets', desc: '+40% damage.' }, { name: 'Bomblet Overload', desc: 'Twice as many bomblets, and bigger.' }] },
  { id: 'napalm', name: 'Napalm Run', desc: 'Carpets the ground in fire for six seconds. Anything that drifts through burns.', cost: 300, mode: 'area', r: 110, color: '#ff5a1e', color2: '#ffc83a', tag: 'Burn zone',
    ups: [{ name: 'Bigger Barrels', desc: '+20% radius.' }, { name: 'Jellied Fuel', desc: '+40% burn damage.' }, { name: 'Long Burn', desc: 'Fire lasts 9 seconds and ignores wet balloons.' }] },
  { id: 'cryo', name: 'Cryo Bomb', desc: 'A flash-freeze burst. Everything caught in it stops dead for three seconds.', cost: 220, mode: 'area', r: 130, color: '#6ad0ff', color2: '#e6fbff', tag: 'Freeze',
    ups: [{ name: 'Cold Front', desc: '+20% radius.' }, { name: 'Brittle Ice', desc: 'Frozen balloons also take 4 damage.' }, { name: 'Deep Freeze', desc: 'Freeze lasts 5 seconds, blimps slowed hard.' }] },
  { id: 'rewind', name: 'Rewind Field', desc: 'A rift that runs balloon travel backwards for three seconds. Nothing goes forward in here.', cost: 400, mode: 'area', r: 140, color: '#b06aff', color2: '#7affea', tag: 'Reverse',
    ups: [{ name: 'Wider Rift', desc: '+20% radius.' }, { name: 'Swift Reverse', desc: 'Reverses 40% faster.' }, { name: 'Time Loop', desc: 'Lasts 5 seconds.' }] },
  { id: 'stasis', name: 'Stasis Bubble', desc: 'Holds balloons motionless for five seconds, ripe for your towers to pick off.', cost: 350, mode: 'area', r: 130, color: '#8fe8ff', color2: '#ffffff', tag: 'Hold',
    ups: [{ name: 'Big Bubble', desc: '+20% radius.' }, { name: 'Pressure Seal', desc: 'Held balloons take 25% more damage from towers.' }, { name: 'Long Hold', desc: 'Lasts 8 seconds.' }] },
  { id: 'thunder', name: 'Thunder Strike', desc: 'Calls down chain lightning on the toughest balloons in the area.', cost: 380, mode: 'area', r: 170, color: '#9ad0ff', color2: '#fff7a0', tag: 'Lightning',
    ups: [{ name: 'Long Arc', desc: '+20% radius.' }, { name: 'High Voltage', desc: '+40% damage.' }, { name: 'Storm Front', desc: 'Strikes 50% more targets and stuns them.' }] },
  { id: 'emp', name: 'EMP Burst', desc: 'Strips shields, camo and regrowth from everything in range, and shorts it out for two seconds.', cost: 280, mode: 'area', r: 180, color: '#4ad8ff', color2: '#fff', tag: 'Strip',
    ups: [{ name: 'Wide Pulse', desc: '+20% radius.' }, { name: 'Long Circuit', desc: 'Stun lasts 3.5 seconds.' }, { name: 'Overload', desc: 'Also cripples armour and ends magnet pull.' }] },
  { id: 'singularity', name: 'Singularity', desc: 'A tiny black hole that crawls balloons to a halt, grinds them down, then collapses with a bang.', cost: 600, mode: 'area', r: 150, color: '#8a3aff', color2: '#e0b0ff', tag: 'Crush',
    ups: [{ name: 'Event Horizon', desc: '+20% radius.' }, { name: 'Dense Core', desc: '+40% damage, including the collapse.' }, { name: 'Hawking Burst', desc: 'Lasts 6 seconds with a much bigger collapse.' }] },
  { id: 'pinata', name: 'Piñata Bomb', desc: 'Candy-coloured, mostly harmless, and pays $12 for every balloon it pops.', cost: 260, mode: 'area', r: 130, color: '#ff6ac8', color2: '#ffe066', tag: 'Cash',
    ups: [{ name: 'Party Size', desc: '+20% radius.' }, { name: 'Big Confetti', desc: '+60% damage.' }, { name: 'Jackpot', desc: 'Pays $25 per pop.' }] },
  { id: 'shove', name: 'Shove Wave', desc: 'A heavy shockwave that shoves balloons back along the track a long way.', cost: 200, mode: 'area', r: 160, color: '#7aeaff', color2: '#ffffff', tag: 'Knockback',
    ups: [{ name: 'Wide Wave', desc: '+20% radius.' }, { name: 'Hard Shove', desc: 'Pushes back 40% further.' }, { name: 'Tsunami', desc: 'Shoves blimps full distance too and stuns for 1 second.' }] },
  { id: 'carpet', name: 'Carpet Bomber', desc: 'A bomber sweeps the whole width of the map along the line you choose, carpeting a wide band.', cost: 650, mode: 'sweepH', r: 60, color: '#ff9a3a', color2: '#ffe27a', tag: 'Sweep',
    ups: [{ name: 'Wider Band', desc: '+20% band width.' }, { name: 'Heavy Payload', desc: '+40% damage.' }, { name: 'Wing Escort', desc: 'A second bomber flies the line back.' }] },
  { id: 'sunbeam', name: 'Sunbeam Laser', desc: 'An orbital laser sheet sweeps down the map along the column you choose, burning everything it touches.', cost: 800, mode: 'sweepV', r: 48, color: '#fff3a0', color2: '#ff8a3a', tag: 'Sweep',
    ups: [{ name: 'Fat Beam', desc: '+20% beam width.' }, { name: 'Focused Lens', desc: '+40% damage.' }, { name: 'Twin Beams', desc: 'A second beam follows in a mirror sweep.' }] },
  { id: 'nuke', name: 'Tactical Nuke', desc: 'One enormous blast that hits every balloon on the map. Blimps lose a fifth of their health.', cost: 2200, mode: 'screen', r: 0, color: '#ffd23a', color2: '#ff3a1a', tag: 'Whole map',
    ups: [{ name: 'Bigger Yield', desc: '+25% damage.' }, { name: 'Fallout', desc: 'Leaves every balloon burning for 5 seconds.' }, { name: 'Megaton', desc: 'Blimps lose 30% of their health instead.' }] },
  { id: 'whiteout', name: 'Whiteout', desc: 'A freak blizzard sweeps the whole map: every balloon freezes for two and a half seconds.', cost: 1100, mode: 'screen', r: 0, color: '#bff4ff', color2: '#ffffff', tag: 'Whole map',
    ups: [{ name: 'Long Winter', desc: 'Freezes for 4 seconds.' }, { name: 'Hard Frost', desc: 'Frozen balloons take 6 damage.' }, { name: 'Permafrost', desc: 'Balloons stay slowed for 6 seconds after thawing.' }] },
  { id: 'meteors', name: 'Meteor Shower', desc: 'Ten flaming rocks drop across the map over three seconds, each leaving a crater of damage.', cost: 1600, mode: 'screen', r: 0, color: '#ff7a2a', color2: '#ffe0a0', tag: 'Whole map',
    ups: [{ name: 'Bigger Rocks', desc: '+25% impact radius.' }, { name: 'Dense Iron', desc: '+40% damage.' }, { name: 'Extinction Event', desc: 'Sixteen meteors instead of ten.' }] },
];

export const STRIKE_BY_ID: Record<string, StrikeDef> = Object.fromEntries(STRIKES.map((s) => [s.id, s]));

/** Upgrade price for the next tier (0-based tier currently owned). */
export const strikeUpCost = (d: StrikeDef, tier: number) => Math.round((d.cost * [0.6, 0.9, 1.4][tier]) / 5) * 5;
export const strikeRadius = (d: StrikeDef, tier: number) => d.r * (1 + (tier >= 1 ? 0.2 : 0));
export const strikePower = (tier: number) => 1 + (tier >= 2 ? 0.4 : 0);

// ───────── icons ─────────
const cache = new Map<string, string>();
type C = CanvasRenderingContext2D;

function glyph(x: C, id: string, c1: string, c2: string) {
  x.lineCap = 'round'; x.lineJoin = 'round';
  const ln = (x0: number, y0: number, x1: number, y1: number, w = 3, col = '#fff') => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };
  const circ = (cx: number, cy: number, r: number, fill: string, stroke?: string, w = 2) => { x.beginPath(); x.arc(cx, cy, r, 0, 6.28); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = w; x.stroke(); } };
  const poly = (pts: number[][], fill: string, stroke?: string) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fillStyle = fill; x.fill(); if (stroke) { x.strokeStyle = stroke; x.lineWidth = 2; x.stroke(); } };
  switch (id) {
    case 'cluster': circ(0, -2, 10, '#2a2c36', '#fff'); ln(0, -12, 0, -17, 3, '#ffd23a'); for (const [a, b] of [[-15, 10], [15, 10], [0, 16], [-8, 14], [8, 14]]) circ(a, b, 4.2, c1, '#fff', 1.5); break;
    case 'napalm': poly([[0, -19], [8, -6], [14, 4], [10, 15], [0, 19], [-10, 15], [-14, 4], [-7, -5], [-3, -10]], c1, '#fff'); poly([[0, -4], [6, 6], [4, 14], [0, 16], [-5, 12], [-5, 4]], c2); break;
    case 'cryo': for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; ln(Math.cos(a) * 18, Math.sin(a) * 18, -Math.cos(a) * 18, -Math.sin(a) * 18, 3, '#fff'); } for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; ln(Math.cos(a) * 12, Math.sin(a) * 12, Math.cos(a + 0.5) * 17, Math.sin(a + 0.5) * 17, 2, '#e6fbff'); ln(Math.cos(a) * 12, Math.sin(a) * 12, Math.cos(a - 0.5) * 17, Math.sin(a - 0.5) * 17, 2, '#e6fbff'); } break;
    case 'rewind': x.strokeStyle = '#fff'; x.lineWidth = 3.5; x.beginPath(); x.arc(0, 0, 13, -2.4, 2.9); x.stroke(); poly([[-16, -8], [-8, -14], [-8, -2]], '#fff'); poly([[-2, -5], [-2, 5], [-9, 0]], c2); poly([[5, -5], [5, 5], [-2, 0]], c2); break;
    case 'stasis': circ(0, 0, 17, 'rgba(255,255,255,0.18)', '#fff', 3); x.fillStyle = '#fff'; x.fillRect(-8, -9, 5.5, 18); x.fillRect(3, -9, 5.5, 18); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2; x.beginPath(); x.arc(-5, -6, 11, 3.6, 4.5); x.stroke(); break;
    case 'thunder': poly([[4, -20], [-10, 2], [-1, 2], [-5, 20], [11, -4], [2, -4], [8, -20]], c2, '#fff'); break;
    case 'emp': circ(0, 0, 4, '#fff'); for (let i = 1; i <= 3; i++) { x.strokeStyle = i === 3 ? c1 : '#fff'; x.globalAlpha = 1 - i * 0.18; x.lineWidth = 2.5; x.beginPath(); x.arc(0, 0, i * 6, 0, 6.28); x.stroke(); } x.globalAlpha = 1; for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; ln(Math.cos(a) * 14, Math.sin(a) * 14, Math.cos(a) * 20, Math.sin(a) * 20, 2.5, c2); } break;
    case 'singularity': circ(0, 0, 7, '#05010c', '#fff', 2); for (let k = 0; k < 3; k++) { x.strokeStyle = k % 2 ? c2 : '#fff'; x.lineWidth = 2.5; x.beginPath(); for (let a = 0; a < 4.2; a += 0.2) { const r = 8 + a * 3 + k * 0.1; const aa = a + k * 2.09; x.lineTo(Math.cos(aa) * r, Math.sin(aa) * r); } x.stroke(); } break;
    case 'pinata': poly([[0, -17], [5, -6], [17, -6], [8, 2], [11, 14], [0, 8], [-11, 14], [-8, 2], [-17, -6], [-5, -6]], c1, '#fff'); circ(0, -2, 4, c2); for (const [a, b, col] of [[-16, 12, '#4ad8ff'], [15, 14, '#7aff9a'], [-3, 18, '#ffd23a']] as [number, number, string][]) { x.fillStyle = col; x.fillRect(a - 2, b - 2, 4, 4); } break;
    case 'shove': for (let i = 0; i < 3; i++) { x.strokeStyle = i === 0 ? '#fff' : c2; x.lineWidth = 3.5; x.beginPath(); x.moveTo(-14 + i * 9, -12); x.lineTo(-6 + i * 9, 0); x.lineTo(-14 + i * 9, 12); x.stroke(); } x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2; x.beginPath(); x.arc(16, 0, 14, -1, 1); x.stroke(); break;
    case 'carpet': poly([[-18, -6], [10, -6], [18, -2], [10, 2], [-18, 2], [-14, -2]], '#e8ecf4', '#2a2c36'); poly([[-4, -6], [-10, -14], [-2, -14], [4, -6]], c2); for (const [a, b] of [[-12, 10], [-2, 14], [8, 10], [16, 15]]) circ(a, b, 3.2, '#2a2c36', c1, 1.5); break;
    case 'sunbeam': circ(0, -12, 7, c1, '#fff', 2); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; ln(Math.cos(a) * 10, -12 + Math.sin(a) * 10, Math.cos(a) * 14, -12 + Math.sin(a) * 14, 2, c1); } x.fillStyle = 'rgba(255,243,160,.9)'; x.fillRect(-4, -5, 8, 24); x.fillStyle = '#fff'; x.fillRect(-1.5, -5, 3, 24); break;
    case 'nuke': circ(0, -6, 12, c1, '#fff', 2); circ(-9, 0, 7, c2); circ(9, 0, 7, c2); poly([[-5, 2], [5, 2], [3, 18], [-3, 18]], '#8a5a3a', '#fff'); x.fillStyle = '#fff'; x.fillRect(-14, 17, 28, 3); break;
    case 'whiteout': x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(-17, -15, 34, 30); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; ln(Math.cos(a) * 12, Math.sin(a) * 12, -Math.cos(a) * 12, -Math.sin(a) * 12, 2.5, c1); } circ(0, 0, 3, '#fff'); break;
    case 'meteors': for (const [a, b, s] of [[-6, -6, 1], [8, 2, 0.8], [-12, 10, 0.7]] as [number, number, number][]) { ln(a - 14 * s, b - 14 * s, a, b, 5 * s, c2); circ(a, b, 6 * s, c1, '#fff', 1.5); } break;
    default: circ(0, 0, 10, '#fff');
  }
}

/** A distinct 96px icon for every strike: coloured disc, bright rim and a glyph. */
export function strikeIcon(id: string, px = 64): string {
  const key = id + px;
  const hit = cache.get(key); if (hit) return hit;
  const d = STRIKE_BY_ID[id];
  const cv = document.createElement('canvas'); cv.width = cv.height = px;
  const x = cv.getContext('2d')!;
  const k = px / 60; x.scale(k, k); x.translate(30, 30);
  const g = x.createRadialGradient(-8, -10, 4, 0, 0, 29);
  g.addColorStop(0, d.color2); g.addColorStop(0.55, d.color); g.addColorStop(1, '#1a1030');
  x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.arc(2, 4, 27, 0, 6.28); x.fill();
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, 27, 0, 6.28); x.fill();
  x.strokeStyle = d.mode === 'screen' ? '#ffe27a' : '#fff'; x.lineWidth = d.mode === 'screen' ? 3.5 : 2.5; x.beginPath(); x.arc(0, 0, 27, 0, 6.28); x.stroke();
  if (d.mode === 'screen') { x.strokeStyle = 'rgba(255,226,122,.55)'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, 23, 0, 6.28); x.stroke(); }
  x.save(); x.scale(0.95, 0.95); glyph(x, id, d.color, d.color2); x.restore();
  x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.ellipse(-8, -19, 16, 7, -0.5, 0, 6.28); x.fill();
  x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, 25.5, 0.3, 2.8); x.stroke();
  const url = cv.toDataURL(); cache.set(key, url); return url;
}
