import React, { useRef, useState } from 'react';
import { audio } from '../game/audio';
import { DIFFICULTIES, getMap, THEMES } from '../game/maps';
import { CHAPTERS, VILLAIN } from '../game/story';
import { HERO_LORE, VILLAIN_LORE } from '../game/storyLore';
import { HERO_BY_ID } from '../game/heroes';
import { towerIcon } from '../game/sprites';
import { Difficulty } from '../game/types';
import type { Save } from './store';
import { isUnlocked } from './store';
import { AmbientBg } from './AmbientBg';
import { Ai, DiffIcon } from './AnimIcons';
import { Back, Star } from './icons';
import { useDragScroll } from './dragScroll';

interface Props { data: Save; update: (f: (s: Save) => Save) => void; onBack: () => void; onStart: (map: number, diff: Difficulty['id']) => void; onLoad?: (s: RoundSave) => void; focus?: number }

const cleared = (d: Save, m: number) => (d.medals[m]?.length ?? 0) > 0;
const heroIcon = (id: string, px: number) => { const h = HERO_BY_ID[id]; return h ? towerIcon(h.def, px) : ''; };

import { roundSaves, RoundSave } from '../game/roundsave';

/** Story mode: ten chapters over the fifty maps. Progress comes from the normal map medals. */
export function StoryScreen({ data, update, onBack, onStart, onLoad, focus }: Props) {
  const nextMap = (() => { for (let i = 0; i < 50; i++) if (!cleared(data, i)) return i; return 50; })();
  const [open, setOpen] = useState<number | null>(focus ?? null);
  const [pick, setPick] = useState<number | null>(null);
  const [dossier, setDossier] = useState(false);
  const [diffTap, setDiffTap] = useState<Difficulty['id'] | null>(null);
  const body = useDragScroll<HTMLDivElement>(true);
  const total = Array.from({ length: 50 }, (_, i) => cleared(data, i)).filter(Boolean).length;

  const finished = cleared(data, 49);
  const chapterList = (
    <div className="story-list">
      <button className="story-card villain" style={{ gridColumn: '1 / -1' }} onClick={() => { audio.play('click'); setDossier(true); }}>
        <span className="story-hero big villain-ic" aria-hidden="true">🎈</span>
        <span className="story-meta"><small>The villain</small><b>{VILLAIN_LORE.name}</b><span className="muted">{VILLAIN_LORE.title}. Tap to read his story.</span></span>
      </button>
      {CHAPTERS.map((c) => {
        const n = [0, 1, 2, 3, 4].filter((k) => cleared(data, c.id * 5 + k)).length;
        const lock = !isUnlocked(data, c.id * 5);
        const th = THEMES[c.id];
        return (
          <button key={c.id} className={'story-card' + (lock ? ' locked' : '') + (nextMap >= c.id * 5 && nextMap < c.id * 5 + 5 ? ' now' : '')} style={{ ['--tc' as any]: th.accent, ['--g1' as any]: th.ground[1], ['--g2' as any]: th.ground[2] }}
            onClick={() => { audio.play(lock ? 'clink' : 'click'); if (!lock) setOpen(c.id); }}>
            <img className="story-hero" src={heroIcon(c.hero, 72)} alt="" />
            <span className="story-meta"><small>Chapter {c.id + 1} · {th.name}</small><b>{c.title}</b>
              <span className="story-dots">{[0, 1, 2, 3, 4].map((k) => <i key={k} className={cleared(data, c.id * 5 + k) ? 'on' : ''} />)}</span>
            </span>
            {n === 5 ? <em className="story-done">★</em> : lock ? <em className="story-lock">🔒</em> : null}
          </button>
        );
      })}
    </div>
  );

  const ch = open !== null ? CHAPTERS[open] : null;
  const chapterView = ch && (
    <div className="story-chapter" style={{ ['--tc' as any]: THEMES[ch.id].accent, ['--g1' as any]: THEMES[ch.id].ground[1], ['--g2' as any]: THEMES[ch.id].ground[2] }}>
      <div className="story-intro">
        <img className="story-hero big" src={heroIcon(ch.hero, 96)} alt="" />
        <div><small>Featured hero: {ch.heroName}</small>{ch.intro.map((t, i) => <p key={i}>{t}</p>)}</div>
      </div>
      {HERO_LORE[ch.hero] && (() => { const L = HERO_LORE[ch.hero]; const done = [0, 1, 2, 3, 4].every((k) => cleared(data, ch.id * 5 + k)); return (
        <details className="story-lore"><summary>Meet {L.name}: {L.title}</summary>
          {L.paras.map((t, i) => <p key={i}>{t}</p>)}
          {L.secret && (done ? <p className="lore-secret"><b>The secret:</b> {L.secret}</p> : <p className="muted">Finish this chapter to learn {L.name}'s secret.</p>)}
        </details>); })()}
      <ul className="story-beats">
        {ch.beats.map((b, k) => {
          const m = ch.id * 5 + k;
          const done = cleared(data, m), ok = isUnlocked(data, m);
          return (
            <li key={m} className={(done ? 'done ' : '') + (ok ? '' : 'locked ') + (m === nextMap ? 'now' : '')}>
              <span className="sb-num">{done ? '★' : ok ? k + 1 : '🔒'}</span>
              <div className="sb-text"><b>{getMap(m).name}</b>
                {ok ? <p>{b.brief}</p> : <p className="muted">Clear the previous map to hear this briefing.</p>}
                {done && <p className="sb-clear">{b.clear}</p>}
              </div>
              {ok && <button className={'btn ' + (done ? 'btn-ghost' : 'btn-play')} onClick={() => { audio.play('click'); setPick(m); }}><Ai k={done ? 'retry' : 'play'} size={22} />{done ? 'Replay' : 'Begin'}</button>}
            </li>
          );
        })}
      </ul>
      {[0, 1, 2, 3, 4].every((k) => cleared(data, ch.id * 5 + k)) && <div className="story-outro"><b>Chapter complete</b>{ch.outro.map((t, i) => <p key={i}>{t}</p>)}</div>}
    </div>
  );

  return (
    <div className="story amb-host">
      <AmbientBg kind="story" color="#ffd23a" />
      <header className="maps-head">
        <button className="icon-btn" onClick={() => { audio.play('click'); if (open !== null) setOpen(null); else onBack(); }} aria-label="Back"><Back /></button>
        <div className="story-hd"><Ai k="book" size={40} /><div><h1>{ch ? ch.title : 'Story'}</h1><p>{ch ? `${THEMES[ch.id].name} · chapter ${ch.id + 1} of 10` : `${VILLAIN} is inflating the world. ${total} of 50 maps cleared.`}</p></div></div>
        {!ch && <label className="unlock story-unlock"><input type="checkbox" checked={!!data.unlockAll} onChange={(e) => update((sv) => ({ ...sv, unlockAll: e.target.checked }))} /> Unlock all</label>}
      </header>
      <div className="story-body" ref={body}>{ch ? chapterView : chapterList}</div>
      {dossier && (
        <div className="modal-back" onClick={() => setDossier(false)}>
          <div className="modal story-brief dossier" onClick={(e) => e.stopPropagation()}>
            <h2 className="ttl"><Ai k="ouch" size={36} />{VILLAIN_LORE.name}</h2>
            <p className="muted">{VILLAIN_LORE.title}</p>
            <div className="dossier-body">
              {VILLAIN_LORE.paras.map((t, i) => <p key={i}>{t}</p>)}
              {VILLAIN_LORE.secret && (finished ? <p className="lore-secret"><b>The secret:</b> {VILLAIN_LORE.secret}</p> : <p className="muted">Finish the story to learn his secret.</p>)}
            </div>
            <div className="draft-btns"><button className="btn btn-play" onClick={() => setDossier(false)}><Ai k="check" />Close</button></div>
          </div>
        </div>
      )}
      {pick !== null && (
        <div className="modal-back" onClick={() => setPick(null)}>
          <div className="modal story-brief" onClick={(e) => e.stopPropagation()}>
            <button className="icon-btn modal-x" onClick={() => setPick(null)} aria-label="Back to story"><Back size={18} /></button>
            <h2 className="sb-title">{getMap(pick).name}</h2>
            <span className="dm-meta">Chapter {Math.floor(pick / 5) + 1} · mission {(pick % 5) + 1} · {THEMES[getMap(pick).theme].name}</span>
            <p>{CHAPTERS[Math.floor(pick / 5)].beats[pick % 5].brief}</p>
            <p className="dm-hint">Choose difficulty <span>· {CHAPTERS[Math.floor(pick / 5)].heroName} is optional, but would appreciate it</span></p>
            <div className="diff-list">
              {DIFFICULTIES.map((d) => (
                <div key={d.id} className="diff-row" style={{ ['--dc' as any]: d.color }}>
                  <button className={'diff-btn' + (diffTap === d.id ? ' tap' : '')} onClick={() => { if (diffTap) return; setDiffTap(d.id); audio.play('click'); const m = pick; window.setTimeout(() => onStart(m, d.id), 650); }}>
                    <span className="diff-name"><DiffIcon id={d.id} size={30} />{d.name}{(data.medals[pick] ?? []).includes(d.id) && <Star size={16} color={d.color} />}</span>
                    <span className="diff-desc">{d.desc}</span>
                  </button>
                  {(() => { const sv = roundSaves.get(pick, d.id, true); return sv && onLoad ? <button className="shuffle-btn load-btn" onClick={() => { const s = roundSaves.take(pick, d.id, true); if (s) { audio.play('click'); onLoad(s); } }} aria-label={`Load saved ${d.name} game, round ${sv.round}`} title={`Continue from the start of round ${sv.round} (the save is used up)`}><Ai k="undo" size={18} /><small>Load R{sv.round}</small></button> : null; })()}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
