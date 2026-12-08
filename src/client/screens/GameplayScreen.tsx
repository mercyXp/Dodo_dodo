import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { showToast } from '@devvit/web/client';
import { generateBoardLayout } from '../../shared/board';
import {
  createInitialGameState,
  pauseGame,
  restartGameFromOne,
  resumeGame,
  selectTile,
  setPlaybackSpeed,
  setTempoBeforeStart,
  startGame,
  tapDodoButton,
  tickGameEngine,
  type GameEngineState,
} from '../../shared/engine';
import {
  PLAYBACK_SPEEDS,
  TEMPO_CONFIGS,
  getEffectiveBeatWindowMs,
  getLevelDefinition,
} from '../../shared/levels';
import { createRandomSeed } from '../../shared/rng';
import {
  computeAccuracy,
  formatClockMs,
  formatDurationMs,
} from '../../shared/scoring';
import type {
  DailyChallengeConfig,
  GameMode,
  GameSettings,
  PassAndPlayPlayerResult,
  PlayerStats,
  TempoId,
} from '../../shared/types';
import { dodoAudio } from '../audio/dodoAudio';
import { IconPause, IconVolume } from '../components/DodoArt';
import { NumberBoard } from '../components/NumberBoard';
import {
  FailureOverlay,
  PassAndPlayHandoffOverlay,
  PassAndPlayWinnerOverlay,
  VictoryOverlay,
} from './OutcomeModals';
import { SettingsModal } from './SettingsModal';

type GameplayScreenProps = {
  mode: GameMode;
  level: number;
  daily: DailyChallengeConfig;
  dailyAlreadyCompleted: boolean;
  stats: PlayerStats;
  subredditName: string;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onSubmitDaily: (
    engine: GameEngineState
  ) => Promise<{ isNewBest: boolean } | null>;
  onRecordPractice: (engine: GameEngineState) => Promise<void>;
  onSelectLevel: (nextLevel: number) => void;
  onOpenLeaderboard: () => void;
  onOpenHowToPlay: () => void;
  onExitToMenu: () => void;
};

const TEMPO_ORDER: readonly TempoId[] = ['slow', 'normal', 'fast'];

export const GameplayScreen = ({
  mode,
  level,
  daily,
  dailyAlreadyCompleted,
  stats,
  subredditName,
  settings,
  onUpdateSettings,
  onSubmitDaily,
  onRecordPractice,
  onSelectLevel,
  onOpenLeaderboard,
  onOpenHowToPlay,
  onExitToMenu,
}: GameplayScreenProps) => {
  const levelDef = getLevelDefinition(level);
  const [boardSeed, setBoardSeed] = useState<string>(() =>
    mode === 'daily' ? daily.seed : createRandomSeed()
  );
  const [engine, setEngine] = useState<GameEngineState>(() =>
    createInitialGameState(level, settings.tempo, settings.playbackSpeed)
  );
  const [subBeatIndex, setSubBeatIndex] = useState(0);
  const [beatRemainingPct, setBeatRemainingPct] = useState(100);
  const [isNewRecord, setIsNewRecord] = useState(false);

  const [passPlayerTurn, setPassPlayerTurn] = useState<1 | 2>(1);
  const [p1Result, setP1Result] = useState<PassAndPlayPlayerResult | null>(
    null
  );
  const [p2Result, setP2Result] = useState<PassAndPlayPlayerResult | null>(
    null
  );

  const submittedRunRef = useRef(false);

  const layout = useMemo(
    () => generateBoardLayout(level, boardSeed),
    [level, boardSeed]
  );

  const completedSet = useMemo(
    () => new Set<number>(engine.completedNumbers),
    [engine.completedNumbers]
  );

  const activeTempo = engine.phase === 'READY' ? settings.tempo : engine.tempo;

  useEffect(() => {
    dodoAudio.updateSettings(settings);
  }, [settings]);

  useEffect(() => {
    return () => {
      dodoAudio.stopBeatLoop();
    };
  }, []);

  const handleSettingsUpdate = useCallback(
    (next: GameSettings) => {
      onUpdateSettings(next);
      if (next.playbackSpeed !== engine.playbackSpeed) {
        setEngine((prev) => setPlaybackSpeed(prev, next.playbackSpeed));
      }
      if (engine.phase === 'READY' && next.tempo !== engine.tempo) {
        setEngine((prev) => setTempoBeforeStart(prev, next.tempo));
      }
    },
    [onUpdateSettings, engine.playbackSpeed, engine.phase, engine.tempo]
  );

  const finalizeRun = useCallback(
    (finalEngine: GameEngineState) => {
      if (submittedRunRef.current) return;
      submittedRunRef.current = true;

      const accuracy = computeAccuracy(
        finalEngine.correctTaps,
        finalEngine.wrongTaps
      );

      if (mode === 'pass_and_play') {
        const result: PassAndPlayPlayerResult = {
          playerName: passPlayerTurn === 1 ? 'Player 1' : 'Player 2',
          level,
          completed: finalEngine.phase === 'COMPLETED',
          progress: finalEngine.completedNumbers.length,
          maxNumber: finalEngine.maxNumber,
          elapsedMs: finalEngine.elapsedMs,
          correctTaps: finalEngine.correctTaps,
          wrongTaps: finalEngine.wrongTaps,
          accuracy,
          failureReason: finalEngine.failureReason,
        };
        if (passPlayerTurn === 1) {
          setP1Result(result);
        } else {
          setP2Result(result);
        }
        return;
      }

      if (mode === 'daily' && !dailyAlreadyCompleted) {
        void onSubmitDaily(finalEngine).then((res) => {
          if (res?.isNewBest) {
            setIsNewRecord(true);
          }
        });
      } else {
        const prevBest = stats.completedLevels[String(level)];
        if (
          finalEngine.phase === 'COMPLETED' &&
          (prevBest === undefined || finalEngine.elapsedMs < prevBest)
        ) {
          setIsNewRecord(true);
        }
        void onRecordPractice(finalEngine);
      }
    },
    [
      mode,
      passPlayerTurn,
      level,
      dailyAlreadyCompleted,
      onSubmitDaily,
      onRecordPractice,
      stats.completedLevels,
    ]
  );

  // Game tick loop during PLAYING
  useEffect(() => {
    if (engine.phase !== 'PLAYING') {
      return;
    }

    const timer = window.setInterval(() => {
      const now = performance.now();
      setEngine((prev) => {
        const next = tickGameEngine(prev, now);
        if (prev.phase === 'PLAYING' && next.phase === 'FAILED') {
          dodoAudio.stopBeatLoop();
          dodoAudio.playMissedBeat();
          window.setTimeout(() => finalizeRun(next), 0);
        }
        if (next.beatDeadlineMs !== null && next.phase === 'PLAYING') {
          const totalWindow = getEffectiveBeatWindowMs(
            next.tempo,
            next.playbackSpeed
          );
          const remaining = Math.max(0, next.beatDeadlineMs - now);
          setBeatRemainingPct(
            Math.max(0, Math.min(100, (remaining / totalWindow) * 100))
          );
        } else {
          setBeatRemainingPct(100);
        }
        return next;
      });
    }, 35);

    return () => window.clearInterval(timer);
  }, [engine.phase, finalizeRun]);

  const handleStart = useCallback(() => {
    submittedRunRef.current = false;
    setIsNewRecord(false);
    setSubBeatIndex(0);
    const now = performance.now();
    setEngine((prev) => {
      const synced = setPlaybackSpeed(
        setTempoBeforeStart(prev, settings.tempo),
        settings.playbackSpeed
      );
      return startGame(synced, now);
    });
    void dodoAudio.startBeatLoop(
      settings.tempo,
      (step) => {
        setSubBeatIndex(step);
      },
      levelDef.maxNumber
    );
  }, [settings.tempo, settings.playbackSpeed, levelDef.maxNumber]);

  const handleDodoTap = useCallback(() => {
    const now = performance.now();
    setEngine((prev) => {
      const next = tapDodoButton(prev, now);
      if (next.phase === 'FAILED') {
        dodoAudio.stopBeatLoop();
        dodoAudio.playMissedBeat();
        window.setTimeout(() => finalizeRun(next), 0);
      } else if (next.dodoTaps > prev.dodoTaps) {
        dodoAudio.playDodoTap(next.dodoTaps);
        if (next.dodoTaps === next.dodoTapsRequired) {
          void dodoAudio.speakNumber(next.targetNumber);
        }
      }
      return next;
    });
  }, [finalizeRun]);

  // Desktop/laptop shortcut: press Space (or D) to start or tap DODO 4 times,
  // while using the mouse/trackpad to click the target number tile.
  useEffect(() => {
    if (engine.phase !== 'READY' && engine.phase !== 'PLAYING') {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.code === 'Space' ||
        event.key === ' ' ||
        event.key === 'd' ||
        event.key === 'D'
      ) {
        event.preventDefault();
        if (event.repeat) return;
        if (event.code === 'Space' || event.key === ' ') {
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
        }
        if (engine.phase === 'READY') {
          handleStart();
        } else if (engine.phase === 'PLAYING') {
          handleDodoTap();
        }
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [engine.phase, handleStart, handleDodoTap]);

  const handleSelectTile = useCallback(
    (value: number) => {
      const now = performance.now();
      setEngine((prev) => {
        const next = selectTile(prev, value, now);
        if (next.phase === 'COMPLETED') {
          dodoAudio.stopBeatLoop();
          dodoAudio.playVictory();
          window.setTimeout(() => finalizeRun(next), 0);
        } else if (next.phase === 'FAILED') {
          dodoAudio.stopBeatLoop();
          if (next.failureReason === 'missed_beat') {
            dodoAudio.playMissedBeat();
          } else {
            dodoAudio.playWrongTap();
          }
          window.setTimeout(() => finalizeRun(next), 0);
        } else if (next.targetNumber > prev.targetNumber) {
          dodoAudio.stopSpokenNumber();
          dodoAudio.playCorrectTap(value);
        }
        return next;
      });
    },
    [finalizeRun]
  );

  const handlePause = () => {
    dodoAudio.stopBeatLoop();
    setEngine((prev) => pauseGame(prev, performance.now()));
  };

  const handleResume = () => {
    const now = performance.now();
    setEngine((prev) =>
      resumeGame(prev, now, settings.tempo, settings.playbackSpeed)
    );
    void dodoAudio.startBeatLoop(
      settings.tempo,
      (step) => {
        setSubBeatIndex(step);
      },
      levelDef.maxNumber
    );
  };

  const handleRestart = () => {
    dodoAudio.stopBeatLoop();
    submittedRunRef.current = false;
    setIsNewRecord(false);
    setBeatRemainingPct(100);
    setSubBeatIndex(0);
    if (mode !== 'daily') {
      setBoardSeed(createRandomSeed());
    }
    setEngine((prev) =>
      restartGameFromOne({
        ...prev,
        tempo: settings.tempo,
        playbackSpeed: settings.playbackSpeed,
      })
    );
  };

  const handleStartPlayer2 = () => {
    dodoAudio.stopBeatLoop();
    submittedRunRef.current = false;
    setPassPlayerTurn(2);
    setBoardSeed(createRandomSeed());
    setBeatRemainingPct(100);
    setSubBeatIndex(0);
    setEngine(
      createInitialGameState(level, settings.tempo, settings.playbackSpeed)
    );
  };

  const handleRematch = () => {
    dodoAudio.stopBeatLoop();
    submittedRunRef.current = false;
    setPassPlayerTurn(1);
    setP1Result(null);
    setP2Result(null);
    setBoardSeed(createRandomSeed());
    setBeatRemainingPct(100);
    setSubBeatIndex(0);
    setEngine(
      createInitialGameState(level, settings.tempo, settings.playbackSpeed)
    );
  };

  const handleShareResult = async () => {
    const accuracy = computeAccuracy(engine.correctTaps, engine.wrongTaps);
    const label =
      mode === 'daily'
        ? `Daily Challenge (${daily.dateUtc})`
        : `Level ${level}`;
    const text = `🐦 DODO DODO • ${label} (1–${levelDef.maxNumber})\n⏱️ Time: ${formatDurationMs(engine.elapsedMs)} | 🎯 Accuracy: ${accuracy}%\nCan you keep the rhythm in r/${subredditName}?`;

    try {
      await navigator.clipboard.writeText(text);
      showToast('Result copied! Paste it in the comments below.');
    } catch {
      showToast(
        `Dodo Master! ${formatDurationMs(engine.elapsedMs)} • ${accuracy}% accuracy`
      );
    }
  };

  const toggleMute = () => {
    handleSettingsUpdate({
      ...settings,
      soundEnabled: !settings.soundEnabled,
    });
  };

  const cyclePlaybackSpeed = () => {
    const idx = PLAYBACK_SPEEDS.indexOf(settings.playbackSpeed);
    const nextSpeed =
      PLAYBACK_SPEEDS[(idx + 1) % PLAYBACK_SPEEDS.length] ?? 1;
    handleSettingsUpdate({
      ...settings,
      playbackSpeed: nextSpeed,
    });
  };

  const beatStep = subBeatIndex % 4;
  const barColorClass =
    beatRemainingPct > 50
      ? 'bg-emerald-400'
      : beatRemainingPct > 25
        ? 'bg-amber-300'
        : 'bg-rose-500';

  const modeBadge =
    mode === 'daily'
      ? `Daily • 1–${levelDef.maxNumber}`
      : mode === 'pass_and_play'
        ? `Player ${passPlayerTurn} • Lv ${level}`
        : `Level ${level} • 1–${levelDef.maxNumber}`;

  return (
    <div className="dodo-bg min-h-screen w-full flex flex-col items-center justify-between px-3 py-3.5 text-white">
      {/* Top HUD */}
      <div className="w-full max-w-[520px] flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={engine.phase === 'PLAYING' ? handlePause : onExitToMenu}
            aria-label={
              engine.phase === 'PLAYING' ? 'Pause game' : 'Back to menu'
            }
            className="w-10 h-10 rounded-full bg-purple-900/80 border border-purple-400/30 flex items-center justify-center cursor-pointer hover:bg-purple-800 shrink-0"
          >
            {engine.phase === 'PLAYING' ? (
              <IconPause className="w-5 h-5" />
            ) : (
              <span className="font-black text-sm">✕</span>
            )}
          </button>

          <div className="flex items-center gap-2 bg-purple-900/80 border border-purple-400/30 rounded-full px-3.5 py-1.5">
            <span className="text-xs font-black text-amber-300">⏱</span>
            <span className="text-sm font-black tabular-nums">
              {formatClockMs(engine.elapsedMs)}
            </span>
            <span className="text-purple-400">|</span>
            <span className="text-xs font-extrabold text-purple-100">
              {modeBadge}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={cyclePlaybackSpeed}
              aria-label="Change playback speed"
              title="Playback speed (preserves progress)"
              className="h-10 px-2.5 rounded-full bg-purple-900/80 border border-purple-400/30 text-xs font-black text-amber-300 cursor-pointer hover:bg-purple-800"
            >
              {settings.playbackSpeed}x
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="w-10 h-10 rounded-full bg-purple-900/80 border border-purple-400/30 flex items-center justify-center cursor-pointer hover:bg-purple-800"
            >
              <IconVolume muted={!settings.soundEnabled} className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Visual Rhythm Beat Bar */}
        <div className="bg-purple-950/80 border border-purple-400/25 rounded-2xl px-3 py-2">
          <div className="flex items-center justify-between text-[11px] font-black mb-1.5">
            <div className="flex items-center gap-1.5">
              {(['Do', 'do', 'Do-do', 'COUNT!'] as const).map((word, idx) => {
                const active =
                  engine.phase === 'PLAYING' && beatStep === idx;
                return (
                  <span
                    key={word}
                    className={`px-2 py-0.5 rounded-full transition-colors ${
                      active
                        ? 'bg-amber-300 text-slate-950'
                        : 'bg-purple-900/70 text-purple-300/80'
                    }`}
                  >
                    {word}
                  </span>
                );
              })}
            </div>
            <span className="text-purple-200">
              {engine.phase === 'READY'
                ? 'Choose speed & press START'
                : engine.dodoTaps < engine.dodoTapsRequired
                  ? `Tap DODO ${engine.dodoTaps}/${engine.dodoTapsRequired}`
                  : `Find #${engine.targetNumber}! (${engine.completedNumbers.length}/${engine.maxNumber})`}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-purple-900 overflow-hidden">
            <div
              className={`h-full transition-all duration-75 ${barColorClass}`}
              style={{
                width:
                  engine.phase === 'PLAYING' ? `${beatRemainingPct}%` : '100%',
              }}
            />
          </div>
        </div>
      </div>

      {/* Main Number Board */}
      <div className="w-full my-auto py-2 overflow-y-auto">
        <NumberBoard
          layout={layout}
          phase={engine.phase}
          tempo={activeTempo}
          targetNumber={engine.targetNumber}
          dodoTaps={engine.dodoTaps}
          dodoTapsRequired={engine.dodoTapsRequired}
          completedSet={completedSet}
          failedTappedNumber={engine.failedTappedNumber}
          subBeatIndex={subBeatIndex}
          onStart={handleStart}
          onDodoTap={handleDodoTap}
          onSelectTile={handleSelectTile}
        />
      </div>

      {/* Bottom Bar */}
      <div className="w-full max-w-[520px] flex flex-col items-center gap-2">
        {engine.phase === 'READY' ? (
          <div className="flex items-center gap-2 bg-purple-900/80 border border-purple-400/30 rounded-full p-1">
            {TEMPO_ORDER.map((tempoId) => {
              const cfg = TEMPO_CONFIGS[tempoId];
              const active = settings.tempo === tempoId;
              return (
                <button
                  key={tempoId}
                  type="button"
                  onClick={() =>
                    handleSettingsUpdate({ ...settings, tempo: tempoId })
                  }
                  className={`px-3.5 py-1.5 rounded-full text-xs font-black cursor-pointer transition-colors ${
                    active
                      ? 'bg-amber-300 text-slate-950'
                      : 'text-purple-200 hover:text-white'
                  }`}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="bg-purple-900/85 border border-purple-400/35 rounded-full px-5 py-2 flex items-center gap-3 shadow-lg">
          <span className="text-sm font-extrabold text-purple-100">
            Next Number:
          </span>
          <span className="w-9 h-9 rounded-full bg-amber-300 text-slate-950 font-black text-lg flex items-center justify-center shadow-[0_3px_0_#b45309]">
            {engine.targetNumber}
          </span>
          <span className="hidden sm:inline text-[11px] font-bold text-purple-200 border-l border-purple-400/30 pl-2.5">
            Key:{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-purple-950 text-amber-300 font-black">
              Space
            </kbd>{' '}
            ×4 → Click #{engine.targetNumber}
          </span>
        </div>
      </div>

      {/* Pause Overlay */}
      {engine.phase === 'PAUSED' ? (
        <SettingsModal
          isPauseMode={true}
          canChangeTempo={false}
          settings={settings}
          onUpdateSettings={handleSettingsUpdate}
          onClose={handleResume}
          onRestart={handleRestart}
          onQuit={onExitToMenu}
          onOpenHowToPlay={onOpenHowToPlay}
        />
      ) : null}

      {/* Standard Failure Overlay */}
      {engine.phase === 'FAILED' && mode !== 'pass_and_play' ? (
        <FailureOverlay
          level={level}
          maxNumber={engine.maxNumber}
          targetNumber={engine.targetNumber}
          progress={engine.completedNumbers.length}
          elapsedMs={engine.elapsedMs}
          failureReason={engine.failureReason}
          failedTappedNumber={engine.failedTappedNumber}
          onRestart={handleRestart}
          onLevelsOrMenu={onExitToMenu}
        />
      ) : null}

      {/* Standard Victory Overlay */}
      {engine.phase === 'COMPLETED' && mode !== 'pass_and_play' ? (
        <VictoryOverlay
          mode={mode}
          level={level}
          maxNumber={engine.maxNumber}
          elapsedMs={engine.elapsedMs}
          accuracy={computeAccuracy(engine.correctTaps, engine.wrongTaps)}
          isNewRecord={isNewRecord}
          reducedMotion={settings.reducedMotion}
          onNextLevel={() => onSelectLevel(level + 1)}
          onReplay={handleRestart}
          onShareResult={() => {
            void handleShareResult();
          }}
          onOpenLeaderboard={onOpenLeaderboard}
          onMainMenu={onExitToMenu}
        />
      ) : null}

      {/* Pass & Play Turn 1 Handoff */}
      {mode === 'pass_and_play' &&
      passPlayerTurn === 1 &&
      p1Result !== null &&
      p2Result === null ? (
        <PassAndPlayHandoffOverlay
          p1Result={p1Result}
          onStartPlayer2={handleStartPlayer2}
          onQuit={onExitToMenu}
        />
      ) : null}

      {/* Pass & Play Winner Summary */}
      {mode === 'pass_and_play' && p1Result !== null && p2Result !== null ? (
        <PassAndPlayWinnerOverlay
          p1={p1Result}
          p2={p2Result}
          onRematch={handleRematch}
          onMainMenu={onExitToMenu}
        />
      ) : null}
    </div>
  );
};
