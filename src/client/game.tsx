import './index.css';

import { showToast } from '@devvit/web/client';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { GameEngineState } from '../shared/engine';
import { DEFAULT_SETTINGS } from '../shared/levels';
import { formatDurationMs } from '../shared/scoring';
import type { GameMode, GameSettings } from '../shared/types';
import { dodoAudio } from './audio/dodoAudio';
import { useDevvitGameData } from './hooks/useDevvitGameData';
import { GameplayScreen } from './screens/GameplayScreen';
import { HowToPlayScreen } from './screens/HowToPlayScreen';
import { LeaderboardScreen } from './screens/LeaderboardScreen';
import { LevelSelectScreen } from './screens/LevelSelectScreen';
import { MainMenuScreen } from './screens/MainMenuScreen';
import { SettingsModal } from './screens/SettingsModal';
import { StatsScreen } from './screens/StatsScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';

type ActiveScreen =
  | 'welcome'
  | 'menu'
  | 'levels'
  | 'pass_levels'
  | 'play'
  | 'leaderboard'
  | 'stats'
  | 'how_to_play';

export const App = () => {
  const {
    subredditName,
    daily,
    stats,
    todayResult,
    leaderboard,
    totalPlayersToday,
    submitDaily,
    recordPractice,
  } = useDevvitGameData();

  const [screen, setScreen] = useState<ActiveScreen>('menu');
  const [returnScreen, setReturnScreen] = useState<ActiveScreen>('menu');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [activeMode, setActiveMode] = useState<GameMode>('daily');
  const [activeLevel, setActiveLevel] = useState<number>(daily.level);

  useEffect(() => {
    dodoAudio.updateSettings(settings);
  }, [settings]);

  const startDaily = () => {
    setActiveMode('daily');
    setActiveLevel(daily.level);
    setScreen('play');
  };

  const startPracticeLevel = (level: number) => {
    setActiveMode('practice');
    setActiveLevel(level);
    setScreen('play');
  };

  const startPassAndPlayLevel = (level: number) => {
    setActiveMode('pass_and_play');
    setActiveLevel(level);
    setScreen('play');
  };

  const openHowToPlay = (from: ActiveScreen) => {
    setReturnScreen(from);
    setSettingsOpen(false);
    setScreen('how_to_play');
  };

  const handleSubmitDailyEngine = async (engine: GameEngineState) => {
    const res = await submitDaily({
      dateUtc: daily.dateUtc,
      level: daily.level,
      completed: engine.phase === 'COMPLETED',
      progress: engine.completedNumbers.length,
      maxNumber: engine.maxNumber,
      elapsedMs: Math.round(engine.elapsedMs),
      correctTaps: engine.correctTaps,
      wrongTaps: engine.wrongTaps,
      tempo: engine.tempo,
    });
    if (!res) return null;
    return { isNewBest: res.isNewBest };
  };

  const handleRecordPracticeEngine = async (engine: GameEngineState) => {
    await recordPractice({
      level: engine.level,
      completed: engine.phase === 'COMPLETED',
      elapsedMs: Math.round(engine.elapsedMs),
      correctTaps: engine.correctTaps,
      wrongTaps: engine.wrongTaps,
    });
  };

  const handleShareDailyResult = async () => {
    const resultText = todayResult
      ? `🐦 DODO DODO • ${daily.dateUtc} (Level ${daily.level}, 1–${daily.maxNumber})\n🏆 Rank #${todayResult.rank}/${totalPlayersToday} | ⏱️ ${formatDurationMs(todayResult.elapsedMs)} | 🎯 ${todayResult.accuracy}%\nPlay in r/${subredditName}!`
      : `🐦 DODO DODO • Daily Challenge (${daily.dateUtc})\nLevel ${daily.level} (1–${daily.maxNumber}) — Can you keep the rhythm in r/${subredditName}?`;

    try {
      await navigator.clipboard.writeText(resultText);
      showToast('Result copied! Paste it in the post comments.');
    } catch {
      showToast(
        todayResult
          ? `Rank #${todayResult.rank} • ${formatDurationMs(todayResult.elapsedMs)}`
          : `Daily Level ${daily.level} (1–${daily.maxNumber})`
      );
    }
  };

  const rootClass = settings.reducedMotion ? 'reduced-motion' : '';

  return (
    <div className={rootClass}>
      {screen === 'welcome' ? (
        <WelcomeScreen
          onPlay={() => setScreen('menu')}
          onHowToPlay={() => openHowToPlay('welcome')}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      ) : null}

      {screen === 'menu' ? (
        <MainMenuScreen
          stats={stats}
          daily={daily}
          todayResult={todayResult}
          totalPlayersToday={totalPlayersToday}
          onStartDaily={startDaily}
          onStartPractice={() => startPracticeLevel(stats.unlockedLevel)}
          onStartPassAndPlay={() => setScreen('pass_levels')}
          onOpenLevels={() => setScreen('levels')}
          onOpenLeaderboard={() => setScreen('leaderboard')}
          onOpenStats={() => setScreen('stats')}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenHowToPlay={() => openHowToPlay('menu')}
        />
      ) : null}

      {screen === 'levels' ? (
        <LevelSelectScreen
          stats={stats}
          modeLabel="Choose Level"
          onSelectLevel={startPracticeLevel}
          onBack={() => setScreen('menu')}
        />
      ) : null}

      {screen === 'pass_levels' ? (
        <LevelSelectScreen
          stats={stats}
          modeLabel="Pass & Play Level"
          allowAllLevels={true}
          onSelectLevel={startPassAndPlayLevel}
          onBack={() => setScreen('menu')}
        />
      ) : null}

      {screen === 'play' ? (
        <GameplayScreen
          key={`${activeMode}-${activeLevel}`}
          mode={activeMode}
          level={activeLevel}
          daily={daily}
          dailyAlreadyCompleted={todayResult?.completed === true}
          stats={stats}
          subredditName={subredditName}
          settings={settings}
          onUpdateSettings={setSettings}
          onSubmitDaily={handleSubmitDailyEngine}
          onRecordPractice={handleRecordPracticeEngine}
          onSelectLevel={startPracticeLevel}
          onOpenLeaderboard={() => setScreen('leaderboard')}
          onOpenHowToPlay={() => openHowToPlay('play')}
          onExitToMenu={() => setScreen('menu')}
        />
      ) : null}

      {screen === 'leaderboard' ? (
        <LeaderboardScreen
          daily={daily}
          stats={stats}
          todayResult={todayResult}
          leaderboard={leaderboard}
          totalPlayersToday={totalPlayersToday}
          onPlayDaily={startDaily}
          onShareResult={() => {
            void handleShareDailyResult();
          }}
          onBack={() => setScreen('menu')}
        />
      ) : null}

      {screen === 'stats' ? (
        <StatsScreen stats={stats} onBack={() => setScreen('menu')} />
      ) : null}

      {screen === 'how_to_play' ? (
        <HowToPlayScreen onDone={() => setScreen(returnScreen)} />
      ) : null}

      {settingsOpen ? (
        <SettingsModal
          isPauseMode={false}
          canChangeTempo={true}
          settings={settings}
          onUpdateSettings={setSettings}
          onClose={() => setSettingsOpen(false)}
          onOpenHowToPlay={() => openHowToPlay(screen)}
        />
      ) : null}
    </div>
  );
};

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
