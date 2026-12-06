import { useScreenTips, useTipWhen } from './useTips';
import { Ai } from './AnimIcons';
import { AmbientBg } from './AmbientBg';
import { AutoJump, JumpChips } from './JumpChips';
import { usePager, guideGroup, GUIDE_ORDER } from './infoPaging';
import { TowerFx, BalloonLane } from './CardAnim';
import { BALLOON_GROUPS, MAP_GROUPS } from './guideData';
import { GuideContent } from './GuideContent';
import { RulesContent } from './RulesContent';
import { TowerCompare, ImmunityChart } from './NewUserTools';
import React, { useEffect, useRef, useState } from 'react';
import { BALLOON_LIST, TRAIT_INFO } from '../game/balloons';
import { balloonIcon, towerIcon } from '../game/sprites';
import { CATEGORIES, TOWER_LIST } from '../game/towers';
import { FEATURE_INFO, getMap, getOriginalMap } from '../game/maps';
import { FeatureId } from '../game/types';
import { EVENTS } from '../game/events';
import { RAIDERS } from '../game/raiders';
import { RaiderPortrait } from './RaiderPortrait';
import { MOMENTS, TWIST_INFO } from '../game/momentsInfo';
import { Back, Coin } from './icons';
import { TrophyTab } from './TrophyTab';
import { FIELD, fieldIcon } from '../game/field';
import { STRIKES, STRIKE_MAX, strikeIcon } from '../game/ordnance';
import { Traits, Counters } from './IntelPanel';
import { balloonIntel, towerIntel } from '../game/intel';
import { TROPHIES } from './trophies';


const PATH_COLORS = ['#ffd23a', '#5affc8', '#ff6aff'];

let MAP_USE_CACHE: Record<string, string[]> | null = null;

export function Almanac({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<'towers' | 'strikes' | 'summons' | 'engineering' | 'balloons' | 'raiders' | 'moments' | 'maps' | 'events' | 'trophies' | 'guide' | 'rules'>('towers');
  useScreenTips(() => ['al:intro'], { delay: 1200 });
  useTipWhen(tab === 'balloons', 'al:balloons');
  useTipWhen(tab === 'maps', 'al:maps');
  useTipWhen(tab === 'events', 'al:events');
  useTipWhen(tab === 'trophies', 'al:trophies');
  const [mapUse, setMapUse] = useState<Record<string, string[]> | null>(null);
  const [more, setMore] = useState<string | null>(null);
  useEffect(() => {
    if (tab !== 'maps' || mapUse) return;
    if (MAP_USE_CACHE) { setMapUse(MAP_USE_CACHE); return; }
    // building the original layouts is heavy (about 60 ms each), so do one per tick and keep the page responsive
    const r: Record<string, string[]> = {}; let i = 0, id = 0, dead = false;
    const step = () => {
      if (dead) return;
      for (let k = 0; k < 1 && i < 50; k++, i++) { const m = getOriginalMap(i); for (const f of m.features) (r[f] ??= []).push(m.name); }
      if (i < 50) id = window.setTimeout(step, 0); else { MAP_USE_CACHE = r; setMapUse(r); }
    };
    id = window.setTimeout(step, 30);
    return () => { dead = true; window.clearTimeout(id); };
  }, [tab, mapUse]);
  const [open, setOpen] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const pager = usePager(rootRef, tab === 'guide' ? guideGroup : null, GUIDE_ORDER, [tab]);
  /** Back-to-top for whichever tab body is showing: the body is found in the DOM so every tab gets it. */
  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    setShowTop(false);
    const id = window.setTimeout(() => {
      const el = rootRef.current?.querySelector<HTMLElement>('.alm-body'); if (!el) return;
      const on = () => setShowTop(el.scrollTop > 400);
      el.addEventListener('scroll', on, { passive: true }); on();
      cleanup = () => el.removeEventListener('scroll', on);
    }, 60);
    let cleanup = () => {};
    return () => { window.clearTimeout(id); cleanup(); };
  }, [tab]);
  // Opening an entry collapses the one above it, which shifts the list; bring the opened card's header back into view.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!open) return;
    const id = window.setTimeout(() => {
      const body = bodyRef.current, el = body?.querySelector<HTMLElement>('.alm-tower.open');
      if (!body || !el) return;
      const top = el.offsetTop;
      body.scrollTo({ top: Math.max(0, top - 8), behavior: 'smooth' });
    }, 30);
    return () => clearTimeout(id);
  }, [open]);
  return (
    <div className="almanac amb-host" ref={rootRef}>
      <AmbientBg kind="almanac" />
      <header className="maps-head">
        <button className="icon-btn" onClick={onBack} aria-label="Back"><Back /></button>
        <Ai k="tEnc" size={44} />
        <div><h1>Encyclopedia</h1><p>Every tower, upgrade path and balloon</p></div>
      </header>
      <div className="alm-tabs">
        <button className={tab === 'guide' ? 'on' : ''} onClick={() => setTab('guide')}><span>Guide</span><small>How to</small></button>
        <button className={tab === 'rules' ? 'on' : ''} onClick={() => setTab('rules')}><span>Rules</span><small>Exact</small></button>
        <button className={tab === 'maps' ? 'on' : ''} onClick={() => setTab('maps')}><span>Maps</span><small>{Object.keys(FEATURE_INFO).length}</small></button>
        <button className={tab === 'balloons' ? 'on' : ''} onClick={() => setTab('balloons')}><span>Balloons</span><small>{BALLOON_LIST.length}</small></button>
        <button className={tab === 'towers' ? 'on' : ''} onClick={() => setTab('towers')}><span>Towers</span><small>{TOWER_LIST.length}</small></button>
        <button className={tab === 'raiders' ? 'on' : ''} onClick={() => setTab('raiders')}><span>Raiders</span><small>{RAIDERS.length}</small></button>
        <button className={tab === 'strikes' ? 'on' : ''} onClick={() => setTab('strikes')}><span>Strikes</span><small>{STRIKES.length}</small></button>
        <button className={tab === 'summons' ? 'on' : ''} onClick={() => setTab('summons')}><span>Summons</span><small>{FIELD.filter((f) => f.kind === 'summon').length}</small></button>
        <button className={tab === 'engineering' ? 'on' : ''} onClick={() => setTab('engineering')}><span>Engineering</span><small>{FIELD.filter((f) => f.kind === 'eng').length}</small></button>
        <button className={tab === 'moments' ? 'on' : ''} onClick={() => setTab('moments')}><span>Moments</span><small>{MOMENTS.length}</small></button>
        <button className={tab === 'events' ? 'on' : ''} onClick={() => setTab('events')}><span>Events</span><small>{EVENTS.length}</small></button>
        <button className={tab === 'trophies' ? 'on' : ''} onClick={() => setTab('trophies')}><span>Trophies</span><small>{TROPHIES.length}</small></button>
      </div>
      {tab === 'guide' && <JumpChips cls="meta" items={GUIDE_ORDER.map((g) => ({ id: g, label: g }))} on={GUIDE_ORDER.indexOf(pager.page)} onPick={(k) => pager.setPage(GUIDE_ORDER[k])} />}
      <AutoJump host={rootRef} deps={[tab, mapUse, pager.page]} min={tab === 'guide' ? 2 : undefined} />
      {showTop && <button className="to-top" aria-label="Back to top" onClick={() => { rootRef.current?.querySelector<HTMLElement>('.alm-body')?.scrollTo({ top: 0, behavior: 'smooth' }); }}>↑ Top</button>}
      {tab === 'towers' ? (
        <div className="alm-body" ref={bodyRef} style={{ position: 'relative' }}>
          <p className="alm-rule">Upgrade rule: take one path all the way to tier 4, plus up to two upgrades in one other path.</p>
          <TowerCompare />
          {CATEGORIES.map((c) => (
            <section key={c.id}>
              <h3 style={{ color: c.color }}>{c.name} <small>{c.blurb}</small></h3>
              <div className="alm-towers">
                {TOWER_LIST.filter((t) => t.cat === c.id).sort((a, b) => a.cost - b.cost).map((t) => (
                  <div key={t.id} className={'alm-tower' + (open === t.id ? ' open' : '')}>
                    <button className="alm-tower-head" onClick={() => setOpen(open === t.id ? null : t.id)}>
                      <TowerFx def={t} />
                      <span><b>{t.name}</b><small>{t.desc}</small></span>
                      <span className="tcost"><Coin size={12} />{t.cost}</span>
                    </button>
                    {open === t.id && (
                      <div className="alm-paths">
                        {(() => { const it = towerIntel(t); return <div className="alm-tower-info"><Traits s={it.strengths} w={it.weaknesses} /></div>; })()}
                        {t.paths.map((p, pi) => (
                          <div key={pi} className="alm-path" style={{ ['--pc' as any]: PATH_COLORS[pi] }}>
                            <h4>{p.name}</h4>
                            <ol>{p.ups.map((u, i) => <li key={i}><b>{u.name}</b> <span className="muted">{u.desc}</span> <em><Coin size={11} />{u.cost}</em></li>)}</ol>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : tab === 'summons' || tab === 'engineering' ? (
        <div className="alm-body" key={tab}>{/* keyed so switching between these two starts at the top */}
          <div className="alm-balloon" style={{ display: 'block', marginTop: 4, marginBottom: 16 }}>
            <b>{tab === 'summons' ? 'How summons work' : 'How engineering works'}</b>
            <div style={{ marginTop: 4, fontSize: 12.5, lineHeight: 1.45 }}>
              {tab === 'summons'
                ? 'Summons are mobile units that patrol a stretch of track near where you deploy them. Balloons cannot hurt them, so they work all round, every round. Deploy up to 3 of each from the Summons tab of the build drawer. Upgrades apply to every unit of that type, and any unit can be recalled for a 60% refund.'
                : 'Engineering structures sit on the track (or beside it) and change how balloons behave: blocking, slowing, rerouting, zapping or paying out. Deploy up to 3 of each from the Engineering tab of the build drawer. Upgrades apply to every structure of that type, and any can be recalled for a 60% refund.'}
            </div>
          </div>
          <div className="alm-balloons">
            {FIELD.filter((d) => d.kind === (tab === 'summons' ? 'summon' : 'eng')).map((d) => (
              <div key={d.id} className="alm-balloon">
                <span className={'ico-a a-' + d.id}><img src={fieldIcon(d.id, 72)} alt="" style={{ width: 56, height: 56 }} /></span>
                <div>
                  <b>{d.name}</b>
                  <small>{d.desc}</small>
                  <ol className="st-ups" style={{ marginTop: 6 }}>{d.ups.map((u, i) => <li key={i}><b>{i + 1}. {u.name}</b><span>{u.desc}</span></li>)}</ol>
                  <span className="tags"><i>{d.tag}</i><i>{d.onTrack ? 'On the track' : 'Beside the track'}</i><i><Coin size={11} /> {d.cost.toLocaleString()}</i></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'strikes' ? (
        <div className="alm-body">
          <div className="alm-balloon" style={{ display: 'block', marginTop: 4 }}>
            <b>How strikes work</b>
            <div style={{ marginTop: 4, fontSize: 12.5, lineHeight: 1.45 }}>
              Strikes are one-shot weapons. Buy up to {STRIKE_MAX} of each from the <strong>Strikes</strong> tab of the build drawer. They appear as buttons at the bottom of the map. Tap one, drag to aim and press FIRE. Whole-map strikes fire immediately. Each has three upgrades you buy once and keep for the whole run.
            </div>
          </div>
          {(['area', 'sweep', 'screen'] as const).map((grp) => (
            <section key={grp}>
              <h3 style={{ color: '#ffd23a' }}>{{ area: 'Area strikes', sweep: 'Sweeps', screen: 'Whole-map strikes' }[grp]}</h3>
              <div className="alm-balloons">
                {STRIKES.filter((d) => (grp === 'area' ? d.mode === 'area' : grp === 'sweep' ? d.mode.startsWith('sweep') : d.mode === 'screen')).map((d) => (
                  <div key={d.id} className="alm-balloon">
                    <span className={'ico-a a-' + d.id}><img src={strikeIcon(d.id, 72)} alt="" style={{ width: 56, height: 56 }} /></span>
                    <div>
                      <b>{d.name}</b>
                      <small>{d.desc}</small>
                      <ol className="st-ups" style={{ marginTop: 6 }}>{d.ups.map((u, i) => <li key={i}><b>{i + 1}. {u.name}</b><span>{u.desc}</span></li>)}</ol>
                      <span className="tags"><i>{d.tag}</i><i><Coin size={11} /> {d.cost.toLocaleString()}</i></span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : tab === 'guide' ? (
        <div className="alm-body" ref={bodyRef} style={{ position: 'relative' }}><GuideContent /></div>
      ) : tab === 'rules' ? (
        <div className="alm-body" ref={bodyRef} style={{ position: 'relative' }}>
          <p className="alm-rule">The rulebook: every map and round mechanic with its exact numbers. Nothing here is hidden from you.</p>
          <RulesContent />
        </div>
      ) : tab === 'trophies' ? (
        <TrophyTab />
      ) : tab === 'events' ? (
        <div className="alm-body">
          <div className="alm-balloon" style={{ display: 'block', marginTop: 4 }}>
            <b>How world events work</b>
            <div style={{ marginTop: 4, fontSize: 12.5, lineHeight: 1.45 }}>
              Random events strike during a round. You get a 3-second warning banner, then a chip with a countdown while it is active.
              <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                <li>Events <strong>never outlast the round</strong>: when the round ends, everything they changed is put back.</li>
                <li>They are <strong>fixed per map, difficulty and round</strong>, so a restart plays the same events.</li>
                <li>Rare in the first rounds, steadily more common later. Later maps see more events and a nastier mix, and from the mid-game two can overlap.</li>
                <li>There are no events on mini-boss rounds (every 10th), and only one event at a time early on.</li>
                <li>Every map gets some events in its later rounds. Challenge runs may switch them off, or double them.</li>
              </ul>
            </div>
          </div>
          {(['Weather', 'Towers', 'Balloons', 'Map'] as const).map((grp) => (
            <section key={grp}>
              <h3 style={{ color: '#ffd23a' }}>{grp} <small>{{ Weather: 'Changes the whole battlefield', Towers: 'Changes how your towers behave', Balloons: 'Changes the wave itself', Map: 'Changes the ground' }[grp]}</small></h3>
              <div className="alm-balloons">
                {EVENTS.filter((e) => e.group === grp).map((e) => (
                  <div key={e.id} className="alm-balloon alm-event" style={{ ['--ec' as any]: e.color }}>
                    <span className={'evt-ico mom-ico e-' + e.id} aria-hidden="true"><i>{e.icon}</i></span>
                    <div>
                      <b>{e.name}</b>
                      <small>{e.blurb}</small>
                      <p>{e.tip}</p>
                      <span className="tags">
                        <i className={'k-' + e.kind}>{e.kind === 'reward' ? 'Reward' : e.kind === 'penalty' ? 'Penalty' : 'Mixed'}</i>
                        <i>From round {e.minRound}</i>
                        <i>{e.dur > 900 ? 'Rest of round' : e.dur < 3 ? 'Instant' : `~${e.dur}s`}</i>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : tab === 'raiders' ? (
        <div className="alm-body">
          <div className="alm-intro">
            <b>Raiders are not balloons</b>
            <p>They are creatures that walk in from the edge of the map on foot, with a dashed ring around them so you can always tell them apart. Your towers cannot shoot them: <strong>tap them</strong> to pop them. They appear from round 5 in Campaign, Story and Mission runs only, never more than one or two at a time, and you can switch them off in the in-game settings.</p>
          </div>
          <div className="alm-balloons">
            {RAIDERS.map((d) => (
              <div key={d.id} className="alm-balloon alm-event" style={{ ['--ec' as any]: d.color }}>
                <RaiderPortrait def={d} />
                <div>
                  <b>{d.name}</b>
                  <small>{d.blurb}</small>
                  <p>{d.tip}</p>
                  <span className="tags"><i>From round {d.minRound}</i><i>{d.hp} tap{d.hp === 1 ? '' : 's'}</i><i>{d.speed >= 1.5 ? 'Fast' : d.speed <= 0.8 ? 'Slow' : 'Normal speed'}</i></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'moments' ? (
        <div className="alm-body">
          <div className="alm-intro">
            <b>Map moments</b>
            <p>Short surprises during a round in Campaign and Story runs. Most reward a quick tap or a quick decision. A few can hurt if ignored: Sabotage, Meteor Showers, a leaking Bounty Target and the Escort Balloon. Moments share a cooldown, and Settings → Moments lets you set how often they appear and switch any of them off. They are off in Challenges, Daily and Practice.</p>
          </div>
          <div className="alm-balloons">
            {MOMENTS.map((d) => (
              <div key={d.id} className="alm-balloon alm-event" style={{ ['--ec' as any]: d.color }}>
                <span className={'evt-ico mom-ico m-' + d.id} style={{ color: d.color }} aria-hidden="true"><i>{d.icon}</i></span>
                <div>
                  <b>{d.name}</b>
                  <small>{d.blurb}</small>
                  <p>{d.tip}</p>
                  <span className="tags"><i>{d.from}</i></span>
                </div>
              </div>
            ))}
            <div className="alm-balloon alm-event" style={{ ['--ec' as any]: '#b07aff' }}>
              <span className="evt-ico">🎭</span>
              <div>
                <b>The four Wave Twists</b>
                {TWIST_INFO.map((t) => <small key={t.name}><strong>{t.name}:</strong> {t.blurb}</small>)}
              </div>
            </div>
          </div>
        </div>
      ) : tab === 'maps' ? (
        <div className="alm-body">
          <p className="alm-rule">Maps get stranger as you climb. Each map lists its features on the map card and when a round starts; here is what every one does.</p>
          {MAP_GROUPS.map((g) => (
            <section key={g.name}>
              <h3 style={{ color: g.color }}>{g.name} <small>{g.blurb}</small></h3>
              <div className="alm-balloons">
                {g.ids.map((f) => {
                  const maps = mapUse?.[f] ?? [], shown = more === f ? maps : maps.slice(0, 5);
                  return (
                    <div key={f} className="alm-balloon alm-feat" style={{ ['--fc' as any]: g.color }}>
                      <div>
                        <b>{FEATURE_INFO[f].name}</b>
                        <small>{FEATURE_INFO[f].tip}</small>
                        <span className="tags">
                          {!mapUse ? <i>…</i> : maps.length === 0 ? <i>No maps yet</i> : <>
                            <i className="t-cnt">{maps.length} map{maps.length === 1 ? '' : 's'}</i>
                            {shown.map((n) => <i key={n}>{n}</i>)}
                            {maps.length > 5 && <i className="t-more" role="button" onClick={() => setMore(more === f ? null : f)}>{more === f ? 'less' : `+${maps.length - 5} more`}</i>}
                          </>}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="alm-body">
          <ImmunityChart />
          <div className="alm-balloon" style={{ display: 'block', marginTop: 4 }}>
            <b>Behaviours</b> <small>Small badges above a balloon show a special behaviour.</small>
            {TRAIT_INFO.map(([f, n, c, dsc]) => (
              <div key={f} style={{ marginTop: 4, fontSize: 12 }}><span style={{ background: c, color: '#10131f', borderRadius: 9, padding: '1px 7px', fontWeight: 800, marginRight: 6 }}>{n}</span>{dsc}</div>
            ))}
          </div>
          {BALLOON_GROUPS.map((g) => {
            const list = g.ids.map((id) => BALLOON_LIST.find((b) => b.id === id)).filter((b): b is typeof BALLOON_LIST[number] => !!b);
            const rest = g.name === 'Mini-bosses' ? BALLOON_LIST.filter((b) => !BALLOON_GROUPS.some((q) => q.ids.includes(b.id))) : [];
            return (
              <section key={g.name}>
                <h3 style={{ color: g.color }}>{g.name} <small>{g.blurb}</small></h3>
                <div className="alm-balloons">
                  {[...list, ...rest].map((b) => (
                    <div key={b.id} className="alm-balloon alm-tall">
                      <BalloonLane id={b.id} />
                      <div>
                        <b>{b.name}</b>
                        <small>{b.desc}</small>
                        <span className="tags">
                          <i>HP {b.hp}</i><i>Speed {b.speed}×</i><i>RBE {b.rbe.toLocaleString()}</i>
                          {b.camo && <i className="t-camo">Camo</i>}
                          {b.immune.map((im) => <i key={im} className="t-imm">No {im}</i>)}
                          {b.children.length > 0 && <i><span className="arr">→</span> {b.children.length}× {b.children[0]}</i>}
                        </span>
                        {(() => { const it = balloonIntel(b); return <div className="alm-sw"><Traits s={it.strengths} w={it.weaknesses} /><Counters id={b.id} /></div>; })()}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
