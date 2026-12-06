import React, { useMemo, useState } from 'react';
import { briefingFor, BriefBalloon } from '../game/briefing';
import { balloonIcon, towerIcon } from '../game/sprites';
import { TOWERS, CATEGORIES } from '../game/towers';
import { BALLOONS } from '../game/balloons';
import { startersFor } from './meta';
import { THEMES } from '../game/maps';
import { audio } from '../game/audio';
import type { Difficulty } from '../game/types';
import type { MapLength } from '../game/maps';

const ROLE: Record<BriefBalloon['role'], string> = { ladder: 'Basics', signature: 'Style', borrowed: 'Guest', blimp: 'Blimp', boss: 'Boss' };
const RATE = { strong: ['★', '#7bea4a', 'Strong here'], ok: ['○', '#ffd23a', 'Useful'], weak: ['✕', '#ff6a5a', 'Blunted here'] } as const;

/** Shown before a campaign map: what is coming, which of your towers are good against it, when drafts happen. */
export function Briefing({ map, diff, len, waveSet, pace, roundsMul = 1, onStart, onBack }: { map: number; diff: Difficulty['id']; len?: MapLength; waveSet: number; pace: number; roundsMul?: number; onStart: () => void; onBack: () => void }) {
  const b = useMemo(() => briefingFor(map, diff, len ?? 'normal', waveSet, pace, roundsMul), [map, diff, len, waveSet, pace, roundsMul]);
  const [sel, setSel] = useState<string | null>(null);
  const starters = new Set(startersFor(map));
  const th = THEMES[Math.min(9, b.style.id)];
  const spoil = b.balloons.filter((x) => x.role !== 'ladder');
  const selB = b.balloons.find((x) => x.id === sel);
  const card: React.CSSProperties = { background: 'rgba(20,24,44,0.88)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 14, padding: '14px 16px', marginBottom: 14 };
  return (
    <div style={{ position: 'fixed', inset: 0, overflowY: 'auto', background: `linear-gradient(160deg, ${th.ground[1]}, #0b0e1c 70%)`, color: '#fff', padding: '24px 16px 40px', zIndex: 50 }} role="dialog" aria-label="Map briefing">
      <div style={{ maxWidth: 880, margin: '0 auto' }}>
        <div style={{ ...card, borderColor: th.accent }}>
          <small style={{ opacity: 0.7 }}>Map briefing · {b.total} rounds · {b.lanes} {b.lanes > 1 ? 'entrances' : 'entrance'} · road {b.trackSecs[0] === b.trackSecs[1] ? b.trackSecs[0] + 's' : b.trackSecs[0] + '-' + b.trackSecs[1] + 's'} for a red balloon</small>
          <h1 style={{ margin: '4px 0', fontSize: 30 }}>{b.style.name}</h1>
          <p style={{ margin: 0, opacity: 0.9 }}>{b.style.tagline}</p>
        </div>

        <div style={card}>
          <h2 style={{ marginTop: 0 }}>What you will face</h2>
          <p className="muted" style={{ marginTop: 0 }}>Tap a balloon to see what beats it. The basics (Red to Pink) are left out.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {spoil.map((x) => (
              <button key={x.id} onClick={() => { audio.play('click', 0.5); setSel(sel === x.id ? null : x.id); }} aria-pressed={sel === x.id}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, width: 104, padding: '8px 4px', borderRadius: 12, cursor: 'pointer', color: '#fff', background: sel === x.id ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.18)' }}>
                <img src={balloonIcon(x.id, 56)} alt="" width={44} height={44} />
                <b style={{ fontSize: 13 }}>{x.name}</b>
                <small>Round {x.first}{x.test ? ` · test ${x.test}` : ''}</small>
                <small style={{ opacity: 0.7 }}>{ROLE[x.role]}</small>
              </button>
            ))}
          </div>
          {selB && (
            <div style={{ marginTop: 12, padding: 12, borderRadius: 10, background: 'rgba(0,0,0,0.3)' }}>
              <b>{selB.name}</b> <small>({BALLOONS[selB.id].desc})</small>
              {selB.flags.length > 0 && <div style={{ margin: '6px 0' }}>{selB.flags.map((f) => <span key={f} style={{ display: 'inline-block', margin: '0 6px 4px 0', padding: '2px 8px', borderRadius: 99, background: 'rgba(255,255,255,0.14)', fontSize: 12 }}>{f}</span>)}</div>}
              {selB.counters.length ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                  {selB.counters.filter((id) => TOWERS[id]).map((id) => (
                    <span key={id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px', borderRadius: 10, background: 'rgba(255,255,255,0.08)' }}>
                      <img src={towerIcon(TOWERS[id], 40)} alt="" width={30} height={30} />
                      <span><b style={{ fontSize: 13 }}>{TOWERS[id].name}</b><br /><small style={{ color: starters.has(id) ? '#7bea4a' : '#ffd23a' }}>{starters.has(id) ? 'You start with it' : 'Draft may offer it'}</small></span>
                    </span>
                  ))}
                </div>
              ) : <p className="muted" style={{ margin: '6px 0 0' }}>Any solid damage works. Watch the Almanac for specifics.</p>}
            </div>
          )}
        </div>

        <div style={card}>
          <h2 style={{ marginTop: 0 }}>Your toolkit</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {b.starters.map(({ id, rating }) => {
              const t = TOWERS[id], r = RATE[rating], cat = CATEGORIES.find((c) => c.id === t.cat);
              return (
                <span key={id} title={r[2]} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px 4px 6px', borderRadius: 10, background: 'rgba(255,255,255,0.07)', borderLeft: `4px solid ${cat?.color}` }}>
                  <img src={towerIcon(t, 40)} alt="" width={30} height={30} />
                  <span><b style={{ fontSize: 13 }}>{t.name}</b><br /><small style={{ color: r[1] }}>{r[0]} {r[2]}</small></span>
                </span>
              );
            })}
          </div>
          <p style={{ marginBottom: 0, marginTop: 10 }}>Reinforcement drafts (pick 2 of 3 new towers) open before rounds <b>{b.drafts.join(', ')}</b>.</p>
        </div>

        {b.features.length > 0 && (
          <div style={card}>
            <h2 style={{ marginTop: 0 }}>About this map</h2>
            <ul style={{ margin: 0, paddingLeft: 18 }}>{b.features.map((f) => <li key={f.name}><b>{f.name}:</b> {f.tip}</li>)}</ul>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={onBack}>Back</button>
          <button className="btn btn-play" onClick={() => { audio.play('click'); onStart(); }}>Start map</button>
        </div>
      </div>
    </div>
  );
}
