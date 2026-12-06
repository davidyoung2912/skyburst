import { TipHost } from './ui/TipHost';
import { ScrollHints } from './ui/ScrollHints';
import { gstats } from './ui/gamestats';
import React, { useCallback, useState } from 'react';
import { audio } from './game/audio';
import { Difficulty } from './game/types';
import { MapLength } from './game/maps';
import { Title } from './ui/Title';
import { MapSelect } from './ui/MapSelect';
import { GameScreen } from './ui/GameScreen';
import { Almanac } from './ui/Almanac';
import { load, save, Save, waveSetOf } from './ui/store';
import { Briefing } from './ui/Briefing';
import { setMapSet } from './game/maps';
import { ArcadeScreen } from './arcade/ArcadeScreen';
import { Toasts } from './ui/Toasts';
import type { PlayMode } from './game/mission';
import { dailyChallenge } from './ui/progress';
import { InfoScreen } from './ui/InfoScreens';
import { ChallengeScreen } from './ui/ChallengeScreen';
import { StoryScreen } from './ui/StoryScreen';
import { MapEditor } from './ui/MapEditor';
import { Loader } from './ui/Loader';
import { installDragScroll } from './ui/rowDrag';
import { warmThumbsGently } from './ui/MapSelect';
import { LARGE_MAPS } from './game/maps';
import { CUSTOM_BASE } from './game/types';
import type { ChalRun } from './ui/GameScreen';

type Screen = { id: 'brief'; map: number; diff: Difficulty['id']; len?: MapLength; mode?: PlayMode } | { id: 'title' } | { id: 'story'; ch?: number } | { id: 'maps'; tab?: number } | { id: 'editor'; mapId?: number; theme?: number } | { id: 'almanac' } | { id: 'guide'; focus?: string } | { id: 'td' } | { id: 'history' } | { id: 'arcade' } | { id: 'challenges' } | { id: 'game'; from?: Screen; story?: boolean; map: number; diff: Difficulty['id']; key: number; wild?: string; daily?: string; mode?: PlayMode; waveSet?: number; chal?: ChalRun; len?: MapLength; preset?: { rule?: string; enemy?: string; ids?: string[] }; practice?: boolean; load?: import('./game/roundsave').RoundSave };

export default function App() {
  const [booted, setBooted] = useState(false);
  const bootDone = useCallback(() => setBooted(true), []);
  const screenRef = React.useRef<Screen>({ id: 'title' });
  const [screen, setScreen] = useState<Screen>({ id: 'title' });
  const [data, setData] = useState<Save>(() => {
    const d = load();
    setMapSet(d.mapSet ?? 0);
    audio.setSfx(d.sfx); audio.setMusic(d.music);
    return d;
  });
  const update = useCallback((fn: (s: Save) => Save) => {
    setData((prev) => { const n = fn(prev); setMapSet(n.mapSet ?? 0); save(n); audio.setSfx(n.sfx); audio.setMusic(n.music); return n; });
  }, []);

  const go = (s: Screen) => {
    gstats.setCtx(s.id === 'game' ? (s.chal ? 'challenge' : s.daily ? 'daily' : 'campaign') : s.id);
    audio.init();
    audio.play('click');
    if (s.id !== 'game') audio.startMusic({ root: 60, tempo: 104, scale: [0, 2, 4, 7, 9] });
    setScreen(s);
  };

  React.useEffect(() => { installDragScroll(); }, []);
  React.useEffect(() => {
    if (!booted) return;
    // everything the loading screen used to wait for (map layouts, then their previews) now builds quietly while the title is up
    const ids = [...Array.from({ length: 50 }, (_, i) => i), ...LARGE_MAPS.map((l) => l.id)];
    const stopThumbs = warmThumbsGently(ids, () => screenRef.current.id === 'game');
    return stopThumbs;
  }, [booted]);
  screenRef.current = screen;
  if (!booted) return <div className={'app' + (data.reduceMotion ? ' calm' : '')}><Loader onDone={bootDone} /></div>;
  return (
    <div className={'app' + (data.reduceMotion ? ' calm' : '') + (data.bigText ? ' big-text' : '') + (data.calmColors ? ' cb-safe' : '')}>
      <div className="screen" key={screen.id}>
      {screen.id === 'title' && <Title data={data} update={update} onPlay={() => go({ id: 'maps' })} onAlmanac={() => go({ id: 'almanac' })} onGuide={() => go({ id: 'guide' })} onPractice={() => go({ id: 'game', map: 0, diff: 'easy', key: Date.now(), len: 'quick', practice: true, from: screen })} onStory={() => go({ id: 'story' })} onTd={() => go({ id: 'td' })} onHistory={() => go({ id: 'history' })} onArcade={() => go({ id: 'arcade' })} onChallenge={() => go({ id: 'challenges' })}
        onDaily={(wild?: string) => { const d = dailyChallenge(); go({ id: 'game', map: d.map, diff: d.diff, key: Date.now(), daily: d.date, waveSet: d.waveSet, wild }); }} />}
      {screen.id === 'story' && <StoryScreen data={data} update={update} focus={screen.ch} onLoad={(s) => go({ id: 'game', map: s.map, diff: s.diff, key: Date.now(), waveSet: s.waveSet, story: true, load: s })} onBack={() => go({ id: 'title' })} onStart={(map, diff) => go({ id: 'game', map, diff, key: Date.now(), story: true })} />}
      {screen.id === 'challenges' && <ChallengeScreen data={data} update={update} onBack={() => go({ id: 'title' })} onStart={(map, diff, waveSet, chal) => go({ id: 'game', map, diff, key: Date.now(), waveSet, chal })} />}
      {(screen.id === 'guide' || screen.id === 'td' || screen.id === 'history') && <InfoScreen onPractice={() => go({ id: 'game', map: 0, diff: 'easy', key: Date.now(), len: 'quick', practice: true, from: screen })} onGo={(d) => go({ id: d } as any)} kind={screen.id} focus={screen.id === 'guide' ? screen.focus : undefined} onBack={() => go({ id: 'title' })} />}
      {screen.id === 'arcade' && <ArcadeScreen onBack={() => go({ id: 'title' })} />}
      {screen.id === 'editor' && <MapEditor mapId={screen.mapId} theme={screen.theme} onBack={() => go({ id: 'maps', tab: 10 })} onTest={(id) => go({ id: 'game', map: id, diff: 'easy', key: Date.now(), len: 'quick', practice: true, from: screen })} />}
      {screen.id === 'maps' && <MapSelect initialTab={screen.tab} onLoad={(s) => go({ id: 'game', map: s.map, diff: s.diff, key: Date.now(), len: s.len, mode: s.mode, waveSet: s.waveSet, load: s })} onEditor={(mapId, theme) => go({ id: 'editor', mapId, theme })} data={data} update={update} onBack={() => go({ id: 'title' })} onStart={(map, diff, len, mode) => { const bm = data.briefing ?? 'first'; const cl = !mode || mode === 'classic'; if (map < 50 && cl && bm !== 'never' && (bm === 'always' || !(data.medals[map]?.length))) go({ id: 'brief', map, diff, len, mode }); else go({ id: 'game', map, diff, key: Date.now(), len, mode }); }}
        onCode={(rc) => { if ((data.mapSet ?? 0) !== rc.mapSet) update((s) => ({ ...s, mapSet: rc.mapSet })); go({ id: 'game', map: rc.map, diff: rc.diff, key: Date.now(), len: rc.len, mode: rc.mode, waveSet: rc.waveSet, preset: { rule: rc.rule, enemy: rc.enemy, ids: rc.ids } }); }} />}
      {screen.id === 'brief' && <Briefing map={screen.map} diff={screen.diff} len={screen.len} waveSet={waveSetOf(data, screen.map, screen.diff)} pace={data.dif?.pace ?? 1} roundsMul={data.dif?.rounds ?? 1} onBack={() => go({ id: 'maps' })} onStart={() => go({ id: 'game', map: screen.map, diff: screen.diff, key: Date.now(), len: screen.len, mode: screen.mode })} />}
      {screen.id === 'almanac' && <Almanac onBack={() => go({ id: 'title' })} />}
      {screen.id === 'game' && (
        <GameScreen
          key={screen.key}
          mapIdx={screen.map}
          diff={screen.diff}
          daily={screen.daily}
          wild={screen.wild}
          chal={screen.chal}
          len={screen.len}
          mode={screen.mode}
          preset={screen.preset}
          practice={screen.practice}
          loadSave={screen.load}
          story={screen.story}
          waveOverride={screen.waveSet}
          data={data}
          update={update}
          onQuit={() => go(screen.practice && screen.map >= CUSTOM_BASE && screen.from?.id === 'editor' ? { id: 'editor', mapId: screen.map } : screen.practice && screen.from ? screen.from : screen.story ? { id: 'story', ch: Math.floor(screen.map / 5) } : screen.chal ? { id: 'challenges' } : screen.daily ? { id: 'title' } : screen.map >= CUSTOM_BASE ? (screen.practice ? { id: 'editor', mapId: screen.map } : { id: 'maps', tab: 10 }) : screen.map >= 500 ? { id: 'maps', tab: 0 } : { id: 'maps' })}
          onRestart={() => setScreen({ ...screen, key: Date.now() })}
          onNext={() => go({ id: 'game', map: screen.map >= CUSTOM_BASE ? screen.map : Math.min(49, screen.map + 1), diff: screen.diff, key: Date.now(), len: screen.len, story: screen.story })}
        />
      )}
      </div>
      <Toasts />
      <TipHost />
      <ScrollHints />
    </div>
  );
}
