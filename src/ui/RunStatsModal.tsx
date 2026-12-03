import React from 'react';
import { TOWERS } from '../game/towers';
import { BALLOONS } from '../game/balloons';
import { ChartCard, Clock24, Cloud, Columns, CountUp, Donut, Gauge, HBars, Line, Wow } from './StatCharts';
import { Fun, Row, Sec, Tile, n } from './StatsModal';
import { fmtDur } from './gamestats';

export interface RunData {
  kind: 'map' | 'chal' | 'arcade';
  title: string; sub: string;
  // map / challenge
  win?: boolean; round?: number; total?: number; diff?: string; livesLost?: number; livesLeft?: number;
  ghostCode?: string;
  towerUse?: Record<string, number>; popTypes?: Record<string, number>; rounds?: { r: number; pops: number; lost: number; lives: number; peak?: number; cash?: number; secs?: number }[];
  fx?: { peakAlive: number; closest: number; silenceMax: number; burstMax: number; travel: number; regret: number; ffSaved: number; maxCash: number; bins: number[]; shots: number; rbe: number; startLives: number };
  upgrades?: number; sells?: number; leaks?: number; crates?: number; events?: number; placed?: number; spent?: number;
  hist?: { rounds: number; wins: number; best: number; fastest: number; runs: number };
  // shared
  ms: number; pops: number;
  // arcade
  score?: number; best?: boolean; prev?: number; mode?: string; series?: number[]; avg?: number; plays?: number; beat?: number;
}

/** The same Stats screen as the title page, but only for the run that just ended. */
import { shareRunCard } from './shareCard';

export function RunStatsModal({ d, onClose }: { d: RunData; onClose: () => void }) {
  const [shareMsg, setShareMsg] = React.useState('');
  const mins = d.ms / 60000;
  const ppm = mins > 0.15 ? Math.round(d.pops / mins) : '–';
  const hero = (tiles: React.ReactNode) => (
    <div className="st-hero"><h2>{d.title}</h2><p>{d.sub}</p><div className="st-tiles">{tiles}</div><small className="st-legend">This run only · <i>Gold italics</i> = completely made up</small></div>
  );
  const shell = (tiles: React.ReactNode, body: React.ReactNode) => (
    <div className="modal-back" onClick={onClose} style={{ zIndex: 450 }}>
      <div className="modal stats-modal" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn st-x" onClick={onClose} aria-label="Close">✕</button>
        <button className="chip st-share" onClick={async () => { const r = await shareRunCard(d); setShareMsg(r === 'saved' ? 'Saved image' : r === 'shared' ? 'Shared' : ''); }}>{shareMsg || 'Share Result'}</button>
        {d.ghostCode && <button className="chip st-share st-ghost" onClick={() => { try { navigator.clipboard.writeText(d.ghostCode!); setShareMsg('Ghost code copied'); } catch { setShareMsg('Copy failed'); } }}>Copy Ghost Code</button>}
        {hero(tiles)}
        <div className="st-scroll">{body}</div>
      </div>
    </div>
  );

  if (d.kind === 'arcade') {
    const s = d.series ?? [];
    // bin the per-second score samples into at most 24 columns
    const per = Math.max(1, Math.ceil(s.length / 24)), cols: { label: string; value: number; tip: string }[] = [];
    for (let i = 0; i < s.length; i += per) cols.push({ label: cols.length % 4 === 3 ? `${i + per}s` : '', value: s[Math.min(s.length - 1, i + per - 1)], tip: `${i + per}s: ${s[Math.min(s.length - 1, i + per - 1)]}` });
    return shell(
      <><Tile v={(d.score ?? 0).toLocaleString()} k="Score" /><Tile v={d.best ? 'New!' : (d.prev ?? 0).toLocaleString()} k={d.best ? 'Best' : 'Prev best'} /><Tile v={fmtDur(d.ms)} k="Time" /><Tile v={d.pops.toLocaleString()} k="Pops" /><Tile v={ppm} k="Pops / min" /></>,
      <>
        <Sec icon="🕹" title="This game" sub="How the run unfolded">
          {cols.length > 1 && <ChartCard title="Score over time" note="cumulative"><Line data={s.map((v) => v)} color="#8fe3ff" fmt={(v) => Math.round(v).toLocaleString()} xLabel={(i) => `${i + 1}s`} /></ChartCard>}
          {s.length > 3 && (() => { const dl = s.map((v, i) => v - (i ? s[i - 1] : 0)), best = Math.max(...dl), idx = dl.indexOf(best), still = dl.filter((x) => x <= 0).length; return <div className="sc-wows"><Wow v={best} unit="points in your best second" caption={`second ${idx + 1} of the game`} fmt={(v) => Math.round(v).toLocaleString()} /><Wow v={still} unit="seconds without scoring" caption={still ? 'catching your breath' : 'never stopped'} fmt={(v) => String(Math.round(v))} /></div>; })()}
          <div className="st-grid">
            <Row k="Final score" v={(d.score ?? 0).toLocaleString()} />
            <Row k="Mode" v={d.mode ?? '–'} />
            <Row k="Previous best" v={d.prev ? d.prev.toLocaleString() : '–'} />
            <Row k="New personal best" v={d.best ? 'Yes' : 'No'} />
            <Row k="Time played" v={fmtDur(d.ms)} />
            <Row k="Balloons popped" v={d.pops.toLocaleString()} />
            <Row k="Pops per minute" v={ppm} />
            <Row k="Score per minute" v={mins > 0.15 ? Math.round((d.score ?? 0) / mins).toLocaleString() : '–'} />
            <Row k="Your average here" v={d.avg ? Math.round(d.avg).toLocaleString() : '–'} />
            <Row k="Better than past games" v={d.beat !== undefined ? `${Math.round(d.beat * 100)}%` : '–'} />
            <Row k="Games played here" v={d.plays ?? 1} />
            <Fun k="Thumb workout rating" v={d.pops > 120 ? 'Triathlete' : d.pops > 40 ? 'Warmed up' : 'Stretching'} />
            <Fun k="Excuses blamed on the mouse" v={n(((d.score ?? 0) < (d.avg ?? 0) ? 3 : 0.4) + d.ms / 30000)} />
            <Fun k="Prize tickets (not redeemable)" v={n((d.score ?? 0) * 0.8)} />
          </div>
        </Sec>
      </>);
  }

  const rounds = d.rounds ?? [];
  const towerData = Object.entries(d.towerUse ?? {}).filter(([, v]) => v > 0).map(([k, v]) => ({ label: TOWERS[k]?.name ?? k, value: v })).sort((a, b) => b.value - a.value).slice(0, 8);
  const popData = Object.entries(d.popTypes ?? {}).filter(([, v]) => v > 0).map(([k, v]) => ({ label: BALLOONS[k]?.name ?? k, value: v, color: ['black', 'zebra'].includes(k) ? '#9aa4c8' : BALLOONS[k]?.color })).sort((a, b) => b.value - a.value).slice(0, 8);
  const worst = [...rounds].sort((a, b) => b.lost - a.lost)[0], bestR = [...rounds].sort((a, b) => b.pops - a.pops)[0];
  const h = d.hist;
  // turning points: the rounds where the run was won or lost, in plain words
  const turning: string[] = [];
  if (rounds.length > 1) {
    const first = rounds.find((x) => x.lost > 0);
    turning.push(first ? `First leak: round ${first.r}, ${first.lost} ${first.lost === 1 ? 'life' : 'lives'}. ${first.r <= 5 ? 'An early leak usually means a gap in coverage or detection.' : 'Everything before that held, so the problem started with that wave.'}` : 'A flawless run: no balloon reached the exit.');
    if (worst && worst.lost > 0) turning.push(`Worst round: ${worst.r}, ${worst.lost} lives lost${worst.lives <= 0 ? ' (the run ended here)' : ''}.`);
    const start = rounds[0]?.lives ?? 0, half = rounds.find((x) => start > 0 && x.lives <= start / 2);
    if (half) turning.push(`Lives fell below half at round ${half.r}. Spending on income or coverage a couple of rounds earlier is the usual fix.`);
    let streak = 0, bestStreak = 0, from = 0; rounds.forEach((x, i) => { if (x.lost > 0) { streak++; if (streak > bestStreak) { bestStreak = streak; from = i - streak + 1; } } else streak = 0; });
    if (bestStreak >= 3) turning.push(`${bestStreak} leaking rounds in a row starting at round ${rounds[from].r}: a sign the defence stopped keeping pace rather than one bad wave.`);
  }
  return shell(
    <><Tile v={d.win ? 'Won' : 'Lost'} k="Result" /><Tile v={`${d.round ?? 0}/${d.total ?? 0}`} k="Round" /><Tile v={fmtDur(d.ms)} k="Time" /><Tile v={d.pops.toLocaleString()} k="Pops" /><Tile v={d.placed ?? 0} k="Towers" /></>,
    <>
      {turning.length > 0 && <Sec icon="🧭" title="Turning points" sub="Where the run swung"><ul className="turning">{turning.map((t) => <li key={t}>{t}</li>)}</ul></Sec>}
      <Sec icon="📈" title="Run summary" sub="Round by round">
        {rounds.length > 1 && <div className="sc-pair">
          <ChartCard title="Pops per round"><Columns height={80} data={rounds.map((x, i) => ({ label: i % 5 === 4 ? String(x.r) : '', value: x.pops, tip: `Round ${x.r}: ${x.pops} pops` }))} /></ChartCard>
          <ChartCard title="Lives lost per round" note="red = trouble"><Columns height={80} color="#ff7a8a" data={rounds.map((x, i) => ({ label: i % 5 === 4 ? String(x.r) : '', value: x.lost, tip: `Round ${x.r}: -${x.lost} lives` }))} /></ChartCard>
        </div>}
        {rounds.length > 1 && <ChartCard title="Lives remaining after each round"><Columns height={70} color="#7be39a" data={rounds.map((x, i) => ({ label: i % 5 === 4 ? String(x.r) : '', value: x.lives, tip: `Round ${x.r}: ${x.lives} lives left` }))} /></ChartCard>}
        <div className="st-grid">
          <Row k="Result" v={d.win ? 'Won' : `Lost on round ${d.round}`} />
          <Row k="Difficulty" v={d.diff ?? '–'} />
          <Row k="Time played" v={fmtDur(d.ms)} />
          <Row k="Rounds cleared" v={rounds.length} />
          <Row k="Avg time per round" v={rounds.length ? fmtDur(d.ms / rounds.length) : '–'} />
          <Row k="Lives left" v={d.livesLeft ?? '–'} />
          <Row k="Lives lost" v={d.livesLost ?? 0} />
          <Row k="Balloons popped" v={d.pops.toLocaleString()} />
          <Row k="Pops per minute" v={ppm} />
          <Row k="Balloons leaked" v={(d.leaks ?? 0).toLocaleString()} />
          <Row k="Biggest round" v={bestR ? `R${bestR.r} · ${bestR.pops} pops` : '–'} />
          <Row k="Roughest round" v={worst && worst.lost > 0 ? `R${worst.r} · -${worst.lost} lives` : 'None, somehow'} />
          <Fun k="Excuses invented" v={n(d.win ? 0.3 : (d.livesLost ?? 0) * 0.2 + 2)} />
          <Fun k="Balloon families displaced" v={n(d.pops / 40)} />
        </div>
      </Sec>
      {d.fx && <WildStats d={d} />}
      <Sec icon="🗼" title="Build & battle" sub="What you built and what you popped">
        <div className="sc-pair">
          {towerData.length > 0 && <ChartCard title="Towers placed"><HBars data={towerData} /></ChartCard>}
          {popData.length > 0 && <ChartCard title="Popped by balloon type"><HBars data={popData} fmt={(v) => v.toLocaleString()} /></ChartCard>}
        </div>
        <div className="st-grid">
          <Row k="Towers placed" v={d.placed ?? 0} />
          <Row k="Upgrades bought" v={d.upgrades ?? 0} />
          <Row k="Towers sold" v={d.sells ?? 0} />
          <Row k="Crates opened" v={d.crates ?? 0} />
          <Row k="Events survived" v={d.events ?? 0} />
          <Row k="Favourite tower" v={towerData[0] ? `${towerData[0].label} · ${towerData[0].value}` : '–'} />
          {d.spent ? <Row k="Cash spent" v={`$${Math.round(d.spent).toLocaleString()}`} /> : null}
          <Fun k="Money laundered through upgrades" v={`$${n((d.upgrades ?? 0) * 340 + (d.placed ?? 0) * 220)}`} />
          <Fun k="Regret from selling a tower" v={d.sells ? `${n(d.sells * 1.3)} sighs` : 'Untested'} />
        </div>
      </Sec>
      {h && <Sec icon="🏁" title="Versus your record" sub="This run compared with all your runs here">
        <div className="st-grid">
          <Row k="Runs here (incl. this)" v={h.runs} />
          <Row k="Wins here" v={h.wins} />
          <Row k="Best round ever" v={h.best || '–'} />
          <Row k="This run vs best round" v={h.best ? (d.round! >= h.best ? 'Matched or beaten' : `${h.best - d.round!} short`) : '–'} />
          <Row k="Fastest win" v={h.fastest ? fmtDur(h.fastest) : '–'} />
        </div>
      </Sec>}
    </>);
}

/** The odd, real numbers about a run, with charts that animate in. */
function WildStats({ d }: { d: RunData }) {
  const fx = d.fx!, rounds = d.rounds ?? [];
  const smooth = fx.bins.map((_, i) => { let a = 0, c = 0; for (let k = Math.max(0, i - 2); k <= Math.min(fx.bins.length - 1, i + 2); k++) { a += fx.bins[k]; c++; } return a / c; });
  const peakTempo = Math.max(0, ...fx.bins), avgTempo = fx.bins.length ? fx.bins.reduce((a, b) => a + b, 0) / fx.bins.length : 0;
  const meters = fx.travel * 0.02, fields = meters / 100;
  const latexG = fx.rbe * 3;
  const dartM = fx.shots * 0.2;
  const closestCm = Number.isFinite(fx.closest) ? Math.round(fx.closest * 2) : null;
  const clean = rounds.length ? rounds.filter((r) => r.lost === 0).length / rounds.length : 0;
  const accuracy = fx.shots ? Math.min(1, d.pops / fx.shots) : 0;
  const lifeKept = fx.startLives ? Math.max(0, (d.livesLeft ?? 0) / fx.startLives) : 0;
  const cashRounds = rounds.filter((r) => r.cash !== undefined);
  const peakRounds = rounds.filter((r) => r.peak !== undefined);
  const sillyUnit = (m: number) => (m < 100 ? `${n(m / 1.8)} tall people` : m < 2000 ? `${n(m / 330)} Eiffel Towers` : `${n(m / 828)} Burj Khalifas`);
  return (
    <Sec icon="🔬" title="Wild stats" sub="Real numbers, measured while you were busy">
      <div className="sc-gauges">
        <Gauge value={accuracy * 100} label="Pops per shot" sub={fx.shots ? `${fx.shots.toLocaleString()} shots` : undefined} color="#8fe3ff" />
        <Gauge value={clean * 100} label="Leak-free rounds" sub={`${rounds.filter((r) => r.lost === 0).length} of ${rounds.length}`} color="#7be39a" />
        <Gauge value={lifeKept * 100} label="Lives kept" sub={`${d.livesLeft ?? 0} left`} color="#ffd23a" />
      </div>
      {smooth.length > 4 && <ChartCard title="Pop heartbeat" note={`peak ${peakTempo}/s · avg ${n(avgTempo)}/s`}><Line data={smooth} color="#ff7a8a" fmt={(v) => `${n(v)} pops/s`} xLabel={(i) => `${i}s`} yLabel="Pops per second over the run" /></ChartCard>}
      {cashRounds.length > 2 && <ChartCard title="Cash at the end of each round" note={`peak $${Math.round(fx.maxCash).toLocaleString()}`}><Line fromMin data={cashRounds.map((r) => r.cash!)} color="#ffd23a" fmt={(v) => '$' + Math.round(v).toLocaleString()} xLabel={(i) => 'R' + cashRounds[i].r} yLabel="Cash by round" /></ChartCard>}
      {peakRounds.length > 2 && <ChartCard title="Most balloons on screen, by round" note={`peak ${fx.peakAlive}`}><Columns height={70} color="#b79bff" data={peakRounds.map((r, i) => ({ label: i % 5 === 4 ? String(r.r) : '', value: r.peak!, tip: `Round ${r.r}: ${r.peak} at once` }))} /></ChartCard>}
      <div className="sc-wows">
        <Wow v={meters} unit="metres of balloon commute" caption={`${sillyUnit(meters)} stacked up`} fmt={(v) => n(v)} />
        <Wow v={latexG} unit="grams of latex popped" caption={latexG < 500 ? `about ${n(latexG / 5)} grapes' worth` : `about ${n(latexG / 90)} avocados' worth`} fmt={(v) => n(v)} />
        <Wow v={dartM} unit="metres of darts, end to end" caption={`${n(dartM / 4.3)} sedans nose to tail`} fmt={(v) => n(v)} />
        <Wow v={fx.burstMax} unit="pops in half a second" caption="your biggest single burst" fmt={(v) => String(Math.round(v))} />
      </div>
      <div className="st-grid">
        <Row k="Closest call" v={closestCm === null ? '–' : closestCm <= 0 ? 'Touching' : closestCm >= 100 ? `${n(closestCm / 100)} m from the exit` : `${closestCm} cm from the exit`} />
        <Row k="Longest quiet spell" v={`${n(fx.silenceMax)}s with balloons out and nothing popping`} />
        <Row k="Most balloons at once" v={fx.peakAlive} />
        <Row k="Fastest pops" v={`${peakTempo} per second`} />
        <Row k="Fast-forward saved you" v={fx.ffSaved > 1 ? fmtDur(fx.ffSaved * 1000) : 'Nothing, you patient soul'} />
        <Fun k="Towers sold within 10s of building" v={fx.regret ? `${fx.regret}, regret level ${fx.regret > 2 ? 'dramatic' : 'mild'}` : 'None. Decisive.'} />
        <Fun k="Distance balloons walked, in snail time" v={`${n(meters / 0.001 / 3600)} snail-hours`} />
        <Fun k="Balloon commutes ended early" v={d.pops.toLocaleString()} />
      </div>
      {d.pops > 0 && <Cloud count={Math.max(3, Math.min(60, d.pops / Math.max(1, Math.ceil(d.pops / 60))))} />}
      <p className="muted st-note">One tiny balloon above for roughly every {Math.max(1, Math.ceil(d.pops / 60))} you popped. Distances assume a map square is two metres wide.</p>
    </Sec>
  );
}
