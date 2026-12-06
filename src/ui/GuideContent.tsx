import React, { useEffect, useState } from 'react';
import { revealEl } from './infoPaging';
import { BALLOON_LIST } from '../game/balloons';
import { CATEGORIES, TOWER_LIST } from '../game/towers';
import { FEATURE_INFO } from '../game/maps';
import { SET_PIECES } from '../game/mapscore';
import { balloonIntel, towerIntel } from '../game/intel';
import { Counters, Traits } from './IntelPanel';
import { BalloonLane, TowerFx } from './CardAnim';
import { BALLOON_GROUPS, BASICS, CAT_GUIDE, FEATURE_ADVICE, MAP_BASICS, MAP_GROUPS, POWER_GUIDE, STRATEGY, GSec, balloonAdvice } from './guideData';
import type { FeatureId } from '../game/types';
import { Quiz } from './Quiz';
import { TowerStats, MapNotes, GuideSearch } from './GuideTools';
import { progress } from './progress';
import { GUIDE_QUIZ } from './quizData';
import { FirstGame, PlaystyleFinder, ProblemSolver, TowerBuilder } from './NewUserTools';
import { FAQ, GLOSSARY, MISTAKES, NUMBERS, OPENINGS } from './guideExtra';

function Sec({ s }: { s: GSec }) {
  return (
    <div className="guide-sec" id={'g-' + s.id}>
      <h4>{s.title}</h4>
      <p>{s.lead}</p>
      {s.points && <ul>{s.points.map((p) => <li key={p}>{p}</li>)}</ul>}
      {s.tip && <p className="guide-tip"><b>Tip</b> {s.tip}</p>}
    </div>
  );
}

/** Ids a caller may ask the guide to open at: 'basics', 'maps', 'features', 'bal-<group>', 'tow-<cat>', 'strategy', or any section id. */
export function guideTargetFor(kind: 'camo' | 'armoured' | 'specials' | 'blimps' | 'basic' | 'fast' | 'chain' | 'seekers'): string {
  return kind === 'fast' ? 'rushes' : kind === 'basic' ? 'bal-Basic' : kind === 'specials' ? 'bal-Cunning' : kind === 'armoured' ? 'bal-Specials' : kind === 'blimps' ? 'bal-Blimps' : kind === 'chain' ? 'bal-Chain balloons' : kind === 'seekers' ? 'bal-Seekers' : 'bal-Specials';
}

function Glossary() {
  const [q, setQ] = useState('');
  const k = q.trim().toLowerCase();
  useEffect(() => { if (k.length >= 3) progress.max('glossSearch', 1); }, [k]);
  const list = k ? GLOSSARY.filter((t) => (t.term + ' ' + t.def).toLowerCase().includes(k)) : GLOSSARY;
  return (
    <section id="g-glossary">
      <h3 style={{ color: '#c08aff' }}>Glossary <small>{GLOSSARY.length} terms, A to Z</small></h3>
      <input className="gl-search" type="search" placeholder="Search terms…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the glossary" />
      {list.length === 0 && <p className="muted">No term matches "{q}".</p>}
      {list.map((t) => <div className="guide-sec" key={t.term}><h4>{t.term}</h4><p>{t.def}</p></div>)}
    </section>
  );
}

/** The full How to Play guide. Each <h3> becomes a jump chip (see AutoJump). `focus` scrolls to a section once on mount. */
export function GuideContent({ focus }: { focus?: string }) {
  useEffect(() => {
    if (!focus) return;
    const t = window.setTimeout(() => {
      const el = document.getElementById('g-' + focus);
      revealEl(el);
      el?.scrollIntoView({ block: 'start', behavior: 'auto' });
    }, 120);
    return () => clearTimeout(t);
  }, [focus]);
  return (
    <>
      <p className="alm-rule">Everything you need to play well: the rules, how to read a map, every balloon type and every tower, with the best ways to use them.</p>
      <GuideSearch />
      <section id="g-basics">
        <h3 style={{ color: '#ffd23a' }}>The basics <small>Goal, rounds, cash, towers</small></h3>
        {BASICS.map((s) => <Sec key={s.id} s={s} />)}
      </section>
      <section id="g-first">
        <h3 style={{ color: '#7bffb0' }}>Your first game <small>Ten steps, tick them off as you go</small></h3>
        <FirstGame />
      </section>
      <section id="g-finder">
        <h3 style={{ color: '#ffb23a' }}>Find your starting setup <small>Four questions</small></h3>
        <PlaystyleFinder />
      </section>
      <section id="g-power">
        <h3 style={{ color: '#ffe066' }}>Power-ups and progress <small>Heroes, Legends, abilities, Workshop</small></h3>
        {POWER_GUIDE.map((s) => <Sec key={s.id} s={s} />)}
      </section>
      <section id="g-maps">
        <h3 style={{ color: '#7bffb0' }}>Reading a map <small>Where to build and why</small></h3>
        {MAP_BASICS.map((s) => <Sec key={s.id} s={s} />)}
        <MapNotes />
        <div className="guide-sec" id="g-setpieces">
          <h4>Map set pieces</h4>
          <p>Every map is tagged with the shape that defines it. Recognise the shape and you know where the power spots are before you place a tower.</p>
          <div className="guide-pieces">
            {Object.values(SET_PIECES).map((p) => <div key={p.name}><b>{p.name}</b><span>{p.tip}</span></div>)}
          </div>
        </div>
      </section>
      <section id="g-features">
        <h3 style={{ color: '#7ad8ff' }}>Map features <small>What each one does and how to play it</small></h3>
        {MAP_GROUPS.map((g) => (
          <div key={g.name} className="guide-sec">
            <h4 style={{ color: g.color }}>{g.name} <small>{g.blurb}</small></h4>
            <div className="guide-feats">
              {g.ids.map((f: FeatureId) => (
                <div key={f} id={'g-feat-' + f}>
                  <b>{FEATURE_INFO[f].name}</b>
                  <span>{FEATURE_INFO[f].tip}</span>
                  <span className="guide-how"><em>How to play it</em> {FEATURE_ADVICE[f]}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>
      {BALLOON_GROUPS.map((g) => {
        const list = g.ids.map((id) => BALLOON_LIST.find((b) => b.id === id)).filter((b): b is typeof BALLOON_LIST[number] => !!b);
        const rest = g.name === 'Mini-bosses' ? BALLOON_LIST.filter((b) => !BALLOON_GROUPS.some((q) => q.ids.includes(b.id))) : [];
        return (
          <section key={g.name} id={'g-bal-' + g.name}>
            <h3 style={{ color: g.color }}><span className="gpfx">Balloons: </span>{g.name} <small>{g.blurb}</small></h3>
            <div className="alm-balloons">
              {[...list, ...rest].map((b) => {
                const it = balloonIntel(b);
                return (
                  <div key={b.id} className="alm-balloon alm-tall" id={'g-b-' + b.id}>
                    <BalloonLane id={b.id} />
                    <div>
                      <b>{b.name}</b>
                      <small>{b.desc}</small>
                      <span className="tags"><i>HP {b.hp}</i><i>Speed {b.speed}×</i>{b.camo && <i className="t-camo">Camo</i>}{b.immune.map((im) => <i key={im} className="t-imm">No {im}</i>)}</span>
                      <div className="guide-how"><em>How to beat it</em><ul>{balloonAdvice(b).map((a) => <li key={a}>{a}</li>)}</ul></div>
                      <div className="alm-sw"><Traits s={it.strengths} w={it.weaknesses} /><Counters id={b.id} onPick={(tid) => { const el = document.getElementById('g-t-' + tid); if (!el) return; revealEl(el); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); window.setTimeout(() => el.classList.remove('flash'), 1600); }} /></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      {CATEGORIES.map((c) => {
        const g = CAT_GUIDE[c.id];
        return (
          <section key={c.id} id={'g-tow-' + c.id}>
            <h3 style={{ color: c.color }}><span className="gpfx">Towers: </span>{c.name} <small>{c.blurb}</small></h3>
            <div className="guide-sec">
              <h4>{g.title}</h4>
              <p>{g.role}</p>
              <ul>
                <li><b>Where to put them.</b> {g.place}</li>
                <li><b>What to pair with.</b> {g.pair}</li>
                <li><b>Watch out for.</b> {g.avoid}</li>
                {g.tips.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </div>
            <div className="alm-balloons">
              {TOWER_LIST.filter((t) => t.cat === c.id).sort((a, b) => a.cost - b.cost).map((t) => {
                const it = towerIntel(t);
                return (
                  <div key={t.id} className="alm-balloon alm-tall guide-tower" id={'g-t-' + t.id}>
                    <TowerFx def={t} />
                    <div>
                      <b>{t.name} <span className="muted">${t.cost}</span></b>
                      <small>{t.desc}</small>
                      <div className="guide-how"><em>Upgrade paths</em><ul>{t.paths.map((p) => <li key={p.name}><b>{p.name}:</b> {p.ups.map((u) => u.name).join(' → ')}</li>)}</ul></div>
                      <TowerStats def={t} />
                      <div className="alm-sw"><Traits s={it.strengths} w={it.weaknesses} /></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      <section id="g-solver">
        <h3 style={{ color: '#ff7ab0' }}>Problem solver <small>Pick what is going wrong</small></h3>
        <ProblemSolver />
      </section>
      <section id="g-builder">
        <h3 style={{ color: '#7ad8ff' }}>Tower builder <small>Try upgrade paths and see the price</small></h3>
        <TowerBuilder />
      </section>
      <section id="g-strategy">
        <h3 style={{ color: '#ff9a3a' }}>Build order and scaling <small>Openings, scaling, bosses</small></h3>
        {STRATEGY.map((s) => <Sec key={s.id} s={s} />)}
      </section>
      <section id="g-openings">
        <h3 style={{ color: '#ffd23a' }}>Openings by difficulty <small>What to do in the first rounds</small></h3>
        {OPENINGS.map((s) => <Sec key={s.id} s={s} />)}
      </section>
      <section id="g-numbers">
        <h3 style={{ color: '#7bffb0' }}>The numbers <small>Difficulty, economy, game length</small></h3>
        {NUMBERS.map((s) => <Sec key={s.id} s={s} />)}
      </section>
      <section id="g-mistakes">
        <h3 style={{ color: '#ff7ab0' }}>Common mistakes <small>And how to fix them</small></h3>
        {MISTAKES.map((s) => <Sec key={s.id} s={s} />)}
      </section>
      <section id="g-faq">
        <h3 style={{ color: '#7ad8ff' }}>FAQ <small>{FAQ.length} quick answers</small></h3>
        {FAQ.map((f) => <div className="guide-sec" key={f.q}><h4>{f.q}</h4><p>{f.a}</p></div>)}
      </section>
      <Glossary />
      <section id="g-quiz">
        <h3 style={{ color: '#ffe066' }}>Test Yourself <small>A 10-question quiz</small></h3>
        <Quiz id="guide" bank={GUIDE_QUIZ} title="How to Play quiz" />
      </section>
    </>
  );
}
