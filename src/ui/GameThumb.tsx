import React from 'react';
import type { Kind } from './gameRefs';

/** A small drawn sketch of the *style* of a game (path, lanes, grid, merge board...). They are our own simple drawings, not screenshots. */
const P = '#c9b27a', G = '#3d7a3c', G2 = '#4a8a47', D = '#24331f';
const dots = (pts: [number, number][], c: string, r = 4) => pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} fill={c} stroke="#0008" strokeWidth="1" />);

function Scene({ k, c }: { k: Kind; c: string }) {
  switch (k) {
    case 'paths': return <>
      <path d="M-5 60 C 25 60 30 20 60 20 S 95 62 125 50" fill="none" stroke={P} strokeWidth="13" strokeLinecap="round" />
      {[[34, 40], [62, 48], [88, 30]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="15" fill="#fff2" stroke="#fff6" strokeDasharray="3 3" /><circle cx={x} cy={y} r="5" fill={c} stroke="#0008" /></g>)}
      {dots([[12, 60], [20, 56], [48, 22]], '#ff5a5a')}{dots([[70, 28]], '#4ea5ff')}</>;
    case 'invaders': return <>
      {[0, 1, 2].map((r) => Array.from({ length: 6 }, (_, i) => <rect key={r + '-' + i} x={12 + i * 17} y={8 + r * 13} width="11" height="8" rx="2" fill={c} />))}
      {[20, 52, 84].map((x) => <path key={x} d={`M${x} 62 h16 v-6 q-8 -8 -16 0Z`} fill="#6aa0ff" />)}<rect x="56" y="72" width="10" height="5" fill="#fff" /><path d="M61 72 v-8" stroke="#fff" strokeWidth="2" /></>;
    case 'missiles': return <>
      <rect y="62" width="120" height="18" fill="#3a3a2a" />{[14, 40, 66, 92].map((x) => <rect key={x} x={x} y="54" width="14" height="10" fill="#7ad8ff" />)}
      {[[20, 0, 36, 50], [60, 0, 24, 26], [96, 0, 80, 52]].map(([a, b, x, y], i) => <path key={i} d={`M${a} ${b} L ${x} ${y}`} stroke="#ff5a5a" strokeWidth="2" />)}
      <circle cx="52" cy="30" r="9" fill="none" stroke="#fff" strokeWidth="2" />{dots([[36, 50], [80, 52]], '#ffd23a', 3)}</>;
    case 'walls': return <>
      <rect width="120" height="80" fill="#2a4a63" /><path d="M0 0H120V30H0Z" fill="#1e3a52" />
      <path d="M26 70 V 38 H 40 V 44 H 54 V 38 H 68 V 44 H 82 V 38 H 96 V 70 Z" fill="#8a8a96" stroke="#0008" /><rect x="30" y="52" width="60" height="18" fill="#6a5a3a" />
      {dots([[40, 46], [75, 46]], c, 4)}{[[14, 12], [60, 8], [100, 16]].map(([x, y], i) => <path key={i} d={`M${x} ${y} h16 l-3 7 h-10Z`} fill="#c8c8d8" stroke="#0008" />)}</>;
    case 'handheld': return <>
      <rect width="120" height="80" fill="#2a2a2a" /><rect x="10" y="8" width="100" height="64" rx="6" fill={c} stroke="#0008" strokeWidth="2" />
      <rect x="18" y="16" width="84" height="48" rx="2" fill="#a8b46a" />{[[30, 50], [58, 50], [86, 50]].map(([x, y], i) => <rect key={i} x={x - 5} y={y - 8} width="10" height="14" fill="#2b3315" />)}
      <path d="M24 26 H 96" stroke="#2b3315" strokeWidth="3" strokeDasharray="6 5" /></>;
    case 'grid': return <>{Array.from({ length: 24 }, (_, i) => { const x = (i % 6) * 20, y = Math.floor(i / 6) * 20, path = [6, 7, 8, 14, 20, 21, 22].includes(i); return <rect key={i} x={x + 1} y={y + 1} width="18" height="18" rx="2" fill={path ? '#6b5a3a' : i % 3 === 0 ? '#45566e' : G2} />; })}
      {dots([[70, 30], [90, 50], [30, 30]], c, 6)}{dots([[10, 30]], '#ff5a5a', 5)}</>;
    case 'spots': return <>
      <path d="M-5 30 C 30 30 30 62 60 62 S 90 30 125 36" fill="none" stroke={P} strokeWidth="12" strokeLinecap="round" />
      {[[22, 50], [48, 44], [74, 46], [100, 22]].map(([x, y], i) => <g key={i}><rect x={x - 7} y={y - 7} width="14" height="14" rx="3" fill={i % 2 ? '#8a8aa0' : c} stroke="#0008" /><path d={`M${x - 4} ${y + 3} L ${x} ${y - 5} L ${x + 4} ${y + 3}Z`} fill="#fff9" /></g>)}</>;
    case 'lanes': return <>{[0, 1, 2, 3].map((i) => <rect key={i} x="0" y={i * 20 + 1} width="120" height="18" fill={i % 2 ? G : G2} />)}
      {[0, 1, 2, 3].map((i) => <circle key={i} cx="14" cy={i * 20 + 10} r="6" fill={c} stroke="#0008" />)}
      {[[70, 10], [90, 30], [60, 50], [100, 70], [108, 10]].map(([x, y], i) => <rect key={i} x={x - 5} y={y - 6} width="10" height="12" rx="2" fill="#8f9bb0" stroke="#0008" />)}
      {[[34, 10], [30, 50]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.5" fill="#fff" />)}</>;
    case 'merge': return <>
      <rect x="0" y="0" width="120" height="18" fill="#2c2a50" /><path d="M0 9H120" stroke={P} strokeWidth="6" strokeDasharray="6 5" />
      {Array.from({ length: 15 }, (_, i) => { const x = 8 + (i % 5) * 22, y = 24 + Math.floor(i / 5) * 18, on = [0, 2, 6, 8, 12].includes(i); return <g key={i}><rect x={x} y={y} width="18" height="15" rx="3" fill={on ? c : '#ffffff22'} stroke="#fff3" />{on && <circle cx={x + 9} cy={y + 7.5} r="2.2" fill="#fff" />}</g>; })}</>;
    case 'coop': return <>
      <path d="M-5 20 H 90 V 60 H 125" fill="none" stroke={P} strokeWidth="12" strokeLinecap="round" />
      {dots([[20, 38], [48, 38], [70, 42], [108, 36]], c, 5)}{dots([[10, 20], [40, 20]], '#ff5a5a', 4)}
      {[[20, 38], [48, 38], [70, 42], [108, 36]].map(([x, y], i) => <circle key={'r' + i} cx={x} cy={y} r="14" fill="none" stroke="#fff4" strokeDasharray="3 3" />)}</>;
    case 'traps': return <>
      <rect x="0" y="22" width="120" height="36" fill="#4b3f38" /><rect x="0" y="22" width="120" height="4" fill="#2c231e" /><rect x="0" y="54" width="120" height="4" fill="#2c231e" />
      {[24, 50, 76].map((x, i) => <path key={i} d={`M${x} 52 l5 -10 l5 10 M${x + 8} 52 l5 -10 l5 10`} fill={c} stroke="#0008" />)}
      {dots([[8, 40], [96, 40], [108, 36]], '#7aff6a', 5)}<rect x="112" y="26" width="6" height="28" fill="#8f6b3a" /></>;
    case 'kingdom': return <>
      <circle cx="60" cy="40" r="36" fill="#0003" stroke="#fff3" strokeDasharray="3 4" />
      <rect x="50" y="30" width="20" height="20" rx="3" fill={c} stroke="#0008" /><path d="M50 30 l5 -6 l5 6 l5 -6 l5 6" fill={c} stroke="#0008" />
      {dots([[10, 12], [108, 14], [8, 66], [112, 64], [60, 4]], '#ff5a5a', 4)}{dots([[40, 56]], '#fff', 4)}</>;
    case 'duel': return <>
      <rect x="0" y="0" width="60" height="80" fill="#2a4a63" /><rect x="60" y="0" width="60" height="80" fill="#5a3a3a" /><path d="M60 0V80" stroke="#fff6" strokeDasharray="4 4" />
      {[14, 30, 46, 62].map((y, i) => <g key={i}><rect x="10" y={y} width="8" height="8" fill={c} /><rect x="102" y={y} width="8" height="8" fill="#ff8a5a" /></g>)}
      <rect x="26" y="34" width="12" height="12" rx="2" fill="#fff" stroke="#0008" /><rect x="82" y="34" width="12" height="12" rx="2" fill="#fff" stroke="#0008" /></>;
    case 'maze': return <>
      {Array.from({ length: 24 }, (_, i) => <rect key={i} x={(i % 6) * 20 + 1} y={Math.floor(i / 6) * 20 + 1} width="18" height="18" fill="#1b2e42" stroke="#2f4a66" />)}
      {[1, 8, 9, 10, 15, 16, 19, 20].map((i) => <rect key={i} x={(i % 6) * 20 + 4} y={Math.floor(i / 6) * 20 + 4} width="12" height="12" rx="2" fill={c} stroke="#0008" />)}
      <path d="M0 10 H 30 V 30 H 70 V 10 H 110 V 70 H 120" fill="none" stroke="#ff7a7a" strokeWidth="2.5" strokeDasharray="4 3" /></>;
    case 'crystal': return <>
      <rect width="120" height="80" fill="#2b2a44" /><path d="M60 22 L74 40 L60 58 L46 40Z" fill="#7affff" stroke="#fff" />
      {dots([[34, 22], [88, 22], [34, 60], [88, 60]], c, 6)}{dots([[6, 40], [112, 8], [112, 72]], '#ff7a5a', 5)}</>;
    case 'gems': return <>
      <path d="M-5 50 C 30 50 40 20 70 20 S 100 60 125 40" fill="none" stroke={P} strokeWidth="11" strokeLinecap="round" />
      {[[32, 32], [64, 46], [96, 24]].map(([x, y], i) => <g key={i}><rect x={x - 8} y={y - 8} width="16" height="16" rx="3" fill="#5a5a70" stroke="#0008" /><path d={`M${x} ${y - 5} l5 5 l-5 5 l-5 -5Z`} fill={['#ff5a8a', '#5affc0', '#ffd23a'][i]} stroke="#fff" /></g>)}</>;
    case 'elements': return <>
      <rect width="120" height="80" fill="#26233a" />
      {['#ffe066', '#9a66ff', '#4ea5ff', '#ff6a3a', '#6aff7a', '#c48a4a'].map((col, i) => <circle key={i} cx={20 + (i % 3) * 40} cy={24 + Math.floor(i / 3) * 34} r="13" fill={col} stroke="#0008" strokeWidth="1.5" />)}
      <path d="M33 24 H 47 M73 24 H 87 M60 37 V 47" stroke="#fff9" strokeWidth="2" /></>;
    case 'factory': return <>
      <rect width="120" height="80" fill="#2a2f3a" />
      <path d="M0 30 H 70 M 70 30 V 60 M 70 60 H 120" fill="none" stroke="#8a93a8" strokeWidth="6" strokeDasharray="5 4" />
      {dots([[20, 30], [44, 30], [70, 44]], c, 4)}
      <rect x="86" y="30" width="16" height="16" rx="3" fill="#6a7390" stroke="#0008" /><rect x="102" y="35" width="12" height="6" fill="#aab4d0" />{dots([[108, 66]], '#ff5a5a', 4)}</>;
  }
}

export function GameThumb({ kind, color, label }: { kind: Kind; color: string; label: string }) {
  return (
    <svg className="game-thumb" viewBox="0 0 120 80" role="img" aria-label={`Sketch of the style: ${label}`}>
      <rect width="120" height="80" rx="8" fill={D} /><g clipPath="url(#gt-clip)"><Scene k={kind} c={color} /></g>
      <defs><clipPath id="gt-clip"><rect width="120" height="80" rx="8" /></clipPath></defs>
      <rect width="120" height="80" rx="8" fill="none" stroke="#fff4" strokeWidth="1.5" />
    </svg>
  );
}

import type { GameRef } from './gameRefs';
/** Thumbnail on the left with a caption, used at the top of a game card. */
export function GameHead({ r }: { r: GameRef }) {
  return <div className="game-hd"><GameThumb kind={r.kind} color={r.color} label={r.style} /><small>Style sketch: {r.style}. Our own drawing, not a screenshot.</small></div>;
}
export function GameLinks({ r }: { r: GameRef }) {
  return <div className="game-links"><b>Read more</b>{r.links.map(([t, u]) => <a key={u} href={u} target="_blank" rel="noopener noreferrer">{t}</a>)}</div>;
}

import { rowRef } from './gameRefs';
/** Small sketch and Wikipedia link for a timeline row that names a game, or nothing. */
export function RowRef({ name }: { name: string }) {
  const r = rowRef(name); if (!r) return null;
  return <span className="row-ref"><GameThumb kind={r[1]} color={r[2]} label={name} /><a href={r[3]} target="_blank" rel="noopener noreferrer">Wikipedia</a></span>;
}
