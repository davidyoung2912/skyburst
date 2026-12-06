// Field units: Summons (mobile, patrol the track) and Engineering (structures that block, slow, reroute and earn).
// Data + procedural art live here; behaviour is in engine.ts (updateField) and drawing hooks in render.ts.

export type FieldKind = 'summon' | 'eng';
export interface FieldUp { name: string; desc: string }
export interface FieldDef {
  id: string; kind: FieldKind; name: string; desc: string; cost: number; onTrack: boolean;
  color: string; color2: string; tag: string; max: number; r: number;   // r = effect radius (px)
  ups: [FieldUp, FieldUp, FieldUp];
}

export const FIELD: FieldDef[] = [
  // ───── Summons ─────
  { id: 'jeep', kind: 'summon', name: 'Dart Jeep', desc: 'Patrols the track at speed and plinks balloons with a roof-mounted dart gun. Fully insured. Probably.', cost: 450, onTrack: true, color: '#7ac24a', color2: '#d8f0a0', tag: 'Shoots', max: 3, r: 190,
    ups: [{ name: 'Rally Tires', desc: 'Fires 30% faster, +20% range.' }, { name: 'Hardened Darts', desc: '+50% damage.' }, { name: 'Twin Guns', desc: 'Shoots two balloons at once.' }] },
  { id: 'cart', kind: 'summon', name: 'Runaway Minecart', desc: 'Nobody is driving. It rattles up and down the track, bowling over everything it touches.', cost: 400, onTrack: true, color: '#c88a4a', color2: '#ffd9a0', tag: 'Rams', max: 3, r: 40,
    ups: [{ name: 'Downhill Grade', desc: '+35% speed.' }, { name: 'Spiked Bumper', desc: '+60% damage.' }, { name: 'Flaming Wheels', desc: 'Sets everything it hits on fire.' }] },
  { id: 'decoy', kind: 'summon', name: 'Totally Real Balloon', desc: 'A suspiciously confident decoy. Nearby balloons dawdle around it, staring, and slow to a crawl.', cost: 300, onTrack: true, color: '#ff6a8a', color2: '#ffe0e8', tag: 'Slows', max: 3, r: 105,
    ups: [{ name: 'Louder Squeak', desc: '+25% radius.' }, { name: 'Extra Gullible', desc: 'Slows much harder.' }, { name: 'Marked For Death', desc: 'Distracted balloons take +25% damage.' }] },
  { id: 'recon', kind: 'summon', name: 'Nosy Blimp', desc: 'Drifts along the track looking at things. Reveals camo and tags balloons so towers hit harder.', cost: 500, onTrack: true, color: '#4ab8ff', color2: '#d8f2ff', tag: 'Reveals', max: 3, r: 150,
    ups: [{ name: 'Bigger Lens', desc: '+25% radius.' }, { name: 'Laser Pointer', desc: 'Tagged balloons take +25% damage.' }, { name: 'Gossip Network', desc: 'Tag effect rises to +45% and strips shields.' }] },
  { id: 'hound', kind: 'summon', name: 'Bounty Hound', desc: 'A very good boy who bites small balloons and gets paid per pop. Unionised.', cost: 420, onTrack: true, color: '#e8a850', color2: '#fff0c8', tag: 'Cash', max: 3, r: 36,
    ups: [{ name: 'Treats', desc: 'Bites 40% faster.' }, { name: 'Bounty Collar', desc: 'Pays $6 per pop.' }, { name: 'Alpha Dog', desc: 'Chomps blimps and ceramics too, $12 per pop.' }] },
  { id: 'golem', kind: 'summon', name: 'Gary the Golem', desc: 'Slow, angry, and made of rocks. Stomps the track in a wide circle every couple of seconds.', cost: 900, onTrack: true, color: '#9a9aa8', color2: '#e0e0f0', tag: 'Stomps', max: 3, r: 105,
    ups: [{ name: 'Big Boots', desc: '+25% stomp radius.' }, { name: 'Granite Fists', desc: '+60% damage.' }, { name: 'Earthquake', desc: 'Stomps twice as often and stuns for 1.2s.' }] },
  // ───── Engineering ─────
  { id: 'barricade', kind: 'eng', name: 'Questionable Barricade', desc: 'Planks, sandbags and optimism. Balloons stop and gnaw on it until it gives way.', cost: 150, onTrack: true, color: '#d8a24a', color2: '#ffe9b0', tag: 'Blocks', max: 3, r: 30,
    ups: [{ name: 'Extra Sandbags', desc: '+60% health.' }, { name: 'Barbed Wire', desc: 'Balloons chewing on it take damage.' }, { name: 'Union Contractors', desc: 'Repairs itself between rounds, double health.' }] },
  { id: 'rift', kind: 'eng', name: 'Rift Gate (Terms Apply)', desc: 'Balloons that walk in come out further back along the track. Each balloon can only be fooled once.', cost: 450, onTrack: true, color: '#9a5aff', color2: '#7affea', tag: 'Reroute', max: 3, r: 34,
    ups: [{ name: 'Longer Detour', desc: 'Sends balloons 40% further back.' }, { name: 'Double Jump', desc: 'Can fool each balloon twice.' }, { name: 'Dizzy Exit', desc: 'Balloons are stunned 1.5s after exiting.' }] },
  { id: 'tarpit', kind: 'eng', name: 'Tar Pit Stop', desc: 'A sticky patch of track. Balloons wade through at half speed and complain about it.', cost: 250, onTrack: true, color: '#3a3a4a', color2: '#9a8aff', tag: 'Slows', max: 3, r: 80,
    ups: [{ name: 'Bigger Puddle', desc: '+25% radius.' }, { name: 'Extra Sticky', desc: 'Slows to a crawl.' }, { name: 'Toxic Tar', desc: 'Balloons in it take steady damage.' }] },
  { id: 'spikes', kind: 'eng', name: 'Spike Strip Club', desc: 'A long strip of spikes. Every balloon that rolls over it gets popped a little. Limited charges.', cost: 200, onTrack: true, color: '#b8bcc8', color2: '#ffffff', tag: 'Damages', max: 3, r: 38,
    ups: [{ name: 'More Spikes', desc: '+60% charges.' }, { name: 'Serrated', desc: '+50% damage.' }, { name: 'Self-Sharpening', desc: 'Recovers charges between rounds.' }] },
  { id: 'fence', kind: 'eng', name: 'Shock Fence', desc: 'Two pylons and an electrifying personality. Zaps and briefly stuns balloons that wander through.', cost: 600, onTrack: true, color: '#ffe23a', color2: '#9ad8ff', tag: 'Zaps', max: 3, r: 85,
    ups: [{ name: 'More Pylons', desc: 'Hits 6 balloons per zap instead of 4.' }, { name: 'Higher Voltage', desc: '+50% damage.' }, { name: 'Static Cling', desc: 'Stuns for 1.2s and zaps faster.' }] },
  { id: 'depot', kind: 'eng', name: 'Supply Depot', desc: 'A tidy shed beside the track. Pays out at the end of every round. Break room included.', cost: 700, onTrack: false, color: '#5ac86a', color2: '#e0ffd0', tag: 'Income', max: 3, r: 0,
    ups: [{ name: 'Bulk Orders', desc: '+50% income.' }, { name: 'Overtime', desc: '+100% income.' }, { name: 'Golden Handshake', desc: 'Triple income, plus a free cash bonus now.' }] },
];

export const FIELD_BY_ID: Record<string, FieldDef> = Object.fromEntries(FIELD.map((f) => [f.id, f]));
export const fieldUpCost = (d: FieldDef, tier: number) => Math.round((d.cost * [0.6, 0.9, 1.4][tier]) / 5) * 5;

type C = CanvasRenderingContext2D;
const tint = (c: string, a: number) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

/** Procedural art for every field unit, centred on (0,0), about 56px across. `t` animates, `tier` (0-3) adds visible upgrades, `ang` aims turrets. */
export function drawFieldArt(x: C, id: string, t: number, tier = 0, ang = 0) {
  const d = FIELD_BY_ID[id]; const c1 = d.color, c2 = d.color2;
  x.save(); x.lineJoin = 'round'; x.lineCap = 'round';
  const rr = (a: number, b: number, w: number, h: number, r: number, fill: string, stroke = '#1a1a24') => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fillStyle = fill; x.fill(); x.lineWidth = 2; x.strokeStyle = stroke; x.stroke(); };
  const ci = (a: number, b: number, r: number, fill: string, stroke = '') => { x.beginPath(); x.arc(a, b, Math.max(0, r), 0, 6.28); x.fillStyle = fill; x.fill(); if (stroke) { x.lineWidth = 2; x.strokeStyle = stroke; x.stroke(); } };
  const gold = tier >= 3;
  switch (id) {
    case 'jeep': {
      ci(0, 14, 22, 'rgba(0,0,0,.18)');
      rr(-24, -6, 48, 20, 6, c1); rr(-10, -16, 22, 12, 4, '#cfe8ff'); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(-7, -14, 8, 7);
      for (const wx of [-14, 14]) { ci(wx, 14, 8, '#222'); ci(wx, 14, 4, '#bbb'); x.strokeStyle = '#555'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(wx, 14); x.lineTo(wx + Math.cos(t * 8) * 4, 14 + Math.sin(t * 8) * 4); x.stroke(); }
      x.save(); x.translate(2, -18); x.rotate(ang); rr(0, -3, 18 + (tier >= 1 ? 4 : 0), 6, 2, '#444'); if (tier >= 3) rr(0, 4, 18, 5, 2, '#444'); x.restore(); ci(2, -18, 5, '#333');
      if (tier >= 2) { x.fillStyle = '#ffd23a'; x.fillRect(-22, 0, 44, 3); }
      break;
    }
    case 'cart': {
      const b = Math.sin(t * 14) * 1;
      ci(0, 16, 22, 'rgba(0,0,0,.18)');
      x.beginPath(); x.moveTo(-22, -10 + b); x.lineTo(22, -10 + b); x.lineTo(16, 12 + b); x.lineTo(-16, 12 + b); x.closePath(); x.fillStyle = c1; x.fill(); x.strokeStyle = '#2a1a0a'; x.lineWidth = 2; x.stroke();
      x.fillStyle = '#5a3a1a'; x.fillRect(-22, -12 + b, 44, 5);
      for (const wx of [-11, 11]) { ci(wx, 15, 7, '#2a2a2a'); x.strokeStyle = '#999'; x.lineWidth = 2; x.beginPath(); x.moveTo(wx, 15); x.lineTo(wx + Math.cos(t * 18) * 6, 15 + Math.sin(t * 18) * 6); x.stroke(); if (tier >= 3) ci(wx, 15, 10, tint('#ff8a2a', 0.5 + Math.sin(t * 20) * 0.2)); }
      for (let k = -1; k <= 1; k++) ci(k * 9, -14 + b, 5, '#f2c04a', '#8a5a1a');
      for (let k = 0; k < 3 + tier; k++) { x.fillStyle = tier >= 2 ? '#e8ecf4' : '#999'; x.beginPath(); x.moveTo(24, -6 + k * 7); x.lineTo(34, -3 + k * 7); x.lineTo(24, 1 + k * 7); x.closePath(); x.fill(); }
      break;
    }
    case 'decoy': {
      const sw = Math.sin(t * 2.5) * 0.12;
      ci(0, 22, 18, 'rgba(0,0,0,.18)'); x.save(); x.rotate(sw); x.translate(0, 8);
      x.strokeStyle = '#7a5a2a'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 10); x.lineTo(0, 0); x.stroke();
      x.strokeStyle = '#e8d8c0'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, -4); x.quadraticCurveTo(-8, 6, -2, 12); x.stroke();
      const g = x.createRadialGradient(-6, -26, 3, 0, -18, 22); g.addColorStop(0, c2); g.addColorStop(0.6, c1); g.addColorStop(1, '#b02a50'); x.fillStyle = g; x.beginPath(); x.ellipse(0, -16, 17, 21, 0, 0, 6.28); x.fill(); x.strokeStyle = '#7a1a3a'; x.lineWidth = 2; x.stroke();
      ci(-6, -20, 4, '#fff', '#222'); ci(6, -20, 4, '#fff', '#222'); ci(-5 + Math.sin(t * 3), -20, 1.8, '#111'); ci(7 + Math.sin(t * 3), -20, 1.8, '#111');
      x.strokeStyle = '#222'; x.lineWidth = 2; x.beginPath(); x.arc(0, -10, 6, 0.2, Math.PI - 0.2); x.stroke();
      x.fillStyle = '#ffd23a'; x.beginPath(); x.moveTo(-6, 4); x.lineTo(6, 4); x.lineTo(0, 12); x.fill();
      if (tier >= 3) { x.strokeStyle = '#ff3a3a'; x.lineWidth = 2.5; x.beginPath(); x.arc(0, -16, 25 + Math.sin(t * 5) * 2, 0, 6.28); x.stroke(); }
      x.restore(); break;
    }
    case 'recon': {
      const hv = Math.sin(t * 1.8) * 2.5; x.translate(0, hv);
      ci(0, 28, 18, 'rgba(0,0,0,.12)');
      const g = x.createLinearGradient(0, -22, 0, 12); g.addColorStop(0, c2); g.addColorStop(1, c1); x.fillStyle = g; x.beginPath(); x.ellipse(0, -6, 28, 16, 0, 0, 6.28); x.fill(); x.strokeStyle = '#1a4a7a'; x.lineWidth = 2; x.stroke();
      x.fillStyle = '#ff5a5a'; x.beginPath(); x.moveTo(-22, -6); x.lineTo(-34, -16); x.lineTo(-34, 4); x.closePath(); x.fill();
      rr(-8, 8, 16, 9, 3, '#555'); ci(0, 12.5, 3, tier >= 2 ? '#ff4a4a' : '#9ad8ff');
      x.save(); x.translate(8, -20); x.rotate(t * 3); x.strokeStyle = '#222'; x.lineWidth = 2; x.beginPath(); x.moveTo(-7, 0); x.lineTo(7, 0); x.stroke(); ci(0, 0, 2, '#222'); x.restore();
      if (tier >= 1) { x.strokeStyle = tint('#9ad8ff', 0.5); x.lineWidth = 1.5; x.beginPath(); x.arc(0, 12, 14 + (t * 20 % 18), 3.5, 5.9); x.stroke(); }
      break;
    }
    case 'hound': {
      const run = Math.sin(t * 14);
      ci(0, 14, 20, 'rgba(0,0,0,.16)');
      x.fillStyle = '#6a4a22'; for (const [lx, ph] of [[-12, 0], [-4, 1.6], [6, 3.2], [14, 4.8]] as number[][]) { x.save(); x.translate(lx, 6); x.rotate(Math.sin(t * 14 + ph) * 0.6); x.fillRect(-2, 0, 4, 10); x.restore(); }
      x.save(); x.translate(-18, -2); x.rotate(-0.8 + Math.sin(t * 16) * 0.5); x.fillStyle = c1; x.fillRect(-12, -2, 14, 4); x.restore();
      x.fillStyle = c1; x.beginPath(); x.ellipse(0, 0, 21, 11, 0, 0, 6.28); x.fill(); x.strokeStyle = '#6a4a22'; x.lineWidth = 2; x.stroke();
      ci(19, -7 + run * 0.6, 9, c1, '#6a4a22'); x.fillStyle = '#6a4a22'; x.beginPath(); x.ellipse(14, -13, 4, 7, -0.4, 0, 6.28); x.fill(); ci(27, -5, 3, '#222'); ci(21, -9, 2, '#111');
      x.strokeStyle = tier >= 2 ? '#ffd23a' : '#e83a3a'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(12, -2); x.lineTo(20, 0); x.stroke(); if (tier >= 3) { x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(24, -2); x.lineTo(30, 2); x.moveTo(24, 2); x.lineTo(30, -2); x.stroke(); }
      break;
    }
    case 'golem': {
      const st = Math.sin(t * 3) * 2;
      ci(0, 24, 24, 'rgba(0,0,0,.2)');
      rr(-14, 4 + st, 10, 18, 4, '#7a7a88'); rr(4, 4 - st, 10, 18, 4, '#7a7a88');
      rr(-18, -14, 36, 24, 7, c1); x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-6, -14); x.lineTo(-2, -4); x.lineTo(-8, 8); x.moveTo(8, -14); x.lineTo(12, 4); x.stroke();
      rr(-26, -12 - st, 11, 20, 5, '#85859a'); rr(15, -12 + st, 11, 20, 5, '#85859a');
      rr(-10, -26, 20, 15, 5, '#a0a0b0'); const ey = tier >= 3 ? '#ff5a2a' : '#7affd8'; ci(-4, -19, 2.8, ey); ci(4, -19, 2.8, ey);
      x.fillStyle = tint(ey, 0.5 + Math.sin(t * 4) * 0.3); x.fillRect(-6, -2, 12, 3);
      if (tier >= 2) { x.fillStyle = tint('#ffd23a', 0.9); x.fillRect(-18, -14, 36, 3); }
      break;
    }
    case 'barricade': {
      ci(0, 16, 24, 'rgba(0,0,0,.18)');
      for (let k = 0; k < 3; k++) { x.save(); x.rotate((k - 1) * 0.32 + 0.1); rr(-26, -4, 52, 8, 2, k === 1 ? '#c8923a' : '#a8742a'); x.fillStyle = '#ffd23a'; for (let s = -24; s < 24; s += 12) { x.fillRect(s, -4, 6, 8); } x.restore(); }
      for (let k = -1; k <= 1; k++) rr(k * 17 - 8, 8, 16, 11, 5, tier >= 3 ? '#9ab' : '#b8a888');
      if (tier >= 2) { x.strokeStyle = '#ccc'; x.lineWidth = 1.5; x.beginPath(); for (let s = -26; s <= 26; s += 5) { x.lineTo(s, -14 + (Math.round(s / 5) % 2 ? 3 : -3)); } x.stroke(); }
      break;
    }
    case 'rift': {
      for (let k = 0; k < 4; k++) { const a = t * (2 + k * 0.3) + k * 1.6; x.strokeStyle = tint(k % 2 ? c2 : c1, 0.9 - k * 0.15); x.lineWidth = 4 - k * 0.7; x.beginPath(); x.ellipse(0, 0, 24 - k * 4, 17 - k * 3, a, 0, 5); x.stroke(); }
      const g = x.createRadialGradient(0, 0, 1, 0, 0, 12); g.addColorStop(0, '#fff'); g.addColorStop(1, tint(c1, 0)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 12, 0, 6.28); x.fill();
      if (tier >= 2) for (let k = 0; k < 6; k++) { const a = t * 2 + k; ci(Math.cos(a) * 30, Math.sin(a) * 22, 2, c2); }
      break;
    }
    case 'tarpit': {
      x.fillStyle = '#16161e'; x.beginPath(); x.ellipse(0, 4, 30, 17, 0, 0, 6.28); x.fill(); x.strokeStyle = '#4a4a5a'; x.lineWidth = 2; x.stroke();
      x.fillStyle = tint('#9a8aff', 0.2); x.beginPath(); x.ellipse(-6, 0, 12, 5, 0, 0, 6.28); x.fill();
      for (let k = 0; k < 4; k++) { const p = (t * 0.6 + k * 0.27) % 1; ci(-14 + k * 10, 6 - p * 12, 2 + p * 5, tint('#6a6a8a', 1 - p), '#8a8aa8'); }
      if (tier >= 3) ci(0, 4, 20 + Math.sin(t * 3) * 2, tint('#7aff5a', 0.18));
      break;
    }
    case 'spikes': {
      rr(-28, 2, 56, 11, 3, '#4a4a58'); const n = 6 + tier;
      for (let k = 0; k < n; k++) { const sx = -26 + (k * 52) / (n - 1); x.fillStyle = tier >= 2 ? '#ffffff' : '#c8ccd8'; x.beginPath(); x.moveTo(sx - 4, 4); x.lineTo(sx, -14); x.lineTo(sx + 4, 4); x.closePath(); x.fill(); x.strokeStyle = '#555'; x.lineWidth = 1; x.stroke(); }
      if (tier >= 3) { x.fillStyle = tint('#ffe27a', 0.5 + Math.sin(t * 6) * 0.3); x.fillRect(-28, 1, 56, 3); }
      break;
    }
    case 'fence': {
      for (const sx of [-22, 22]) { rr(sx - 5, -8, 10, 24, 3, '#6a6a7a'); ci(sx, -12, 6, c1, '#8a6a00'); }
      x.strokeStyle = tint(c2, 0.9); x.lineWidth = 3; x.beginPath(); x.moveTo(-22, -12); for (let k = 1; k < 8; k++) x.lineTo(-22 + (44 * k) / 8, -12 + (Math.random() - 0.5) * 16); x.lineTo(22, -12); x.stroke();
      x.strokeStyle = '#fff'; x.lineWidth = 1; x.stroke(); if (tier >= 1) { rr(-5, -8, 10, 24, 3, '#6a6a7a'); ci(0, -12, 5, c1, '#8a6a00'); }
      break;
    }
    case 'depot': {
      ci(0, 20, 26, 'rgba(0,0,0,.18)');
      rr(-24, -4, 48, 24, 3, '#c8a26a'); x.beginPath(); x.moveTo(-28, -4); x.lineTo(0, -22); x.lineTo(28, -4); x.closePath(); x.fillStyle = gold ? '#ffd23a' : '#b84a3a'; x.fill(); x.strokeStyle = '#1a1a24'; x.lineWidth = 2; x.stroke();
      rr(-8, 4, 16, 16, 2, '#6a4a22'); ci(0, -8, 6, '#ffd23a', '#8a6a00'); x.fillStyle = '#8a6a00'; x.font = 'bold 9px sans-serif'; x.textAlign = 'center'; x.fillText('$', 0, -5);
      x.fillStyle = '#5a3a1a'; x.fillRect(-22, 8, 9, 12); x.fillRect(13, 8, 9, 12); for (let k = 0; k < tier; k++) ci(-14 + k * 14, 26, 4, '#ffd23a', '#8a6a00');
      break;
    }
  }
  x.restore();
}

const cache = new Map<string, string>();
/** Round icon (disc + shine + art) for cards and buttons. */
export function fieldIcon(id: string, px = 64): string {
  const key = id + px; const hit = cache.get(key); if (hit) return hit;
  const d = FIELD_BY_ID[id];
  const cv = document.createElement('canvas'); cv.width = cv.height = px;
  const x = cv.getContext('2d')!; const k = px / 64; x.scale(k, k); x.translate(32, 32);
  x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.arc(2, 4, 29, 0, 6.28); x.fill();
  const g = x.createRadialGradient(-9, -11, 4, 0, 0, 31); g.addColorStop(0, tint(d.color2, 1)); g.addColorStop(0.55, tint(d.color, 1)); g.addColorStop(1, '#1a1830');
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, 29, 0, 6.28); x.fill();
  x.strokeStyle = d.kind === 'summon' ? '#fff' : '#ffe27a'; x.lineWidth = 3; x.stroke();
  x.save(); x.scale(0.62, 0.62); drawFieldArt(x, id, 0.3, 0, -0.5); x.restore();
  x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.ellipse(-7, -17, 15, 7, -0.5, 0, 6.28); x.fill();
  const url = cv.toDataURL(); cache.set(key, url); return url;
}
