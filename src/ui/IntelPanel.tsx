import React, { useState } from 'react';
import { BalloonLane, TowerFx } from './CardAnim';
import type { TowerDef } from '../game/types';
import { balloonIcon, towerIcon } from '../game/sprites';
import { Intel, balloonById, balloonIntel, counterTowers, towerById, towerIntel } from '../game/intel';
import { CATEGORIES } from '../game/towers';
import { Close, Coin, Pin } from './icons';
import { Ai } from './AnimIcons';

export interface IntelData { balloons: string[]; towers: { id: string; n?: number }[]; label?: string }

/** Strengths and weaknesses lists, shared by the in-game panel and the Almanac. */
export function Traits({ s, w }: { s: string[]; w: string[] }) {
  return (
    <div className="intel-sw">
      <div className="sw-s"><h5>Strengths</h5><ul>{s.map((t) => <li key={t}>{t}</li>)}</ul></div>
      <div className="sw-w"><h5>Weaknesses</h5><ul>{w.map((t) => <li key={t}>{t}</li>)}</ul></div>
    </div>
  );
}

/** One look for every unit sheet (balloon, tower, field guide): art, name, sub-line, tags, description, strengths and weaknesses. */
/** "Counter units": just the names of the towers that deal best with a balloon type. */
export function Counters({ id, onPick, state }: { id: string; onPick?: (towerId: string) => void; state?: (towerId: string) => 'now' | 'poor' | 'blocked' }) {
  const b = balloonById(id); if (!b) return null;
  const c = counterTowers(b, 3); if (!c.length) return null;
  return <div className="ui-counter"><h5>Best counter units</h5>{onPick
    ? <div className="ui-counter-chips">{c.map((t) => { const st = state?.(t.id); return <button key={t.id} className={st ? 'cu-' + st : undefined} onClick={() => onPick(t.id)} title={st === 'now' ? t.name + ': ready to build now' : st === 'blocked' ? t.name + ': not allowed right now' : st === 'poor' ? t.name + ': not enough cash yet' : 'Open ' + t.name + ' in the build drawer'}>{st === 'now' && <i aria-hidden className="cu-dot" />}{t.name}<span aria-hidden>›</span></button>; })}</div>
    : <p>{c.map((t) => t.name).join(' · ')}</p>}</div>;
}

export function UnitInfo({ art, name, sub, subColor, tags, desc, intel, badge, onClose, size = 64, pin, top, counterId, onCounter, balloonId, towerDef, live, counterState }: {
  counterState?: (towerId: string) => 'now' | 'poor' | 'blocked';
  live?: { tiers: number[]; count: number; uid: number };
  onCounter?: (towerId: string) => void;
  balloonId?: string; towerDef?: TowerDef; art: string; name: string; sub?: React.ReactNode; subColor?: string; tags?: React.ReactNode; desc: string; intel: Intel; badge?: string; counterId?: string; onClose?: () => void; size?: number; pin?: { on: boolean; toggle: () => void }; top?: React.ReactNode;
}) {
  return (
    <div className={'unit-info' + (balloonId ? ' has-lane' : '')}>
      {balloonId && <div className="ui-lane"><BalloonLane id={balloonId} />{badge && <span>{badge}</span>}</div>}
      {top}
      <div className="ui-head">
        {!balloonId && (towerDef
          ? <div className="ui-art ui-art-fx" style={{ width: Math.round(size * 1.45), height: size }}><TowerFx def={towerDef} tiers={live?.tiers} count={live?.count} uid={live?.uid} />{badge && <span>{badge}</span>}</div>
          : <div className="ui-art" style={{ width: size, height: size }}><img src={art} alt="" />{badge && <span>{badge}</span>}</div>)}
        <div className="ui-title"><b>{name}</b>{sub && <span style={{ color: subColor }}>{sub}</span>}</div>
        {pin && <button className={'icon-btn pin-btn' + (pin.on ? ' on' : '')} onClick={pin.toggle} aria-pressed={pin.on} aria-label={pin.on ? 'Unpin drawer' : 'Pin drawer open'} title={pin.on ? 'Pinned: stays open until closed' : 'Pin open'}><Pin size={16} /></button>}
        {onClose && <button className="icon-btn" onClick={onClose} aria-label="Close"><Close size={16} /></button>}
        <p className="ui-desc ui-desc-in">{desc}</p>
      </div>
      {tags && <span className="tags">{tags}</span>}
      <Traits s={intel.strengths} w={intel.weaknesses} />
      {counterId && <Counters id={counterId} onPick={onCounter} state={counterState} />}
    </div>
  );
}

/** Pause-time "what am I looking at" sheet: everything on screen, ranked. */
export function IntelPanel({ data, onClose, start, top, onGuide, onCounter, counterState }: { data: IntelData; onClose: () => void; start?: 'balloons' | 'towers'; top?: React.ReactNode; onGuide?: (target: string) => void; onCounter?: (towerId: string) => void; counterState?: (towerId: string) => 'now' | 'poor' | 'blocked' }) {
  const [tab, setTab] = useState<'balloons' | 'towers'>(start ?? (data.balloons.length || !data.towers.length ? 'balloons' : 'towers'));
  const bl = [...new Set(data.balloons)].map(balloonById).filter((b): b is NonNullable<ReturnType<typeof balloonById>> => !!b).sort((a, b) => a.rbe - b.rbe || a.hp - b.hp);
  const tw = data.towers.map((t) => ({ def: towerById(t.id), n: t.n ?? 1 })).filter((t): t is { def: NonNullable<ReturnType<typeof towerById>>; n: number } => !!t.def).sort((a, b) => a.def.cost - b.def.cost);
  return (
    <div className="intel-ov" role="dialog" aria-label="Field guide" onClick={onClose}>
      <div className="intel" onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>Field Guide <small>{data.label ?? 'on screen now'}</small></h2>
          {top}
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Close size={18} /></button>
        </header>
        <div className="intel-tabs">
          <button className={tab === 'balloons' ? 'on' : ''} onClick={() => setTab('balloons')}>Balloons <i>{bl.length}</i></button>
          <button className={tab === 'towers' ? 'on' : ''} onClick={() => setTab('towers')}>Units <i>{tw.length}</i></button>
        </div>
        <div className="intel-body">
          {tab === 'balloons' ? (
            bl.length ? <>
              <p className="intel-note">Ranked weakest to strongest (by total balloon value).</p>
              {bl.map((b, i) => {
                const it = balloonIntel(b);
                return (
                  <article key={b.id} className="intel-card">
                    <UnitInfo art={balloonIcon(b.id, 96)} balloonId={b.id} name={b.name} badge={`#${i + 1}`} size={72} counterId={b.id} onCounter={onCounter} counterState={counterState} intel={it} desc={b.desc}
                      tags={<><i>HP {b.hp}</i><i>Speed {b.speed}×</i><i>Power {b.rbe.toLocaleString()}</i>{b.camo && <i className="t-camo">Camo</i>}{b.immune.map((im) => <i key={im} className="t-imm">No {im}</i>)}</>} />
                    {onGuide && <button className="btn btn-ghost intel-guide" onClick={() => onGuide('b-' + b.id)}><Ai k="book" />Guide Entry ›</button>}
                  </article>
                );
              })}
            </> : <p className="intel-empty">No balloons on screen right now. Open this again once a round is under way.</p>
          ) : (
            tw.length ? tw.map(({ def, n }) => {
              const it = towerIntel(def), cat = CATEGORIES.find((c) => c.id === def.cat)!;
              return (
                <article key={def.id} className="intel-card" style={{ ['--cc' as any]: cat.color }}>
                    <UnitInfo art={towerIcon(def, 96)} towerDef={def} name={def.name} badge={n > 1 ? `×${n}` : undefined} size={72} intel={it} desc={def.desc}
                      sub={cat.name} subColor={cat.color} tags={<i><Coin size={11} /> {def.cost}</i>} />
                    {onGuide && <button className="btn btn-ghost intel-guide" onClick={() => onGuide('t-' + def.id)}><Ai k="book" />Guide Entry ›</button>}
                </article>
              );
            }) : <p className="intel-empty">No units placed yet. Build one and it will show up here.</p>
          )}
        </div>
      </div>
    </div>
  );
}
