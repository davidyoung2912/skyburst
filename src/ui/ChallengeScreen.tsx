import { CardStats } from './CardStats';
import { InstStatsModal, StatScope } from './InstStatsModal';
import { ChallengeStatsModal } from './ChallengeStatsModal';
import { RegenMaps } from './RegenMaps';
import { isUnlocked, type Save } from './store';
import { MODES } from '../game/modes';
import { QUESTS } from '../game/quests';
import { rankProgress } from '../game/command';
import { AmbientBg } from './AmbientBg';
import { useScreenTips, useTipWhen } from './useTips';
import { Ai, DiffIcon } from './AnimIcons';
import { CodesPanel } from './ShareHub';
import { JumpChips } from './JumpChips';
import React, { useRef, useState } from 'react';
import { audio } from '../game/audio';
import { applyCurses, applyTwists, CAT_NAMES, CURSES, curseBonus, ChallengeDef, goalText, LADDER, Mods, modChips, twistsFor, weekKey, weeklyGauntlet } from '../game/challenges';
import { DIFFICULTIES, getMap } from '../game/maps';
import { Difficulty } from '../game/types';
import { Back, Close } from './icons';
import { progress } from './progress';
import type { ChalRun } from './GameScreen';
import { useRowSnap } from './MapSelect';

interface Props { data: Save; update: (fn: (s: Save) => Save) => void; onBack: () => void; onStart: (map: number, diff: Difficulty['id'], waveSet: number | undefined, chal: ChalRun) => void; }

interface Sect { id: string; name: string; blurb: string; ids: string[]; }
const SECTIONS: Sect[] = [
  { id: 'budget', name: 'Tight Budgets', blurb: 'Less cash, less space, fewer towers.', ids: ['l02', 'l04', 'l16', 'l01', 'l05', 'l11', 'l13', 'l19'] },
  { id: 'spec', name: 'Specialists', blurb: 'One tower family. Zero backup plans.', ids: ['l03', 'l06', 'l07', 'l12', 'l15', 'l17'] },
  { id: 'wx', name: 'Storms, Gold & Bosses', blurb: 'Clouds, loot and a boss buffet.', ids: ['l08', 'l10', 'l18', 'l14'] },
  { id: 'sneak', name: 'Sneaky Balloons', blurb: 'Cunning enemies that fight dirty.', ids: ['l09', 'l21', 'l22', 'l23', 'l24', 'l25', 'l26', 'l20', 'l27', 'l28', 'l29', 'l30'] },
  { id: 'three', name: 'Three Entrances', blurb: 'Balloons arrive from every direction.', ids: ['l31', 'l32', 'l33', 'l34', 'l35', 'l36'] },
];

const diffName = (d: string) => DIFFICULTIES.find((x) => x.id === d)!.name;

export function ChallengeScreen({ onBack, onStart, data, update }: Props) {
  const [shared, setShared] = useState(false);
  const [tab, setTab] = useState<'ladder' | 'weekly' | 'run' | 'modes' | 'quests' | 'share'>('ladder');
  const [curses, setCurses] = useState<string[]>([]);
  const [modeMap, setModeMap] = useState(0);
  const [statScope, setStatScope] = useState<StatScope | null>(null);
  const [chalStats, setChalStats] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  useRowSnap(listRef, tab);
  const [pick, setPickRaw] = useState<ChallengeDef | null>(null);
  useScreenTips(() => ['c:intro'], { delay: 1200 });
  useTipWhen(tab === 'weekly', 'c:weekly');
  useTipWhen(tab === 'run', 'c:run');
  useTipWhen(pick !== null, 'c:twists', { delay: 700 });
  const [tw, setTw] = useState<string[]>([]);
  const setPick = (c: ChallengeDef | null) => { setTw([]); setPickRaw(c); };
  const [brutal, setBrutal] = useState(false);
  const [style, setStyle] = useState<'standard' | 'hardcore' | 'sprint'>('standard');
  const [, bump] = useState(0);
  const P = progress.get();
  const total = LADDER.length * 3;
  const [sect, setSect] = useState(0);
  const lockUntil = useRef(0);
  const [showTop, setShowTop] = useState(false);
  const onListScroll = () => {
    const el = listRef.current; if (!el) return;
    setShowTop(el.scrollTop > 120);
    if (performance.now() < lockUntil.current) return;
    const pad = parseFloat(getComputedStyle(el).paddingTop) || 0;
    const cards = Array.from(el.querySelectorAll<HTMLElement>('.chal-card'));
    const c = cards.find((x) => x.offsetTop - pad >= el.scrollTop - (el.clientHeight * 0.4)) ?? cards[cards.length - 1];
    const i = Number(c?.dataset.s ?? 0); if (i !== sect) setSect(i);
  };
  const jump = (i: number) => {
    const el = listRef.current; if (!el) return;
    const c = el.querySelector<HTMLElement>(`.chal-card[data-s="${i}"]`); if (!c) return;
    setSect(i); lockUntil.current = performance.now() + 1000;
    el.scrollTo({ top: c.offsetTop - (parseFloat(getComputedStyle(el).paddingTop) || 0), behavior: 'smooth' });
  };

  const startLadder = (c: ChallengeDef) => { audio.init(); audio.play('click'); onStart(c.map, c.diff, 7000 + c.map, { kind: 'ladder', id: c.id, title: c.name + (tw.length ? ' ◆' : ''), mods: applyTwists(c.mods, tw), goals: c.goals, twists: tw }); };
  const wk = weeklyGauntlet(weekKey(), brutal);
  const wkKey = brutal ? wk.key + ':brutal' : wk.key;
  const startWeekly = () => { audio.init(); audio.play('click'); onStart(wk.map, wk.diff, wk.waveSet, { kind: 'weekly', id: 'weekly', title: brutal ? 'Weekly Gauntlet · Brutal' : 'Weekly Gauntlet', mods: wk.mods, weekKey: wkKey }); };
  const startMode = (id: string) => { const m = MODES.find((x) => x.id === id)!; audio.init(); audio.play('click'); onStart(modeMap, m.diff, 400000 + modeMap, { kind: 'mode', id: 'mode:' + m.id, modeId: m.id, title: m.name, mods: { ...m.mods, seed: modeMap + 1 } }); };
  const runMods: Mods = { run: true, rounds: 40, lives: 100, startCash: 850, seed: 1 };
  const startRun = () => {
    audio.init(); audio.play('click');
    const map = Math.floor(Math.random() * 50), seed = Math.floor(Math.random() * 1e6);
    const sm: Mods = style === 'hardcore' ? { ...runMods, seed, lives: 50, events: 2 } : style === 'sprint' ? { ...runMods, seed, rounds: 20, startCash: 1100 } : { ...runMods, seed };
    onStart(map, style === 'hardcore' ? 'hard' : 'medium', 300000 + seed, { kind: 'run', id: 'run', title: (style === 'standard' ? 'Perk Run' : style === 'hardcore' ? 'Perk Run · Hardcore' : 'Perk Run · Sprint') + (curses.length ? ' ☠' : ''), mods: applyCurses(sm, curses), variant: style === 'standard' ? undefined : 'run:' + style });
  };

  return (
    <div className="chal-screen amb-host">
      <AmbientBg kind="chal" />
      {chalStats && <ChallengeStatsModal onClose={() => setChalStats(false)} />}
      <header className="maps-head">
        <button className="icon-btn" onClick={onBack} aria-label="Back"><Back /></button>
        <Ai k="tChal" size={44} />
        <div><h1>Challenges</h1><div className="arc-subrow"><p>{progress.totalStars()} / {total} ★ earned</p><button className="btn btn-ghost arc-stats-btn" onClick={() => { audio.play('click'); setChalStats(true); }}><Ai k="chart" size={18} />Stats</button></div></div>
        <RegenMaps data={data} update={update} />
      </header>
      <nav className="chal-tabs">
        {([['ladder', 'Ladder'], ['weekly', 'Weekly Gauntlet'], ['run', 'Perk Run'], ['modes', 'Modes'], ['quests', 'Quests'], ['share', 'Share']] as const).map(([id, n]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => { audio.play('click'); setTab(id); }}>{n}</button>
        ))}
      </nav>

      {tab === 'share' && <CodesPanel onStart={onStart} />}

      {tab === 'ladder' && (
        <div className="chal-body">
          <JumpChips on={sect} onPick={jump} items={SECTIONS.map((x) => ({ id: x.id, label: x.name, meta: `${x.ids.reduce((a, id) => a + (P.chal.stars[id] ?? 0), 0)}/${x.ids.length * 3} ★` }))} />
          <div className="chal-sect-title" key={sect}><h2>{SECTIONS[sect].name}</h2><p>{SECTIONS[sect].blurb}</p></div>
          <div className="chal-grid" ref={listRef} key="ladder" onScroll={onListScroll}>
            {SECTIONS.flatMap((sc, si) => {
              const cards = sc.ids.map((id) => LADDER.find((l) => l.id === id)!);
              const out = cards.map((c, i) => {
                const st = P.chal.stars[c.id] ?? 0;
                const chips = modChips(c.mods);
                return (
                  <button key={c.id} data-s={si} className="chal-card" style={{ ['--i' as any]: i % 3 }} onClick={() => { audio.play('click'); setPick(c); }}>
                    <span className="chal-n">#{LADDER.indexOf(c) + 1}{(P.chal.twists?.[c.id] ?? []).length > 0 && <em className="dia"> ◆{(P.chal.twists[c.id]).length > 1 ? (P.chal.twists[c.id]).length : ''}</em>}</span>
                    <b>{c.name}</b>
                    <small>{c.desc}</small>
                    <ul className="chal-mini">{[{ t: 'Win the challenge' }, ...c.goals.map((g) => ({ t: goalText(g) }))].map((x, k) => <li key={k} className={st > k ? 'ok' : ''}>{x.t}</li>)}</ul>
                    <CardStats scope={{ kind: 'chal', id: c.id }} onOpen={setStatScope} />
                    <span className="chal-chips">{chips.slice(0, 2).map((x) => <i key={x}>{x}</i>)}{chips.length > 2 && <i>+{chips.length - 2}</i>}</span>
                    <span className="chal-stars">{[0, 1, 2].map((k) => <span key={k} className={k < st ? 'on' : ''}>★</span>)}<em><DiffIcon id={c.diff} size={18} />{diffName(c.diff)}</em></span>
                  </button>
                );
              });
              for (let k = 0; k < (3 - (cards.length % 3)) % 3; k++) out.push(<span key={sc.id + 'p' + k} className="chal-pad" aria-hidden />);
              return out;
            })}
          </div>
          {showTop && <button className="to-top" aria-label="Back to top" onClick={() => { lockUntil.current = performance.now() + 700; setSect(0); listRef.current?.scrollTo({ top: 0, behavior: 'smooth' }); setShowTop(false); }}>↑ Top</button>}
        </div>
      )}

      {tab === 'weekly' && (
        <div className="chal-body chal-panel">
          <div>
            <h2>Week {wk.key.split('-W')[1]} · {getMap(wk.map).name}</h2>
            <p className="muted">Same map, same rounds and same rules for everyone this week. One score: rounds survived, lives left and a bonus for winning. Resets on Monday.</p>
            <div className="chal-seg">{([[false, 'Standard'], [true, 'Brutal']] as const).map(([v, n]) => <button key={n} className={brutal === v ? 'on' : ''} onClick={() => { audio.play('click'); setBrutal(v); }}>{n}</button>)}</div>
            {brutal && <p className="muted">Brutal: five rule twists instead of three, on Expert difficulty. Scored separately.</p>}
            <div className="chal-chips big">{modChips(wk.mods).map((x) => <i key={x}>{x}</i>)}<i><DiffIcon id={wk.diff} size={18} />{diffName(wk.diff)}</i></div>
          </div>
          <div className="chal-side">
            <div className="chal-best"><small>Your best this week</small><b>{(P.chal.weekly[wkKey] ?? 0).toLocaleString()}</b></div>
            <button className="btn btn-play" onClick={startWeekly}><Ai k="play" />Play</button>
            <button className="btn btn-ghost" disabled={!(P.chal.weekly[wkKey] > 0)} onClick={() => { const t = `Skyburst ${wk.key} ${brutal ? 'Brutal ' : ''}Gauntlet on ${getMap(wk.map).name}: ${(P.chal.weekly[wkKey] ?? 0).toLocaleString()}. Can you beat it?`; try { navigator.clipboard?.writeText(t); } catch { /* ignore */ } setShared(true); setTimeout(() => setShared(false), 1800); }}><Ai k={shared ? 'check' : 'share'} />{shared ? 'Copied!' : 'Share My Score'}</button>
          </div>
          <div className="wk-hist">
            <small>Your past weeks (this device)</small>
            <ul>{Object.entries(P.chal.weekly).filter(([k]) => !k.includes(':brutal') === !brutal).sort((x, y) => y[0].localeCompare(x[0])).slice(0, 6).map(([k, v]) => <li key={k}><span>{k.split('-W')[1] ? 'Week ' + k.split('-W')[1].split(':')[0] : k}</span><b>{v.toLocaleString()}</b></li>)}</ul>
          </div>
        </div>
      )}

      {tab === 'run' && (
        <div className="chal-body chal-panel">
          <div>
            <h2 className="ttl"><Ai k="star" size={40} />Perk Run</h2>
            <div className="chal-seg">{([['standard', 'Standard'], ['hardcore', 'Hardcore'], ['sprint', 'Sprint']] as const).map(([v, n]) => <button key={v} className={style === v ? 'on' : ''} onClick={() => { audio.play('click'); setStyle(v); }}>{n}</button>)}</div>
            <p className="muted">{style === 'standard' ? 'A random map, 40 rounds and one life bar of 100. Every 10 rounds you pick one of three perks, and every perk has a catch. How far can your build go?' : style === 'hardcore' ? 'The same run on Hard difficulty with only 50 lives and chaos world events. Perks matter far more here.' : 'A short run: 20 rounds, a bigger starting purse and one perk pick at the halfway mark. Quick and punchy.'}</p>
            <div className="twists">
              <small>Optional curses · each pays a score and Command XP bonus (now +{Math.round(curseBonus(curses) * 100)}%)</small>
              {CURSES.map((c) => <button key={c.id} className={curses.includes(c.id) ? 'on' : ''} onClick={() => { audio.play('click'); setCurses((v) => v.includes(c.id) ? v.filter((x) => x !== c.id) : [...v, c.id]); }}><b>{c.name} +{Math.round(c.bonus * 100)}%</b><span>{c.desc}</span></button>)}
            </div>
            <div className="chal-chips big">{style === 'standard' && <><i>40 rounds</i><i>100 lives</i><i>Random map</i><i>3 perk picks</i></>}{style === 'hardcore' && <><i>40 rounds</i><i>50 lives</i><i>Hard</i><i>Chaos events</i></>}{style === 'sprint' && <><i>20 rounds</i><i>100 lives</i><i>$1,100 start</i><i>1 perk pick</i></>}</div>
          </div>
          <div className="chal-side">
            <div className="chal-best"><small>Best score</small><b>{(style === 'standard' ? P.chal.run : P.chal.variants['run:' + style] ?? 0).toLocaleString()}</b></div>
            <button className="btn btn-play" onClick={startRun}><Ai k="play" />Start Run</button>
          </div>
        </div>
      )}

      {tab === 'quests' && (
        <div className="chal-body">
          <div className="chal-sect-title"><h2>Quests</h2><p>Ten short primers, one per map style. A fixed roster, 20 rounds on Easy and that style's own balloons. {(() => { const rp = rankProgress(P.stats.cxp ?? 0); return `Command Rank ${rp.rank}${rp.toNext ? ` · ${rp.toNext.toLocaleString()} XP to the next rank` : ' (max)'}. Every two ranks add a starting tower on campaign maps.`; })()}</p></div>
          <div className="chal-grid">
            {QUESTS.map((q, i) => (
              <button key={q.id} className="chal-card" style={{ ['--i' as any]: i % 3 }} onClick={() => { audio.init(); audio.play('click'); onStart(q.map, q.diff, 500000 + q.map, { kind: 'mode', id: 'quest:' + q.id, modeId: 'quest-' + q.id, title: q.name, mods: q.mods }); }}>
                <b>{q.name}</b><small>{q.blurb}</small>
                <span className="chal-stars"><em>{progress.get().chal.modes?.['quest-' + q.id + ':' + q.map] ? 'Done' : 'Not done'}</em><em><DiffIcon id={q.diff} size={18} />{diffName(q.diff)}</em></span>
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === 'modes' && (
        <div className="chal-body">
          <div className="chal-sect-title"><h2>Modes</h2><p>Rule overlays you can play on any map you have unlocked. Medal modes award one medal per map won.</p></div>
          <label className="muted" style={{ display: 'block', margin: '4px 0 10px' }}>Map: <select value={modeMap} onChange={(e) => setModeMap(+e.target.value)}>{Array.from({ length: 50 }, (_, i) => i).filter((i) => isUnlocked(data, i)).map((i) => <option key={i} value={i}>{i + 1}. {getMap(i).name}</option>)}</select></label>
          <div className="chal-grid">
            {MODES.map((m, i) => (
              <button key={m.id} className="chal-card" style={{ ['--i' as any]: i % 3 }} onClick={() => startMode(m.id)}>
                <b>{m.name}</b>
                <small>{m.blurb}</small>
                <span className="chal-chips">{modChips(m.mods).map((x) => <i key={x}>{x}</i>)}</span>
                <span className="chal-stars"><em>{m.medal ? <>Medals {progress.modeWins(m.id)}/50{progress.get().chal.modes?.[m.id + ':' + modeMap] ? ' · won here' : ''}</> : 'No medal'}</em><em><DiffIcon id={m.diff} size={18} />{diffName(m.diff)}</em></span>
              </button>
            ))}
          </div>
        </div>
      )}

      {pick && (
        <div className="modal-back" onClick={() => setPick(null)}>
          <div className="modal chal-modal" onClick={(e) => e.stopPropagation()}>
            <button className="icon-btn modal-x" onClick={() => setPick(null)} aria-label="Back to challenges"><Back size={18} /></button>
            <h2>{pick.name}</h2>
            <p className="muted">{pick.desc}</p>
            <button className="btn btn-ghost chal-stats-btn" onClick={() => { audio.play('click'); setStatScope({ kind: 'chal', id: pick.id }); }}><Ai k="chart" size={18} />Challenge Stats</button>
            <div className="chal-chips big">{modChips(applyTwists(pick.mods, tw)).map((x) => <i key={x}>{x}</i>)}<i><DiffIcon id={pick.diff} size={18} />{diffName(pick.diff)}</i></div>
            <div className="twists">
              <small>Optional twists · win with one for a ◆</small>
              {twistsFor(pick).map((t) => <button key={t.id} className={tw.includes(t.id) ? 'on' : ''} onClick={() => { audio.play('click'); setTw((v) => v.includes(t.id) ? v.filter((x) => x !== t.id) : [...v, t.id]); }}><b>{t.name}</b><span>{t.desc}</span></button>)}
            </div>
            <ul className="chal-goals">
              <li className={(P.chal.stars[pick.id] ?? 0) >= 1 ? 'ok' : ''}>★ Win the challenge</li>
              {pick.goals.map((g, i) => <li key={i} className={(P.chal.stars[pick.id] ?? 0) >= i + 2 ? 'ok' : ''}>★ {goalText(g)}</li>)}
            </ul>
            <button className="btn btn-play" onClick={() => startLadder(pick)}><Ai k="play" />Start</button>
          </div>
        </div>
      )}
      {statScope && <div className="dm-stats-layer"><InstStatsModal scope={statScope} onClose={() => setStatScope(null)} /></div>}
    </div>
  );
}
