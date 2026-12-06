/** Raider art, shared by the main renderer and the arcade games. */
export function drawRaiderBody(x: CanvasRenderingContext2D, r: { uid: number; def: { id: string; color: string }; flash: number; ph: number; t: number }, t: number) {
  const id = r.def.id, col = r.flash > 0 ? '#ffffff' : r.def.color, ol = '#1a1a1a';
  const eye = (cx: number, cy: number, rr = 3.6, pupil = '#111') => { x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, rr, 0, 6.28); x.fill(); x.fillStyle = pupil; x.beginPath(); x.arc(cx + 0.6, cy + 0.4, rr * 0.5, 0, 6.28); x.fill(); };
  const brow = (x1: number, y1: number, x2: number, y2: number) => { x.strokeStyle = ol; x.lineWidth = 2.2; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); };
  const leg = (x0: number, y0: number, sw: number) => { x.strokeStyle = ol; x.lineWidth = 3; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + sw, y0 + 9); x.stroke(); };
  x.lineJoin = 'round'; x.lineWidth = 2; x.strokeStyle = ol; x.fillStyle = col;
  const sw = Math.sin(t * 9 + r.ph) * 4;
  if (id === 'gremlin') {            // squat green imp with huge pointed ears and fangs
    leg(-6, 9, sw); leg(6, 9, -sw);
    x.beginPath(); x.moveTo(-10, -4); x.lineTo(-24, -14); x.lineTo(-9, -11); x.moveTo(10, -4); x.lineTo(24, -14); x.lineTo(9, -11); x.fill(); x.stroke();
    x.beginPath(); x.roundRect(-12, -12, 24, 22, 8); x.fill(); x.stroke();
    eye(-5, -4, 3.8); eye(5, -4, 3.8); brow(-9, -10, -2, -7); brow(9, -10, 2, -7);
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-6, 3); x.lineTo(-3, 8); x.lineTo(0, 3); x.lineTo(3, 8); x.lineTo(6, 3); x.closePath(); x.fill(); x.stroke();
  } else if (id === 'sprinter') {    // yellow wedge with speed streaks
    x.strokeStyle = 'rgba(255,230,120,.7)'; x.lineWidth = 2; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(-14 - k * 4, -6 + k * 6); x.lineTo(-26 - k * 5, -6 + k * 6); x.stroke(); }
    x.strokeStyle = ol; x.lineWidth = 2; leg(-3, 8, sw * 1.6); leg(4, 8, -sw * 1.6);
    x.beginPath(); x.moveTo(-12, -12); x.lineTo(16, 0); x.lineTo(-12, 12); x.lineTo(-6, 0); x.closePath(); x.fill(); x.stroke();
    eye(6, -1, 3); brow(2, -6, 10, -3);
  } else if (id === 'flicker') {     // hovering cyan crystal with sparks
    const fl = Math.sin(t * 22 + r.uid) > 0 ? 1 : 0.6; x.globalAlpha *= fl;
    x.beginPath(); x.moveTo(0, -18); x.lineTo(12, -2); x.lineTo(0, 16); x.lineTo(-12, -2); x.closePath(); x.fill(); x.stroke();
    x.strokeStyle = '#fff'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, -18); x.lineTo(0, 16); x.moveTo(-12, -2); x.lineTo(12, -2); x.stroke();
    x.strokeStyle = '#fff4a0'; x.lineWidth = 2; for (let k = 0; k < 3; k++) { const a = t * 5 + k * 2.1; x.beginPath(); x.moveTo(Math.cos(a) * 14, Math.sin(a) * 12); x.lineTo(Math.cos(a) * 22, Math.sin(a) * 19); x.stroke(); }
    eye(0, -3, 3.4, '#0a3a5a');
  } else if (id === 'pickpocket') {  // hooded purple cloak with a mask band and a coin sack
    x.beginPath(); x.moveTo(0, -17); x.quadraticCurveTo(15, -6, 15, 14); x.lineTo(-15, 14); x.quadraticCurveTo(-15, -6, 0, -17); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#2a1a44'; x.beginPath(); x.ellipse(0, -4, 8, 7, 0, 0, 6.28); x.fill();
    x.fillStyle = '#111'; x.fillRect(-9, -6, 18, 5); eye(-4, -3.5, 2.2, '#ffd23a'); eye(4, -3.5, 2.2, '#ffd23a');
    x.fillStyle = '#c8a050'; x.beginPath(); x.arc(14, 8, 7, 0, 6.28); x.fill(); x.stroke(); x.fillStyle = '#5a3a10'; x.font = '900 9px Nunito'; x.textAlign = 'center'; x.fillText('$', 14, 11);
  } else if (id === 'cutpurse') {     // orange fox-bandit: triangle head, pointy ears, tail
    x.beginPath(); x.moveTo(-14, 6); x.quadraticCurveTo(-26, 4, -22, -10); x.quadraticCurveTo(-14, -2, -9, 0); x.closePath(); x.fill(); x.stroke();
    leg(-5, 9, sw); leg(5, 9, -sw);
    x.beginPath(); x.roundRect(-10, -2, 20, 14, 5); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(-10, -4); x.lineTo(-7, -18); x.lineTo(-2, -8); x.moveTo(10, -4); x.lineTo(7, -18); x.lineTo(2, -8); x.moveTo(-11, -4); x.lineTo(0, -10); x.lineTo(11, -4); x.lineTo(0, 5); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#111'; x.fillRect(-9, -6, 18, 4); eye(-4, -4, 1.8, '#fff'); eye(4, -4, 1.8, '#fff');
  } else if (id === 'blinker') {      // four-point pink star with a single big eye
    x.beginPath(); for (let k = 0; k < 8; k++) { const rr = k % 2 ? 7 : 19, a = -Math.PI / 2 + k * Math.PI / 4 + Math.sin(t * 4 + r.uid) * 0.12; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill(); x.stroke();
    eye(0, 0, 5.2, '#7a0a5a'); x.globalAlpha *= 0.7; x.fillStyle = '#fff'; x.beginPath(); x.arc(-1.5, -1.5, 1.4, 0, 6.28); x.fill();
  } else if (id === 'brute') {        // big brown block with horns and fists
    leg(-7, 10, sw * 0.5); leg(7, 10, -sw * 0.5);
    x.beginPath(); x.roundRect(-15, -12, 30, 24, 5); x.fill(); x.stroke();
    x.fillStyle = '#d8c8a0'; x.beginPath(); x.moveTo(-13, -10); x.lineTo(-20, -20); x.lineTo(-7, -12); x.moveTo(13, -10); x.lineTo(20, -20); x.lineTo(7, -12); x.fill(); x.stroke();
    x.fillStyle = col; x.beginPath(); x.arc(-18, 4, 6, 0, 6.28); x.arc(18, 4, 6, 0, 6.28); x.fill(); x.stroke();
    eye(-5, -4, 3); eye(5, -4, 3); brow(-9, -9, -2, -6); brow(9, -9, 2, -6); x.strokeStyle = ol; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-6, 5); x.lineTo(6, 5); x.stroke();
  } else if (id === 'swarmlings') {   // tiny six-legged bug
    x.strokeStyle = ol; x.lineWidth = 1.6; for (let k = -1; k <= 1; k++) { x.beginPath(); x.moveTo(-6, k * 5); x.lineTo(-13, k * 7 + sw * 0.4 * k); x.moveTo(6, k * 5); x.lineTo(13, k * 7 - sw * 0.4 * k); x.stroke(); }
    x.fillStyle = col; x.beginPath(); x.ellipse(0, 3, 8, 11, 0, 0, 6.28); x.fill(); x.stroke(); x.beginPath(); x.arc(0, -9, 6.5, 0, 6.28); x.fill(); x.stroke();
    eye(-2.6, -10, 2.4); eye(2.6, -10, 2.4); x.strokeStyle = ol; x.beginPath(); x.moveTo(-3, -15); x.lineTo(-6, -21); x.moveTo(3, -15); x.lineTo(6, -21); x.stroke();
  } else if (id === 'leech') {        // red slug lying on its side with a sucker mouth
    x.beginPath(); x.moveTo(-20, 8); x.quadraticCurveTo(-18, -10, -2, -8); x.quadraticCurveTo(12, -8, 18, -2); x.quadraticCurveTo(20, 8, 10, 10); x.closePath(); x.fill(); x.stroke();
    x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1.5; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(-12 + k * 6, -7); x.lineTo(-12 + k * 6, 8); x.stroke(); }
    x.fillStyle = '#3a0010'; x.beginPath(); x.arc(16, 3, 5, 0, 6.28); x.fill(); x.stroke(); x.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { const a = k * 1.25; x.fillRect(16 + Math.cos(a) * 3.2 - 0.6, 3 + Math.sin(a) * 3.2 - 0.6, 1.4, 1.4); }
    eye(8, -6, 2.6); eye(2, -7, 2.6);
  } else if (id === 'bomber') {       // round black bomb with a lit fuse and a scowl
    x.strokeStyle = '#8a6a3a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(4, -12); x.quadraticCurveTo(10, -20, 14, -17); x.stroke();
    x.fillStyle = '#ffb030'; x.beginPath(); x.arc(14 + Math.sin(t * 20) * 0.8, -17, 3 + Math.sin(t * 25) * 1, 0, 6.28); x.fill();
    x.fillStyle = '#2a2a30'; x.strokeStyle = ol; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 13, 0, 6.28); x.fill(); x.stroke();
    x.fillStyle = col; x.fillRect(-9, -6, 18, 4); eye(-4, -4, 2.2, '#fff'); eye(4, -4, 2.2, '#fff'); x.fillStyle = '#ff5a3a'; leg(-6, 11, sw); leg(6, 11, -sw);
    x.strokeStyle = '#ff5a3a'; x.lineWidth = 2; x.beginPath(); x.moveTo(-5, 5); x.lineTo(0, 3); x.lineTo(5, 5); x.stroke();
  } else if (id === 'ghoul') {        // skull face in a tattered hood
    x.beginPath(); x.moveTo(0, -19); x.quadraticCurveTo(16, -12, 14, 6); for (let k = 0; k < 4; k++) x.lineTo(14 - (k + 0.5) * 7, 10 + (k % 2 ? 0 : 6)); x.lineTo(-14, 6); x.quadraticCurveTo(-16, -12, 0, -19); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#f0f4ff'; x.beginPath(); x.ellipse(0, -5, 8, 9, 0, 0, 6.28); x.fill(); x.stroke();
    x.fillStyle = '#1a1a30'; x.beginPath(); x.ellipse(-3.4, -6, 2.4, 3.4, 0, 0, 6.28); x.ellipse(3.4, -6, 2.4, 3.4, 0, 0, 6.28); x.fill(); x.fillRect(-3.5, 0, 7, 3); x.fillStyle = '#f0f4ff'; x.fillRect(-1.1, 0, 0.8, 3); x.fillRect(1.1, 0, 0.8, 3);
  } else {                            // king: gold armoured block with a crown and cape
    x.fillStyle = '#9a1a2a'; x.beginPath(); x.moveTo(-14, -8); x.lineTo(-20, 14); x.lineTo(20, 14); x.lineTo(14, -8); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = col; x.beginPath(); x.roundRect(-12, -10, 24, 22, 4); x.fill(); x.stroke();
    x.fillStyle = '#ffe680'; x.beginPath(); x.moveTo(-11, -10); x.lineTo(-11, -22); x.lineTo(-5, -15); x.lineTo(0, -24); x.lineTo(5, -15); x.lineTo(11, -22); x.lineTo(11, -10); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#d83a3a'; x.beginPath(); x.arc(0, -15, 2, 0, 6.28); x.fill();
    eye(-5, -3, 3); eye(5, -3, 3); brow(-9, -8, -2, -5); brow(9, -8, 2, -5); x.strokeStyle = ol; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-5, 6); x.lineTo(5, 6); x.stroke();
  }
}
