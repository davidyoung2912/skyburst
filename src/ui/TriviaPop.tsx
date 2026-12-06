import React, { useMemo, useState } from 'react';
import { BALLOONS } from '../game/balloons';
import { balloonSprite, SPR_K } from '../game/sprites';
import { audio } from '../game/audio';
import { TRIVIA } from './triviaData';
import { Ai } from './AnimIcons';

const shuffle = <T,>(a: T[]): T[] => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const COLORS = ['red', 'blue', 'green', 'yellow', 'pink', 'purple'];
const sprites = new Map<string, { src: string; w: number }>();
function sprite(id: string) {
  let s = sprites.get(id);
  if (!s) { const d = BALLOONS[id]; const c = balloonSprite(d, false, false, false); s = { src: c.toDataURL(), w: c.width / SPR_K }; sprites.set(id, s); }
  return s;
}
const recent: number[] = [];
/** A question that has not been asked in the last while (kept across rounds and maps). */
export function pickTrivia(): number {
  const ok = TRIVIA.map((_, i) => i).filter((i) => !recent.includes(i));
  const n = ok[Math.floor(Math.random() * ok.length)];
  recent.push(n); if (recent.length > 40) recent.shift();
  return n;
}

/** Between-round pop quiz: each answer has its own balloon. Pop one to guess; a right guess pays a small cash bonus. */
export function TriviaPop({ qIdx, pay, onDone }: { qIdx: number; pay: number; onDone: (right: boolean) => void }) {
  const q = TRIVIA[qIdx % TRIVIA.length];
  const opts = useMemo(() => {
    const cols = shuffle(COLORS.filter((c) => BALLOONS[c]));
    return shuffle([q[1], ...q[2]]).map((t, i) => ({ t, col: cols[i % cols.length] }));
  }, [qIdx]); // eslint-disable-line
  const [pick, setPick] = useState<string | null>(null);
  const right = pick === q[1];
  const choose = (t: string) => {
    if (pick) return;
    setPick(t); const ok = t === q[1];
    audio.play('pop', 0.7); if (ok) audio.play('upgrade', 0.6);
  };
  return (
    <div className="modal-back trivia-back">
      <div className="modal trivia" role="dialog" aria-label="Pop quiz">
        <h2 className="ttl"><Ai k="help" size={34} />Pop Quiz!</h2>
        <p className="tq-q">{q[0]}</p>
        <div className="tq-opts">
          {opts.map((o, i) => {
            const sp = sprite(o.col); const me = pick === o.t, isAns = o.t === q[1];
            return (
              <button key={o.t} className={'tq-opt' + (pick ? (isAns ? ' ans' : me ? ' bad' : ' dim') : '')} style={{ ['--d' as any]: i }} onClick={() => choose(o.t)} disabled={!!pick && !me && !isAns && false}>
                <span className={'tq-bal' + (me ? ' popped' : '')}><img src={sp.src} width={Math.min(56, sp.w)} alt="" draggable={false} /><i /></span>
                <span className="tq-txt">{o.t}</span>
              </button>
            );
          })}
        </div>
        {pick ? (
          <div className="tq-res">
            <b className={right ? 'ok' : 'no'}>{right ? `Correct! +$${pay}` : 'Not quite!'}</b>
            {!right && <span>Answer: {q[1]}</span>}
            {q[3] && <small>{q[3]}</small>}
            <button className="btn btn-play" onClick={() => onDone(right)}><Ai k="play" />Continue</button>
          </div>
        ) : (
          <div className="tq-res"><small>Pop a balloon to answer. Right answer: ${pay}.</small><button className="btn btn-ghost" onClick={() => onDone(false)}><Ai k="skip" />Skip</button></div>
        )}
      </div>
    </div>
  );
}
