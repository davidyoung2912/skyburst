import React from 'react';

export type AiKind = 'play' | 'hammer' | 'coin' | 'up' | 'undo' | 'retry' | 'exit' | 'joystick' | 'calendar' | 'trophy' | 'book' | 'x' | 'chart' | 'trash' | 'deploy' | 'fast' | 'shuffle' | 'check' | 'plus' | 'help' | 'target' | 'next' | 'skip' | 'copy' | 'share' | 'star' | 'gift' | 'map' | 'sparkle' | 'ouch' | 'party' | 'sad' | 'zzz' | 'alarm' | 'crown' | 'cone' | 'nervous' | 'danger' | 'hello' | 'joker' | 'gear' | 'tPlay' | 'tArcade' | 'tDaily' | 'tChal' | 'tHow' | 'tTd' | 'tHist' | 'tEnc' | 'tStats' | 'tTrophy' | 'dEasy' | 'dMed' | 'dHard' | 'dExp';

const st = { fill: 'none', stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Small animated glyphs for the left side of call-to-action buttons. Motion is CSS (see .ai-* in styles.css) so Calm mode switches it off. */
export function Ai({ k, size = 20 }: { k: AiKind; size?: number }) {
  let g: React.ReactNode;
  switch (k) {
    case 'play': g = <path className="ai-nudge" d="M7 4.5v15l12.5-7.5z" fill="#fff" stroke="rgba(0,0,0,.25)" strokeWidth="1" strokeLinejoin="round" />; break;
    case 'hammer': g = <g className="ai-swing" style={{ transformOrigin: '6px 19px' }}><path d="M6 19L15 9" stroke="#7a4a1a" strokeWidth="3.2" strokeLinecap="round" /><g transform="rotate(-48 15 8)"><rect x="9.5" y="3.5" width="11" height="7" rx="1.8" fill="#e8ecf4" stroke="#2a2c36" strokeWidth="1.4" /><rect x="9.5" y="3.5" width="3" height="7" rx="1.2" fill="#9aa0b0" /></g></g>; break;
    case 'coin': g = <g className="ai-flip" style={{ transformOrigin: '12px 12px' }}><circle cx="12" cy="12" r="9" fill="#ffc21a" stroke="#8a5a00" strokeWidth="1.6" /><path d="M12 7v10M14.5 9.5c0-1.2-1-1.8-2.5-1.8s-2.5.6-2.5 1.8 1 1.6 2.5 1.9 2.5.7 2.5 1.9-1 1.8-2.5 1.8-2.5-.6-2.5-1.8" stroke="#8a5a00" strokeWidth="1.4" fill="none" strokeLinecap="round" /></g>; break;
    case 'up': g = <g className="ai-bob"><path d="M12 20V6M6 12l6-6 6 6" {...st} /></g>; break;
    case 'undo': g = <g className="ai-spin-ccw" style={{ transformOrigin: '12px 12px' }}><path d="M5 9h9a5 5 0 010 10H8" {...st} /><path d="M9 4.5L4.5 9 9 13.5" {...st} /></g>; break;
    case 'retry': g = <g className="ai-spin" style={{ transformOrigin: '12px 12px' }}><path d="M19 12a7 7 0 11-2.2-5.1" {...st} /><path d="M19.5 3.5v5h-5" {...st} /></g>; break;
    case 'exit': g = <g><path d="M10 4H5v16h5" {...st} /><g className="ai-slide-l"><path d="M20 12H9M13 8l-4 4 4 4" {...st} /></g></g>; break;
    case 'joystick': g = <g><rect x="5" y="16" width="14" height="5" rx="2" fill="#fff" opacity=".9" /><g className="ai-wiggle" style={{ transformOrigin: '12px 16px' }}><path d="M12 16V8" {...st} strokeWidth="2.6" /><circle cx="12" cy="6" r="3.4" fill="#ff5a6a" stroke="rgba(0,0,0,.3)" strokeWidth="1" /></g></g>; break;
    case 'calendar': g = <g><rect x="4" y="5.5" width="16" height="15" rx="2.5" fill="#fff" stroke="rgba(0,0,0,.25)" strokeWidth="1" /><rect x="4" y="5.5" width="16" height="4.5" rx="2" fill="#ff5a6a" /><path d="M8 3.5v3M16 3.5v3" {...st} stroke="#fff" /><path className="ai-twinkle" style={{ transformOrigin: '12px 15px' }} d="M12 11.8l1.1 2.3 2.5.3-1.9 1.7.5 2.5-2.2-1.3-2.2 1.3.5-2.5-1.9-1.7 2.5-.3z" fill="#ffc21a" /></g>; break;
    case 'trophy': g = <g className="ai-bounce"><path d="M7 4h10v5a5 5 0 01-10 0z" fill="#ffd23a" stroke="#8a5a00" strokeWidth="1.4" /><path d="M7 6H4.5c0 3 1.2 4.5 3 4.8M17 6h2.5c0 3-1.2 4.5-3 4.8" {...st} stroke="#ffd23a" strokeWidth="1.6" /><path d="M12 14v3.5M8 20h8M9.5 17.5h5" {...st} stroke="#ffd23a" /><path className="ai-shine" d="M9 6l1.5 4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" /></g>; break;
    case 'help': g = <g className="ai-bob"><circle cx="12" cy="12" r="9.5" fill="#fff" stroke="rgba(0,0,0,.25)" strokeWidth="1" /><path d="M9 9.5a3 3 0 1 1 4.2 2.7c-.9.5-1.2 1-1.2 2" fill="none" stroke="#2a3a7a" strokeWidth="2.2" strokeLinecap="round" /><circle cx="12" cy="17.4" r="1.3" fill="#2a3a7a" /></g>; break;
    case 'target': g = <g><circle cx="12" cy="12" r="9" fill="#fff" stroke="rgba(0,0,0,.25)" strokeWidth="1" /><circle cx="12" cy="12" r="5.5" fill="#ff5a5a" /><circle className="ai-bob" cx="12" cy="12" r="2.2" fill="#fff" /></g>; break;
    case 'book': g = <g><path d="M4 5.5c3-1 6-1 8 .8 2-1.8 5-1.8 8-.8V19c-3-1-6-1-8 .8-2-1.8-5-1.8-8-.8z" fill="#fff" stroke="rgba(0,0,0,.25)" strokeWidth="1" /><path d="M12 6.3v13.5" stroke="rgba(0,0,0,.3)" strokeWidth="1.2" /><path className="ai-page" style={{ transformOrigin: '12px 12px' }} d="M12 6.3c2-1.8 5-1.8 8-.8V19c-3-1-6-1-8 .8z" fill="#cfe6ff" /></g>; break;
    case 'x': g = <path className="ai-wiggle" style={{ transformOrigin: '12px 12px' }} d="M6 6l12 12M18 6L6 18" {...st} strokeWidth="3" />; break;
    case 'chart': g = <g>{[0, 1, 2].map((i) => <rect key={i} className={'ai-bar ai-bar' + i} style={{ transformOrigin: `${6 + i * 5.5}px 20px` }} x={4.5 + i * 5.5} y="6" width="3.6" height="14" rx="1" fill={['#7aff9a', '#ffd23a', '#6ad2ff'][i]} />)}</g>; break;
    case 'trash': g = <g><path d="M6.5 8.5l1 11.5h9l1-11.5" {...st} /><g className="ai-lid" style={{ transformOrigin: '6px 7px' }}><path d="M4.5 7h15M9.5 7V4.5h5V7" {...st} /></g></g>; break;
    case 'deploy': g = <g className="ai-drop"><path d="M12 21s6-5.8 6-11a6 6 0 10-12 0c0 5.2 6 11 6 11z" fill="#fff" stroke="rgba(0,0,0,.3)" strokeWidth="1" /><circle cx="12" cy="10" r="2.4" fill="#ff5a6a" /></g>; break;
    case 'fast': g = <g><path className="ai-chev1" d="M4 5v14l8-7z" fill="#fff" /><path className="ai-chev2" d="M12 5v14l8-7z" fill="#fff" /></g>; break;
    case 'shuffle': g = <g className="ai-wiggle" style={{ transformOrigin: '12px 12px' }}><path d="M4 8h4c4 0 4 8 8 8h4M4 16h4c1.5 0 2.5-1 3.3-2.4M13 9.6C13.8 8.6 14.7 8 16 8h4" {...st} /><path d="M17.5 5.5L20 8l-2.5 2.5M17.5 13.5L20 16l-2.5 2.5" {...st} /></g>; break;
    case 'plus': g = <g className="ai-plus" style={{ transformOrigin: '12px 12px' }}><path d="M12 5v14M5 12h14" {...st} strokeWidth="3.4" /></g>; break;
    case 'next': g = <g className="ai-nudge"><path d="M4.5 12h14M13 6l6 6-6 6" {...st} /></g>; break;
    case 'skip': g = <g className="ai-nudge"><path d="M5 5.5v13l9.5-6.5z" fill="#fff" stroke="rgba(0,0,0,.25)" strokeWidth="1" strokeLinejoin="round" /><path d="M18 5.5v13" {...st} strokeWidth="2.8" /></g>; break;
    case 'copy': g = <g className="ai-bob"><rect x="8.5" y="8.5" width="11" height="11.5" rx="2.2" fill="#fff" stroke="rgba(0,0,0,.25)" strokeWidth="1" /><path d="M15.5 5.5v-.3a1.7 1.7 0 00-1.7-1.7H6.2a1.7 1.7 0 00-1.7 1.7v8.6a1.7 1.7 0 001.7 1.7h.3" {...st} /></g>; break;
    case 'share': g = <g><g className="ai-bob"><path d="M12 14.5V3.5M7.5 8L12 3.5 16.5 8" {...st} /></g><path d="M5 13v6.5h14V13" {...st} /></g>; break;
    case 'star': g = <g className="ai-wiggle" style={{ transformOrigin: '12px 12px' }}><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="#ffd23a" stroke="#8a5a00" strokeWidth="1.3" strokeLinejoin="round" /></g>; break;
    case 'gift': g = <g className="ai-bounce"><rect x="4" y="10" width="16" height="10" rx="1.8" fill="#ff5a7a" stroke="rgba(0,0,0,.3)" strokeWidth="1" /><rect x="3" y="7" width="18" height="4" rx="1.4" fill="#ff8aa0" stroke="rgba(0,0,0,.3)" strokeWidth="1" /><path d="M12 7v13" stroke="#ffd23a" strokeWidth="2.4" /><path d="M12 7C9 7 7.5 3.5 10 3.5S12 6 12 7zM12 7c3 0 4.5-3.5 2-3.5S12 6 12 7z" fill="none" stroke="#ffd23a" strokeWidth="1.8" strokeLinejoin="round" /></g>; break;
    case 'map': g = <g className="ai-bob"><path d="M3.5 6.5l5.5-2 6 2.5 5.5-2v13l-5.5 2-6-2.5-5.5 2z" fill="#fff" stroke="rgba(0,0,0,.25)" strokeWidth="1" strokeLinejoin="round" /><path d="M9 4.5v13M15 7v13" stroke="rgba(0,0,0,.35)" strokeWidth="1.3" /></g>; break;
    case 'sparkle': g = <g className="ai-spin" style={{ transformOrigin: '12px 12px' }}><path d="M12 3c.8 5 2.2 7.2 9 9-6.8 1.8-8.2 4-9 9-.8-5-2.2-7.2-9-9 6.8-1.8 8.2-4 9-9z" fill="#fff" stroke="rgba(0,0,0,.25)" strokeWidth="1" strokeLinejoin="round" /></g>; break;
    case 'ouch': g = (
      <g>
        <g className="ai-dizzy" style={{ transformOrigin: '12px 12px' }}>
          <g className="ai-orbit" style={{ transformOrigin: '12px 12px' }}>
            <path d="M12 1.2l.9 1.8 2 .3-1.45 1.4.35 2L12 5.7l-1.8.95.35-2L9.1 3.3l2-.3z" fill="#ffd23a" stroke="#8a5a00" strokeWidth=".5" />
            <path d="M3.6 6.2l.6 1.2 1.3.2-.95.9.25 1.3-1.2-.65-1.2.65.25-1.3-.95-.9 1.3-.2z" fill="#ffe066" stroke="#8a5a00" strokeWidth=".4" />
            <path d="M20.4 6.2l.6 1.2 1.3.2-.95.9.25 1.3-1.2-.65-1.2.65.25-1.3-.95-.9 1.3-.2z" fill="#ffe066" stroke="#8a5a00" strokeWidth=".4" />
          </g>
        </g>
        <g className="ai-woozy" style={{ transformOrigin: '12px 22px' }}>
          <path d="M12 21.4l-1.5 2.1h3z" fill="#c4263a" />
          <ellipse cx="12" cy="14" rx="7.2" ry="8" fill="#ff4a5e" stroke="#8f1426" strokeWidth="1.2" />
          <ellipse cx="9.2" cy="9.6" rx="1.6" ry="2.4" fill="#fff" opacity=".4" transform="rotate(25 9.2 9.6)" />
          <path d="M8.2 11.4l2.4 2.4M10.6 11.4l-2.4 2.4M13.4 11.4l2.4 2.4M15.8 11.4l-2.4 2.4" stroke="#3a0a12" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M9 17.4q1.5-1.6 3-.2t3-.2" fill="none" stroke="#3a0a12" strokeWidth="1.3" strokeLinecap="round" />
          <g transform="rotate(-24 16 8.5)"><rect x="13.2" y="7" width="6" height="3.2" rx=".9" fill="#ffd9a8" stroke="#a8743a" strokeWidth=".6" /><circle cx="15" cy="8.6" r=".3" fill="#a8743a" /><circle cx="17.4" cy="8.6" r=".3" fill="#a8743a" /></g>
          <path className="ai-sweat" d="M19.6 12.4c.9 1.2 1.2 1.9.3 2.4s-1.6-.4-.3-2.4z" fill="#8fd8ff" stroke="#3a8ab8" strokeWidth=".4" />
        </g>
      </g>
    ); break;
    case 'party': g = (
      <g>
<g className="ai-conf"><rect x="2" y="3" width="2" height="1.4" fill="#4ad6ff" transform="rotate(30 3 3.7)" /><rect x="20" y="5" width="2" height="1.4" fill="#ffd23a" transform="rotate(-30 21 5.7)" /><circle cx="5" cy="9" r=".9" fill="#7dff8a" /><circle cx="20" cy="11" r=".9" fill="#ff7ad9" /></g>
<g className="ai-bounce" style={{ transformOrigin: '12px 22px' }}><path d="M12 21.4l-1.5 2.1h3z" fill="#1d7a3a" /><ellipse cx="12" cy="14.2" rx="7" ry="7.6" fill="#3ddc6a" stroke="#1d7a3a" strokeWidth="1.2" /><ellipse cx="9.2" cy="10.4" rx="1.5" ry="2.2" fill="#fff" opacity=".4" transform="rotate(25 9.2 10.4)" />
<path d="M8.5 7.4L12 .8l3.5 6.6z" fill="#ff5a7a" stroke="#8f1426" strokeWidth=".9" strokeLinejoin="round" /><circle cx="12" cy=".9" r="1.1" fill="#ffd23a" />
<path d="M8.6 13.4q1.2-1.6 2.4 0M13 13.4q1.2-1.6 2.4 0" stroke="#3a0a12" strokeWidth="1.3" strokeLinecap="round" fill="none" /><path d="M9 16.6q3 3 6 0z" fill="#3a0a12" stroke="#3a0a12" strokeWidth=".8" strokeLinejoin="round" /></g></g>
    ); break;
    case 'sad': g = (
      <g className="ai-droop" style={{ transformOrigin: '12px 22px' }}><path d="M12 21.6l-1.5 2h3z" fill="#2f6bb0" /><path d="M12 5.6c-4.4 0-7.2 3.2-7.2 7.2 0 3.6 2.4 7.6 7.2 8.4 4.8-.8 7.2-4.8 7.2-8.4 0-4-2.8-7.2-7.2-7.2z" fill="#5aa8ff" stroke="#2f6bb0" strokeWidth="1.2" /><ellipse cx="9.2" cy="9.8" rx="1.4" ry="2" fill="#fff" opacity=".35" transform="rotate(25 9.2 9.8)" />
<path d="M8 12.2q1.4-1 2.8 0M13.2 12.2q1.4-1 2.8 0" stroke="#3a0a12" strokeWidth="1.3" strokeLinecap="round" fill="none" /><path d="M9.2 17.2q2.8-2.4 5.6 0" stroke="#3a0a12" strokeWidth="1.3" strokeLinecap="round" fill="none" /><path className="ai-tear" d="M16.4 14c.9 1.3 1.2 2 .3 2.5s-1.6-.5-.3-2.5z" fill="#bfe8ff" stroke="#3a8ab8" strokeWidth=".4" /></g>
    ); break;
    case 'zzz': g = (
      <g><g className="ai-bob" style={{ transformOrigin: '12px 22px' }}><path d="M12 21.4l-1.5 2.1h3z" fill="#5a3a9a" /><ellipse cx="12" cy="13.5" rx="7" ry="7.8" fill="#b58cff" stroke="#5a3a9a" strokeWidth="1.2" /><ellipse cx="9.2" cy="9.2" rx="1.6" ry="2.4" fill="#fff" opacity=".4" transform="rotate(25 9.2 9.2)" />
<path d="M8 13.2q1.4 1.2 2.8 0M13.2 13.2q1.4 1.2 2.8 0" stroke="#3a0a12" strokeWidth="1.3" strokeLinecap="round" fill="none" /><ellipse cx="12" cy="17" rx="1.1" ry=".8" fill="#3a0a12" /></g>
<g className="ai-zzz"><text x="17" y="8" fontSize="6" fontWeight="900" fill="#fff" stroke="#5a3a9a" strokeWidth=".4">Z</text></g><g className="ai-zzz ai-zzz2"><text x="20.2" y="4.6" fontSize="4.2" fontWeight="900" fill="#fff" stroke="#5a3a9a" strokeWidth=".3">z</text></g></g>
    ); break;
    case 'alarm': g = (
      <g className="ai-ring" style={{ transformOrigin: '12px 13px' }}><circle cx="6" cy="5" r="3" fill="#ff5a7a" stroke="#8f1426" strokeWidth=".9" /><circle cx="18" cy="5" r="3" fill="#ff5a7a" stroke="#8f1426" strokeWidth=".9" /><circle cx="12" cy="13.5" r="8" fill="#fff" stroke="#8f1426" strokeWidth="1.5" /><path d="M12 8.5v5.2l3.4 2" fill="none" stroke="#3a0a12" strokeWidth="1.6" strokeLinecap="round" /><path d="M6 22l2-2.6M18 22l-2-2.6" stroke="#8f1426" strokeWidth="1.6" strokeLinecap="round" /></g>
    ); break;
    case 'crown': g = (
      <g className="ai-bounce" style={{ transformOrigin: '12px 20px' }}><path d="M3 18l-1-11 5.5 4.5L12 4l4.5 7.5L22 7l-1 11z" fill="#ffd23a" stroke="#8a5a00" strokeWidth="1.3" strokeLinejoin="round" /><rect x="3" y="18" width="18" height="3" rx="1" fill="#ffb81f" stroke="#8a5a00" strokeWidth="1" /><circle cx="12" cy="13.6" r="1.4" fill="#ff5a7a" /><circle cx="7.4" cy="15" r="1" fill="#4ad6ff" /><circle cx="16.6" cy="15" r="1" fill="#7dff8a" /><g className="ai-glint"><path d="M19 2l.7 1.6 1.6.7-1.6.7L19 6.6l-.7-1.6-1.6-.7 1.6-.7z" fill="#fff" /></g></g>
    ); break;
    case 'cone': g = (
      <g className="ai-wiggle" style={{ transformOrigin: '12px 22px' }}><rect x="3" y="19.5" width="18" height="3" rx="1" fill="#e8741a" stroke="#7a3a00" strokeWidth="1" /><path d="M8 19.5L10.6 3h2.8L16 19.5z" fill="#ff8a2a" stroke="#7a3a00" strokeWidth="1.2" strokeLinejoin="round" /><path d="M9.3 11.2h5.4l.5 3.2H8.8z" fill="#fff" /><path d="M10 6.8h4l.4 2.4H9.6z" fill="#fff" /></g>
    ); break;
    case 'nervous': g = (
      <g><g className="ai-shake" style={{ transformOrigin: '12px 22px' }}><path d="M12 21.4l-1.5 2.1h3z" fill="#9a5a00" /><ellipse cx="12" cy="13.5" rx="7" ry="7.8" fill="#ffb02e" stroke="#9a5a00" strokeWidth="1.2" /><ellipse cx="9.2" cy="9.2" rx="1.6" ry="2.4" fill="#fff" opacity=".4" transform="rotate(25 9.2 9.2)" />
<circle cx="9.4" cy="12" r="2.1" fill="#fff" stroke="#3a0a12" strokeWidth=".8" /><circle cx="14.6" cy="12" r="2.1" fill="#fff" stroke="#3a0a12" strokeWidth=".8" /><circle className="ai-look" cx="9.4" cy="12" r=".9" fill="#3a0a12" /><circle className="ai-look" cx="14.6" cy="12" r=".9" fill="#3a0a12" /><path d="M9 17.4l1.5-1 1.5 1 1.5-1 1.5 1" stroke="#3a0a12" strokeWidth="1.3" strokeLinecap="round" fill="none" /><path className="ai-sweat" d="M19 8.8c.9 1.2 1.2 1.9.3 2.4s-1.6-.4-.3-2.4z" fill="#8fd8ff" stroke="#3a8ab8" strokeWidth=".4" /></g></g>
    ); break;
    case 'danger': g = (
      <g className="ai-shake" style={{ transformOrigin: '12px 20px' }}><path d="M12 2.4L22.4 20.6H1.6z" fill="#ffd23a" stroke="#8a5a00" strokeWidth="1.5" strokeLinejoin="round" /><path d="M12 8.6v6" stroke="#3a0a12" strokeWidth="2.2" strokeLinecap="round" /><circle cx="12" cy="17.8" r="1.3" fill="#3a0a12" /></g>
    ); break;
    case 'hello': g = (
      <g><g ><path d="M12 21.4l-1.5 2.1h3z" fill="#1a7a5a" /><ellipse cx="12" cy="13.5" rx="7" ry="7.8" fill="#4ad6a0" stroke="#1a7a5a" strokeWidth="1.2" /><ellipse cx="9.2" cy="9.2" rx="1.6" ry="2.4" fill="#fff" opacity=".4" transform="rotate(25 9.2 9.2)" />
<circle cx="9.4" cy="12.4" r="1.1" fill="#3a0a12" /><circle cx="14.6" cy="12.4" r="1.1" fill="#3a0a12" /><path d="M9 16q3 3 6 0" stroke="#3a0a12" strokeWidth="1.3" strokeLinecap="round" fill="none" /></g>
<g className="ai-hand" style={{ transformOrigin: '20px 17px' }}><path d="M19 17.5v-6.2a1 1 0 012 0v3.6l.4-.2a1 1 0 011.4 1.2l-1 3.6c-.4 1.4-1.7 2.4-3.1 2.4h-.4" fill="#ffd9a8" stroke="#a8743a" strokeWidth=".8" strokeLinejoin="round" /></g></g>
    ); break;
    case 'joker': g = (
      <g className="ai-flip" style={{ transformOrigin: '12px 12px' }}><rect x="4.5" y="2.5" width="15" height="19" rx="2.2" fill="#fff" stroke="#3a2a6a" strokeWidth="1.4" /><path d="M8 11l-1-5.6 3 2 2-3.4 2 3.4 3-2-1 5.6z" fill="#ff5a7a" stroke="#8f1426" strokeWidth=".8" strokeLinejoin="round" /><circle cx="7" cy="5.2" r=".9" fill="#ffd23a" /><circle cx="17" cy="5.2" r=".9" fill="#ffd23a" /><circle cx="12" cy="3.9" r=".9" fill="#ffd23a" /><circle cx="10.2" cy="14" r=".9" fill="#3a2a6a" /><circle cx="13.8" cy="14" r=".9" fill="#3a2a6a" /><path d="M9.4 17q2.6 2.6 5.2 0" fill="none" stroke="#3a2a6a" strokeWidth="1.2" strokeLinecap="round" /></g>
    ); break;
    case 'gear': g = (
      <g className="ai-spin" style={{ transformOrigin: '12px 12px' }}><path d="M10.4 2h3.2l.5 2.6 1.9.8 2.2-1.5 2.3 2.3-1.5 2.2.8 1.9 2.6.5v3.2l-2.6.5-.8 1.9 1.5 2.2-2.3 2.3-2.2-1.5-1.9.8-.5 2.6h-3.2l-.5-2.6-1.9-.8-2.2 1.5-2.3-2.3 1.5-2.2-.8-1.9L2 13.6v-3.2l2.6-.5.8-1.9-1.5-2.2 2.3-2.3 2.2 1.5 1.9-.8z" fill="#c9d4ea" stroke="#4a5a7a" strokeWidth="1.2" strokeLinejoin="round" /><circle cx="12" cy="12" r="3.2" fill="#2a3452" stroke="#4a5a7a" strokeWidth="1.2" /></g>
    ); break;
    case 'tPlay': g = (
      <g>
<defs><radialGradient id="tg-pl" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#ff9aa6" /><stop offset=".55" stopColor="#ff3d55" /><stop offset="1" stopColor="#b3122c" /></radialGradient></defs>
<g className="ai-bob" style={{ transformOrigin: '10px 22px' }}><path d="M10 20.4c-1 1-2 1.4-1.2 2.4s1.8.2 1.2 1.6" fill="none" stroke="#fff" strokeWidth=".7" strokeLinecap="round" /><path d="M10 19.6l-1.7 2.2h3.4z" fill="#b3122c" /><path d="M10 1.6c-4.6 0-7.4 3.4-7.4 7.6 0 4.4 3 8.6 7.4 10.4 4.4-1.8 7.4-6 7.4-10.4 0-4.2-2.8-7.6-7.4-7.6z" fill="url(#tg-pl)" stroke="#8f1426" strokeWidth="1.1" />
<ellipse cx="6.6" cy="6" rx="1.6" ry="2.6" fill="#fff" opacity=".55" transform="rotate(25 6.6 6)" />
<circle cx="7.5" cy="9" r="1.5" fill="#fff" stroke="#3a0a12" strokeWidth=".6" /><circle cx="12.5" cy="9" r="1.5" fill="#fff" stroke="#3a0a12" strokeWidth=".6" /><circle cx="7.9" cy="9.1" r=".7" fill="#3a0a12" /><circle cx="12.9" cy="9.1" r=".7" fill="#3a0a12" />
<path d="M7 12.4q3 3.8 6 0z" fill="#3a0a12" stroke="#3a0a12" strokeWidth=".7" strokeLinejoin="round" /><path d="M8.2 13.2q1.8 1.3 3.6 0" fill="#ff7a8a" /></g>
<g className="ai-nudge"><path d="M23 2.6l-5.6 3.2" stroke="#6b4a2a" strokeWidth="1.1" strokeLinecap="round" /><path d="M17.6 5.7l-2.4-.3 1-2.2z" fill="#c9d4ea" stroke="#4a5a7a" strokeWidth=".6" strokeLinejoin="round" /><path d="M23 2.6l-1.6-.2M23 2.6l-.2 1.7" stroke="#ff5a7a" strokeWidth="1" strokeLinecap="round" /></g>
<g className="ai-twinkle"><path d="M20.4 9.6l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5z" fill="#ffe066" /></g></g>
    ); break;
    case 'tArcade': g = (
      <g>
<path d="M4.5 22.5V5.2A3.2 3.2 0 017.7 2h8.6a3.2 3.2 0 013.2 3.2v17.3z" fill="#7a4aff" stroke="#2c1a6a" strokeWidth="1.2" strokeLinejoin="round" />
<rect x="6" y="3.4" width="12" height="2.6" rx=".8" fill="#2c1a6a" /><g className="ai-flick"><rect x="6.6" y="4" width="2.2" height="1.4" rx=".4" fill="#ff5a7a" /><rect x="10.9" y="4" width="2.2" height="1.4" rx=".4" fill="#ffd23a" /><rect x="15.2" y="4" width="2.2" height="1.4" rx=".4" fill="#4ad6ff" /></g>
<rect x="6.3" y="7.2" width="11.4" height="6.4" rx="1" fill="#0b1226" stroke="#a99aff" strokeWidth=".8" /><g className="ai-pix"><circle cx="12" cy="10.4" r="1.7" fill="#ff4a5e" /><path d="M10.9 9.7l.5.3M13.1 9.7l-.5.3" stroke="#fff" strokeWidth=".6" /></g><rect x="7.4" y="8.2" width="1.2" height="1.2" fill="#7dff8a" /><rect x="15.4" y="8.2" width="1.2" height="1.2" fill="#7dff8a" />
<path d="M4.5 15.4h15v2.8h-15z" fill="#5a34cc" stroke="#2c1a6a" strokeWidth=".9" /><g className="ai-stick" style={{ transformOrigin: '8.6px 17px' }}><path d="M8.6 17v-2.2" stroke="#ddd" strokeWidth="1" strokeLinecap="round" /><circle cx="8.6" cy="14.2" r="1.5" fill="#ff3d55" stroke="#8f1426" strokeWidth=".7" /></g>
<circle className="ai-b1" cx="13.4" cy="16.6" r="1" fill="#ffd23a" stroke="#8a5a00" strokeWidth=".6" /><circle className="ai-b2" cx="16.2" cy="16.6" r="1" fill="#4ad68a" stroke="#1a6a3a" strokeWidth=".6" /></g>
    ); break;
    case 'tDaily': g = (
      <g>
<rect x="2.5" y="4" width="19" height="18" rx="2.6" fill="#fff" stroke="#8f1426" strokeWidth="1.3" /><path d="M2.5 9V6.6A2.6 2.6 0 015.1 4h13.8a2.6 2.6 0 012.6 2.6V9z" fill="#ff4a5e" stroke="#8f1426" strokeWidth="1.3" strokeLinejoin="round" />
<rect x="6.8" y="1.6" width="2" height="4.2" rx="1" fill="#e8e8f0" stroke="#555" strokeWidth=".7" /><rect x="15.2" y="1.6" width="2" height="4.2" rx="1" fill="#e8e8f0" stroke="#555" strokeWidth=".7" />
<g className="ai-spin" style={{ transformOrigin: '12px 15.6px' }}><path d="M12 9.6v1.4M12 20.2v1.4M6 15.6h1.4M16.6 15.6H18M7.8 11.4l1 1M15.2 18.8l1 1M16.2 11.4l-1 1M8.8 18.8l-1 1" stroke="#ffb81f" strokeWidth="1.3" strokeLinecap="round" /></g>
<circle cx="12" cy="15.6" r="3.4" fill="#ffd23a" stroke="#c98a00" strokeWidth=".9" /><circle cx="10.9" cy="15" r=".5" fill="#3a0a12" /><circle cx="13.1" cy="15" r=".5" fill="#3a0a12" /><path d="M10.7 16.6q1.3 1.2 2.6 0" fill="none" stroke="#3a0a12" strokeWidth=".7" strokeLinecap="round" />
<path d="M21.5 18.4v1.2a2.6 2.6 0 01-2.6 2.4h-1.4c.5-2 1.6-3.2 4-3.6z" fill="#dcdce8" /></g>
    ); break;
    case 'tChal': g = (
      <g>
<g className="ai-bounce" style={{ transformOrigin: '12px 22px' }}>
<path d="M7 3h10v6.2a5 5 0 01-10 0z" fill="#ffd23a" stroke="#8a5a00" strokeWidth="1.3" strokeLinejoin="round" /><path d="M7 5H3.6c0 3 1.4 4.6 3.8 5M17 5h3.4c0 3-1.4 4.6-3.8 5" fill="none" stroke="#8a5a00" strokeWidth="1.3" strokeLinecap="round" />
<path d="M9 4.6v4.6" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" opacity=".6" /><path d="M12 6l.9 1.9 2 .3-1.5 1.4.4 2L12 10.6l-1.8 1 .4-2-1.5-1.4 2-.3z" fill="#ff7a2a" stroke="#8a5a00" strokeWidth=".5" />
<rect x="10.8" y="14" width="2.4" height="3" fill="#e8a81a" stroke="#8a5a00" strokeWidth=".8" /><path d="M7 21.4l1.4-4.2h7.2L17 21.4z" fill="#ffb81f" stroke="#8a5a00" strokeWidth="1.1" strokeLinejoin="round" /><rect x="9" y="18.6" width="6" height="1.6" rx=".4" fill="#fff6c8" /></g>
<g className="ai-glint2"><path d="M18.4 1.6l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" fill="#fff" /></g><g className="ai-conf"><rect x="1.6" y="8" width="1.8" height="1.2" fill="#4ad6ff" transform="rotate(30 2 8.6)" /><circle cx="21.6" cy="13" r=".8" fill="#ff7ad9" /><circle cx="2.6" cy="16" r=".8" fill="#7dff8a" /></g></g>
    ); break;
    case 'tHow': g = (
      <g>
<g className="ai-bob" style={{ transformOrigin: '11px 22px' }}><path d="M11 20.4l-1.6 2.2h3.2z" fill="#1f5fb3" /><path d="M11 5c-4.4 0-7 3.2-7 7.2 0 4 2.8 7.8 7 8.4 4.2-.6 7-4.4 7-8.4C18 8.2 15.4 5 11 5z" fill="#4aa0ff" stroke="#1f5fb3" strokeWidth="1.1" /><ellipse cx="7.6" cy="9" rx="1.4" ry="2.2" fill="#fff" opacity=".45" transform="rotate(25 7.6 9)" />
<circle cx="8.2" cy="12" r="2" fill="#fff" fillOpacity=".5" stroke="#3a2a10" strokeWidth=".8" /><circle cx="13.8" cy="12" r="2" fill="#fff" fillOpacity=".5" stroke="#3a2a10" strokeWidth=".8" /><path d="M10.2 12h1.6" stroke="#3a2a10" strokeWidth=".8" /><circle cx="8.4" cy="12.1" r=".7" fill="#0b1a33" /><circle cx="14" cy="12.1" r=".7" fill="#0b1a33" /><path d="M8.6 16q2.4 1.8 4.8 0" fill="none" stroke="#0b1a33" strokeWidth="1" strokeLinecap="round" />
<path d="M3.8 5.6L11 2.6l7.2 3-7.2 3z" fill="#222a44" stroke="#0b1226" strokeWidth=".8" strokeLinejoin="round" /><path d="M7 7.2v2.6q4 1.8 8 0V7.2" fill="#2e3858" stroke="#0b1226" strokeWidth=".7" /><g className="ai-tassel" style={{ transformOrigin: '17.4px 5.8px' }}><path d="M17.4 5.8v3.4" stroke="#ffd23a" strokeWidth=".9" /><circle cx="17.4" cy="9.6" r=".9" fill="#ffd23a" /></g></g>
<g className="ai-qm"><text x="17.4" y="14.4" fontSize="9" fontWeight="900" fill="#fff" stroke="#c98a00" strokeWidth=".5" style={{ paintOrder: 'stroke' }}>?</text></g></g>
    ); break;
    case 'tTd': g = (
      <g>
<path d="M3 22V12.6h2.2v1.6h1.8v-1.6h2.2v1.6H11v-1.6h2.2V22z" fill="#b8c0d4" stroke="#5a6480" strokeWidth="1.1" strokeLinejoin="round" /><path d="M4.4 17h7.4M3.6 19.6h8.8M7.6 14.4v2.6M5 17v2.6M10.4 17v2.6" stroke="#8a94ac" strokeWidth=".7" />
<g className="ai-recoil"><rect x="9" y="8.4" width="9" height="3.6" rx="1.2" fill="#6a7494" stroke="#2a3250" strokeWidth="1" /><rect x="16.4" y="7.8" width="2.6" height="4.8" rx=".8" fill="#4a5474" stroke="#2a3250" strokeWidth=".8" /><circle cx="8.6" cy="10.2" r="2.4" fill="#ffd23a" stroke="#8a5a00" strokeWidth=".9" /></g>
<g className="ai-shot"><path d="M20.2 10.4h2.2" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" /><path d="M22.4 10.4l-1.6-.9v1.8z" fill="#c9d4ea" /></g>
<g className="ai-balpop" style={{ transformOrigin: '20px 4px' }}><ellipse cx="20" cy="4.2" rx="2.4" ry="2.8" fill="#ff4a5e" stroke="#8f1426" strokeWidth=".8" /><path d="M20 7l-.7 1.1h1.4z" fill="#8f1426" /></g></g>
    ); break;
    case 'tHist': g = (
      <g>
<g className="ai-hgl" style={{ transformOrigin: '12px 12px' }}>
<rect x="4" y="1.6" width="16" height="2.6" rx="1.1" fill="#b87a3a" stroke="#5a3410" strokeWidth="1" /><rect x="4" y="19.8" width="16" height="2.6" rx="1.1" fill="#b87a3a" stroke="#5a3410" strokeWidth="1" />
<path d="M6.2 4.2c0 4.4 3.2 5.2 3.2 7.8s-3.2 3.4-3.2 7.8h11.6c0-4.4-3.2-5.2-3.2-7.8s3.2-3.4 3.2-7.8z" fill="#dff3ff" fillOpacity=".55" stroke="#5a3410" strokeWidth="1.1" strokeLinejoin="round" />
<path className="ai-sandtop" d="M7.8 5.2h8.4c-.5 2.2-2 3.2-3 4.6-.4.6-1 .6-1.4 0-1-1.4-2.5-2.4-4-4.6z" fill="#ffc83a" /><path d="M12 11.6v6" stroke="#ffc83a" strokeWidth=".9" strokeDasharray="1 1.2" className="ai-sandfall" /><path className="ai-sandbot" d="M7.6 18.8c.8-2 2.6-3 4.4-3s3.6 1 4.4 3z" fill="#ffc83a" /></g>
<g className="ai-twinkle"><path d="M21 6l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4z" fill="#ffe066" /></g></g>
    ); break;
    case 'tEnc': g = (
      <g>
<path d="M2 5.6c3.6-1.2 7-1.2 10 .8v14.4c-3-2-6.4-2-10-.8z" fill="#fff6dc" stroke="#7a4a1a" strokeWidth="1.1" strokeLinejoin="round" /><path d="M22 5.6c-3.6-1.2-7-1.2-10 .8v14.4c3-2 6.4-2 10-.8z" fill="#fffaec" stroke="#7a4a1a" strokeWidth="1.1" strokeLinejoin="round" />
<path d="M4 8.4c2-.5 4-.4 6 .5M4 11.2c2-.5 4-.4 6 .5M4 14c2-.5 4-.4 6 .5M4 16.8c2-.5 4-.4 6 .5" fill="none" stroke="#c9a46a" strokeWidth=".8" strokeLinecap="round" />
<ellipse cx="17" cy="11.4" rx="2.6" ry="3" fill="#ff4a5e" stroke="#8f1426" strokeWidth=".8" /><path d="M17 14.4l-.7 1h1.4z" fill="#8f1426" /><path d="M14.6 17.6h4.8" stroke="#c9a46a" strokeWidth=".8" strokeLinecap="round" />
<g className="ai-page" style={{ transformOrigin: '12px 12px' }}><path d="M12 6.4c3-2 6.4-2 8.4-1.2v14.4c-2-.8-5.4-.8-8.4 1.2z" fill="#fffdf4" stroke="#7a4a1a" strokeWidth=".9" strokeLinejoin="round" /></g>
<path d="M12 6.4v14.4" stroke="#7a4a1a" strokeWidth="1" /><path className="ai-bm" d="M9 5.6v5l1.1-.9 1.1.9v-5.4" fill="#ff5a7a" stroke="#8f1426" strokeWidth=".6" />
<g className="ai-twinkle"><path d="M12 .8l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" fill="#ffe066" /></g></g>
    ); break;
    case 'tStats': g = (
      <g>
<rect x="2" y="2.4" width="20" height="19.6" rx="2.4" fill="#16203a" stroke="#4a5a8a" strokeWidth="1.1" />
<path d="M5 19h14" stroke="#6a7aaa" strokeWidth="1" strokeLinecap="round" />
<rect className="ai-bar b1" x="5.2" y="11" width="3.2" height="8" rx=".8" fill="#4ad6ff" /><rect className="ai-bar b2" x="10.4" y="6.6" width="3.2" height="12.4" rx=".8" fill="#7dff8a" /><rect className="ai-bar b3" x="15.6" y="9" width="3.2" height="10" rx=".8" fill="#ffd23a" />
<path className="ai-trend" d="M5 8.2l5.4-3 5.2 2.2 3.6-3.2" fill="none" stroke="#ff7ad9" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" /></g>
    ); break;
    case 'tTrophy': g = (
      <g className="ai-wiggle" style={{ transformOrigin: '12px 12px' }}><path d="M12 1.6l3 6.2 6.8 1-4.9 4.8 1.2 6.8L12 17.2l-6.1 3.2 1.2-6.8L2.2 8.8l6.8-1z" fill="#ffd23a" stroke="#8a5a00" strokeWidth="1.2" strokeLinejoin="round" /><path d="M12 5.6l1.5 3.2 3.5.5-2.5 2.4.6 3.5L12 13.6" fill="#ffe97a" opacity=".75" /><circle cx="9.9" cy="11.6" r=".7" fill="#3a2a00" /><circle cx="14.1" cy="11.6" r=".7" fill="#3a2a00" /><path d="M10 13.6q2 1.8 4 0" fill="none" stroke="#3a2a00" strokeWidth=".9" strokeLinecap="round" /><g className="ai-glint2"><path d="M19 2l.5 1.2 1.2.5-1.2.5L19 5.4l-.5-1.2-1.2-.5 1.2-.5z" fill="#fff" /></g></g>
    ); break;
    case 'dEasy': g = (
      <g>
<g className="ai-lazy" style={{ transformOrigin: '12px 22px' }}><path d="M12 20.6l-1.6 2.2h3.2z" fill="#2a8a3a" /><path d="M12 2.4c-4.6 0-7.4 3.4-7.4 7.6 0 4.4 3 8.2 7.4 10.2 4.4-2 7.4-5.8 7.4-10.2 0-4.2-2.8-7.6-7.4-7.6z" fill="#6fe87a" stroke="#2a8a3a" strokeWidth="1.2" /><ellipse cx="8.4" cy="7" rx="1.5" ry="2.4" fill="#fff" opacity=".5" transform="rotate(25 8.4 7)" />
<path d="M5.4 9.6h13.2v1.4q0 3-3 3-2 0-3-1.4-1 1.4-3 1.4-3 0-3-3z" fill="#1a1f33" stroke="#0b0f1e" strokeWidth=".7" strokeLinejoin="round" /><path d="M7 10.4l2 .1" stroke="#7fd8ff" strokeWidth=".7" strokeLinecap="round" /><path d="M9.2 16.2q2.8 2.4 5.6 0" fill="none" stroke="#0b3a1a" strokeWidth="1.1" strokeLinecap="round" /></g>
<g className="ai-zzz"><path d="M19.4 4l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4z" fill="#fff" /></g></g>
    ); break;
    case 'dMed': g = (
      <g>
<g className="ai-bob" style={{ transformOrigin: '12px 22px' }}><path d="M12 20.6l-1.6 2.2h3.2z" fill="#b88a00" /><path d="M12 2.4c-4.6 0-7.4 3.4-7.4 7.6 0 4.4 3 8.2 7.4 10.2 4.4-2 7.4-5.8 7.4-10.2 0-4.2-2.8-7.6-7.4-7.6z" fill="#ffd84a" stroke="#b88a00" strokeWidth="1.2" /><ellipse cx="8.4" cy="7" rx="1.5" ry="2.4" fill="#fff" opacity=".5" transform="rotate(25 8.4 7)" />
<path d="M4.8 7.4q7.2-3 14.4 0v2.2q-7.2-3-14.4 0z" fill="#ff4a5e" stroke="#8f1426" strokeWidth=".7" /><circle cx="9" cy="12.2" r="1.7" fill="#fff" stroke="#3a2a00" strokeWidth=".7" /><circle cx="15" cy="12.2" r="1.7" fill="#fff" stroke="#3a2a00" strokeWidth=".7" /><circle cx="9.3" cy="12.3" r=".7" fill="#3a2a00" /><circle cx="15.3" cy="12.3" r=".7" fill="#3a2a00" /><path d="M7.6 10.4l2.8.7M16.4 10.4l-2.8.7" stroke="#3a2a00" strokeWidth="1" strokeLinecap="round" /><path d="M9.6 16.6h4.8" stroke="#3a2a00" strokeWidth="1.2" strokeLinecap="round" /></g>
<g className="ai-lift" style={{ transformOrigin: '12px 22px' }}><path d="M2.6 21.4h5M16.4 21.4h5" stroke="#555" strokeWidth="1.4" strokeLinecap="round" /><rect x="1.2" y="19.6" width="1.8" height="3.6" rx=".6" fill="#777" /><rect x="21" y="19.6" width="1.8" height="3.6" rx=".6" fill="#777" /></g>
<path className="ai-sweat" d="M19.6 8.6c.9 1.2 1.2 1.9.3 2.4s-1.6-.4-.3-2.4z" fill="#8fd8ff" stroke="#3a8ab8" strokeWidth=".4" /></g>
    ); break;
    case 'dHard': g = (
      <g>
<g className="ai-shake" style={{ transformOrigin: '12px 22px' }}><path d="M12 20.6l-1.6 2.2h3.2z" fill="#a8480a" /><path d="M12 2.4c-4.6 0-7.4 3.4-7.4 7.6 0 4.4 3 8.2 7.4 10.2 4.4-2 7.4-5.8 7.4-10.2 0-4.2-2.8-7.6-7.4-7.6z" fill="#ff8a2a" stroke="#a8480a" strokeWidth="1.2" /><ellipse cx="8.4" cy="7" rx="1.5" ry="2.4" fill="#fff" opacity=".5" transform="rotate(25 8.4 7)" />
<path d="M6.8 8.8l4.4 2M17.2 8.8l-4.4 2" stroke="#3a1600" strokeWidth="1.5" strokeLinecap="round" /><circle cx="9" cy="12.2" r="1.5" fill="#fff" stroke="#3a1600" strokeWidth=".7" /><circle cx="15" cy="12.2" r="1.5" fill="#fff" stroke="#3a1600" strokeWidth=".7" /><circle cx="9.2" cy="12.5" r=".7" fill="#c4161c" /><circle cx="14.8" cy="12.5" r=".7" fill="#c4161c" /><path d="M8.6 17.2l1.2-1.4 1.1 1.4 1.1-1.4 1.1 1.4 1.1-1.4 1.2 1.4" fill="#fff" stroke="#3a1600" strokeWidth=".8" strokeLinejoin="round" /></g>
<g className="ai-steam"><path d="M5 5.4q-1.4-1.2 0-2.4M19 5.4q1.4-1.2 0-2.4" fill="none" stroke="#fff" strokeWidth="1" strokeLinecap="round" /></g></g>
    ); break;
    case 'dExp': g = (
      <g>
<g className="ai-flame" style={{ transformOrigin: '12px 24px' }}><path d="M2.6 21c.4-3 1.8-3.4 1.6-6 1.6 1.4 2 3 1.8 4.4.8-1 .8-2.4.4-3.6 2 1.6 2.4 3.6 2 5.2z" fill="#ff7a1a" /><path d="M21.4 21c-.4-3-1.8-3.4-1.6-6-1.6 1.4-2 3-1.8 4.4-.8-1-.8-2.4-.4-3.6-2 1.6-2.4 3.6-2 5.2z" fill="#ff7a1a" /><path d="M7 22.6c.4-2.4 2-3 2-5.2 1.2 1 1.6 2.2 1.4 3.4.6-.6 1-1.6.8-2.6 1.8 1.4 2.2 3 2 4.4z" fill="#ffd23a" /></g>
<g className="ai-shake" style={{ transformOrigin: '12px 18px' }}><path d="M6.6 6.8L5 1.8l4.2 2.6M17.4 6.8l1.6-5-4.2 2.6" fill="#b3122c" stroke="#5a0a16" strokeWidth=".8" strokeLinejoin="round" />
<path d="M12 3c-4.6 0-7.2 3.2-7.2 7 0 3.2 1.6 5.4 3.8 6.4V19h6.8v-2.6c2.2-1 3.8-3.2 3.8-6.4 0-3.8-2.6-7-7.2-7z" fill="#e6e0f0" stroke="#3a2a5a" strokeWidth="1.1" strokeLinejoin="round" />
<ellipse cx="9" cy="10.4" rx="2.1" ry="2.5" fill="#1a1030" /><ellipse cx="15" cy="10.4" rx="2.1" ry="2.5" fill="#1a1030" /><circle className="ai-ember" cx="9" cy="10.6" r=".8" fill="#ff3a3a" /><circle className="ai-ember" cx="15" cy="10.6" r=".8" fill="#ff3a3a" /><path d="M11.2 13.6l.8-1.2.8 1.2z" fill="#1a1030" /><path d="M9.6 19v-2M12 19v-2M14.4 19v-2" stroke="#3a2a5a" strokeWidth=".9" /></g></g>
    ); break;
    case 'check': g = <path className="ai-pop" style={{ transformOrigin: '12px 12px' }} d="M5 12.5l4.5 4.5L19 7.5" {...st} strokeWidth="3" />; break;
  }
  return <svg className={'ai ai-' + k} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{g}</svg>;
}

const DIFF_KIND = { easy: 'dEasy', medium: 'dMed', hard: 'dHard', expert: 'dExp' } as const;
/** The funny balloon that stands for a difficulty level. */
export function DiffIcon({ id, size = 22, dim = false }: { id: string; size?: number; dim?: boolean }) {
  const k = DIFF_KIND[id as keyof typeof DIFF_KIND]; if (!k) return null;
  return <span className={'diff-ic' + (dim ? ' dim' : '')}><Ai k={k} size={size} /></span>;
}
