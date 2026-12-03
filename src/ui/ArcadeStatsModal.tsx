import React, { useEffect, useState } from 'react';
import { ARCADE_GAMES, LEVELS } from '../arcade/registry';
import { ChartCard, Columns, Donut, HBars, CountUp } from './StatCharts';
import { Fun, ResetStatsBtn, Row, Sec, SecNav, Tile, n, pct } from './StatsModal';
import { fmtDur, gstats } from './gamestats';
import { Ai } from './AnimIcons';

const DAY = 86400000;
const dayKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
const top = <T,>(a: T[], f: (x: T) => number): T | undefined => a.reduce<T | undefined>((b, x) => (f(x) > (b ? f(b) : -Infinity) ? x : b), undefined);

/** Overall Arcade stats: everything across all arcade games, built from the per-game records. */
export function ArcadeStatsModal({ onClose }: { onClose: () => void }) {
  const [, force] = useState(0);
  useEffect(() => gstats.on(() => force((x) => x + 1)), []);
  const g = gstats.get();
  const rows = ARCADE_GAMES.map((a) => {
    const r = gstats.inst('a:' + a.id);
    const plays = r?.plays ?? g.arcade[a.id]?.plays ?? 0, ms = r?.ms ?? g.arcade[a.id]?.ms ?? 0, pops = r?.pops ?? g.arcade[a.id]?.pops ?? 0;
    const sum = r?.scoreSum ?? g.arcade[a.id]?.scoreSum ?? 0, best = r?.best ?? g.arcade[a.id]?.best ?? 0;
    return { a, r, plays, ms, pops, sum, best, avg: plays ? sum / plays : 0 };
  });
  const played = rows.filter((x) => x.plays > 0);
  const plays = played.reduce((s, x) => s + x.plays, 0), ms = played.reduce((s, x) => s + x.ms, 0), pops = played.reduce((s, x) => s + x.pops, 0), sum = played.reduce((s, x) => s + x.sum, 0);
  const recent = played.flatMap((x) => (x.r?.scores ?? []).map((s) => ({ ...s, a: x.a }))).sort((p, q) => q.t - p.t);
  const longest = top(recent, (s) => s.ms), bestPlay = top(recent, (s) => s.s);
  const modeCount: Record<string, number> = {};
  for (const [k, v] of Object.entries(g.arcadeModes)) { const [gid, mid] = k.split(':'); const a = ARCADE_GAMES.find((x) => x.id === gid); const name = a?.modes.find((m) => m.id === mid)?.name ?? mid; modeCount[name] = (modeCount[name] ?? 0) + v; }
  const modes = Object.entries(modeCount).sort((p, q) => q[1] - p[1]);
  const modesTotal = ARCADE_GAMES.reduce((s, a) => s + a.modes.length, 0), modesTried = Object.keys(g.arcadeModes).length;
  const lv = LEVELS.map((L) => { const rs = played.filter((x) => x.a.level === L.id); return { L, plays: rs.reduce((s, x) => s + x.plays, 0), ms: rs.reduce((s, x) => s + x.ms, 0), pops: rs.reduce((s, x) => s + x.pops, 0), games: rs.length, total: ARCADE_GAMES.filter((a) => a.level === L.id).length }; });
  const now = Date.now(), t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const perDay: Record<string, number> = {}; recent.forEach((s) => { const k = dayKey(s.t); perDay[k] = (perDay[k] ?? 0) + 1; });
  const last14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(t0.getTime() - (13 - i) * DAY); return { label: `${d.getMonth() + 1}/${d.getDate()}`, value: perDay[dayKey(d.getTime())] ?? 0, hl: i === 13 }; });
  const today = perDay[dayKey(now)] ?? 0, week = recent.filter((s) => s.t > now - 7 * DAY).length;
  const hours = Array(24).fill(0); recent.forEach((s) => { hours[new Date(s.t).getHours()]++; });
  const busyHour = hours.indexOf(Math.max(...hours));
  const favG = top(played, (x) => x.plays), timeG = top(played, (x) => x.ms), popG = top(played, (x) => x.pops), avgG = top(played.filter((x) => x.plays >= 2), (x) => x.avg);
  const favMode = modes[0];
  const share = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–');
  const hr = (h: number) => `${h % 12 || 12}${h < 12 ? ' am' : ' pm'}`;
  const mins = ms / 60000;

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal stats-modal" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn st-x" onClick={onClose} aria-label="Close">✕</button>
        <div className="st-hero">
          <h2 className="ttl"><Ai k="tArcade" size={40} />Arcade Stats</h2>
          <p>Everything across all {ARCADE_GAMES.length} arcade games. Saved on this device only.</p>
          <div className="st-tiles">
            <Tile v={<CountUp v={plays} />} k="Plays" />
            <Tile v={fmtDur(ms)} k="Play time" />
            <Tile v={<CountUp v={pops} />} k="Pops" />
            <Tile v={`${played.length}/${ARCADE_GAMES.length}`} k="Games tried" />
            <Tile v={plays ? n(pops / plays, 0) : '–'} k="Pops / play" />
          </div>
          <SecNav />
        </div>
        <div className="st-scroll">
          <Sec icon="⭐" title="Highlights" sub="Favorites and standout numbers">
            <div className="st-grid">
              <Row k="Most played game" v={favG ? `${favG.a.name} · ${favG.plays}` : '–'} />
              <Row k="Most time spent in" v={timeG ? `${timeG.a.name} · ${fmtDur(timeG.ms)}` : '–'} />
              <Row k="Most pops in" v={popG ? `${popG.a.name} · ${popG.pops.toLocaleString()}` : '–'} />
              <Row k="Best average score" v={avgG ? `${avgG.a.name} · ${n(avgG.avg, 0)}` : '–'} />
              <Row k="Highest recent score" v={bestPlay ? `${bestPlay.a.name} · ${bestPlay.s.toLocaleString()}` : '–'} />
              <Row k="Longest recent play" v={longest ? `${longest.a.name} · ${fmtDur(longest.ms)}` : '–'} />
              <Row k="Favorite mode" v={favMode ? `${favMode[0]} · ${favMode[1]}` : '–'} />
              <Row k="Busiest hour" v={recent.length ? hr(busyHour) : '–'} />
            </div>
          </Sec>

          <Sec icon="🕹" title="By game" sub="Plays, time and pops for each game">
            <div className="sc-pair">
              <ChartCard title="Plays"><HBars data={played.sort((p, q) => q.plays - p.plays).slice(0, 10).map((x) => ({ label: x.a.name, value: x.plays }))} /></ChartCard>
              <ChartCard title="Time" note="where the minutes went"><HBars fmt={fmtDur} data={[...played].sort((p, q) => q.ms - p.ms).slice(0, 10).map((x) => ({ label: x.a.name, value: x.ms }))} /></ChartCard>
            </div>
            <div className="sc-pair">
              <ChartCard title="Pops"><HBars fmt={(v) => Math.round(v).toLocaleString()} data={[...played].sort((p, q) => q.pops - p.pops).slice(0, 10).map((x) => ({ label: x.a.name, value: x.pops }))} /></ChartCard>
              <ChartCard title="Best scores"><HBars fmt={(v) => Math.round(v).toLocaleString()} data={[...played].sort((p, q) => q.best - p.best).slice(0, 10).map((x) => ({ label: x.a.name, value: x.best }))} /></ChartCard>
            </div>
            <div className="st-grid">
              <Row k="Games abandoned" v={rows.reduce((t, x) => t + (x.r?.abandoned ?? g.arcade[x.a.id]?.abandoned ?? 0), 0)} />
              <Row k="Games not tried yet" v={ARCADE_GAMES.length - played.length} />
              <Row k="Avg time per play" v={plays ? fmtDur(ms / plays) : '–'} />
              <Row k="Pops per minute" v={mins ? n(pops / mins, 0) : '–'} />
              <Row k="Games with a high score" v={played.filter((x) => x.best > 0).length} />
            </div>
          </Sec>

          <Sec icon="🎚" title="By level" sub="Easy to Expert">
            <div className="sc-pair">
              <ChartCard title="Plays by level"><Donut center={String(plays)} sub="plays" data={lv.map((x) => ({ label: x.L.name, value: x.plays, color: x.L.color }))} /></ChartCard>
              <ChartCard title="Games tried"><HBars max={100} fmt={(v) => `${Math.round(v)}%`} data={lv.map((x) => ({ label: x.L.name, value: x.total ? (x.games / x.total) * 100 : 0, color: x.L.color, sub: `${x.games}/${x.total}` }))} /></ChartCard>
            </div>
            <div className="st-grid">
              {lv.map((x) => <Row key={x.L.id} k={`${x.L.name}: plays · time · pops`} v={`${x.plays} · ${fmtDur(x.ms)} · ${x.pops.toLocaleString()}`} />)}
            </div>
          </Sec>

          <Sec icon="🎮" title="Modes" sub="How you like to play">
            <ChartCard title="Plays by mode" note="all games combined"><HBars data={modes.slice(0, 10).map(([label, value]) => ({ label, value }))} /></ChartCard>
            <div className="st-grid">
              <Row k="Modes tried" v={`${modesTried} of ${modesTotal}`} />
              <Row k="Modes not tried" v={modesTotal - modesTried} />
              <Row k="Plays in your top mode" v={favMode ? share(favMode[1], plays) : '–'} />
            </div>
          </Sec>

          <Sec icon="📅" title="Recent" sub="From each game's last 30 plays">
            <ChartCard title="Plays per day, last 14 days" note="today in gold"><Columns data={last14} fmt={(v) => `${Math.round(v)}`} /></ChartCard>
            <div className="st-grid">
              <Row k="Plays today" v={today} />
              <Row k="Plays, last 7 days" v={week} />
              <Row k="Days with a play (recent)" v={Object.keys(perDay).length} />
              <Row k="Last played" v={recent[0] ? `${recent[0].a.name} · ${new Date(recent[0].t).toLocaleDateString()}` : '–'} />
            </div>
            {recent.length > 0 && <div className="st-table">
              <div className="st-th"><span>Game</span><span>Mode</span><span>Score</span><span>Time</span><span>When</span></div>
              {recent.slice(0, 8).map((s, i) => <div key={i} className="st-tr"><span>{s.a.name}</span><span>{s.a.modes.find((m) => m.id === s.m)?.name ?? s.m}</span><span>{s.s.toLocaleString()}</span><span>{fmtDur(s.ms)}</span><span>{new Date(s.t).toLocaleDateString()}</span></div>)}
            </div>}
          </Sec>

          <Sec icon="🧮" title="Totals" sub="The big numbers">
            <div className="st-grid">
              <Row k="Total plays" v={plays.toLocaleString()} />
              <Row k="Total arcade time" v={fmtDur(ms)} />
              <Row k="Total arcade pops" v={g.arcadePops.toLocaleString()} />
              <Row k="Share of all your pops" v={share(g.arcadePops, g.arcadePops + g.campaignPops)} />
              <Row k="Share of all play time" v={share(ms, g.totalMs)} />
              <Row k="Combined score" v={Math.round(sum).toLocaleString()} />
              <Row k="Average score" v={plays ? n(sum / plays, 0) : '–'} />
              <Row k="First arcade play" v={recent.length ? new Date(recent[recent.length - 1].t).toLocaleDateString() : '–'} />
              <Fun k="Balloon families displaced" v={n(pops / 40)} />
              <Fun k="Thumb calories burned (est.)" v={n(pops * 0.02)} />
              <Fun k="Times you said 'one more go'" v={n(plays * 0.8)} />
              <Fun k="Arcade quarters saved" v={`$${n(plays * 0.5)}`} />
            </div>
            <p className="muted st-note">Recent charts use each game's last 30 plays; totals cover every play.</p>
          </Sec>
          <div className="st-foot"><ResetStatsBtn label="Reset All Arcade Stats" onConfirm={() => gstats.resetGroup('a')} /><small>Clears every arcade stat on this screen. Trophies and high scores are kept.</small></div>
        </div>
      </div>
    </div>
  );
}
