import React, { useEffect, useState } from 'react';
import { DIFFICULTIES, THEMES } from '../game/maps';
import { TOWERS } from '../game/towers';
import { BALLOONS } from '../game/balloons';
import { CUSTOM_BASE } from '../game/types';
import { mapsCleared, medalsEarned, TOTAL_MAPS } from './meta';
import type { Save } from './store';
import { ChartCard, Columns, CountUp, Donut, HBars } from './StatCharts';
import { Fun, ResetStatsBtn, Row, Sec, SecNav, Tile, n, pct } from './StatsModal';
import { fmtDur, gstats } from './gamestats';
import { Ai } from './AnimIcons';

const DAY = 86400000;
const dayKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
const top = <T,>(a: T[], f: (x: T) => number): T | undefined => a.reduce<T | undefined>((b, x) => (f(x) > (b ? f(b) : -Infinity) ? x : b), undefined);
const mname = (i: number) => (i >= CUSTOM_BASE ? 'Custom map' : `Map ${i + 1}`);
const KIND: Record<string, string> = { campaign: 'Campaign', classic: 'Classic', mission: 'Mission', rogue: 'Roguelite', daily: 'Daily', challenge: 'Challenges', story: 'Story', practice: 'Practice' };

/** Overall map stats: everything across every map, built from the per-map records. */
export function MapsStatsModal({ data, onClose }: { data: Save; onClose: () => void }) {
  const [, force] = useState(0);
  useEffect(() => gstats.on(() => force((x) => x + 1)), []);
  const g = gstats.get();
  const rows = Object.entries(g.inst).filter(([k, r]) => k.startsWith('m:') && r.runs > 0).map(([k, r]) => ({ idx: Number(k.slice(2)), r }));
  const sum = (f: (r: (typeof rows)[number]['r']) => number) => rows.reduce((s, x) => s + f(x.r), 0);
  const runs = sum((r) => r.runs), wins = sum((r) => r.wins), losses = sum((r) => r.losses), ab = sum((r) => r.abandoned), fin = sum((r) => r.finished);
  const ms = sum((r) => r.ms), pops = sum((r) => r.pops), towers = sum((r) => r.towers), ups = sum((r) => r.upgrades), sells = sum((r) => r.sells), leaks = sum((r) => r.leaks), crates = sum((r) => r.crates), lives = sum((r) => r.livesLost);
  const rounds = sum((r) => r.roundsSum);
  const mins = ms / 60000;
  const fav = top(rows, (x) => x.r.runs), most = top(rows, (x) => x.r.wins), time = top(rows, (x) => x.r.ms), popM = top(rows, (x) => x.r.pops);
  const rate = top(rows.filter((x) => x.r.finished >= 3), (x) => x.r.wins / x.r.finished);
  const hard = top(rows.filter((x) => x.r.finished >= 3), (x) => 1 - x.r.wins / x.r.finished);
  const fast = rows.filter((x) => x.r.fastestWin > 0).sort((a, b) => a.r.fastestWin - b.r.fastestWin);
  const deep = top(rows, (x) => x.r.bestRound);
  const worlds = THEMES.map((t, i) => { const rs = rows.filter((x) => x.idx < 50 && Math.floor(x.idx / 5) === i); return { t, runs: rs.reduce((s, x) => s + x.r.runs, 0), wins: rs.reduce((s, x) => s + x.r.wins, 0), tried: rs.length, ms: rs.reduce((s, x) => s + x.r.ms, 0) }; });
  const custom = rows.filter((x) => x.idx >= CUSTOM_BASE), large = rows.filter((x) => x.idx >= 50 && x.idx < CUSTOM_BASE);
  const tried = rows.filter((x) => x.idx < 50).length;
  const dRows = DIFFICULTIES.map((d) => ({ d, s: g.diff[d.id] }));
  const kinds = Object.entries(g.kinds).filter(([, v]) => v.runs > 0).sort((a, b) => b[1].runs - a[1].runs);
  const tUse: Record<string, number> = {}, pTyp: Record<string, number> = {};
  rows.forEach((x) => { for (const [k, v] of Object.entries(x.r.towerUse)) tUse[k] = (tUse[k] ?? 0) + v; for (const [k, v] of Object.entries(x.r.popTypes)) pTyp[k] = (pTyp[k] ?? 0) + v; });
  const topT = Object.entries(tUse).sort((a, b) => b[1] - a[1]).slice(0, 8), topP = Object.entries(pTyp).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const hist = rows.flatMap((x) => x.r.hist.map((h) => ({ ...h, idx: x.idx }))).sort((a, b) => b.t - a.t);
  const now = Date.now(), t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const perDay: Record<string, number> = {}; hist.forEach((h) => { const k = dayKey(h.t); perDay[k] = (perDay[k] ?? 0) + 1; });
  const last14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(t0.getTime() - (13 - i) * DAY); return { label: `${d.getMonth() + 1}/${d.getDate()}`, value: perDay[dayKey(d.getTime())] ?? 0, hl: i === 13 }; });
  const label = (x?: { idx: number }) => (x ? mname(x.idx) : '–');

  return (
    <div className="modal-back" onClick={onClose} style={{ zIndex: 460 }}>
      <div className="modal stats-modal" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn st-x" onClick={onClose} aria-label="Close">✕</button>
        <div className="st-hero">
          <h2 className="ttl"><Ai k="tPlay" size={40} />Map Stats</h2>
          <p>Everything across all maps. Saved on this device only.</p>
          <div className="st-tiles">
            <Tile v={<CountUp v={runs} />} k="Runs" />
            <Tile v={<CountUp v={wins} />} k="Wins" />
            <Tile v={pct(wins, fin)} k="Win rate" />
            <Tile v={`${tried}/50`} k="Maps tried" />
            <Tile v={fmtDur(ms)} k="Map time" />
          </div>
          <SecNav />
        </div>
        <div className="st-scroll">
          <Sec icon="⭐" title="Highlights" sub="Favorites and standout numbers">
            <div className="st-grid">
              <Row k="Most played map" v={fav ? `${label(fav)} · ${fav.r.runs}` : '–'} />
              <Row k="Most wins" v={most && most.r.wins ? `${label(most)} · ${most.r.wins}` : '–'} />
              <Row k="Most time on" v={time ? `${label(time)} · ${fmtDur(time.r.ms)}` : '–'} />
              <Row k="Most pops on" v={popM ? `${label(popM)} · ${popM.r.pops.toLocaleString()}` : '–'} />
              <Row k="Best win rate (3+ runs)" v={rate ? `${label(rate)} · ${pct(rate.r.wins, rate.r.finished)}` : '–'} />
              <Row k="Toughest map (3+ runs)" v={hard ? `${label(hard)} · ${pct(hard.r.wins, hard.r.finished)} wins` : '–'} />
              <Row k="Fastest win" v={fast[0] ? `${label(fast[0])} · ${fmtDur(fast[0].r.fastestWin)}` : '–'} />
              <Row k="Furthest round reached" v={deep && deep.r.bestRound ? `Round ${deep.r.bestRound} · ${label(deep)}` : '–'} />
              <Row k="Favorite world" v={(() => { const w = top(worlds, (x) => x.runs); return w && w.runs ? `${w.t.name} · ${w.runs}` : '–'; })()} />
              <Row k="Best win streak" v={g.bestWinStreak} />
            </div>
          </Sec>

          <Sec icon="🗺" title="Progress" sub="How much of the map list you have covered">
            <div className="sc-pair">
              <ChartCard title="Maps"><Donut center={`${mapsCleared(data)}`} sub="cleared" data={[{ label: 'Cleared', value: mapsCleared(data), color: '#7be39a' }, { label: 'Tried, not cleared', value: Math.max(0, tried - mapsCleared(data)), color: '#ffd23a' }, { label: 'Untouched', value: Math.max(0, 50 - tried), color: '#4a5488' }]} /></ChartCard>
              <ChartCard title="Run outcomes"><Donut center={String(runs)} sub="runs" data={[{ label: 'Won', value: wins, color: '#7be39a' }, { label: 'Lost', value: losses, color: '#ff7a8a' }, { label: 'Abandoned', value: ab, color: '#8a93b8' }]} /></ChartCard>
            </div>
            <div className="st-grid">
              <Row k="Maps cleared" v={`${mapsCleared(data)} of ${TOTAL_MAPS}`} />
              <Row k="Maps tried (of 50)" v={tried} />
              <Row k="Maps never played" v={Math.max(0, 50 - tried)} />
              <Row k="Medals earned" v={medalsEarned(data)} />
              <Row k="Larger maps played" v={large.length} />
              <Row k="Custom maps played" v={custom.length} />
            </div>
          </Sec>

          <Sec icon="🎚" title="By difficulty" sub="Runs, win rate and rounds on each difficulty">
            <div className="sc-pair">
              <ChartCard title="Win rate"><HBars max={100} fmt={(v) => `${Math.round(v)}%`} data={dRows.map(({ d, s }) => ({ label: d.name, value: s.finished ? (s.wins / s.finished) * 100 : 0, color: d.color }))} /></ChartCard>
              <ChartCard title="Runs"><HBars data={dRows.map(({ d, s }) => ({ label: d.name, value: s.runs, color: d.color }))} /></ChartCard>
            </div>
            <div className="st-grid">
              {dRows.map(({ d, s }) => <Row key={d.id} k={`${d.name}: runs · wins · best round`} v={`${s.runs} · ${s.wins} · R${s.bestRound || 0}`} />)}
            </div>
          </Sec>

          <Sec icon="🌍" title="By world" sub="Each of the ten map styles">
            <div className="sc-pair">
              <ChartCard title="Runs per world"><HBars data={worlds.map((w) => ({ label: w.t.name, value: w.runs }))} /></ChartCard>
              <ChartCard title="Wins per world"><HBars data={worlds.map((w) => ({ label: w.t.name, value: w.wins, color: '#7be39a' }))} /></ChartCard>
            </div>
            <div className="st-grid">
              {worlds.map((w) => <Row key={w.t.name} k={`${w.t.name}: maps tried · win rate`} v={`${w.tried}/5 · ${pct(w.wins, w.runs)}`} />)}
            </div>
          </Sec>

          <Sec icon="🎮" title="By mode" sub="How you like to play">
            <ChartCard title="Runs by mode"><HBars data={kinds.map(([k, v]) => ({ label: KIND[k] ?? k, value: v.runs, sub: `${pct(v.wins, v.runs)} won` }))} /></ChartCard>
          </Sec>

          <Sec icon="🏆" title="Map records" sub="Fastest wins and deepest runs">
            {fast.length > 0 && <div className="st-table">
              <div className="st-th"><span>Fastest wins</span><span>Time</span><span>Wins</span><span>Best round</span><span /></div>
              {fast.slice(0, 5).map((x) => <div key={x.idx} className="st-tr"><span>{mname(x.idx)}</span><span>{fmtDur(x.r.fastestWin)}</span><span>{x.r.wins}</span><span>R{x.r.bestRound}</span><span /></div>)}
            </div>}
            <div className="st-grid">
              <Row k="Maps with a win" v={rows.filter((x) => x.r.wins > 0).length} />
              <Row k="Maps with no win yet" v={rows.filter((x) => x.r.wins === 0).length} />
              <Row k="Longest single run" v={g.longestRunMs ? fmtDur(g.longestRunMs) : '–'} />
              <Row k="Most rounds in a win" v={g.longestWinRounds || '–'} />
            </div>
          </Sec>

          <Sec icon="🗼" title="Build & battle" sub="What you built and what you popped on maps">
            <div className="sc-pair">
              <ChartCard title="Towers used"><HBars data={topT.map(([k, v]) => ({ label: TOWERS[k]?.name ?? k, value: v }))} /></ChartCard>
              <ChartCard title="Most popped"><HBars fmt={(v) => Math.round(v).toLocaleString()} data={topP.map(([k, v]) => ({ label: BALLOONS[k]?.name ?? k, value: v }))} /></ChartCard>
            </div>
            <div className="st-grid">
              <Row k="Balloons popped on maps" v={pops.toLocaleString()} />
              <Row k="Towers placed" v={towers.toLocaleString()} />
              <Row k="Upgrades bought" v={ups.toLocaleString()} />
              <Row k="Towers sold" v={sells.toLocaleString()} />
              <Row k="Balloons that escaped" v={leaks.toLocaleString()} />
              <Row k="Lives lost" v={lives.toLocaleString()} />
              <Row k="Crates opened" v={crates.toLocaleString()} />
              <Row k="Pops per run" v={runs ? n(pops / runs, 0) : '–'} />
              <Row k="Towers per run" v={runs ? n(towers / runs) : '–'} />
              <Row k="Avg rounds per finished run" v={fin ? n(rounds / fin) : '–'} />
              <Row k="Pops per minute" v={mins ? n(pops / mins, 0) : '–'} />
              <Row k="Avg run length" v={runs ? fmtDur(ms / runs) : '–'} />
            </div>
          </Sec>

          <Sec icon="📅" title="Recent" sub="From each map's latest runs">
            <ChartCard title="Runs per day, last 14 days" note="today in gold"><Columns data={last14} fmt={(v) => `${Math.round(v)}`} /></ChartCard>
            {hist.length > 0 && <div className="st-table">
              <div className="st-th"><span>Map</span><span>Result</span><span>Round</span><span>Time</span><span>When</span></div>
              {hist.slice(0, 8).map((h, i) => <div key={i} className="st-tr"><span>{mname(h.idx)}</span><span>{h.o === 'w' ? 'Won' : h.o === 'l' ? 'Lost' : 'Left'}</span><span>R{h.r}</span><span>{fmtDur(h.ms)}</span><span>{new Date(h.t).toLocaleDateString()}</span></div>)}
            </div>}
            <p className="muted st-note">{hist.length ? `Runs in the last 7 days: ${hist.filter((h) => h.t > now - 7 * DAY).length}.` : 'Play a map to see recent runs here.'}</p>
          </Sec>

          <Sec icon="🧮" title="Fun numbers" sub="Not entirely serious">
            <div className="st-grid">
              <Fun k="Balloon families displaced" v={n(pops / 40)} />
              <Fun k="Towers that retired early" v={n(sells * 0.9)} />
              <Fun k="Times 'the map was unfair'" v={n(losses + ab * 0.5)} />
              <Fun k="Lives donated to balloons" v={n(lives)} />
            </div>
          </Sec>
          <div className="st-foot"><ResetStatsBtn label="Reset All Map Stats" onConfirm={() => gstats.resetGroup('m')} /><small>Clears every map stat on this screen. Medals, trophies and unlocks are kept.</small></div>
        </div>
      </div>
    </div>
  );
}
