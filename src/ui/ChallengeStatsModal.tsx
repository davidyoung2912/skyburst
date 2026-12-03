import React, { useEffect, useState } from 'react';
import { DIFFICULTIES } from '../game/maps';
import { LADDER } from '../game/challenges';
import { TOWERS } from '../game/towers';
import { BALLOONS } from '../game/balloons';
import { ChartCard, Columns, CountUp, Donut, HBars } from './StatCharts';
import { Fun, ResetStatsBtn, Row, Sec, SecNav, Tile, n, pct } from './StatsModal';
import { fmtDur, gstats } from './gamestats';
import { progress } from './progress';
import { Ai } from './AnimIcons';

const DAY = 86400000;
const dayKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
const top = <T,>(a: T[], f: (x: T) => number): T | undefined => a.reduce<T | undefined>((b, x) => (f(x) > (b ? f(b) : -Infinity) ? x : b), undefined);

/** Overall Challenge stats: ladder, Weekly Gauntlet and Perk Run together, built from the per-challenge records. */
export function ChallengeStatsModal({ onClose }: { onClose: () => void }) {
  const [, force] = useState(0);
  useEffect(() => gstats.on(() => force((x) => x + 1)), []);
  const g = gstats.get(), P = progress.get();
  const cname = (id: string) => (id === 'weekly' ? 'Weekly Gauntlet' : id === 'run' ? 'Perk Run' : LADDER.find((c) => c.id === id)?.name ?? id);
  const all = Object.entries(g.inst).filter(([k, r]) => k.startsWith('c:') && r.runs > 0).map(([k, r]) => ({ id: k.slice(2), r }));
  const ladder = all.filter((x) => LADDER.some((c) => c.id === x.id));
  const sum = (f: (r: (typeof all)[number]['r']) => number, rows = all) => rows.reduce((s, x) => s + f(x.r), 0);
  const runs = sum((r) => r.runs), wins = sum((r) => r.wins), losses = sum((r) => r.losses), ab = sum((r) => r.abandoned), fin = sum((r) => r.finished);
  const ms = sum((r) => r.ms), pops = sum((r) => r.pops), towers = sum((r) => r.towers), lives = sum((r) => r.livesLost), leaks = sum((r) => r.leaks), ups = sum((r) => r.upgrades), sells = sum((r) => r.sells);
  const stars = progress.totalStars(), maxStars = LADDER.length * 3;
  const starCount = [0, 1, 2, 3].map((s) => LADDER.filter((c) => (P.chal.stars[c.id] ?? 0) === s).length);
  const cleared = LADDER.filter((c) => (P.chal.stars[c.id] ?? 0) > 0).length;
  const tried = ladder.length;
  const label = (x?: { id: string }) => (x ? cname(x.id) : '–');
  const fav = top(all, (x) => x.r.runs), most = top(all, (x) => x.r.wins);
  const hard = top(ladder.filter((x) => x.r.finished >= 2), (x) => 1 - x.r.wins / x.r.finished);
  const costly = top(all, (x) => x.r.livesLost), deep = top(all, (x) => x.r.bestRound);
  const fast = all.filter((x) => x.r.fastestWin > 0).sort((a, b) => a.r.fastestWin - b.r.fastestWin);
  const byDiff = DIFFICULTIES.map((d) => { const rs = ladder.filter((x) => LADDER.find((c) => c.id === x.id)?.diff === d.id); const list = LADDER.filter((c) => c.diff === d.id); return { d, runs: sum((r) => r.runs, rs), wins: sum((r) => r.wins, rs), fin: sum((r) => r.finished, rs), total: list.length, cleared: list.filter((c) => (P.chal.stars[c.id] ?? 0) > 0).length, stars: list.reduce((s, c) => s + (P.chal.stars[c.id] ?? 0), 0) }; });
  const kinds = (['ladder', 'weekly', 'run'] as const).map((k) => ({ k, name: k === 'ladder' ? 'Ladder' : k === 'weekly' ? 'Weekly Gauntlet' : 'Perk Run', v: g.kinds[k] ?? { runs: 0, wins: 0, ms: 0 } }));
  const wk = Object.entries(P.chal.weekly ?? {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const wkNorm = wk.filter(([k]) => !k.endsWith(':brutal')), wkBrutal = wk.filter(([k]) => k.endsWith(':brutal'));
  const twists = Object.values(P.chal.twists ?? {}).reduce((s, v) => s + v.length, 0), twisted = Object.values(P.chal.twists ?? {}).filter((v) => v.length > 0).length;
  const tUse: Record<string, number> = {}, pTyp: Record<string, number> = {};
  all.forEach((x) => { for (const [k, v] of Object.entries(x.r.towerUse)) tUse[k] = (tUse[k] ?? 0) + v; for (const [k, v] of Object.entries(x.r.popTypes)) pTyp[k] = (pTyp[k] ?? 0) + v; });
  const topT = Object.entries(tUse).sort((a, b) => b[1] - a[1]).slice(0, 8), topP = Object.entries(pTyp).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const hist = all.flatMap((x) => x.r.hist.map((h) => ({ ...h, id: x.id }))).sort((a, b) => b.t - a.t);
  const now = Date.now(), t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const perDay: Record<string, number> = {}; hist.forEach((h) => { const k = dayKey(h.t); perDay[k] = (perDay[k] ?? 0) + 1; });
  const last14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(t0.getTime() - (13 - i) * DAY); return { label: `${d.getMonth() + 1}/${d.getDate()}`, value: perDay[dayKey(d.getTime())] ?? 0, hl: i === 13 }; });
  const mins = ms / 60000;
  const next = LADDER.find((c) => !(P.chal.stars[c.id] ?? 0));

  return (
    <div className="modal-back" onClick={onClose} style={{ zIndex: 460 }}>
      <div className="modal stats-modal" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn st-x" onClick={onClose} aria-label="Close">✕</button>
        <div className="st-hero">
          <h2 className="ttl"><Ai k="tChal" size={40} />Challenge Stats</h2>
          <p>The ladder, the Weekly Gauntlet and Perk Runs together. Saved on this device only.</p>
          <div className="st-tiles">
            <Tile v={<CountUp v={runs} />} k="Attempts" />
            <Tile v={<CountUp v={wins} />} k="Wins" />
            <Tile v={`${stars}/${maxStars}`} k="Stars" />
            <Tile v={`${cleared}/${LADDER.length}`} k="Cleared" />
            <Tile v={fmtDur(ms)} k="Time" />
          </div>
          <SecNav />
        </div>
        <div className="st-scroll">
          <Sec icon="⭐" title="Highlights" sub="Favorites and standout numbers">
            <div className="st-grid">
              <Row k="Most attempted" v={fav ? `${label(fav)} · ${fav.r.runs}` : '–'} />
              <Row k="Most wins" v={most && most.r.wins ? `${label(most)} · ${most.r.wins}` : '–'} />
              <Row k="Toughest ladder rung (2+ tries)" v={hard ? `${label(hard)} · ${pct(hard.r.wins, hard.r.finished)} wins` : '–'} />
              <Row k="Fastest win" v={fast[0] ? `${label(fast[0])} · ${fmtDur(fast[0].r.fastestWin)}` : '–'} />
              <Row k="Furthest round" v={deep && deep.r.bestRound ? `Round ${deep.r.bestRound} · ${label(deep)}` : '–'} />
              <Row k="Most lives lost on" v={costly && costly.r.livesLost ? `${label(costly)} · ${costly.r.livesLost.toLocaleString()}` : '–'} />
              <Row k="Best Weekly Gauntlet score" v={wk[0] ? wk[0][1].toLocaleString() : '–'} />
              <Row k="Best Perk Run score" v={P.chal.run ? P.chal.run.toLocaleString() : '–'} />
              <Row k="Next ladder rung" v={next ? `#${LADDER.indexOf(next) + 1} ${next.name}` : 'All cleared'} />
              <Row k="Best win streak" v={g.bestWinStreak} />
            </div>
          </Sec>

          <Sec icon="🪜" title="Ladder progress" sub="Stars and rungs cleared">
            <div className="sc-pair">
              <ChartCard title="Rungs by stars"><Donut center={`${stars}`} sub="stars" data={[{ label: 'Untouched', value: starCount[0], color: '#4a5488' }, { label: '1 star', value: starCount[1], color: '#ffd23a' }, { label: '2 stars', value: starCount[2], color: '#ff9a4a' }, { label: '3 stars', value: starCount[3], color: '#7be39a' }]} /></ChartCard>
              <ChartCard title="Run outcomes"><Donut center={String(runs)} sub="attempts" data={[{ label: 'Won', value: wins, color: '#7be39a' }, { label: 'Lost', value: losses, color: '#ff7a8a' }, { label: 'Abandoned', value: ab, color: '#8a93b8' }, ...(runs - wins - losses - ab > 0 ? [{ label: 'Unfinished', value: runs - wins - losses - ab, color: '#5b6590' }] : [])]} /></ChartCard>
            </div>
            <div className="st-grid">
              <Row k="Rungs cleared" v={`${cleared} of ${LADDER.length}`} />
              <Row k="Rungs tried" v={tried} />
              <Row k="Rungs never tried" v={Math.max(0, LADDER.length - tried)} />
              <Row k="Three-star rungs" v={starCount[3]} />
              <Row k="Stars still to earn" v={maxStars - stars} />
              <Row k="Twists unlocked" v={twists} />
              <Row k="Rungs with a twist" v={twisted} />
              <Row k="Win rate" v={pct(wins, fin)} />
            </div>
          </Sec>

          <Sec icon="🎚" title="By difficulty" sub="Ladder rungs on each difficulty">
            <div className="sc-pair">
              <ChartCard title="Stars earned"><HBars max={Math.max(1, ...byDiff.map((x) => x.total * 3))} data={byDiff.map((x) => ({ label: x.d.name, value: x.stars, color: x.d.color, sub: `of ${x.total * 3}` }))} /></ChartCard>
              <ChartCard title="Win rate"><HBars max={100} fmt={(v) => `${Math.round(v)}%`} data={byDiff.map((x) => ({ label: x.d.name, value: x.fin ? (x.wins / x.fin) * 100 : 0, color: x.d.color }))} /></ChartCard>
            </div>
            <div className="st-grid">
              {byDiff.map((x) => <Row key={x.d.id} k={`${x.d.name}: cleared · attempts · wins`} v={`${x.cleared}/${x.total} · ${x.runs} · ${x.wins}`} />)}
            </div>
          </Sec>

          <Sec icon="🎮" title="By challenge type" sub="Ladder, Weekly Gauntlet and Perk Run">
            <ChartCard title="Attempts"><HBars data={kinds.map((x) => ({ label: x.name, value: x.v.runs, sub: `${pct(x.v.wins, x.v.runs)} won` }))} /></ChartCard>
            <div className="st-grid">
              {kinds.map((x) => <Row key={x.k} k={`${x.name}: attempts · wins · time`} v={`${x.v.runs} · ${x.v.wins} · ${fmtDur(x.v.ms)}`} />)}
            </div>
          </Sec>

          <Sec icon="📆" title="Weekly Gauntlet" sub="Your scores week by week">
            <div className="st-grid">
              <Row k="Weeks played" v={wkNorm.length} />
              <Row k="Best week" v={wkNorm[0] ? wkNorm[0][1].toLocaleString() : '–'} />
              <Row k="Average week" v={wkNorm.length ? Math.round(wkNorm.reduce((s, [, v]) => s + v, 0) / wkNorm.length).toLocaleString() : '–'} />
              <Row k="Brutal weeks played" v={wkBrutal.length} />
              <Row k="Best Brutal week" v={wkBrutal[0] ? wkBrutal[0][1].toLocaleString() : '–'} />
              <Row k="Perk Run best score" v={P.chal.run ? P.chal.run.toLocaleString() : '–'} />
            </div>
            {wk.length > 0 && <div className="st-table">
              <div className="st-th"><span>Week</span><span>Score</span><span /><span /><span /></div>
              {wk.slice(0, 5).map(([k, v]) => <div key={k} className="st-tr"><span>{k.replace(':brutal', ' · Brutal')}</span><span>{v.toLocaleString()}</span><span /><span /><span /></div>)}
            </div>}
          </Sec>

          <Sec icon="🏆" title="Records" sub="Fastest wins and deepest runs">
            {fast.length > 0 && <div className="st-table">
              <div className="st-th"><span>Fastest wins</span><span>Time</span><span>Wins</span><span>Best round</span><span /></div>
              {fast.slice(0, 5).map((x) => <div key={x.id} className="st-tr"><span>{cname(x.id)}</span><span>{fmtDur(x.r.fastestWin)}</span><span>{x.r.wins}</span><span>R{x.r.bestRound}</span><span /></div>)}
            </div>}
            <div className="st-grid">
              <Row k="Challenges with a win" v={all.filter((x) => x.r.wins > 0).length} />
              <Row k="Challenges with no win yet" v={all.filter((x) => x.r.wins === 0).length} />
              <Row k="Longest single run" v={g.longestRunMs ? fmtDur(g.longestRunMs) : '–'} />
              <Row k="Avg attempt length" v={runs ? fmtDur(ms / runs) : '–'} />
            </div>
          </Sec>

          <Sec icon="🗼" title="Build & battle" sub="What you built and popped in challenges">
            <div className="sc-pair">
              <ChartCard title="Towers used"><HBars data={topT.map(([k, v]) => ({ label: TOWERS[k]?.name ?? k, value: v }))} /></ChartCard>
              <ChartCard title="Most popped"><HBars fmt={(v) => Math.round(v).toLocaleString()} data={topP.map(([k, v]) => ({ label: BALLOONS[k]?.name ?? k, value: v }))} /></ChartCard>
            </div>
            <div className="st-grid">
              <Row k="Balloons popped" v={pops.toLocaleString()} />
              <Row k="Towers placed" v={towers.toLocaleString()} />
              <Row k="Upgrades bought" v={ups.toLocaleString()} />
              <Row k="Towers sold" v={sells.toLocaleString()} />
              <Row k="Balloons that escaped" v={leaks.toLocaleString()} />
              <Row k="Lives lost" v={lives.toLocaleString()} />
              <Row k="Pops per attempt" v={runs ? n(pops / runs, 0) : '–'} />
              <Row k="Pops per minute" v={mins ? n(pops / mins, 0) : '–'} />
            </div>
          </Sec>

          <Sec icon="📅" title="Recent" sub="From each challenge's latest attempts">
            <ChartCard title="Attempts per day, last 14 days" note="today in gold"><Columns data={last14} fmt={(v) => `${Math.round(v)}`} /></ChartCard>
            {hist.length > 0 && <div className="st-table">
              <div className="st-th"><span>Challenge</span><span>Result</span><span>Round</span><span>Time</span><span>When</span></div>
              {hist.slice(0, 8).map((h, i) => <div key={i} className="st-tr"><span>{cname(h.id)}</span><span>{h.o === 'w' ? 'Won' : h.o === 'l' ? 'Lost' : 'Left'}</span><span>R{h.r}</span><span>{fmtDur(h.ms)}</span><span>{new Date(h.t).toLocaleDateString()}</span></div>)}
            </div>}
            <p className="muted st-note">{hist.length ? `Attempts in the last 7 days: ${hist.filter((h) => h.t > now - 7 * DAY).length}.` : 'Take on a challenge to see recent attempts here.'}</p>
          </Sec>

          <Sec icon="🧮" title="Fun numbers" sub="Not entirely serious">
            <div className="st-grid">
              <Fun k="Balloon families displaced" v={n(pops / 40)} />
              <Fun k="Rungs of the ladder you have stared at" v={n(runs * 1.7)} />
              <Fun k="Times 'that was a fair challenge'" v={n(wins * 0.6)} />
              <Fun k="Lives donated to balloons" v={n(lives)} />
            </div>
          </Sec>
          <div className="st-foot"><ResetStatsBtn label="Reset All Challenge Stats" onConfirm={() => gstats.resetGroup('c')} /><small>Clears every challenge stat on this screen. Stars, trophies and weekly scores are kept.</small></div>
        </div>
      </div>
    </div>
  );
}
