import React, { useEffect, useState } from 'react';
import { progress } from './progress';
import { GROUPS, TIERS, Tier, TROPHIES, Trophy } from './trophies';

type Filter = 'all' | 'earned' | 'locked';

/** Encyclopedia tab: every trophy, grouped by game mode and sub-grouped by how hard it is. */
export function TrophyTab() {
  const [, force] = useState(0);
  useEffect(() => progress.on(() => force((n) => n + 1)), []);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState<Filter>('all');
  const P = progress.get();
  const got = (t: Trophy) => P.ach[t.id];
  const total = TROPHIES.length, have = TROPHIES.filter(got).length;
  const byTier = (t: Tier) => [TROPHIES.filter((x) => x.tier === t && got(x)).length, TROPHIES.filter((x) => x.tier === t).length];
  const allOpen = GROUPS.every((g) => open[g.id]);

  return (
    <div className="alm-body">
      <div className="trophy-hero">
        <div className="th-count"><b>{have}</b><span>/ {total} trophies</span></div>
        <div className="th-bar"><i style={{ width: `${(have / total) * 100}%` }} /></div>
        <div className="th-tiers">
          {TIERS.map((t) => { const [a, b] = byTier(t.id); return <span key={t.id} style={{ ['--tc' as any]: t.color }}><em /> {t.name} <b>{a}/{b}</b></span>; })}
        </div>
        <div className="th-tools">
          {(['all', 'earned', 'locked'] as Filter[]).map((f) => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f === 'all' ? 'All' : f === 'earned' ? 'Earned' : 'Still Locked'}</button>)}
          <button onClick={() => setOpen(Object.fromEntries(GROUPS.map((g) => [g.id, !allOpen])))}>{allOpen ? 'Collapse All' : 'Expand All'}</button>
        </div>
      </div>
      {GROUPS.map((g) => {
        const all = TROPHIES.filter((t) => t.group === g.id);
        if (!all.length) return null;
        const earned = all.filter(got).length;
        const isOpen = !!open[g.id];
        return (
          <section key={g.id} className={`trophy-group ${earned === all.length ? 'done' : ''}`}>
            <button className="tg-head" onClick={() => setOpen((o) => ({ ...o, [g.id]: !o[g.id] }))} aria-expanded={isOpen}>
              <span className="tg-icon">{g.icon}</span>
              <span className="tg-text"><b>{g.name}</b><small>{g.blurb}</small></span>
              <span className="tg-count"><b>{earned}</b>/{all.length}<i style={{ width: `${(earned / all.length) * 100}%` }} /></span>
              <span className={'tg-chev' + (isOpen ? ' open' : '')}>▸</span>
            </button>
            {isOpen && TIERS.map((tier) => {
              const rows = all.filter((t) => t.tier === tier.id).filter((t) => filter === 'all' || (filter === 'earned' ? !!got(t) : !got(t)));
              if (!rows.length) return null;
              const e = all.filter((t) => t.tier === tier.id && got(t)).length, n = all.filter((t) => t.tier === tier.id).length;
              return (
                <div key={tier.id} className="tg-tier" style={{ ['--tc' as any]: tier.color }}>
                  <h4><em /> {tier.name} <small>{tier.blurb}</small><span>{e}/{n}</span></h4>
                  <div className="tg-grid">
                    {rows.map((t) => {
                      const when = got(t);
                      const hide = t.secret && !when;
                      const pr = !when && !hide && t.prog ? t.prog(P) : null;
                      return (
                        <div key={t.id} className={`trophy-card ${when ? 'on' : 'off'}`}>
                          <span className="tc-medal">{when ? g.icon : hide ? '?' : '🔒'}</span>
                          <span className="tc-text">
                            <b>{hide ? '???' : t.name}</b>
                            <small>{hide ? 'Secret trophy. Keep being weird and it might show up.' : t.desc}</small>
                            {pr && <span className="tc-prog"><i style={{ width: `${Math.min(100, (pr[0] / pr[1]) * 100)}%` }} /><em>{pr[0].toLocaleString()} / {pr[1].toLocaleString()}</em></span>}
                            {when && <span className="tc-date">Earned {new Date(when).toLocaleDateString()}</span>}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
