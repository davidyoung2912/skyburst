import React, { useEffect, useRef, useState } from 'react';
import { AmbientBg } from './AmbientBg';
import { AutoJump } from './JumpChips';
import { Back } from './icons';
import { GuideContent } from './GuideContent';
import { TdContent } from './TdContent';
import { HistoryContent } from './HistoryContent';
import { Ai } from './AnimIcons';
import { usePager } from './infoPaging';
import { JumpChips } from './JumpChips';

/** Back-to-top button plus remembered scroll position for a reading screen. */
function useReading(key: string, restore: boolean) {
  const body = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(false);
  useEffect(() => {
    const el = body.current; if (!el) return;
    if (restore) { try { const v = Number(localStorage.getItem('sky.read.' + key)); if (v > 200) window.setTimeout(() => { el.scrollTop = v; }, 150); } catch { /* storage unavailable */ } }
    let t = 0;
    const on = () => { setTop(el.scrollTop > 700); window.clearTimeout(t); t = window.setTimeout(() => { try { localStorage.setItem('sky.read.' + key, String(Math.round(el.scrollTop))); } catch { /* ignore */ } }, 400); };
    el.addEventListener('scroll', on, { passive: true });
    return () => { el.removeEventListener('scroll', on); window.clearTimeout(t); };
  }, [key, restore]);
  const btn = top ? <button className="to-top" aria-label="Back to top" onClick={() => body.current?.scrollTo({ top: 0, behavior: 'smooth' })}>↑ Top</button> : null;
  return { body, btn };
}

/** The How to Play sections, grouped into six top-level tabs. */
const GUIDE_GROUPS: Record<string, string> = { 'The basics': 'Basics', 'Power-ups and progress': 'Basics', 'Reading a map': 'Maps', 'Map features': 'Maps', 'Strategy': 'Strategy', 'Openings by difficulty': 'Strategy', 'The numbers': 'Strategy', 'Common mistakes': 'Strategy' };
const guideGroup = (l: string) => l.startsWith('Balloons:') ? 'Balloons' : l.startsWith('Towers:') ? 'Towers' : GUIDE_GROUPS[l] ?? 'Help';

/** The Tower Defense sections, grouped into seven top-level tabs. */
const GUIDE_ORDER = ['Basics', 'Maps', 'Balloons', 'Towers', 'Strategy', 'Help'];
const TD_ORDER = ['Overview', 'The genre', 'Try it', 'Other games', 'Compared', 'What we built', 'Maps'];
const tdGroup = (l: string) => /^Skyburst at a glance/.test(l) ? 'Overview'
  : /^(How tower defense works|Why it is fun)/.test(l) ? 'The genre'
  : /^(Power-spot heat-map|Numbers and a mini wave)/.test(l) ? 'Try it'
  : /^(The best games|Sub-genre|Read more)/.test(l) ? 'Other games'
  : /^(Skyburst versus|Our implementation|Design case)/.test(l) ? 'Compared'
  : /^What we built/.test(l) ? 'What we built'
  : 'Maps';

/** Standalone title-screen pages: How to Play and Tower Defense. */
export function InfoScreen({ kind, focus, onBack, onPractice, onGo }: { kind: 'guide' | 'td' | 'history'; focus?: string; onBack: () => void; onPractice?: () => void; onGo?: (d: string) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<'time' | 'top' | 'more' | 'people' | 'why' | 'quiz'>('time');
  const rd = useReading(kind + (kind === 'history' ? ':' + tab : ''), !focus && kind === 'history');
  const order = kind === 'guide' ? GUIDE_ORDER : TD_ORDER;
  const pager = usePager(root, kind === 'guide' ? guideGroup : kind === 'td' ? tdGroup : null, order, [kind]);
  return (
    <div className="almanac amb-host" ref={root}>
      <AmbientBg kind="almanac" />
      <header className="maps-head">
        <button className="icon-btn" onClick={onBack} aria-label="Back"><Back /></button>
        <Ai k={kind === 'guide' ? 'tHow' : kind === 'td' ? 'tTd' : 'tHist'} size={44} />
        <div><h1>{kind === 'guide' ? 'How to Play' : kind === 'td' ? 'Tower Defense' : 'History'}</h1><p>{kind === 'guide' ? 'Maps, balloons, towers and strategy' : kind === 'td' ? 'How Skyburst compares with the leaders, and what makes tower defense work' : 'From Missile Command to today\'s top ten'}</p></div>
        {kind === 'guide' && onPractice && <button className="btn btn-play head-act" onClick={onPractice}><Ai k="target" />Practice Round</button>}
      </header>
      {kind === 'history' && (
        <div className="alm-tabs">
          <button className={tab === 'time' ? 'on' : ''} onClick={() => setTab('time')}><span>Timeline</span><small>1978–2026</small></button>
          <button className={tab === 'top' ? 'on' : ''} onClick={() => setTab('top')}><span>Top 10</span><small>Today</small></button>
          <button className={tab === 'why' ? 'on' : ''} onClick={() => setTab('why')}><span>Patterns</span><small>Why They Win</small></button>
          <button className={tab === 'more' ? 'on' : ''} onClick={() => setTab('more')}><span>More Games</span><small>7 more</small></button>
          <button className={tab === 'people' ? 'on' : ''} onClick={() => setTab('people')}><span>People</span><small>Who Built It</small></button>
          <button className={tab === 'quiz' ? 'on' : ''} onClick={() => setTab('quiz')}><span>Quiz</span><small>Test Yourself</small></button>
        </div>
      )}
      {kind !== 'history' && <JumpChips cls="meta" items={order.map((g) => ({ id: g, label: g }))} on={order.indexOf(pager.page)} onPick={(k) => pager.setPage(order[k])} />}
      <AutoJump host={root} deps={[kind, tab, pager.page]} min={kind === 'history' ? 3 : 2} />
      <div className="alm-body" style={{ position: 'relative' }} ref={rd.body}>
        {kind === 'guide' ? <GuideContent focus={focus} /> : kind === 'td' ? <TdContent /> : <HistoryContent tab={tab} onGo={onGo} />}
      </div>
      {rd.btn}
    </div>
  );
}

/** The same guide as a full-screen layer over a running game. */
export function GuideOverlay({ focus, onClose }: { focus?: string; onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const pager = usePager(root, guideGroup, GUIDE_ORDER);
  return (
    <div className="almanac amb-host guide-overlay" ref={root}>
      <header className="maps-head">
        <button className="icon-btn" onClick={onClose} aria-label="Close guide"><Back /></button>
        <Ai k="tHow" size={44} />
        <div><h1>How to Play</h1><p>Your game is paused</p></div>
      </header>
      <JumpChips cls="meta" items={GUIDE_ORDER.map((g) => ({ id: g, label: g }))} on={GUIDE_ORDER.indexOf(pager.page)} onPick={(k) => pager.setPage(GUIDE_ORDER[k])} />
      <AutoJump host={root} deps={[focus, pager.page]} min={2} />
      <div className="alm-body" style={{ position: 'relative' }}><GuideContent focus={focus} /></div>
    </div>
  );
}
