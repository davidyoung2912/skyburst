import React, { useMemo, useState } from 'react';
import { progress } from './progress';
import { audio } from '../game/audio';
import type { QuizQ } from './quizData';
import { Ai } from './AnimIcons';

const shuffle = <T,>(a: T[]): T[] => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const N = 10;
const GUIDE_LINKS: [RegExp, string, string][] = [
  [/lead|black|white|purple|immune|damage type|camo|regrow|ceramic|moab|bfb|zomg|ddt|bad/i, 'g-bal-Basic', 'Balloons'],
  [/hero|level|legend|ability|workshop|perk/i, 'g-power', 'Power-ups and progress'],
  [/lives|difficulty|expert|hard|easy|medium|round|cash|sell|70%|unlock|start/i, 'g-numbers', 'The numbers'],
  [/target|strong|first|last|close|tower|upgrade|path/i, 'g-strategy', 'Strategy'],
  [/map|spot|path|track|feature|entrance/i, 'g-maps', 'Reading a map'],
];
const HIST_HINT = 'Open History, then the Top 10 or Patterns tab, to read the story behind this answer.';

/** A ten-question multiple-choice quiz drawn from a bank. The best score feeds the Scholar trophies. */
export function Quiz({ id, bank, title }: { id: 'guide' | 'hist'; bank: QuizQ[]; title: string }) {
  const [round, setRound] = useState(0);
  const qs = useMemo(() => shuffle(bank).slice(0, N).map((q) => ({ q: q.q, a: q.a, why: q.why, opts: shuffle([q.a, ...q.wrong]) })), [bank, round]);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const best = progress.get().stats['quiz:' + id] ?? 0;
  const done = i >= qs.length;
  const choose = (o: string) => {
    if (pick) return;
    setPick(o); const ok = o === qs[i].a; audio.play(ok ? 'upgrade' : 'click', 0.6);
    if (ok) setScore((s) => s + 1);
  };
  const next = () => {
    const last = i + 1 >= qs.length;
    if (last) progress.max('quiz:' + id, score);
    setPick(null); setI(i + 1);
  };
  const again = () => { setRound((r) => r + 1); setI(0); setPick(null); setScore(0); };
  return (
    <div className="guide-sec quiz">
      <h4>{title} <small>{N} questions · best {best}/{N}</small></h4>
      {!done ? (
        <>
          <p className="quiz-n">Question {i + 1} of {qs.length}</p>
          <p className="quiz-q"><b>{qs[i].q}</b></p>
          <div className="quiz-opts">
            {qs[i].opts.map((o) => <button key={o} className={'btn btn-ghost' + (pick ? (o === qs[i].a ? ' right' : o === pick ? ' wrong' : '') : '')} onClick={() => choose(o)} disabled={!!pick && o !== pick && o !== qs[i].a}>{o}</button>)}
          </div>
          {pick && <p className="quiz-fb">{pick === qs[i].a ? 'Correct!' : `Not quite. The answer is: ${qs[i].a}.`}{qs[i].why ? ' ' + qs[i].why : ''}</p>}
          {pick && (id === 'guide' ? (() => { const l = GUIDE_LINKS.find(([r]) => r.test(qs[i].q)); return l ? <button className="btn btn-ghost" onClick={() => document.getElementById(l[1])?.scrollIntoView({ block: 'start', behavior: 'smooth' })}><Ai k="book" />Read More: {l[2]} ›</button> : null; })() : <p className="muted">{HIST_HINT}</p>)}
          {pick && <button className="btn btn-play" onClick={next}>{i + 1 >= qs.length ? <><Ai k="trophy" />See My Score</> : <><Ai k="next" />Next Question</>}</button>}
        </>
      ) : (
        <>
          <p className="quiz-q"><b>You scored {score} out of {qs.length}.</b></p>
          <p>{score === qs.length ? 'Perfect! A flawless run.' : score >= 8 ? 'Excellent, a trophy-worthy result.' : score >= 5 ? 'Solid. Read the guide and try again for 8 or more.' : 'A good start. The guide has every answer.'}</p>
          <button className="btn btn-play" onClick={again}><Ai k="retry" />Try Again With New Questions</button>
        </>
      )}
    </div>
  );
}
