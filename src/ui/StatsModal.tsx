import React, { useEffect, useRef, useState } from 'react';
import { DIFFICULTIES, getMap } from '../game/maps';
import { DiffIcon } from './AnimIcons';
import { TOWERS } from '../game/towers';
import { ARCADE_GAMES } from '../arcade/registry';
import { BALLOONS } from '../game/balloons';
import { ChartCard, Clock24, Cloud, Columns, CountUp, Donut, Gauge, HBars, Line, PALETTE, Stack, Wow } from './StatCharts';
import { fmtDur, gstats, statsDayKey } from './gamestats';
import { progress } from './progress';
import { Ai } from './AnimIcons';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const KIND: Record<string, string> = { campaign: 'Campaign', daily: 'Daily', ladder: 'Challenge ladder', weekly: 'Weekly', run: 'Perk run' };
const hr = (h: number) => `${h % 12 || 12}${h < 12 ? 'a' : 'p'}`;
export const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–');

export const n = (x: number, d = 1) => (x >= 100 ? Math.round(x).toLocaleString() : x.toFixed(d).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''));
export function Fun({ k, v }: { k: string; v: React.ReactNode }) { return <div className="st-row st-fun"><span>{k}</span><b>{v}</b></div>; }
export function Sec({ icon, title, sub, children }: { icon: string; title: string; sub: string; children: React.ReactNode }) {
  return <section className="st-sec"><header><span className="st-ic">{icon}</span><div><h3>{title}</h3><p>{sub}</p></div></header>{children}</section>;
}

/** Chips under the hero that jump to each section of a long stats page; found from the page itself, so every stats modal gets one. */
const SHORT: Record<string, string> = { 'Where your time goes': 'Your time', 'Wild records': 'Records', 'By difficulty': 'Difficulty', 'Build & battle': 'Build', 'Versus your record': 'Versus' };
export function SecNav() {
  const ref = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<{ title: string; icon: string }[]>([]);
  const [cur, setCur] = useState(0);
  useEffect(() => {
    const modal = ref.current?.closest('.stats-modal');
    const sc = modal?.querySelector('.st-scroll') as HTMLElement | null;
    if (!sc) return;
    const secs = () => [...sc.querySelectorAll(':scope > section.st-sec, :scope > * > section.st-sec')] as HTMLElement[];
    const read = () => { const l = secs().map((e) => ({ title: e.querySelector('h3')?.textContent ?? '', icon: e.querySelector('.st-ic')?.textContent ?? '' })); setItems((o) => (o.length === l.length && o.every((x, i) => x.title === l[i].title) ? o : l)); };
    const spy = () => { const top = sc.getBoundingClientRect().top; let c = 0; secs().forEach((e, i) => { if (e.getBoundingClientRect().top - top <= 60) c = i; }); if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4) c = Math.max(0, secs().length - 1); setCur(c); };
    read(); spy();
    const t = window.setTimeout(read, 400);
    sc.addEventListener('scroll', spy, { passive: true });
    return () => { window.clearTimeout(t); sc.removeEventListener('scroll', spy); };
  }, []);
  const go = (i: number) => {
    const sc = ref.current?.closest('.stats-modal')?.querySelector('.st-scroll') as HTMLElement | null;
    const e = sc && ([...sc.querySelectorAll('section.st-sec')][i] as HTMLElement | undefined);
    if (!sc || !e) return;
    sc.scrollTo({ top: sc.scrollTop + e.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8, behavior: 'smooth' });
  };
  if (items.length < 3) return <div ref={ref} />;
  return (
    <div className="jump-chips st-nav" ref={ref} role="navigation" aria-label="Sections">
      {items.map((it, i) => <button key={it.title + i} className={'chip' + (i === cur ? ' on' : '')} onClick={() => go(i)}><span aria-hidden="true">{it.icon}</span> {SHORT[it.title] ?? it.title}</button>)}
    </div>
  );
}
export function Tile({ v, k }: { v: React.ReactNode; k: string }) { return <div className="st-tile"><b>{v}</b><span>{k}</span></div>; }
export function Row({ k, v }: { k: string; v: React.ReactNode }) { return <div className="st-row"><span>{k}</span><b>{v}</b></div>; }

export function StatsModal({ onClose }: { onClose: () => void }) {
  const [, force] = useState(0);
  useEffect(() => gstats.on(() => force((n) => n + 1)), []);
  const g = gstats.get(), p = progress.get().stats;
  const today = g.days[statsDayKey()] ?? 0;
  const week = Object.entries(g.days).filter(([k]) => Date.now() - new Date(k + 'T12:00:00').getTime() < 7 * 864e5).reduce((a, [, v]) => a + v, 0);
  const totalRuns = DIFFICULTIES.reduce((a, d) => a + (g.diff[d.id]?.runs ?? 0), 0);
  const hMax = Math.max(1, ...g.hourMs), dMax = Math.max(1, ...g.dowMs);
  const bh = g.hourMs.indexOf(Math.max(...g.hourMs)), bd = g.dowMs.indexOf(Math.max(...g.dowMs));
  const ctxs = Object.entries(g.ctxMs).sort((a, b) => b[1] - a[1]);
  const ctxTot = ctxs.reduce((a, [, v]) => a + v, 0) || 1;
  const arcs = ARCADE_GAMES.filter((a) => g.arcade[a.id]).sort((a, b) => g.arcade[b.id].ms - g.arcade[a.id].ms);
  const days = Object.keys(g.days).length;
  const finishedRuns = DIFFICULTIES.reduce((a, d) => a + g.diff[d.id].finished, 0);
  const top = (pre: string) => Object.entries(p).filter(([k, v]) => k.startsWith(pre) && v > 0).sort((a, b) => b[1] - a[1])[0];
  const tw = top('tower:'), ct = top('tCat:');
  const mapRows = Object.entries(g.maps);
  const favMap = [...mapRows].sort((a, b) => b[1].runs - a[1].runs)[0];
  const hardMap = mapRows.filter(([, m]) => m.runs >= 2).sort((a, b) => a[1].wins / a[1].runs - b[1].wins / b[1].runs)[0];
  const favDiff = [...DIFFICULTIES].sort((a, b) => g.diff[b.id].runs - g.diff[a.id].runs)[0];
  const fav = {
    tower: tw ? `${TOWERS[tw[0].slice(6)]?.name ?? tw[0].slice(6)} · ${tw[1]}` : '–',
    cat: ct ? `${ct[0].slice(5)} · ${ct[1]}` : '–',
    map: favMap ? `${getMap(+favMap[0]).name} · ${favMap[1].runs}` : '–',
    hard: hardMap ? `${getMap(+hardMap[0]).name} · ${pct(hardMap[1].wins, hardMap[1].runs)} won` : 'Need 2+ runs',
    diff: g.diff[favDiff.id].runs ? favDiff.name : '–',
  };
  const dayKeys = Object.keys(g.days).sort();
  const bestDay = Object.entries(g.days).sort((a, b) => b[1] - a[1])[0];
  const streak = (() => {
    let best = 0, run = 0, prev = 0;
    for (const k of dayKeys) { const t = new Date(k + 'T12:00:00').getTime(); run = prev && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = t; }
    const last = dayKeys[dayKeys.length - 1], now = new Date(statsDayKey() + 'T12:00:00').getTime();
    const cur = last && Math.round((now - new Date(last + 'T12:00:00').getTime()) / 864e5) <= 1 ? run : 0;
    return { cur, best };
  })();
  const last14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (13 - i)); const k = statsDayKey(d); return { label: i % 2 === 1 || i === 13 ? `${d.getMonth() + 1}/${d.getDate()}` : '', value: (g.days[k] ?? 0) / 60000, tip: `${k}: ${fmtDur(g.days[k] ?? 0)}`, hl: i === 13 }; });
  const balloonPops = Object.entries(p).filter(([k, v]) => k.startsWith('pop:') && v > 0).map(([k, v]) => ({ label: BALLOONS[k.slice(4)]?.name ?? k.slice(4), value: v, color: ['black', 'zebra'].includes(k.slice(4)) ? '#9aa4c8' : BALLOONS[k.slice(4)]?.color })).sort((a, b) => b.value - a.value).slice(0, 10);
  const catData = Object.entries(p).filter(([k, v]) => k.startsWith('tCat:') && v > 0).map(([k, v]) => ({ label: k.slice(5), value: v })).sort((a, b) => b.value - a.value);
  const towerData = Object.entries(p).filter(([k, v]) => k.startsWith('tower:') && v > 0).map(([k, v]) => ({ label: TOWERS[k.slice(6)]?.name ?? k.slice(6), value: v })).sort((a, b) => b.value - a.value).slice(0, 8);
  const mapBars = Object.entries(g.maps).filter(([, m]) => m.runs > 0).sort((a, b) => b[1].runs - a[1].runs).slice(0, 6);
  const shotData = Object.entries(p).filter(([k, v]) => k.startsWith('shot:') && v > 0).map(([k, v]) => ({ label: TOWERS[k.slice(5)]?.name ?? k.slice(5), value: v })).sort((a, b) => b.value - a.value).slice(0, 8);
  const mins = g.totalMs / 60000, hrs = mins / 60;
  const pops = p.pops ?? 0, placed = p.tPlaced ?? 0, ups = p.upgrades ?? 0, sells = p.sells ?? 0, hints = p.hints ?? 0;
  const lost = DIFFICULTIES.reduce((a, d) => a + g.diff[d.id].livesLost, 0);
  const losses = DIFFICULTIES.reduce((a, d) => a + g.diff[d.id].losses, 0);
  const abandoned = DIFFICULTIES.reduce((a, d) => a + g.diff[d.id].abandoned, 0);
  const wins = DIFFICULTIES.reduce((a, d) => a + g.diff[d.id].wins, 0);
  const arcPlays = arcs.reduce((a, x) => a + g.arcade[x.id].plays, 0);
  const arcMs = arcs.reduce((a, x) => a + g.arcade[x.id].ms, 0);
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal stats-modal" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn st-x" onClick={onClose} aria-label="Close">✕</button>
        <div className="st-hero">
          <h2 className="ttl"><Ai k="chart" size={40} />Stats</h2>
          <p>Your career as a professional balloon menace. Saved on this device only.</p>
          <div className="st-tiles">
            <Tile v={fmtDur(g.totalMs)} k="Play time" />
            <Tile v={<CountUp v={g.launches} />} k="Launches" />
            <Tile v={<CountUp v={totalRuns} />} k="Runs" />
            <Tile v={pct(wins, finishedRuns)} k="Win rate" />
            <Tile v={<CountUp v={p.pops ?? 0} />} k="Pops" />
          </div>
          <SecNav />
        </div>
        <div className="st-scroll">
          <Sec icon="⭐" title="Highlights" sub="Favorites and standout numbers">
            {balloonPops.length > 0 && <ChartCard title="Popped by balloon type" note="top 10"><HBars data={balloonPops} fmt={(v) => v.toLocaleString()} /></ChartCard>}
            <div className="sc-pair">
              {catData.length > 0 && <ChartCard title="Towers by type"><Donut center={String(catData.reduce((a, d) => a + d.value, 0))} sub="placed" data={catData.slice(0, 6)} /></ChartCard>}
              {towerData.length > 0 && <ChartCard title="Most placed towers"><HBars data={towerData} /></ChartCard>}
            </div>
            {mapBars.length > 0 && <ChartCard title="Busiest maps" note="wins in green"><div className="sc-maps">{mapBars.map(([i, m]) => <div key={i} className="sc-hrow"><span className="sc-hl">{getMap(+i).name}</span><Stack parts={[{ label: 'Won', value: m.wins, color: '#7be39a' }, { label: 'Not won', value: m.runs - m.wins, color: '#4a5688' }]} /><em>{m.wins}/{m.runs}</em></div>)}</div></ChartCard>}<div className="st-grid">
            <Row k="Favorite tower" v={fav.tower} />
            <Row k="Favorite tower type" v={fav.cat} />
            <Row k="Favorite map" v={fav.map} />
            <Row k="Toughest map" v={fav.hard} />
            <Row k="Most played difficulty" v={fav.diff} />
            <Row k="Rounds survived (all runs)" v={DIFFICULTIES.reduce((a, d) => a + g.diff[d.id].roundsSum, 0).toLocaleString()} />
            <Row k="Avg lives lost per run" v={finishedRuns ? (lost / finishedRuns).toFixed(1) : '–'} />
            <Row k="Balloons leaked" v={(p.leaked ?? 0).toLocaleString()} />
            <Row k="Gold balloons popped" v={(p.popGold ?? 0).toLocaleString()} />
            <Row k="Camo balloons popped" v={(p.popCamo ?? 0).toLocaleString()} />
            <Row k="Ceramic balloons popped" v={(p.popCeramic ?? 0).toLocaleString()} />
            <Row k="Crates opened" v={(p.crate ?? 0).toLocaleString()} />
            <Row k="Events survived" v={(p.evt ?? 0).toLocaleString()} />
            <Row k="Dailies completed" v={p.dailies ?? 0} />
            <Row k="Play streak (days)" v={`${streak.cur} · best ${streak.best}`} />
            <Row k="Busiest day" v={bestDay ? `${bestDay[0]} · ${fmtDur(bestDay[1])}` : '–'} />
            <Row k="Avg per day played" v={days ? fmtDur(g.totalMs / days) : '–'} />
            <Row k="Avg towers per run" v={finishedRuns ? (DIFFICULTIES.reduce((a, d) => a + g.diff[d.id].towers, 0) / finishedRuns).toFixed(1) : '–'} />
            <Row k="Pops per minute (campaign)" v={g.ctxMs.campaign ? Math.round(g.campaignPops / (g.ctxMs.campaign / 60000)) : '–'} />
          </div></Sec>

          <Sec icon="🎚" title="By difficulty" sub="Runs, win rate and round progress for each difficulty">
            <div className="sc-pair">
              <ChartCard title="Run outcomes"><Donut center={String(totalRuns)} sub="runs" data={[{ label: 'Won', value: wins, color: '#7be39a' }, { label: 'Lost', value: losses, color: '#ff7a8a' }, { label: 'Abandoned', value: abandoned, color: '#8d96b8' }, ...(totalRuns - wins - losses - abandoned > 0 ? [{ label: 'Unfinished', value: totalRuns - wins - losses - abandoned, color: '#5b6590' }] : [])]} /></ChartCard>
              <ChartCard title="Time by difficulty"><Donut center={fmtDur(DIFFICULTIES.reduce((a, d) => a + g.diff[d.id].ms, 0))} sub="in runs" data={DIFFICULTIES.map((d) => ({ label: d.name, value: Math.round(g.diff[d.id].ms / 1000), color: d.color }))} /></ChartCard>
            </div>
            <div className="sc-pair">
              <ChartCard title="Win rate"><HBars max={100} fmt={(v) => `${Math.round(v)}%`} data={DIFFICULTIES.map((d) => ({ label: d.name, value: g.diff[d.id].finished ? (g.diff[d.id].wins / g.diff[d.id].finished) * 100 : 0, color: d.color }))} /></ChartCard>
              <ChartCard title="Avg progression" note="share of rounds cleared"><HBars max={100} fmt={(v) => `${Math.round(v)}%`} data={DIFFICULTIES.map((d) => ({ label: d.name, value: g.diff[d.id].finished ? (g.diff[d.id].progSum / g.diff[d.id].finished) * 100 : 0, color: d.color }))} /></ChartCard>
            </div>
            <div className="st-table">
              <div className="st-th"><span /><span>Runs</span><span>Won</span><span>Time</span><span>Avg round</span><span>Avg prog.</span><span>Best</span></div>
              {DIFFICULTIES.map((d) => { const s = g.diff[d.id]; return (
                <div key={d.id} className="st-tr"><span style={{ color: d.color }} className="st-dn"><DiffIcon id={d.id} size={24} />{d.name}</span><span>{s.runs}</span><span>{pct(s.wins, s.finished)}</span><span>{fmtDur(s.ms)}</span><span>{s.finished ? (s.roundsSum / s.finished).toFixed(1) : '–'}</span><span>{pct(s.progSum, s.finished)}</span><span>{s.bestRound || '–'}</span></div>); })}
            </div>
            <div className="st-grid">
              {DIFFICULTIES.map((d) => { const s = g.diff[d.id]; return <Row key={d.id} k={`${d.name} fastest win`} v={s.fastestWin ? fmtDur(s.fastestWin) : '–'} />; })}
              <Row k="Abandoned runs" v={DIFFICULTIES.reduce((a, d) => a + g.diff[d.id].abandoned, 0)} />
              <Fun k="Lives donated to balloons" v={n(lost)} />
              <Fun k="Excuses invented after losses" v={n(losses * 2.4 + abandoned)} />
              <Fun k="Times 'the map was unfair'" v={n(losses + abandoned * 0.5)} />
              <Fun k="Expert bragging rights" v={g.diff.expert.wins ? 'Insufferable' : 'Pending'} />
              <Fun k="Easy mode shame level" v={g.diff.easy.runs > g.diff.hard.runs + g.diff.expert.runs ? 'Moderate' : 'None. Allegedly'} />
              <Row k="Avg run length" v={totalRuns ? fmtDur(DIFFICULTIES.reduce((a, d) => a + g.diff[d.id].ms, 0) / totalRuns) : '–'} />
            </div>
          </Sec>

          <Sec icon="🎮" title="Modes" sub="Campaign, daily, challenges and streaks">{Object.keys(g.kinds).length > 0 && <ChartCard title="Time by mode"><HBars fmt={fmtDur} data={Object.entries(g.kinds).map(([k, s]) => ({ label: KIND[k] ?? k, value: s.ms }))} /></ChartCard>}<div className="st-grid">
            {Object.entries(g.kinds).map(([k, s]) => <Row key={k} k={KIND[k] ?? k} v={`${s.runs} runs · ${s.wins} won · ${fmtDur(s.ms)}`} />)}
            {!Object.keys(g.kinds).length && <Row k="No runs yet" v="–" />}
            <Row k="Current win streak" v={g.winStreak} />
            <Row k="Best win streak" v={g.bestWinStreak} />
            <Fun k="Victory dances performed" v={n(wins * 1.5)} />
            <Fun k="Rage-quits with dignity" v={n(abandoned)} />
            <Fun k="Strategies called 'a plan'" v={n(totalRuns * 0.4)} />
            <Row k="Most rounds in a win" v={g.longestWinRounds || '–'} />
          </div></Sec>

          <Sec icon="🎈" title="Lifetime" sub="Everything you have popped, built and bought"><div className="st-grid">
            <Row k="Balloons popped" v={(p.pops ?? 0).toLocaleString()} />
            <Row k="Towers placed" v={(p.tPlaced ?? 0).toLocaleString()} />
            <Row k="Upgrades bought" v={(p.upgrades ?? 0).toLocaleString()} />
            <Row k="Towers sold" v={(p.sells ?? 0).toLocaleString()} />
            <Row k="Hints opened" v={(p.hints ?? 0).toLocaleString()} />
            <Row k="Arcade pops" v={g.arcadePops.toLocaleString()} />
            <Fun k="Balloon families displaced" v={n(pops / 40)} />
            <Fun k="Total party balloon helium wasted" v={`${n(pops * 0.0017, 2)} gallons`} />
            <Fun k="Therapy sessions balloons need" v={n(pops / 220)} />
            <Fun k="Towers with names (given by you)" v="0. You monster." />
            <Fun k="Money laundered through upgrades" v={`$${n(ups * 340 + placed * 220)}`} />
            <Fun k="Regret from selling a tower" v={sells ? `${n(sells * 1.3)} sighs` : 'Untested'} />
            <Fun k="Hints ignored, then reopened" v={n(hints * 0.6)} />
            <Fun k="Squirrels disappointed" v={n(placed / 90 + 1)} />
          </div></Sec>

          <Sec icon="⏱" title="Playing" sub="How long you have been at this"><ChartCard title="Minutes played, last 14 days" note="today in gold"><Columns data={last14} fmt={(v) => `${Math.round(v)}m`} /></ChartCard><div className="st-grid">
            <Row k="Times launched" v={g.launches} />
            <Row k="Total play time" v={fmtDur(g.totalMs)} />
            <Row k="This session" v={fmtDur(gstats.sessionMs())} />
            <Row k="Longest session" v={fmtDur(g.longestSession)} />
            <Row k="Avg session" v={g.sessions ? fmtDur(g.totalMs / g.sessions) : '–'} />
            <Row k="Today" v={fmtDur(today)} />
            <Row k="Last 7 days" v={fmtDur(week)} />
            <Row k="Days played" v={days} />
            <Row k="First played" v={g.first ? new Date(g.first).toLocaleDateString() : '–'} />
            <Row k="Longest run" v={fmtDur(g.longestRunMs)} />
            <Fun k="Snacks you could have eaten instead" v={n(mins / 7)} />
            <Fun k="Times you said 'one more round'" v={n(g.launches * 3 + mins / 11)} />
            <Fun k="Productive hours sacrificed" v={n(hrs * 0.83)} />
            <Fun k="Emails ignored (est.)" v={n(mins * 0.6)} />
            <Fun k="Chair posture rating" v={hrs < 1 ? 'Fine' : hrs < 5 ? 'Shrimp' : 'Question mark'} />
            <Fun k="Eye blinks skipped" v={n(mins * 9)} />
          </div><p className="muted st-note">Time only counts while the game is open and you are playing.</p></Sec>

          <Sec icon="🕹" title="Arcade" sub="Every arcade game you have finished">{arcs.length > 0 && <div className="sc-pair"><ChartCard title="Time per game"><HBars fmt={fmtDur} data={arcs.slice(0, 6).map((a) => ({ label: a.name, value: g.arcade[a.id].ms }))} /></ChartCard><ChartCard title="Plays per game"><HBars data={[...arcs].sort((a, b) => g.arcade[b.id].plays - g.arcade[a.id].plays).slice(0, 6).map((a) => ({ label: a.name, value: g.arcade[a.id].plays }))} /></ChartCard></div>}
            <div className="st-grid st-funs">
              <Fun k="Arcade tickets owed to you" v={n(arcPlays * 12)} />
              <Fun k="Thumbs tragically overworked" v={n(arcMs / 1000 * 2.3)} />
              <Fun k="'Just one more try' count" v={n(arcPlays * 0.7)} />
              <Fun k="Prize plushies won" v="0 (the claw is rigged)" />
            </div>
            {arcs.length ? arcs.slice(0, 16).map((a) => { const s = g.arcade[a.id]; return <Row key={a.id} k={a.name} v={`${s.plays} plays · ${fmtDur(s.ms)} · avg ${Math.round(s.scoreSum / s.plays)} · best ${s.best}${s.pops ? ` · ${s.pops} pops` : ''}`} />; }) : <p className="muted">No arcade games finished yet.</p>}
          </Sec>

          <Sec icon="🧭" title="Where your time goes" sub="Time spent in each part of the game">
            <div className="st-grid st-funs">
              <Fun k="Time spent staring at menus" v={fmtDur((g.ctxMs.maps ?? 0) + (g.ctxMs.title ?? 0) + (g.ctxMs.almanac ?? 0))} />
              <Fun k="Time 'just checking' the Encyclopedia" v={fmtDur(g.ctxMs.almanac ?? 0)} />
              <Fun k="Decisiveness score" v={(g.ctxMs.maps ?? 0) > 120000 ? '404' : 'Suspiciously high'} />
            </div>
            {ctxs.length > 0 && <ChartCard title="Share of play time"><Donut center={fmtDur(ctxTot)} data={ctxs.slice(0, 6).map(([k, v], i) => ({ label: ({ title: 'Title', maps: 'Map Select', almanac: 'Encyclopedia', arcade: 'Arcade', challenges: 'Challenge menu', campaign: 'Campaign', daily: 'Daily', challenge: 'Challenges' } as Record<string, string>)[k] ?? k, value: Math.round(v / 1000), color: PALETTE[i] }))} /></ChartCard>}
            {ctxs.map(([k, v]) => <div key={k} className="st-bar"><span>{({ title: 'Title screen', maps: 'Map Select', almanac: 'Encyclopedia', arcade: 'Arcade', challenges: 'Challenge menu', campaign: 'Campaign', daily: 'Daily', challenge: 'Challenges' } as Record<string, string>)[k] ?? k}</span><i><u style={{ width: `${(v / ctxTot) * 100}%` }} /></i><em>{fmtDur(v)}</em></div>)}
          </Sec>

          <Sec icon="🌙" title="Habits" sub="When you play">
            <p className="muted st-note">{g.totalMs > 60000 ? `Busiest hour: ${hr(bh)} · busiest day: ${DOW[bd]}` : 'Play a little more to see patterns.'}</p>
            <div className="st-grid st-funs">
              <Fun k="Night owl rating" v={g.hourMs.slice(0, 5).reduce((a, b) => a + b, 0) > 60000 ? 'Hoot hoot' : g.hourMs.slice(22).reduce((a, b) => a + b, 0) > 60000 ? 'Mild owl' : 'Well rested'} />
              <Fun k="Weekend warrior index" v={`${Math.round(((g.dowMs[0] + g.dowMs[6]) / Math.max(1, g.totalMs)) * 100)}%`} />
              <Fun k="Lunch break sabotage" v={fmtDur(g.hourMs[12] + g.hourMs[13])} />
              <Fun k="Boss-sneaking-up risk" v={g.hourMs.slice(9, 17).reduce((a, b) => a + b, 0) > g.totalMs / 3 ? 'Elevated' : 'Low'} />
            </div>
            <ChartCard title="Your day, as a clock" note="busiest hour in gold"><Clock24 data={g.hourMs.map((v) => v / 60000)} /></ChartCard>
            <ChartCard title="Minutes by hour of day"><Columns color="#8fe3ff" height={70} data={g.hourMs.map((v, h) => ({ label: h % 6 === 0 ? hr(h) : '', value: v / 60000, tip: `${hr(h)}: ${fmtDur(v)}` }))} /></ChartCard>
            <ChartCard title="Minutes by day of week"><Columns color="#ffd23a" height={70} data={g.dowMs.map((v, d) => ({ label: DOW[d], value: v / 60000, tip: `${DOW[d]}: ${fmtDur(v)}` }))} /></ChartCard>
          </Sec>

          <Sec icon="🔬" title="Wild records" sub="Odd numbers, all of them real">
            <div className="sc-wows">
              <Wow v={(p.travelPx ?? 0) * 0.02 / 1000} unit="km of balloon commuting" caption={`${n(((p.travelPx ?? 0) * 0.02) / 100)} football fields`} fmt={(v) => n(v, 2)} />
              <Wow v={(p.shots ?? 0)} unit="shots fired by towers" caption={`${n((p.shots ?? 0) * 0.2 / 1000, 2)} km of darts end to end`} fmt={(v) => Math.round(v).toLocaleString()} />
              <Wow v={((p.popRbe ?? 0) * 3) / 1000} unit="kg of latex popped" caption={`${n(((p.popRbe ?? 0) * 3) / 1000 / 4.5, 2)} house cats' worth`} fmt={(v) => n(v, 2)} />
              <Wow v={p['rec:burst'] ?? 0} unit="pops in half a second" caption="your record burst" fmt={(v) => String(Math.round(v))} />
              <Wow v={p['rec:tempo'] ?? 0} unit="pops in one second" caption="peak heartbeat" fmt={(v) => String(Math.round(v))} />
              <Wow v={p['rec:peakAlive'] ?? 0} unit="balloons on screen at once" caption="the most crowded sky" fmt={(v) => String(Math.round(v))} />
              <Wow v={p['rec:silence'] ?? 0} unit="seconds of awkward silence" caption="balloons out, nothing popping" fmt={(v) => String(Math.round(v))} />
              <Wow v={p['rec:cash'] ?? 0} unit="dollars in the wallet, peak" caption="before you spent it all" fmt={(v) => '$' + Math.round(v).toLocaleString()} />
            </div>
            {pops > 0 && <ChartCard title="Your lifetime sky" note={`one balloon per ${Math.max(1, Math.ceil(pops / 60)).toLocaleString()} popped`}><Cloud count={Math.max(3, Math.min(60, pops / Math.max(1, Math.ceil(pops / 60))))} /></ChartCard>}
            <div className="sc-pair">
              {shotData.length > 0 && <ChartCard title="Shots fired by tower" note="who works hardest"><HBars data={shotData} fmt={(v) => v.toLocaleString()} /></ChartCard>}
              <ChartCard title="Habits that rate a gauge"><div className="sc-gauges">
                <Gauge value={wins && finishedRuns ? (wins / finishedRuns) * 100 : 0} label="Win rate" color="#7be39a" />
                <Gauge value={placed ? Math.max(0, 100 - ((p.regretSell ?? 0) / placed) * 100) : 100} label="Decisiveness" sub={`${p.regretSell ?? 0} quick sells`} color="#8fe3ff" />
                <Gauge value={streak.cur ? Math.min(100, (streak.cur / Math.max(streak.best, 7)) * 100) : 0} label="Day streak" sub={`${streak.cur} now · ${streak.best} best`} color="#ffd23a" />
              </div></ChartCard>
            </div>
            <div className="st-grid st-funs">
              <Row k="Closest call ever" v={p['rec:near'] ? `${n((100000 - p['rec:near']) * 0.02)} m from the exit` : '–'} />
              <Row k="Time saved by fast-forward" v={p.ffSaved ? fmtDur(p.ffSaved * 1000) : '–'} />
              <Fun k="Towers sold within 10s of building" v={(p.regretSell ?? 0).toLocaleString()} />
              <Fun k="Average shots per pop" v={pops ? n((p.shots ?? 0) / pops, 2) : '–'} />
            </div>
          </Sec>
          <div className="st-foot"><ResetStatsBtn label="Reset All Gameplay Stats" onConfirm={() => gstats.reset()} /><small>Clears every map, challenge and arcade stat on this screen. Trophies and high scores are reset separately under Trophies.</small></div>
        </div>
      </div>
    </div>
  );
}

/** Two-step reset button: the first tap arms it, the second erases. */
export function ResetStatsBtn({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = window.setTimeout(() => setArmed(false), 4000); return () => clearTimeout(t); }, [armed]);
  return <button className={'btn-reset danger' + (armed ? ' armed' : '')} onClick={() => { if (!armed) { setArmed(true); return; } setArmed(false); onConfirm(); }}>{armed ? 'Tap Again to Erase for Good' : label}</button>;
}
