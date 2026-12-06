import React, { useEffect, useMemo, useRef } from 'react';

type Fx = 'confetti' | 'stars' | 'balloons' | 'coins' | 'sparkle' | 'rainbow' | 'shock' | 'target' | 'cool' | 'plane' | 'drop' | 'trophy'
  | 'fireworks' | 'rocket' | 'lightning' | 'sunburst' | 'hearts' | 'eq' | 'medal' | 'crown' | 'flame' | 'wave' | 'comet' | 'gems' | 'clover' | 'snow' | 'ufo' | 'popcorn' | 'bubbles' | 'disco'
  | 'galaxy' | 'aurora' | 'meteor' | 'sakura' | 'prism' | 'thumbs' | 'tornado' | 'laurel' | 'pizza' | 'robot' | 'guitar' | 'paint' | 'sun' | 'moon' | 'dragon' | 'shuriken' | 'pinwheel' | 'radar' | 'spotlight' | 'fizz' | 'party' | 'castle' | 'butterfly' | 'ripple' | 'magic';
interface Cheer { msg: string; icon: string; fx: Fx }
/** 55 different round-clear celebrations: each has its own message and its own backdrop animation. */
export const CHEERS: Cheer[] = [
  { msg: 'Pop-tastic!', icon: '🎉', fx: 'confetti' },
  { msg: 'Nailed it!', icon: '⭐', fx: 'stars' },
  { msg: 'Balloons beware!', icon: '🎈', fx: 'balloons' },
  { msg: 'Cha-ching!', icon: '🪙', fx: 'coins' },
  { msg: 'Clean sweep!', icon: '✨', fx: 'sparkle' },
  { msg: "Sky's the limit!", icon: '🌈', fx: 'rainbow' },
  { msg: 'Boom. Done.', icon: '💥', fx: 'shock' },
  { msg: 'Bullseye brain!', icon: '🎯', fx: 'target' },
  { msg: 'Smooth operator.', icon: '😎', fx: 'cool' },
  { msg: 'Air traffic: handled.', icon: '✈️', fx: 'plane' },
  { msg: 'Popped and dropped.', icon: '🎤', fx: 'drop' },
  { msg: 'Absolute legend.', icon: '🏆', fx: 'trophy' },
  { msg: 'Fireworks! Literally.', icon: '🎆', fx: 'fireworks' },
  { msg: 'Mission accomplished.', icon: '🚀', fx: 'rocket' },
  { msg: 'Shock and awe!', icon: '⚡', fx: 'lightning' },
  { msg: 'A star is born!', icon: '☀️', fx: 'sunburst' },
  { msg: 'We love a good popper.', icon: '💖', fx: 'hearts' },
  { msg: 'Dropping beats and balloons.', icon: '🎵', fx: 'eq' },
  { msg: 'Gold medal performance!', icon: '🥇', fx: 'medal' },
  { msg: 'Long live the popper!', icon: '👑', fx: 'crown' },
  { msg: "You're on fire!", icon: '🔥', fx: 'flame' },
  { msg: 'Making waves!', icon: '🌊', fx: 'wave' },
  { msg: 'Shooting star!', icon: '☄️', fx: 'comet' },
  { msg: 'Shiny work, gem.', icon: '💎', fx: 'gems' },
  { msg: 'Lucky streak!', icon: '🍀', fx: 'clover' },
  { msg: 'Ice cold efficiency.', icon: '❄️', fx: 'snow' },
  { msg: 'Abducting all the balloons.', icon: '🛸', fx: 'ufo' },
  { msg: 'Pop-corn. Get it?', icon: '🍿', fx: 'popcorn' },
  { msg: 'Bubbly performance!', icon: '🫧', fx: 'bubbles' },
  { msg: 'Disco inferno!', icon: '🪩', fx: 'disco' },
  { msg: 'Galactic brain move!', icon: '🌌', fx: 'galaxy' },
  { msg: 'Northern lights, northern delights!', icon: '🌠', fx: 'aurora' },
  { msg: 'Meteoric performance!', icon: '☄️', fx: 'meteor' },
  { msg: 'Blossoming genius!', icon: '🌸', fx: 'sakura' },
  { msg: 'Prismatic precision!', icon: '🔮', fx: 'prism' },
  { msg: 'Two thumbs way up!', icon: '👍', fx: 'thumbs' },
  { msg: 'Absolute whirlwind!', icon: '🌪️', fx: 'tornado' },
  { msg: 'Laurels earned!', icon: '🌿', fx: 'laurel' },
  { msg: 'Pop and a slice!', icon: '🍕', fx: 'pizza' },
  { msg: 'Beep boop, flawless!', icon: '🤖', fx: 'robot' },
  { msg: 'Rocking the skies!', icon: '🎸', fx: 'guitar' },
  { msg: 'Masterpiece in progress!', icon: '🎨', fx: 'paint' },
  { msg: 'Sunny side up!', icon: '☀️', fx: 'sun' },
  { msg: 'Over the moon!', icon: '🌙', fx: 'moon' },
  { msg: 'Dragon-level defense!', icon: '🐉', fx: 'dragon' },
  { msg: 'Ninja precision!', icon: '🥷', fx: 'shuriken' },
  { msg: 'Spinning with joy!', icon: '🎡', fx: 'pinwheel' },
  { msg: 'Radar says: all clear!', icon: '📡', fx: 'radar' },
  { msg: 'Center stage!', icon: '🔦', fx: 'spotlight' },
  { msg: 'Pop the bubbly!', icon: '🍾', fx: 'fizz' },
  { msg: 'Party at the pop shop!', icon: '🥳', fx: 'party' },
  { msg: 'Fortress unshaken!', icon: '🏰', fx: 'castle' },
  { msg: 'Graceful as a butterfly!', icon: '🦋', fx: 'butterfly' },
  { msg: 'Making waves!', icon: '🌊', fx: 'ripple' },
  { msg: 'Pure magic!', icon: '🪄', fx: 'magic' },
];
const R = Math.random;
const COLS = ['#ff6a8a', '#ffd23a', '#6ac8ff', '#9a7aff', '#6affb0', '#ff9a3a'];

interface P { ch: string; col?: string; x1: number; y1: number; x: number; y: number; r: number; d: number; s: number; t: number }
function particles(fx: Fx): P[] {
  const out: P[] = [];
  const n = (k: number, f: (i: number) => Partial<P> & { ch: string }) => { for (let i = 0; i < k; i++) out.push({ x1: 0, y1: 0, x: 0, y: 0, r: 0, d: R() * 0.15, s: 1, t: 1.7, ...f(i) }); };
  const extra = (k: number, kind: string, ch: string, f: (i: number) => { col?: string }) => n(k, (i) => {
    const base = f(i), a = (i / k) * 6.28, u = i - k / 2;
    if (kind === 'ring') return { ch, ...base, x1: Math.cos(a) * 55, y1: Math.sin(a) * 40, x: Math.cos(a) * 130, y: Math.sin(a) * 90, r: R() * 360, d: i * 0.04, s: 0.9 + R() * 0.4, t: 1.6 };
    if (kind === 'up') return { ch, ...base, x1: u * 22 + R() * 10, y1: 20, x: u * 26 + R() * 24, y: -130 - R() * 50, r: R() * 30 - 15, d: i * 0.07, s: 0.8 + R() * 0.6, t: 1.9 };
    if (kind === 'down') return { ch, ...base, x1: (R() - 0.5) * 220, y1: -90 - R() * 30, x: (R() - 0.5) * 260, y: 90, r: R() * 400, d: i * 0.06, s: 0.7 + R() * 0.5, t: 1.8 };
    return { ch, ...base, x1: (R() - 0.5) * 200, y1: (R() - 0.5) * 100, x: (R() - 0.5) * 240, y: (R() - 0.5) * 130, r: 90, d: i * 0.1, s: 0.9 + R() * 0.5, t: 1.6 };
  });
  const slow = () => { for (const p of out) { p.t *= 1.6; p.d *= 1.6; } };
  switch (fx) {
    case 'confetti': n(26, (i) => { const a = R() * 6.28, v = 80 + R() * 130; return { ch: '■', col: COLS[i % 6], x1: Math.cos(a) * v, y1: Math.sin(a) * v - 40, x: Math.cos(a) * v * 1.3, y: Math.sin(a) * v + 90, r: R() * 720 - 360, s: 0.6 + R() * 0.6 }; }); break;
    case 'stars': n(14, (i) => { const x = (i - 7) * 22 + R() * 10; return { ch: '★', col: '#ffd23a', x1: x * 0.6, y1: -110 - R() * 60, x, y: 70, r: R() * 360, s: 0.7 + R() * 0.8, t: 1.9 }; }); break;
    case 'balloons': n(9, (i) => ({ ch: '🎈', x1: (i - 4) * 36 + R() * 20, y1: 40, x: (i - 4) * 40 + R() * 30, y: -150 - R() * 40, r: R() * 30 - 15, d: i * 0.07, s: 0.9 + R() * 0.5, t: 2.1 })); break;
    case 'coins': n(18, (i) => ({ ch: '🪙', x1: (R() - 0.5) * 220, y1: -70 - R() * 30, x: (R() - 0.5) * 260, y: 90, r: R() * 900, d: i * 0.04, s: 0.8 + R() * 0.4, t: 1.6 })); break;
    case 'sparkle': n(16, (i) => { const a = (i / 16) * 6.28, v = 90; return { ch: '✦', col: COLS[i % 6], x1: Math.cos(a) * v, y1: Math.sin(a) * v * 0.55, x: Math.cos(a) * v * 1.15, y: Math.sin(a) * v * 0.65, r: 180, s: 1 + R() * 0.6, t: 1.5 }; }); break;
    case 'cool': n(8, (i) => ({ ch: '😎', x1: (i - 4) * 34, y1: -40 - R() * 50, x: (i - 4) * 40, y: -120 - R() * 40, r: R() * 40 - 20, d: i * 0.08, s: 0.8 + R() * 0.4, t: 1.9 })); break;
    case 'shock': n(10, (i) => { const a = (i / 10) * 6.28; return { ch: '•', col: '#ffd070', x1: Math.cos(a) * 70, y1: Math.sin(a) * 70, x: Math.cos(a) * 130, y: Math.sin(a) * 130, r: 0, s: 1.6, t: 1.2 }; }); break;
    case 'trophy': n(12, (i) => ({ ch: '✦', col: '#ffe27a', x1: (R() - 0.5) * 160, y1: -60 - R() * 60, x: (R() - 0.5) * 200, y: -90 - R() * 80, r: 90, d: i * 0.06, s: 0.9 + R(), t: 1.5 })); break;
    case 'rainbow': n(10, (i) => ({ ch: i % 2 ? '☁️' : '✦', col: '#fff', x1: (i - 5) * 30, y1: -30 - R() * 40, x: (i - 5) * 34, y: -90 - R() * 40, r: R() * 30, d: i * 0.07, s: 0.9 + R() * 0.5, t: 2 })); break;
    case 'target': n(12, (i) => { const a = (i / 12) * 6.28; return { ch: '✦', col: '#ff8a8a', x1: Math.cos(a) * 60, y1: Math.sin(a) * 60, x: Math.cos(a) * 110, y: Math.sin(a) * 110, r: 120, d: 0.5, s: 1, t: 1.3 }; }); break;
    case 'plane': n(8, (i) => ({ ch: i % 2 ? '🎈' : '☁️', x1: (i - 4) * 38, y1: 30, x: (i - 4) * 42, y: -110 - R() * 50, r: R() * 20 - 10, d: i * 0.1, s: 0.9 + R() * 0.4, t: 2 })); break;
    case 'drop': n(10, (i) => ({ ch: i % 2 ? '♪' : '♫', col: '#fff', x1: (i - 5) * 26, y1: -20 - R() * 40, x: (i - 5) * 32, y: -110 - R() * 50, r: R() * 40 - 20, d: i * 0.08, s: 1.1 + R() * 0.6, t: 1.8 })); break;
    case 'fireworks': n(18, (i) => { const a = (i / 18) * 6.28, v = 95 + (i % 3) * 22; return { ch: '✦', col: COLS[i % 6], x1: Math.cos(a) * v * 0.6, y1: Math.sin(a) * v * 0.6, x: Math.cos(a) * v * 1.25, y: Math.sin(a) * v * 1.25 + 30, r: 200, d: 0.35, s: 1.1, t: 1.5 }; }); break;
    case 'rocket': n(8, (i) => ({ ch: '✦', col: i % 2 ? '#ffb03a' : '#fff', x1: (R() - 0.5) * 40, y1: 40 + i * 6, x: (R() - 0.5) * 70, y: 100 + R() * 40, r: 0, d: i * 0.1, s: 0.9, t: 1.4 })); break;
    case 'lightning': n(10, (i) => { const a = (i / 10) * 6.28; return { ch: '⚡', x1: Math.cos(a) * 50, y1: Math.sin(a) * 40, x: Math.cos(a) * 120, y: Math.sin(a) * 90, r: R() * 60 - 30, d: 0.25 + i * 0.03, s: 0.8, t: 1.1 }; }); break;
    case 'sunburst': n(8, (i) => ({ ch: '✦', col: '#fff4a0', x1: (R() - 0.5) * 220, y1: (R() - 0.5) * 80, x: (R() - 0.5) * 260, y: (R() - 0.5) * 120, r: 90, d: i * 0.12, s: 1.1, t: 1.6 })); break;
    case 'hearts': n(12, (i) => ({ ch: i % 3 ? '💖' : '💗', x1: (i - 6) * 24 + R() * 10, y1: 30, x: (i - 6) * 28 + R() * 24, y: -130 - R() * 50, r: R() * 30 - 15, d: i * 0.08, s: 0.8 + R() * 0.6, t: 2 })); break;
    case 'eq': n(8, (i) => ({ ch: i % 2 ? '♪' : '♫', col: COLS[i % 6], x1: (i - 4) * 30, y1: -10, x: (i - 4) * 34, y: -110 - R() * 40, r: R() * 40 - 20, d: i * 0.1, s: 1.2, t: 1.8 })); break;
    case 'medal': n(10, (i) => ({ ch: '✦', col: '#ffe27a', x1: (R() - 0.5) * 140, y1: (R() - 0.5) * 100, x: (R() - 0.5) * 180, y: (R() - 0.5) * 130, r: 180, d: 0.5 + i * 0.07, s: 1, t: 1.3 })); break;
    case 'crown': n(10, (i) => ({ ch: '✦', col: '#ffd23a', x1: (i - 5) * 22, y1: -50, x: (i - 5) * 28, y: -100 - R() * 40, r: 120, d: 0.45 + i * 0.05, s: 1, t: 1.4 })); break;
    case 'flame': n(12, (i) => ({ ch: i % 3 ? '🔥' : '✦', col: '#ffb03a', x1: (R() - 0.5) * 160, y1: 10, x: (R() - 0.5) * 200, y: -110 - R() * 60, r: R() * 30 - 15, d: i * 0.07, s: 0.7 + R() * 0.6, t: 1.7 })); break;
    case 'wave': n(8, (i) => ({ ch: '💧', x1: (i - 4) * 34, y1: -20, x: (i - 4) * 40, y: 80 + R() * 30, r: 0, d: 0.3 + i * 0.08, s: 0.8 + R() * 0.4, t: 1.5 })); break;
    case 'comet': n(8, (i) => ({ ch: '✦', col: '#cfe8ff', x1: -60 - i * 14, y1: -30 - i * 6, x: -130 - i * 16, y: -50 - i * 8, r: 90, d: 0.3 + i * 0.08, s: 0.9, t: 1.3 })); break;
    case 'gems': n(10, (i) => ({ ch: i % 2 ? '💎' : '✧', col: '#bfeaff', x1: (R() - 0.5) * 200, y1: -60 - R() * 40, x: (R() - 0.5) * 240, y: 80, r: R() * 360, d: i * 0.08, s: 0.8 + R() * 0.5, t: 1.7 })); break;
    case 'clover': n(12, (i) => ({ ch: '🍀', x1: (R() - 0.5) * 220, y1: -80 - R() * 30, x: (R() - 0.5) * 260, y: 90, r: R() * 400, d: i * 0.07, s: 0.8 + R() * 0.4, t: 1.9 })); break;
    case 'snow': n(16, (i) => ({ ch: i % 2 ? '❄' : '❅', col: '#e6f4ff', x1: (R() - 0.5) * 220, y1: -90 - R() * 30, x: (R() - 0.5) * 260, y: 90, r: R() * 360, d: i * 0.06, s: 0.7 + R() * 0.6, t: 2 })); break;
    case 'ufo': n(8, (i) => ({ ch: '🎈', x1: (R() - 0.5) * 80, y1: 80 - i * 6, x: (R() - 0.5) * 40, y: -40 - i * 4, r: R() * 30 - 15, d: 0.5 + i * 0.1, s: 0.7 + R() * 0.3, t: 1.6 })); break;
    case 'popcorn': n(16, (i) => ({ ch: '🍿', x1: (R() - 0.5) * 220, y1: -90 - R() * 50, x: (R() - 0.5) * 260, y: 90, r: R() * 500, d: i * 0.05, s: 0.6 + R() * 0.4, t: 1.6 })); break;
    case 'bubbles': n(10, (i) => ({ ch: '○', col: 'rgba(200,235,255,.9)', x1: (i - 5) * 26, y1: 30, x: (i - 5) * 30 + R() * 20, y: -140 - R() * 50, r: 0, d: i * 0.08, s: 0.8 + R() * 1.2, t: 2.1 })); break;
    case 'disco': n(10, (i) => { const a = (i / 10) * 6.28; return { ch: '✦', col: COLS[i % 6], x1: Math.cos(a) * 60, y1: Math.sin(a) * 40, x: Math.cos(a) * 130, y: Math.sin(a) * 90, r: 180, d: i * 0.05, s: 1, t: 1.5 }; }); break;
    case 'galaxy': extra(12, 'ring', '✦', (i) => ({ col: '#d8c8ff', })); break;
    case 'aurora': extra(10, 'up', '✧', (i) => ({ col: '#aaffd8', })); break;
    case 'meteor': extra(10, 'down', '✦', (i) => ({ col: '#ffd9a0', })); break;
    case 'sakura': extra(14, 'down', '🌸', (i) => ({ })); break;
    case 'prism': extra(14, 'ring', '✦', (i) => ({ col: COLS[i % 6], })); break;
    case 'thumbs': extra(8, 'up', '👍', (i) => ({ })); break;
    case 'tornado': extra(10, 'ring', '🍃', (i) => ({ })); break;
    case 'laurel': extra(10, 'ring', '🌿', (i) => ({ })); break;
    case 'pizza': extra(10, 'down', '🍕', (i) => ({ })); break;
    case 'robot': extra(8, 'ring', '⚙️', (i) => ({ })); break;
    case 'guitar': extra(10, 'up', '♪', (i) => ({ col: COLS[i % 6], })); break;
    case 'paint': extra(14, 'ring', '●', (i) => ({ col: COLS[i % 6], })); break;
    case 'sun': extra(12, 'ring', '✦', (i) => ({ col: '#ffe27a', })); break;
    case 'moon': extra(10, 'scatter', '⭐', (i) => ({ })); break;
    case 'dragon': extra(8, 'up', '🔥', (i) => ({ })); break;
    case 'shuriken': extra(8, 'ring', '✴', (i) => ({ col: '#fff', })); break;
    case 'pinwheel': extra(12, 'ring', '✦', (i) => ({ col: COLS[i % 6], })); break;
    case 'radar': extra(10, 'ring', '•', (i) => ({ col: '#7dffa8', })); break;
    case 'spotlight': extra(10, 'down', '✦', (i) => ({ col: '#fff', })); break;
    case 'fizz': extra(14, 'up', '○', (i) => ({ col: '#ffe9a0', })); break;
    case 'party': extra(12, 'down', '🎊', (i) => ({ })); break;
    case 'castle': extra(10, 'up', '✦', (i) => ({ col: '#ffd23a', })); break;
    case 'butterfly': extra(7, 'up', '🦋', (i) => ({ })); break;
    case 'ripple': extra(8, 'down', '💧', (i) => ({ })); break;
    case 'magic': extra(14, 'ring', '✦', (i) => ({ col: COLS[i % 6], })); break;
    default: break;
  }
  slow();
  return out;
}

/** Mini celebration after every cleared round. Never blocks input; vanishes by itself. */
/** Gentle pep talks for rounds where 10% or more of the balloons got through: calm styling, only a few small sparkles. */
const ENCOURAGE: { msg: string; icon: string }[] = [
  { msg: "Rough one. You've got this.", icon: '💪' },
  { msg: 'A few slipped by. Regroup!', icon: '🛠️' },
  { msg: 'Every great defense starts messy.', icon: '🧱' },
  { msg: 'Plot twist: next round is yours.', icon: '📖' },
  { msg: 'Learning in progress. Keep going!', icon: '🌱' },
  { msg: "Balloons 1, you 0. Rematch's on.", icon: '🥊' },
  { msg: 'Tweak, rebuild, repeat.', icon: '🔧' },
  { msg: 'Not your best, not your last!', icon: '🌤️' },
  { msg: 'Shake it off, champ.', icon: '🙌' },
  { msg: 'The comeback starts now.', icon: '🚀' },
  { msg: 'Tough crowd. Tougher you.', icon: '🛡️' },
  { msg: "Still standing. That's what counts.", icon: '⭐' },
  { msg: "Balloons got lucky. Once.", icon: '🍀' },
  { msg: 'Dust off and go again.', icon: '🧹' },
  { msg: "That's a lesson, not a loss.", icon: '📚' },
  { msg: "You're closer than you think.", icon: '🧭' },
  { msg: 'Rebuild. Rethink. Rejoice later.', icon: '🏗️' },
  { msg: 'Even legends leak sometimes.', icon: '🗿' },
  { msg: 'Round over. Spirit intact.', icon: '🔥' },
  { msg: 'Adjust the plan, not the dream.', icon: '🗺️' },
  { msg: 'Next Round is a fresh start.', icon: '🌅' },
  { msg: 'Breathe. Then build.', icon: '🌬️' },
  { msg: 'Plot armor engaged.', icon: '🛡️' },
  { msg: 'Small setback, big comeback.', icon: '📈' },
  { msg: 'A few escaped. You adapt.', icon: '🎯' },
  { msg: 'Keep your chin up, commander.', icon: '🎖️' },
  { msg: 'Strategy is just organised trial and error.', icon: '🧪' },
  { msg: 'Upgrade time? Upgrade time.', icon: '⬆️' },
  { msg: 'Every pro popped a few late.', icon: '🎈' },
  { msg: "You've survived worse. Probably.", icon: '😅' },
  { msg: "Even the greats let a few through.", icon: '🎈' },
  { msg: "Tiny hiccup, mighty comeback.", icon: '🐣' },
  { msg: "Pop quiz: failed. Retake: ready.", icon: '📝' },
  { msg: "You're warming up, not winding down.", icon: '♨️' },
  { msg: "Pivot! Your towers believe in you.", icon: '🧭' },
  { msg: "This is the 'montage' part.", icon: '🎬' },
  { msg: "Perfect is boring. Keep tinkering.", icon: '🔩' },
  { msg: "Setback logged. Grit upgraded.", icon: '💎' },
  { msg: "Gravity wins some. Not the next.", icon: '🪂' },
  { msg: "A leaky round builds a tighter plan.", icon: '🧩' },
  { msg: "Still in the fight, still dangerous.", icon: '⚔️' },
  { msg: "Reload, reposition, relax.", icon: '🎯' },
  { msg: "Balloons are smug. Prove them wrong.", icon: '😏' },
  { msg: "Bend, don't break.", icon: '🎋' },
  { msg: "Think of it as bonus practice.", icon: '🏋️' },
  { msg: "Next Round has your name on it.", icon: '🏷️' },
  { msg: "Clouds pass. Skies clear.", icon: '⛅' },
  { msg: "One round doesn't define the run.", icon: '🛤️' },
  { msg: "Your towers just need a pep talk.", icon: '📣' },
  { msg: "Defense is a work in progress.", icon: '🚧' },
  { msg: "Almost had 'em. Go again!", icon: '🔁' },
  { msg: "Coffee break, then comeback.", icon: '☕' },
  { msg: "Failure is just plot development.", icon: '📚' },
  { msg: "Aim a little higher next time.", icon: '🏹' },
  { msg: "You're building resilience. Nice.", icon: '🪴' },
];

export function RoundCheer({ k, rough }: { k: number; rough?: boolean }) {
  const e = useMemo(() => ENCOURAGE[Math.floor(R() * ENCOURAGE.length)], [k]); // eslint-disable-line
  if (rough) {
    return (
      <div className="cheer cheer-rough" key={'r' + k} aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => <span key={i} className="cp cp-soft" style={{ ['--x1' as any]: (i - 2) * 26 + 'px', ['--y1' as any]: '-20px', ['--x' as any]: (i - 2) * 30 + 'px', ['--y' as any]: -70 - (i % 2) * 22 + 'px', ['--r' as any]: '0deg', ['--d' as any]: 0.25 + i * 0.12 + 's', ['--s' as any]: 0.9, ['--t' as any]: '2.6s' }}>✦</span>)}
        <div className="cheer-pill fx-rough"><span className="cheer-ic">{e.icon}</span>{e.msg}</div>
      </div>
    );
  }
  return <RoundCheerWin k={k} />;
}

function RoundCheerWin({ k }: { k: number }) {
  const c = useMemo(() => CHEERS[(window as any).__cheerIdx ?? Math.floor(R() * CHEERS.length)], [k]); // eslint-disable-line
  const ps = useMemo(() => particles(c.fx), [c]);
  return (
    <div className={'cheer cheer-' + c.fx} key={k} aria-hidden="true">
      {c.fx === 'rainbow' && <i className="cheer-rb" />}
      {c.fx === 'shock' && <><i className="cheer-ring" /><i className="cheer-ring r2" /></>}
      {c.fx === 'target' && <><i className="cheer-tg" /><i className="cheer-tg t2" /><i className="cheer-tg t3" /></>}
      {c.fx === 'plane' && <i className="cheer-plane">✈️<u /></i>}
      {c.fx === 'rocket' && <i className="cb cb-rocket">🚀<u /></i>}
      {c.fx === 'eq' && <i className="cb cb-eq"><u /><u /><u /><u /><u /><u /><u /></i>}
      {c.fx === 'medal' && <i className="cb cb-medal"><u /></i>}
      {c.fx === 'crown' && <i className="cb cb-crown">👑</i>}
      {c.fx === 'ufo' && <><i className="cb cb-beam" /><i className="cb cb-ufo">🛸</i></>}
      {c.fx === 'snow' && <i className="cb cb-snow">❄</i>}
      {c.fx === 'popcorn' && <i className="cb cb-pop">🍿</i>}
      {c.fx === 'bubbles' && <><i className="cb cb-bub" /><i className="cb cb-bub b2" /><i className="cb cb-bub b3" /></>}
      {['fireworks', 'lightning', 'galaxy', 'aurora', 'meteor', 'sakura', 'prism', 'thumbs', 'tornado', 'laurel', 'pizza', 'robot', 'guitar', 'paint', 'sun', 'moon', 'dragon', 'shuriken', 'pinwheel', 'radar', 'spotlight', 'fizz', 'party', 'castle', 'butterfly', 'ripple', 'magic', 'sunburst', 'hearts', 'flame', 'wave', 'comet', 'gems', 'clover', 'disco'].includes(c.fx) && <i className={'cb cb-' + c.fx} />}
      {ps.map((p, i) => <span key={i} className="cp" style={{ ['--x1' as any]: p.x1 + 'px', ['--y1' as any]: p.y1 + 'px', ['--x' as any]: p.x + 'px', ['--y' as any]: p.y + 'px', ['--r' as any]: p.r + 'deg', ['--d' as any]: p.d + 's', ['--t' as any]: p.t + 's', ['--s' as any]: p.s, color: p.col }}>{p.ch}</span>)}
      <div className={'cheer-pill fx-' + c.fx}><span className="cheer-ic">{c.icon}</span>{c.msg}</div>
    </div>
  );
}

const FINALE: Record<'map' | 'chal' | 'arcade', string[]> = {
  map: ['Map conquered!', 'The skies are safe!', 'Balloon-free zone!', 'Tower-defense royalty!', 'Not one balloon stood a chance!', 'Flawless air superiority!', 'Clear skies, clear conscience!', 'Pop star status achieved!'],
  chal: ['Challenge crushed!', 'Rules? Handled.', 'Against all odds!', 'Handicap? What handicap?', 'Twist survived!', 'Absolute menace!'],
  arcade: ['Game complete!', 'Smooth finish!', 'Top of the cabinet!', 'That was slick!', 'Cabinet conquered!'],
};

/** Big finale: fireworks, a confetti storm and a headline. Used for finishing a map, a challenge or an arcade game. */
export function Finale({ kind, best, flawless, sub }: { kind: 'map' | 'chal' | 'arcade'; best?: boolean; flawless?: boolean; sub?: string }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const head = useMemo(() => (best ? 'NEW BEST!' : flawless ? 'FLAWLESS!' : FINALE[kind][Math.floor(R() * FINALE[kind].length)]), []); // eslint-disable-line
  useEffect(() => {
    const c = cv.current!, x = c.getContext('2d')!;
    const dpr = Math.min(1.5, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight;
    c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
    interface Pt { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; s: number; k: number; rot: number; vr: number }
    let ps: Pt[] = [], raf = 0, last = performance.now(), t = 0, nextFw = 0.1, fw = 0;
    const big = kind !== 'arcade' || !!best;
    const confetti = (n: number, px: number, py: number, spread: number) => { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (R() - 0.5) * spread, v = 260 + R() * 420; ps.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 3 + R() * 1.5, max: 4.5, c: COLS[i % 6], s: 5 + R() * 5, k: 0, rot: R() * 6, vr: (R() - 0.5) * 14 }); } };
    confetti(big ? 70 : 40, W * 0.12, H * 0.95, 0.8); confetti(big ? 70 : 40, W * 0.88, H * 0.95, 0.8);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      nextFw -= dt;
      if (nextFw <= 0 && t < (big ? 4.2 : 2.4) && fw < (big ? 9 : 4)) {
        nextFw = 0.35 + R() * 0.4; fw++;
        const px = W * (0.18 + R() * 0.64), py = H * (0.12 + R() * 0.38), col = COLS[Math.floor(R() * 6)], n = 38;
        for (let i = 0; i < n; i++) { const a = (i / n) * 6.28, v = 90 + R() * 130; ps.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.1 + R() * 0.5, max: 1.5, c: i % 4 === 0 ? '#ffffff' : col, s: 2.6, k: 1, rot: 0, vr: 0 }); }
      }
      x.clearRect(0, 0, W, H);
      for (const p of ps) {
        p.life -= dt; p.vy += (p.k ? 90 : 520) * dt; p.vx *= p.k ? 0.985 : 0.992; p.vy *= p.k ? 0.985 : 0.995; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        const a = Math.max(0, Math.min(1, p.life / (p.k ? 0.7 : 1.2)));
        if (p.k) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.s * (0.5 + a * 0.5), 0, 6.28); x.fill(); x.globalCompositeOperation = 'source-over'; }
        else { x.globalAlpha = a; x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.scale(1, Math.abs(Math.cos(p.rot * 1.3)) * 0.9 + 0.1); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); x.restore(); }
      }
      ps = ps.filter((p) => p.life > 0 && p.y < H + 40);
      x.globalAlpha = 1;
      if (t > 6 && !ps.length) cancelAnimationFrame(raf);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [kind, best]);
  return (
    <div className="finale" aria-hidden="true">
      <canvas ref={cv} className="finale-cv" />
      {/* arcade results already say "New Best!" in their own panel, so no second headline over it */}
      {kind !== 'arcade' && <div className={'finale-banner' + (big_(kind, best) ? ' big' : '')}><b>{head}</b>{sub && <small>{sub}</small>}</div>}
    </div>
  );
}
const big_ = (kind: string, best?: boolean) => kind !== 'arcade' || !!best;
