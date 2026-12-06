import React, { useEffect, useState } from 'react';
import { progress } from './progress';
import { Quiz } from './Quiz';
import { HISTORY_QUIZ } from './quizData';
import { MORE_GAMES, PEOPLE, SOURCE_LINKS } from './historyExtra';
import { COUNTS } from './tdPromo';
import { GAME_REFS } from './gameRefs';
import { Words } from './NewUserTools';
import { Scrubber, BranchPanel, Compare, TryIt, AncestorQuiz, HIST_FACTS } from './HistoryExtras';
import { useBookmarks, Star, SavedStrip, ReadNext, DidYouKnow, slug } from './extras';
import { GameHead, GameLinks, RowRef } from './GameThumb';
import { ERAS, SHIFTS, GAMES, TOP_INTRO, HONOUR, COMPARE, PATTERNS, SOURCES, SUMMARY } from './historyData';

const COLORS = ['#ffe066', '#ff9a3a', '#ff7ab0', '#7ad8ff', '#7bffb0'];

/** Splits "The Rampart story. Atari Games…" into a short bold lead-in and the rest. */
function Story({ text }: { text: string }) {
  const m = text.match(/^(.{4,60}?[.:]) (.+)$/s);
  return <p>{m && m[1].length < 60 ? <><b>{m[1]}</b> {m[2]}</> : text}</p>;
}

const TREE_RIGHT: [string, string, string][] = [
  ['DotA → MOBA', 'The hero-and-lanes sibling', '#ff9a3a'],
  ['Fixed path', 'Bloons TD, Kingdom Rush, Fieldrunners', '#ffe066'],
  ['Mazing', 'Desktop TD, Element TD, GemCraft', '#7bffb0'],
  ['Lanes and card-like loadouts', 'Plants vs. Zombies', '#ff7ab0'],
  ['Action hybrids', 'Dungeon Defenders, Orcs Must Die!', '#7ad8ff'],
  ['Competitive and PvP', 'Legion TD, Bloons TD Battles, Rush Royale', '#c08aff'],
  ['Collectible characters', 'Arknights, Roblox anime TDs', '#ffb02e'],
  ['Roguelite runs', 'Rogue Tower, Orcs Must Die! Deathtrap', '#4adfff'],
];

/** The genre as a family tree: arcade roots, the Warcraft III mod scene, then eight branches. */
function FamilyTree({ onTimeline }: { onTimeline: (q: string) => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const ys = TREE_RIGHT.map((_, i) => 12 + i * 58);
  const midY = (ys[0] + ys[ys.length - 1] + 44) / 2;
  const box = (x: number, y: number, w: number, t: string, sub: string, c: string) => (
    <g key={t}><rect x={x} y={y} width={w} height={44} rx={10} fill="rgba(255,255,255,.08)" stroke={c} strokeWidth={2} /><text x={x + 8} y={y + 19} fill="#fff" fontSize={13} fontWeight={800}>{t}</text><text x={x + 8} y={y + 35} fill="#b8c0e0" fontSize={11}>{sub}</text></g>
  );
  return (
    <div className="guide-sec">
      <h4>The genre family tree <small>Where every branch came from</small></h4>
      <svg className="tree-svg" viewBox="0 0 780 490" role="img" aria-label="Family tree of tower defense: arcade defence games, Rampart, Warcraft III maps, then eight branches">
        {ys.map((y, i) => <path key={i} d={`M 500 ${midY} C 540 ${midY}, 520 ${y + 22}, 560 ${y + 22}`} fill="none" stroke={TREE_RIGHT[i][2]} strokeWidth={2} opacity={0.8} />)}
        <path d={`M 150 ${midY} L 175 ${midY}`} stroke="#fff" strokeWidth={2} /><path d={`M 285 ${midY} L 320 ${midY}`} stroke="#fff" strokeWidth={2} />
        {box(0, midY - 22, 150, 'Arcade defence', 'Missile Command, 1980', '#ffe066')}
        {box(175, midY - 22, 110, 'Rampart', '1990', '#ff9a3a')}
        {box(320, midY - 22, 180, 'RTS map editors', 'StarCraft, Warcraft III', '#7ad8ff')}
        {TREE_RIGHT.map((r, i) => <g key={r[0]} role="button" tabIndex={0} style={{ cursor: 'pointer' }} opacity={sel && sel !== r[0] ? 0.55 : 1} onClick={() => setSel(sel === r[0] ? null : r[0])} onKeyDown={(e) => { if (e.key === 'Enter') setSel(r[0]); }}>{box(560, ys[i], 220, r[0], r[1], r[2])}</g>)}
      </svg>
      {sel ? <BranchPanel name={sel} onTimeline={onTimeline} /> : <p className="muted">Tap a branch to see its big ideas and games.</p>}
      <p className="muted">Each branch grew from the rules of the one before it, and most new branches arrived with a new platform: Flash, the iPad, Steam, gacha mobile and Roblox.</p>
    </div>
  );
}

function Bars({ title, note, rows, unit }: { title: string; note: string; rows: [string, number, string?][]; unit: string }) {
  const max = Math.max(...rows.map((r) => r[1]));
  return (
    <div className="guide-sec">
      <h4>{title}</h4>
      <div className="chart-bars">
        {rows.map((r, i) => <div key={r[0]}><span>{r[0]}</span><span><i style={{ width: `${Math.max(2, (r[1] / max) * 100)}%`, background: COLORS[i % COLORS.length] }} /><b>{r[2] ?? r[1] + unit}</b></span></div>)}
      </div>
      <p className="muted">{note}</p>
    </div>
  );
}

function Table({ hdr, rows }: { hdr: string[]; rows: string[][] }) {
  return (
    <div className="hist-tl" role="table">
      {rows.map((r, i) => (
        <div className="hist-row" role="row" key={i}>
          <span className="hist-date">{r[0]}</span>
          {r.length > 2 && <RowRef name={r[1]} />}
          <span className="hist-body">{r.length <= 2 ? <small>{r[1]}</small> : <><b>{r[1]}</b>{r[2] ? <em>{r[2]}</em> : null}<small>{r[r.length - 1]}</small></>}</span>
        </div>
      ))}
    </div>
  );
}

/** Every History tab states how fresh its numbers are. */
function AsOf() { return <p className="asof">Figures as of 30 Nov 2026. Roblox, Steam and mobile numbers are third-party estimates and change often; they are marked <i className="est">est.</i> where shown.</p>; }

function Timeline() {
  const [q, setQ] = useState('');
  const k = q.trim().toLowerCase();
  const hit = (r: string[]) => !k || r.join(' ').toLowerCase().includes(k);
  const total = ERAS.reduce((n, e) => n + e.rows.filter(hit).length, 0) + SHIFTS.rows.filter(hit).length;
  return (
    <>
      <p className="alm-rule">{SUMMARY[0]}</p>
      <AsOf />
      {!k && <Scrubber />}
      <input className="gl-search" type="search" placeholder="Search the timeline: a game, a studio, a year…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the timeline" />
      {k && <p className="muted">{total} {total === 1 ? 'entry matches' : 'entries match'} "{q}".</p>}
      {!k && <FamilyTree onTimeline={(t) => { setQ(t); document.querySelector('.gl-search')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }} />}
      {ERAS.map((e, i) => { const rows = e.rows.filter(hit); if (k && !rows.length) return null; return (
        <section key={e.title}>
          <h3 style={{ color: COLORS[i % COLORS.length] }}>{e.title.replace(/^The (\w)/, (_m, c: string) => c.toUpperCase()).replace(': ', ' · ')} <small>{k ? `${rows.length} of ${e.rows.length}` : `${e.rows.length} milestones`}</small></h3>
          {!k && <div className="guide-sec"><p>{e.intro}</p></div>}
          <Table hdr={e.hdr} rows={rows} />
          {!k && e.stories.map((s, j) => <div className="guide-sec" key={j}><Story text={s} /></div>)}
          {!k && <DidYouKnow facts={HIST_FACTS} start={i * 3} />}
        </section>
      ); })}
      {(!k || SHIFTS.rows.some(hit)) && <section>
        <h3 style={{ color: '#c08aff' }}>Big design shifts <small>{SHIFTS.rows.length} ideas that shaped the genre</small></h3>
        {!k && <div className="guide-sec"><p>{SHIFTS.intro}</p></div>}
        <div className="hist-tl">
          {SHIFTS.rows.filter(hit).map((r, i) => (
            <div className="hist-row" key={i}><span className="hist-date">{r[2]}</span><span className="hist-body"><b>{r[0]}</b><em>{r[1]}</em><small>{r[3]}</small></span></div>
          ))}
        </div>
        {!k && <div className="guide-sec"><p>{SHIFTS.outro}</p></div>}
      </section>}
      {!k && <section>
        <h3 style={{ color: '#7bffb0' }}>Words of the genre <small>Where the vocabulary came from</small></h3>
        <Words />
      </section>}
    </>
  );
}

function Top10({ onGo }: { onGo?: (d: string) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const bm = useBookmarks();
  return (
    <>
      <p className="alm-rule">{TOP_INTRO}</p>
      <AsOf />
      <Compare />
      <SavedStrip names={GAMES.map((g) => g.name)} ids={bm.ids} />
      {GAMES.map((g, i) => (
        <section key={g.n} id={slug(g.name)}>
          <h3 style={{ color: COLORS[i % COLORS.length] }}>{g.n}. {g.name} <Star on={bm.ids.includes(g.name)} onClick={() => bm.toggle(g.name)} label={g.name} /></h3>
          <div className="guide-sec game-card">
            {GAME_REFS[g.name] && <GameHead r={GAME_REFS[g.name]} />}
            <p><b>The studio.</b> {g.studio}</p>
            <button className="btn btn-ghost hist-more" onClick={() => setOpen(open === g.n ? null : g.n)}>{open === g.n ? '▲ Hide timeline' : `▼ Show timeline · ${g.tl.length} milestones`}</button>
            {open === g.n && <Table hdr={['Date', 'Milestone']} rows={g.tl.map((r) => [r[0], r[1]])} />}
            <h4>What makes it stand out</h4>
            <ul>{g.stand.map((s) => <li key={s}>{s}</li>)}</ul>
            <p><b>Why it succeeded.</b> {g.why}</p>
            <p className="guide-tip"><b>In Skyburst</b> {g.skyburst}</p>
            <TryIt name={g.name} onGo={onGo} />
            {GAME_REFS[g.name] && <GameLinks r={GAME_REFS[g.name]} />}
            <ReadNext items={GAMES.slice(i + 1, i + 3).map((n) => [n.name.replace(' series', ''), slug(n.name)] as [string, string])} />
          </div>
        </section>
      ))}
      <p className="muted" style={{ padding: '0 4px 8px' }}>{HONOUR}</p>
    </>
  );
}

/** How Skyburst measures up against each of the six success patterns, in the same order as PATTERNS. Honest about the gaps. */
const PATTERN_SKY = [
  `Skyburst keeps the familiar base (balloons, a road, placed towers) and then stacks several twists of its own instead of one. Round goals offer bonus targets and optional handicaps for extra cash from round 3. Support towers (${COUNTS.support} of ${COUNTS.towers}) change rules, not just numbers: one physically moves other towers, one hastes its neighbours, one taunts, one reveals future rounds. Mid-round moments and hand-fought raiders keep the board asking new questions. The result is a game that is instantly familiar and still has no direct twin.`,
  `The board reads at a glance: balloon colours and layers show health and camo, and every one of the 50 maps is scored for its shape and for how much road the best tower spot reaches, so a weak layout is caught before you play it. Underneath sits real depth: three upgrade paths per tower, Legend tier 5, ${COUNTS.heroes} heroes, Daily and Weekly challenges, per-map bests and a difficulty ladder. Every tower, balloon and event also has an intel panel and counter list, so depth is explained rather than hidden. How well it all balances at scale is still to be tested by many players.`,
  `Skyburst has no pure "build and watch" phase. Two ability slots, ${COUNTS.heroes} levelling heroes, the early-send button, optional goals, ${COUNTS.raiders} raider types you fight by hand, and twenty kinds of mid-round moment (golden balloons, parachute crates, storm cells, glitching towers, quick-deal cards) all want your fingers. Between rounds you still plan: Hint reads your board, Optimize suggests a better layout, and the next-round preview tells you what is coming.`,
  `This is Skyburst's gap, and it is also where it is already moving. There is a Daily run, a Weekly Gauntlet, a ladder of ${COUNTS.ladder} steps, shared run codes for seeded runs, and a full set of Roguelite perks to chase, so there is always a reason to come back today. What is missing is a live-service calendar, an online leaderboard and the planned weekly boss event. Content still arrives in updates from one developer, not on a schedule.`,
  'Skyburst makes the same bet the Flash portals made: it is one self-contained web page, so you tap a link and you are playing, with no install, account or store. It runs on phones in either orientation as well as on desktop, and saves progress in the browser. It has not yet tried a second platform such as an app store or Roblox, but a page that loads instantly and shares as a link is built for how people actually pass games around.',
  `Skyburst follows the small-team pattern, with one idea (balloons and towers) iterated again and again. Map scoring, the Run Coach, heroes, raiders, round goals and the Map Editor each came from the same loop: play, find the weak spot, fix it. Because modes are rule layers over a single engine, each new idea (a hero, a twist, a mode) is automatically covered by intel panels, counters, Hint and Optimize instead of needing its own system. That is how a small team ships this much content and keeps it coherent.`,
];

/** Extra patterns beyond the six in the research, drawn from the same ten games. Each carries its own Skyburst note. */
const EXTRA_PATTERNS: { text: string; sky: string }[] = [
  { text: 'Players as co-creators. Warcraft III custom maps gave birth to Defense of the Ancients and the whole tower-defense mod scene; Bloons TD 6 ships a map editor and challenge sharing; Element TD and Legion TD began as community-made maps. Letting players build and share content extends a game\'s life far beyond what its developers can make.',
    sky: `Skyburst has this from the first minute. The Map Editor is open at the start, not locked behind levels or a purchase. You drag across the board to draw a road, and it smooths the line, rates the layout for a difficulty tier, explains problems with one-tap fixes, and Pretty It improves the score for you. A finished map travels as plain text you can paste into any chat, and it plays with every mode, tower and hero. Daily runs and seeded run codes add a second way to share: same run, friends compared.` },
  { text: 'A game that teaches itself. Plants vs. Zombies introduced one plant at a time, and Kingdom Rush kept its rules readable on a small screen. The big hits make you feel clever early, then let the difficulty grow with you instead of throwing a manual at you.',
    sky: `Teaching is one of Skyburst's strongest areas. It starts with twelve towers and unlocks two more per map cleared, shows tips triggered by the exact mistake you just made, and has a full Guide, an Encyclopedia and a Tower Defense page. Assistance is a feature, not a cheat: Hint and Optimize read your actual board and active goals, there are Undo and rewind checkpoints, bad-round replays and a Run Coach, and any assisted run is clearly marked. You can lose, see exactly why, and come back sharper.` },
  { text: 'Difficulty that fits the player. BTD6 offers Easy to Impoppable plus custom challenges; Desktop Tower Defense and Element TD built reputations on hard, rewarding play. A game that welcomes beginners and still challenges veterans keeps both groups.',
    sky: `Skyburst offers four difficulties (Easy, Medium, Hard, Expert), three run lengths (Quick, Short, Normal) and a custom difficulty with seven sliders (lives, cash, prices, sell refund, balloon toughness, balloon speed and leak damage). A player can tune any map to the exact point where it is fun for them, and a map is several sessions of different size. Classic, Mission and Roguelite modes on every map add variety without new content.` },
  { text: 'A strong, consistent identity. Bloons\' monkeys, Kingdom Rush\'s cartoon fantasy and PvZ\'s lawn are recognisable in a single screenshot, and their sound, humour and polish make the game feel cared for. Charm brings people back when the mechanics are similar.',
    sky: `Skyburst leans into personality: heroes with their own sarcastic quips, animated icons across the Encyclopedia, a title screen where raiders sneak in and attack the letters (tap one to blow it up), arcade mini-games with their own countdowns, a trophy room with hundreds of trophies, and a History page that tells the genre's story. It is a game with a voice, not just a rule set.` },
];


function Patterns() {
  return (
    <>
      <section>
        <h3 style={{ color: '#7ad8ff' }}>Side by side <small>The ten at a glance</small></h3>
        {COMPARE.rows.map((r) => (
          <div className="guide-sec" key={r[0]}>
            <h4>{r[0]} <small>{r[1]} · first release {r[2]}</small></h4>
            <ul>
              <li><b>{COMPARE.hdr[3]}:</b> {r[3]}</li><li><b>{COMPARE.hdr[4]}:</b> {r[4]}</li>
              <li><b>{COMPARE.hdr[5]}:</b> {r[5]}</li><li><b>{COMPARE.hdr[6]}:</b> {r[6]}</li>
            </ul>
          </div>
        ))}
      </section>
      <section>
        <h3 style={{ color: '#ffb02e' }}>By the numbers <small>Four charts, with their caveats</small></h3>
        <Bars title="Roblox visits (billions), est." note="Third-party tracker estimates, 2026. Visits count entries, not unique players." unit="B" rows={[['All Star Tower Defense', 7.9], ['Toilet Tower Defense', 6.2], ['Tower Defense Simulator', 5.0], ['Anime Vanguards', 2.0]]} />
        <Bars title="Peak concurrent players (thousands), est." note="Highest figure found for each game, from trackers. Peaks are brief and say little about steady audiences." unit="K" rows={[['Toilet Tower Defense', 443], ['Anime Vanguards', 340], ['Tower Defense Simulator', 160], ['All Star Tower Defense', 69]]} />
        <Bars title="What tower defense is worth ($ millions), partly est." note="Different kinds of figure: lifetime revenue for Arknights and Rush Royale (estimates), and sale prices for PopCap (EA, 2011) and Ninja Kiwi (MTG, 2021)." unit="M" rows={[['Arknights, lifetime revenue', 1700, '$1.7B'], ['PopCap sale price', 750, '$750M'], ['Rush Royale, lifetime revenue', 500, '$500M+'], ['Ninja Kiwi sale price', 186, '$186M']]} />
        <Bars title="Milestones recorded per era" note="Counts of the entries in this History's timeline, not a measure of how many games were released." unit="" rows={ERAS.map((e) => [e.title.replace(/^The /, '').split(':')[0], e.rows.length] as [string, number])} />
      </section>
      <section>
        <h3 style={{ color: '#7bffb0' }}>Why they succeeded <small>Ten patterns</small></h3>
        {[...PATTERNS.map((t, i) => ({ text: t, sky: PATTERN_SKY[i] })), ...EXTRA_PATTERNS].map((p, i) => <div className="guide-sec" key={i}><Story text={p.text} /><p className="guide-tip"><b>In Skyburst</b> {p.sky}</p></div>)}

      </section>
      <section>
        <h3 style={{ color: '#c08aff' }}>Sources <small>Where this came from</small></h3>
        <div className="guide-sec"><h4>Pages you can open</h4>
          <ul>{SOURCE_LINKS.map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="noopener noreferrer">{t}</a></li>)}</ul>
          <h4>All sources consulted</h4>
          <ul>{SOURCES.map((s) => <li key={s}>{s}</li>)}</ul>
          <p className="muted">Revenue and player numbers for Roblox and mobile games are third-party estimates. The top 10 is our own composite pick, since no published chart ranks tower defense across platforms.</p></div>
      </section>
    </>
  );
}

function More({ onGo }: { onGo?: (d: string) => void }) {
  const bm = useBookmarks();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <AsOf />
      <SavedStrip names={MORE_GAMES.map((g) => g.name)} ids={bm.ids} />
      <p className="alm-rule">Seven more games that shaped the genre but did not make the top ten: some are retired, some sit closer to another genre, and some are loved by a smaller crowd.</p>
      {MORE_GAMES.map((g, i) => (
        <section key={g.name} id={slug(g.name)}>
          <h3 style={{ color: COLORS[i % COLORS.length] }}>{g.name} <small>{g.years}</small> <Star on={bm.ids.includes(g.name)} onClick={() => bm.toggle(g.name)} label={g.name} /></h3>
          <div className="guide-sec game-card">
            {GAME_REFS[g.name] && <GameHead r={GAME_REFS[g.name]} />}
            <p><b>{g.maker}.</b> {g.studio}</p>
            <button className="btn btn-ghost hist-more" onClick={() => setOpen(open === g.name ? null : g.name)}>{open === g.name ? '▲ Hide timeline' : `▼ Show timeline · ${g.tl.length} milestones`}</button>
            {open === g.name && <Table hdr={['Date', 'Milestone']} rows={g.tl} />}
            <h4>What makes it stand out</h4>
            <ul>{g.stand.map((s) => <li key={s}>{s}</li>)}</ul>
            <p><b>Why it mattered.</b> {g.why}</p>
            <p className="guide-tip"><b>In Skyburst</b> {g.sky}</p>
            {GAME_REFS[g.name] && <GameLinks r={GAME_REFS[g.name]} />}
            <ReadNext items={MORE_GAMES.slice(i + 1, i + 3).map((n) => [n.name, slug(n.name)] as [string, string])} />
          </div>
        </section>
      ))}
    </>
  );
}

function People() {
  return (
    <>
      <p className="alm-rule">Behind almost every landmark in the timeline is a small team or one person. Here are the people the genre owes the most to.</p>
      <section>
        <h3 style={{ color: '#ffe066' }}>The people <small>{PEOPLE.length} entries</small></h3>
        {PEOPLE.map((p) => (
          <div className="guide-sec" key={p.name}>
            <h4>{p.name} <small>{p.role}</small></h4>
            <p>{p.bio}</p>
            <p className="muted">Known for: {p.known}</p>
            {p.links && <p className="muted">LinkedIn: {p.links.map((l, k) => <React.Fragment key={l.url}>{k > 0 && ' · '}<a href={l.url} target="_blank" rel="noopener noreferrer">{l.who} ↗</a></React.Fragment>)}</p>}
          </div>
        ))}
      </section>
    </>
  );
}

function QuizTab() {
  return (
    <section>
      <h3 style={{ color: '#ffe066' }}>Test Yourself <small>A 10-question quiz</small></h3>
      <Quiz id="hist" bank={HISTORY_QUIZ} title="Tower defense history quiz" />
      <AncestorQuiz />
    </section>
  );
}

export function HistoryContent({ tab, onGo }: { tab: 'time' | 'top' | 'more' | 'people' | 'why' | 'quiz'; onGo?: (d: string) => void }) {
  useEffect(() => { progress.max('histVisit', 1); progress.max('histTab:' + tab, 1); }, [tab]);
  return tab === 'quiz' ? <QuizTab /> : tab === 'time' ? <Timeline /> : tab === 'top' ? <Top10 onGo={onGo} /> : tab === 'more' ? <More onGo={onGo} /> : tab === 'people' ? <People /> : <Patterns />;
}
