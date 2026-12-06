import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { audio } from '../game/audio';
import { MOMENTS } from '../game/momentsInfo';
import type { Save } from './store';
import { progress } from './progress';
import { tips } from './tips';
import { DIF_PRESETS, DIF_ROWS, difFactor, getDif, isDefaultDif } from './diffSettings';

type Upd = (f: (s: Save) => Save) => void;
const TAB_KEYS: Record<string, (keyof Save)[]> = {
  play: ['briefing', 'allUpgrades', 'gameSpeed', 'autoNext', 'confirmSell', 'earlyMode', 'buildPause', 'raidersOff', 'raidFreq', 'goalsOff', 'bonusOff', 'quizOff'],
  diff: ['dif'],
  moments: ['momFreq', 'momOff', 'rewardSize', 'comboPay', 'perfectMedals', 'tapForgive', 'autoPick', 'warnTime', 'slowMo'],
  display: ['tapLarge', 'floatText', 'bigText', 'calmColors', 'reduceMotion'],
};
const PROFILE_KEYS = [...TAB_KEYS.play, ...TAB_KEYS.diff, ...TAB_KEYS.moments, ...TAB_KEYS.display];
const resetTab = (s: Save, t: string): Save => { const n: any = { ...s }; for (const k of TAB_KEYS[t] ?? []) delete n[k]; return n; };
type Tab = 'play' | 'diff' | 'moments' | 'display' | 'sound' | 'data';
const TABS: { id: Tab; label: string }[] = [{ id: 'play', label: 'Gameplay' }, { id: 'diff', label: 'Difficulty' }, { id: 'moments', label: 'Moments' }, { id: 'display', label: 'Display' }, { id: 'sound', label: 'Sound' }, { id: 'data', label: 'Data' }];

/** Moments that can hurt you if ignored. The "Calm" preset switches these off. */
const HAZARDS = ['glitch', 'meteor', 'mood', 'escort', 'lane', 'storm', 'bounty'];
const FREQ: { id: NonNullable<Save['momFreq']>; label: string; tip: string }[] = [
  { id: 'off', label: 'Off', tip: 'No moments at all' },
  { id: 'rare', label: 'Rare', tip: 'About half as often' },
  { id: 'normal', label: 'Normal', tip: 'The default pace' },
  { id: 'busy', label: 'Busy', tip: 'About half again as often' },
  { id: 'chaos', label: 'Chaos', tip: 'Roughly two and a half times as often' },
];
/** The moment state each preset stands for: a frequency plus the exact set of switched-off moments (ignored when the frequency is Off). */
const PRESET_STATE: Record<string, { freq: NonNullable<Save['momFreq']>; off: string[] | null }> = {
  calm: { freq: 'rare', off: HAZARDS }, std: { freq: 'normal', off: [] }, busy: { freq: 'busy', off: [] }, chaos: { freq: 'chaos', off: [] }, min: { freq: 'off', off: null },
};
const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
const presetMatches = (id: string, s: Save) => { const p = PRESET_STATE[id], f = s.momFreq ?? 'normal'; return !!p && p.freq === f && (p.off === null || sameSet(s.momOff ?? [], p.off)); };
const PRESETS: { id: string; label: string; tip: string; apply: (s: Save) => Save }[] = [
  { id: 'calm', label: 'Calm', tip: 'Rare, rewards only. No hazards.', apply: (s) => ({ ...s, momFreq: 'rare', momOff: HAZARDS, raidFreq: 'rare' }) },
  { id: 'std', label: 'Standard', tip: 'Everything on at the default pace.', apply: (s) => ({ ...s, momFreq: 'normal', momOff: [], raidFreq: 'normal' }) },
  { id: 'busy', label: 'Busy', tip: 'Everything on, more often.', apply: (s) => ({ ...s, momFreq: 'busy', momOff: [], raidFreq: 'often' }) },
  { id: 'chaos', label: 'Chaos', tip: 'Everything on, as often as it goes.', apply: (s) => ({ ...s, momFreq: 'chaos', momOff: [], raidFreq: 'often' }) },
  { id: 'min', label: 'Minimal', tip: 'No moments, no raiders, no bonus rounds, no quiz.', apply: (s) => ({ ...s, momFreq: 'off', raidersOff: true, bonusOff: true, quizOff: true }) },
];

function Toggle({ on, label, tip, onClick }: { on: boolean; label: string; tip?: string; onClick: () => void }) {
  return <button className="opt-row" aria-pressed={on} onClick={() => { audio.play('click', 0.6); onClick(); }}><span><b>{label}</b>{tip && <small>{tip}</small>}</span><em>{on ? 'On' : 'Off'}</em></button>;
}
function Seg<T extends string>({ value, opts, onPick, label, tip }: { value: T; opts: { id: T; label: string; tip?: string }[]; onPick: (v: T) => void; label: string; tip?: string }) {
  return (
    <div className="set-seg">
      <span><b>{label}</b>{tip && <small>{tip}</small>}</span>
      <div className="seg">{opts.map((o) => <button key={o.id} className={value === o.id ? 'on' : ''} title={o.tip} aria-pressed={value === o.id} onClick={() => { audio.play('click', 0.6); onPick(o.id); }}>{o.label}</button>)}</div>
    </div>
  );
}

export function SettingsPanel({ data, update, extra, startTab = 'play' }: { data: Save; update: Upd; extra?: ReactNode; startTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(startTab);
  const bodyRef = useRef<HTMLDivElement>(null);
  const off = new Set(data.momOff ?? []);
  const flip = (id: string) => update((s) => { const o = new Set(s.momOff ?? []); if (o.has(id)) o.delete(id); else o.add(id); return { ...s, momOff: [...o] }; });
  const freq = data.momFreq ?? 'normal';
  const [, bump] = useState(0);
  const profs = data.profiles ?? {};
  const saveProf = (id: string) => update((s) => { const v: any = {}; for (const k of PROFILE_KEYS) if ((s as any)[k] !== undefined) v[k] = (s as any)[k]; return { ...s, profiles: { ...(s.profiles ?? {}), [id]: v } }; });
  const loadProf = (id: string) => update((s) => { const n: any = { ...s }; for (const k of PROFILE_KEYS) delete n[k]; return { ...n, ...(s.profiles?.[id] ?? {}) }; });
  const resetBtn = (t: string) => TAB_KEYS[t] ? <button className="set-reset" onClick={() => { audio.play('click', 0.6); update((s) => resetTab(s, t)); }}>Reset this tab to defaults</button> : null;
  const dif = getDif(data), fac = difFactor(dif), isDef = isDefaultDif(dif);
  return (
    <div className="set-panel">
      <div className="set-tabs" role="tablist">{TABS.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => { audio.play('click', 0.6); setTab(t.id); bodyRef.current?.scrollTo({ top: 0 }); }}>{t.label}</button>)}</div>
      <div className="set-body" ref={bodyRef}>
        {tab === 'play' && (
          <div className="opt-grid">
            <Seg label="Starting game speed" tip="Speed used when a map starts" value={String(data.gameSpeed ?? 1)} opts={[{ id: '1', label: '1x' }, { id: '2', label: '2x' }, { id: '3', label: '3x' }]} onPick={(v) => update((s) => ({ ...s, gameSpeed: Number(v) }))} />
            <Toggle on={!!data.allUpgrades} label="Unlock every upgrade" tip="Skip tower XP: all upgrades are available from the start" onClick={() => update((s) => ({ ...s, allUpgrades: !s.allUpgrades }))} />
            <Seg label="Map briefing" tip="A summary of the balloons you will face and the towers that beat them, shown before a campaign map" value={data.briefing ?? 'first'} opts={[{ id: 'first', label: 'First play' }, { id: 'always', label: 'Always' }, { id: 'never', label: 'Never' }]} onPick={(v) => update((s) => ({ ...s, briefing: v as any }))} />
            <Seg label="Auto-start next round" tip="Starts the next round after a countdown. Tap Start to go sooner" value={String(data.autoNext ?? 0)} opts={[{ id: '0', label: 'Off' }, { id: '3', label: '3 s' }, { id: '5', label: '5 s' }, { id: '10', label: '10 s' }]} onPick={(v) => update((s) => ({ ...s, autoNext: Number(v) }))} />
            <Seg label="Early-call bonus" tip="Cash for calling the next round before the field is clear" value={data.earlyMode ?? 'normal'} opts={[{ id: 'off', label: 'Off' }, { id: 'normal', label: 'Normal' }, { id: 'boost', label: 'Boosted' }]} onPick={(v) => update((s) => ({ ...s, earlyMode: v }))} />
            <Toggle on={data.confirmSell !== false} label="Confirm before selling" tip="Tap Sell twice to avoid accidents" onClick={() => update((s) => ({ ...s, confirmSell: s.confirmSell === false }))} />
            <Seg label="Build pause" tip="Whether the game pauses while you place towers" value={data.buildPause ?? 'full'} opts={[{ id: 'none', label: 'None' }, { id: 'half', label: 'Half-speed' }, { id: 'full', label: 'Full' }]} onPick={(v) => update((s) => ({ ...s, buildPause: v }))} />
            <Toggle on={!data.raidersOff} label="Raiders" tip="Creatures that jam or rob towers until you tap them away" onClick={() => update((s) => ({ ...s, raidersOff: !s.raidersOff }))} />
            {!data.raidersOff && <Seg label="Raider frequency" value={data.raidFreq ?? 'normal'} opts={[{ id: 'rare', label: 'Rare' }, { id: 'normal', label: 'Normal' }, { id: 'often', label: 'Often' }]} onPick={(v) => update((s) => ({ ...s, raidFreq: v }))} />}
            <Toggle on={!data.goalsOff} label="Round goals" tip="Optional goals offered before some rounds" onClick={() => update((s) => ({ ...s, goalsOff: !s.goalsOff }))} />
            <Toggle on={!data.bonusOff} label="Arcade bonus rounds" tip="A short arcade game for cash every third round" onClick={() => update((s) => ({ ...s, bonusOff: !s.bonusOff }))} />
            <Toggle on={!data.quizOff} label="Pop quiz" tip="A silly balloon question for a small cash bonus" onClick={() => update((s) => ({ ...s, quizOff: !s.quizOff }))} />
            <p className="muted set-note">These apply to Campaign and Story runs. Challenges, Daily and Practice use their own rules.</p>
            {resetBtn('play')}
          </div>
        )}
        {tab === 'diff' && (
          <div className="opt-grid">
            <div className="set-presets">
              <b>Presets</b>
              <div className="seg">{DIF_PRESETS.map((p) => <button key={p.id} title={p.tip} className={Object.keys(p.v).every((k) => Math.abs((dif as any)[k] - (p.v as any)[k]) < 1e-6) ? 'on' : ''} onClick={() => { audio.play('click', 0.6); update((s) => ({ ...s, dif: { ...p.v } })); }}>{p.label}</button>)}</div>
              <small className="muted">Score multiplier: <b>×{fac}</b>{isDef ? ' (standard)' : fac < 1 ? ' (easier settings score less)' : ' (harder settings score more)'}</small>
            </div>
            {DIF_ROWS.map((r) => <Seg key={r.key} label={r.label} tip={r.tip} value={String(dif[r.key])} opts={r.opts.map((o) => ({ id: String(o.v), label: o.label }))} onPick={(v) => update((s) => ({ ...s, dif: { ...(s.dif ?? {}), [r.key]: Number(v) } }))} />)}
            <p className="muted set-note">These apply from the next map you start, on top of the Easy to Expert choice. Challenges, Daily and Practice always use their own rules. Your score is scaled by the multiplier above, so an easier setting cannot beat a standard best.</p>
            {resetBtn('diff')}
          </div>
        )}
        {tab === 'moments' && (
          <div className="opt-grid">
            <div className="set-presets">
              <b>Quick presets</b>
              <div className="seg">{PRESETS.map((p) => <button key={p.id} title={p.tip} className={presetMatches(p.id, data) ? 'on' : ''} aria-pressed={presetMatches(p.id, data)} onClick={() => { audio.play('click', 0.6); update(p.apply); }}>{p.label}</button>)}</div>
            </div>
            <Seg label="Moment frequency" tip="Moments share a cooldown, so two never fire at the same instant" value={freq} opts={FREQ} onPick={(v) => update((s) => ({ ...s, momFreq: v }))} />
            {freq !== 'off' && (
              <>
                <div className="set-presets"><b>Switch moments on or off</b>
                  <div className="seg">
                    <button onClick={() => update((s) => ({ ...s, momOff: [] }))}>All on</button>
                    <button onClick={() => update((s) => ({ ...s, momOff: MOMENTS.map((m) => m.id) }))}>All off</button>
                    <button onClick={() => update((s) => ({ ...s, momOff: HAZARDS }))}>Rewards only</button>
                  </div>
                </div>
                {MOMENTS.map((m) => <Toggle key={m.id} on={!off.has(m.id)} label={`${m.icon}  ${m.name}${HAZARDS.includes(m.id) ? '  (hazard)' : ''}`} tip={m.blurb} onClick={() => flip(m.id)} />)}
                <Seg label="Reward size" tip="Scales cash from moments" value={data.rewardSize ?? 'normal'} opts={[{ id: 'small', label: 'Small' }, { id: 'normal', label: 'Normal' }, { id: 'big', label: 'Big' }]} onPick={(v) => update((s) => ({ ...s, rewardSize: v }))} />
                <Seg label="Combo bonus" tip="Cash for long pop streaks. Auto: Light on Easy, Very rare on Medium, Off on Hard and Expert. Classic is the old rich payout." value={data.comboPay ?? 'auto'} opts={[{ id: 'auto', label: 'Auto' }, { id: 'off', label: 'Off' }, { id: 'rare', label: 'Very rare' }, { id: 'light', label: 'Light' }, { id: 'classic', label: 'Classic' }]} onPick={(v) => update((s) => ({ ...s, comboPay: v as any }))} />
                <Seg label="Perfect Round medals" tip="Permanent per-round bonus for a leak-free round with a big combo. Auto: Light on Easy, otherwise off." value={data.perfectMedals ?? 'auto'} opts={[{ id: 'auto', label: 'Auto' }, { id: 'off', label: 'Off' }, { id: 'on', label: 'Classic' }]} onPick={(v) => update((s) => ({ ...s, perfectMedals: v as any }))} />
                <Seg label="Tap forgiveness" tip="How close a tap must be to hit a moment" value={data.tapForgive ?? 'normal'} opts={[{ id: 'small', label: 'Precise' }, { id: 'normal', label: 'Normal' }, { id: 'large', label: 'Generous' }]} onPick={(v) => update((s) => ({ ...s, tapForgive: v }))} />
                <Seg label="Auto-collect orchard crates" tip="Orchards pay 70% of a crate if you leave it for 8 seconds, so you never lose it" value={data.autoPick ?? 'off'} opts={[{ id: 'off', label: 'Off' }, { id: 'on', label: 'On' }]} onPick={(v) => update((s) => ({ ...s, autoPick: v }))} />
                <Seg label="Warning time" tip="Notice before meteors, Sabotage and bosses" value={data.warnTime ?? 'normal'} opts={[{ id: 'short', label: 'Short' }, { id: 'normal', label: 'Normal' }, { id: 'long', label: 'Long' }]} onPick={(v) => update((s) => ({ ...s, warnTime: v }))} />
                <Toggle on={!!data.slowMo} label="Slow motion on new moments" tip="Briefly slows the game when a moment appears so you can react" onClick={() => update((s) => ({ ...s, slowMo: !s.slowMo }))} />
              </>
            )}
            {resetBtn('moments')}
          </div>
        )}
        {tab === 'display' && (
          <div className="opt-grid">
            <Toggle on={!!data.tapLarge} label="Larger tap targets" tip="Bigger buttons and a more forgiving tower tap" onClick={() => update((s) => ({ ...s, tapLarge: !s.tapLarge }))} />
            <Seg label="Floating numbers" tip="Cash and damage text over the field" value={data.floatText ?? 'all'} opts={[{ id: 'all', label: 'All' }, { id: 'key', label: 'Important' }, { id: 'off', label: 'Off' }]} onPick={(v) => update((s) => ({ ...s, floatText: v }))} />
            <Toggle on={!progress.tipsOff()} label="Hints and tips" tip="Pop-up hints during play" onClick={() => { progress.setTipsOff(!progress.tipsOff()); bump((n) => n + 1); }} />
            <button className="opt-row" onClick={() => { audio.play('click', 0.6); tips.reset(); progress.setTipsOff(false); bump((n) => n + 1); }}><span><b>Show tips again</b><small>Replays every hint and tip from the start (and turns hints on)</small></span><em>Replay</em></button>
            <Toggle on={!!data.bigText} label="Big text" tip="Makes text larger across the game" onClick={() => update((s) => ({ ...s, bigText: !s.bigText }))} />
            <Toggle on={!!data.calmColors} label="Calm colors" tip="Softer, less saturated colors" onClick={() => update((s) => ({ ...s, calmColors: !s.calmColors }))} />
            <Toggle on={!!data.reduceMotion} label="Reduce motion" tip="Fewer shakes, flashes and particle effects" onClick={() => update((s) => ({ ...s, reduceMotion: !s.reduceMotion }))} />
            <Toggle on={data.haptics !== false} label="Haptics" tip="Short vibrations on phones" onClick={() => update((s) => ({ ...s, haptics: s.haptics === false }))} />
            <Toggle on={!off.has('combo')} label="Combo meter" tip="The streak bar on the game screen" onClick={() => flip('combo')} />
            <Toggle on={!off.has('twist') && !off.has('forecast')} label="Twist and forecast tags" tip="Tags on the next-round card" onClick={() => update((s) => { const o = new Set(s.momOff ?? []); const hide = !(o.has('twist') && o.has('forecast')); if (hide) { o.add('twist'); o.add('forecast'); } else { o.delete('twist'); o.delete('forecast'); } return { ...s, momOff: [...o] }; })} />
            {resetBtn('display')}
          </div>
        )}
        {tab === 'sound' && (
          <div className="opt-grid">
            <Toggle on={data.sfx} label="Sound effects" tip="Pops, coins, alerts" onClick={() => update((s) => ({ ...s, sfx: !s.sfx }))} />
            <Toggle on={data.music} label="Music" tip="Background music on each map" onClick={() => update((s) => ({ ...s, music: !s.music }))} />
          </div>
        )}
        {tab === 'data' && <div className="opt-grid">
          <div className="set-presets"><b>Profiles</b>
            {[['casual', 'Casual'], ['hardcore', 'Hardcore']].map(([id, name]) => (
              <div className="seg" key={id}>
                <button disabled={!profs[id]} onClick={() => { audio.play('click', 0.6); loadProf(id); }}>{profs[id] ? `Load ${name}` : `${name} (empty)`}</button>
                <button onClick={() => { audio.play('click', 0.6); saveProf(id); }}>{profs[id] ? 'Overwrite' : 'Save current'}</button>
              </div>
            ))}
            <small className="muted">A profile stores your gameplay, difficulty, moments and display choices so you can swap with one tap.</small>
          </div>
          {extra ?? <p className="muted set-note">Backup and reset are on the title screen settings.</p>}</div>}
      </div>
    </div>
  );
}
