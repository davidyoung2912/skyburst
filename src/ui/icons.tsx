import React from 'react';

type P = { size?: number; color?: string };
const S = ({ size = 18, children, vb = '0 0 24 24', n = '' }: { size?: number; children: React.ReactNode; vb?: string; n?: string }) => (
  <svg width={size} height={size} viewBox={vb} aria-hidden="true" className={'ico' + (n ? ' ico-' + n : '')} style={{ display: 'block', flex: 'none' }}>{children}</svg>
);

export const Heart = ({ size, color = '#ff4a6a' }: P) => (
  <S n="heart" size={size}><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4 7 4c2.2 0 3.6 1.2 5 3 1.4-1.8 2.8-3 5-3 4 0 6.2 4.2 4.6 7.8C19.5 16.4 12 21 12 21z" fill={color} stroke="#5a0a1a" strokeWidth="1.5" /><ellipse cx="8" cy="8.5" rx="2.2" ry="1.4" fill="#fff" opacity=".6" /></S>
);
export const Coin = ({ size }: P) => (
  <S n="coin" size={size}><circle cx="12" cy="12" r="10" fill="#ffc21a" stroke="#8a5a00" strokeWidth="1.6" /><circle cx="12" cy="12" r="6.5" fill="none" stroke="#fff3a0" strokeWidth="1.4" /><path d="M12 7.5v9M14.5 9.5c-.6-.8-1.5-1.1-2.5-1.1-1.3 0-2.3.7-2.3 1.7 0 2.4 5 1.3 5 3.8 0 1-1 1.8-2.6 1.8-1.1 0-2.1-.4-2.7-1.2" stroke="#8a5a00" strokeWidth="1.5" fill="none" strokeLinecap="round" /></S>
);
export const Play = ({ size, color = '#fff' }: P) => (<S n="play" size={size}><path d="M7 4.5v15l12.5-7.5z" fill={color} /></S>);
export const Pause = ({ size, color = '#fff' }: P) => (<S n="pause" size={size}><rect x="6" y="4.5" width="4" height="15" rx="1" fill={color} /><rect x="14" y="4.5" width="4" height="15" rx="1" fill={color} /></S>);
export const Fast = ({ size, color = '#fff' }: P) => (<S n="fast" size={size}><path d="M3 5v14l9-7zM12 5v14l9-7z" fill={color} /></S>);
export const Gear = ({ size, color = '#fff' }: P) => (
  <S n="gear" size={size}><path d="M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zm8.6 4.8l1.9 1.5-2 3.4-2.3-.9c-.6.5-1.3.9-2 1.2l-.4 2.4h-4l-.4-2.4c-.7-.3-1.4-.7-2-1.2l-2.3.9-2-3.4 1.9-1.5a7 7 0 010-2.6L1.5 9.2l2-3.4 2.3.9c.6-.5 1.3-.9 2-1.2L8.2 3h4l.4 2.4c.7.3 1.4.7 2 1.2l2.3-.9 2 3.4-1.9 1.5a7 7 0 010 2.6z" fill={color} /></S>
);
export const Bulb = ({ size, color = '#ffe066' }: P) => (<S n="bulb" size={size}><path d="M12 2.5a6.5 6.5 0 00-3.7 11.85c.6.45.95 1.1.95 1.85v.8h5.5v-.8c0-.75.35-1.4.95-1.85A6.5 6.5 0 0012 2.5z" fill={color} stroke="rgba(0,0,0,.35)" strokeWidth="1" /><path d="M9.5 19.5h5M10.3 21.7h3.4" stroke={color} strokeWidth="2" strokeLinecap="round" /></S>);
export const Help = ({ size, color = '#fff' }: P) => (<S n="help" size={size}><circle cx="12" cy="12" r="10" fill="none" stroke={color} strokeWidth="2" /><path d="M9 9.3a3 3 0 115.2 2c-.9.9-2.2 1.4-2.2 3" stroke={color} strokeWidth="2.2" fill="none" strokeLinecap="round" /><circle cx="12" cy="17.6" r="1.3" fill={color} /></S>);
export const Close = ({ size, color = '#fff' }: P) => (<S n="close" size={size}><path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth="3" strokeLinecap="round" /></S>);
export const Lock = ({ size, color = '#fff' }: P) => (<S n="lock" size={size}><rect x="5" y="10.5" width="14" height="10" rx="2" fill={color} /><path d="M8 10.5V8a4 4 0 018 0v2.5" stroke={color} strokeWidth="2.4" fill="none" /></S>);
export const Star = ({ size, color = '#ffd23a' }: P) => (<S n="star" size={size}><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6L2.5 9.3l6.6-.8z" fill={color} stroke="rgba(0,0,0,.35)" strokeWidth="1" /></S>);
export const Bolt = ({ size, color = '#fff07a' }: P) => (<S n="bolt" size={size}><path d="M13 2L4 14h6l-1 8 9-12h-6z" fill={color} stroke="rgba(0,0,0,.35)" strokeWidth="1" /></S>);
export const Speaker = ({ size, on = true }: P & { on?: boolean }) => (
  <S n="speaker" size={size}><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff" />{on ? <path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" /> : <path d="M16 9l5 6M21 9l-5 6" stroke="#ff6a6a" strokeWidth="2.4" strokeLinecap="round" />}</S>
);
export const Note = ({ size, on = true }: P & { on?: boolean }) => (
  <S n="note" size={size}><path d="M9 17V5l11-2v12" stroke="#fff" strokeWidth="2" fill="none" /><circle cx="6.5" cy="17.5" r="2.8" fill="#fff" /><circle cx="17.5" cy="15.5" r="2.8" fill="#fff" />{!on && <path d="M3 3l18 18" stroke="#ff6a6a" strokeWidth="2.6" strokeLinecap="round" />}</S>
);
export const Back = ({ size, color = '#fff' }: P) => (<S n="back" size={size}><path d="M15 4l-8 8 8 8" stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></S>);
export const Book = ({ size, color = '#fff' }: P) => (<S n="book" size={size}><path d="M4 4.5A2.5 2.5 0 016.5 2H20v17H6.5A2.5 2.5 0 004 21.5zM4 21.5A2.5 2.5 0 016.5 19H20v3H6.5" fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" /></S>);
export const Target = ({ size, color = '#fff' }: P) => (<S n="target" size={size}><circle cx="12" cy="12" r="8" stroke={color} strokeWidth="2" fill="none" /><circle cx="12" cy="12" r="3" fill={color} /></S>);
export const Auto = ({ size, color = '#fff' }: P) => (<S n="auto" size={size}><path d="M20 12a8 8 0 11-2.3-5.6M20 4v4.5h-4.5" stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></S>);
export const Hammer = ({ size, color = '#3a2400' }: P) => (<S n="hammer" size={size}><path d="M14 3l7 7-3 3-2-2-8.5 8.5a2.1 2.1 0 01-3-3L13 8l-2-2z" fill={color} /></S>);
export const Shuffle = ({ size, color = '#fff' }: P) => (<S n="shuffle" size={size}><path d="M3 7h3.5c2.5 0 3.8 1.2 5.5 5s3 5 5.5 5H21M3 17h3.5c1.4 0 2.4-.4 3.3-1.3M14.2 8.3c.9-.9 1.9-1.3 3.3-1.3H21M18 4l3 3-3 3M18 14l3 3-3 3" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></S>);

export const Chart = ({ size, color = '#8fe3ff' }: P) => (<S n="chart" size={size}><rect x="3.5" y="12" width="4" height="8.5" rx="1" fill={color} /><rect x="10" y="6" width="4" height="14.5" rx="1" fill={color} /><rect x="16.5" y="9.5" width="4" height="11" rx="1" fill={color} /></S>);

export const Clock = ({ size, color = '#bfe6ff' }: P) => (
  <S n="clock" size={size}><circle cx="12" cy="13" r="8" fill="none" stroke={color} strokeWidth="2" /><path d="M12 8.5V13l3 2M9.5 3h5" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" /></S>
);

export const Pin = ({ size, color = '#fff' }: P) => (<S n="pin" size={size}><path d="M9 3h6l-1 6 3 3v2h-4v6l-1 1-1-1v-6H7v-2l3-3-1-6z" fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" /></S>);
