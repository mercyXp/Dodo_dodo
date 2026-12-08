import { useState } from 'react';
import { LEVELS, TOTAL_LEVELS, getLevelDefinition } from '../../shared/levels';
import { formatDurationMs } from '../../shared/scoring';
import type { PlayerStats } from '../../shared/types';
import { IconBack, IconCheck, IconLock } from '../components/DodoArt';

type LevelSelectScreenProps = {
  stats: PlayerStats;
  modeLabel?: string;
  allowAllLevels?: boolean;
  onSelectLevel: (level: number) => void;
  onBack: () => void;
};

export const LevelSelectScreen = ({
  stats,
  modeLabel = 'Choose Level',
  allowAllLevels = false,
  onSelectLevel,
  onBack,
}: LevelSelectScreenProps) => {
  const [focusedLevel, setFocusedLevel] = useState<number>(stats.unlockedLevel);
  const completedCount = Object.keys(stats.completedLevels).length;
  const focusedDef = getLevelDefinition(focusedLevel);
  const focusedBest = stats.completedLevels[String(focusedLevel)];
  const progressPct = Math.round((completedCount / TOTAL_LEVELS) * 100);

  return (
    <div className="dodo-bg min-h-screen w-full flex flex-col items-center px-4 py-5 text-white">
      <div className="w-full max-w-md flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to main menu"
            className="w-10 h-10 rounded-full bg-purple-900/80 border border-purple-400/30 flex items-center justify-center cursor-pointer hover:bg-purple-800"
          >
            <IconBack className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-black tracking-tight">{modeLabel}</h1>
          <div className="w-10" />
        </div>

        {/* Progress Bar */}
        <div className="bg-purple-900/65 border border-purple-400/25 rounded-2xl p-3.5">
          <div className="flex items-center justify-between text-xs font-extrabold mb-2">
            <span className="text-purple-200">Your Progress</span>
            <span className="text-amber-300">
              {completedCount} / {TOTAL_LEVELS}
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-purple-950 overflow-hidden border border-purple-700/50">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-400 transition-all duration-300"
              style={{ width: `${Math.max(4, progressPct)}%` }}
            />
          </div>
        </div>

        {/* All 19 Levels Grid */}
        <div className="grid grid-cols-4 gap-2.5">
          {LEVELS.map((lvl) => {
            const unlocked = allowAllLevels || lvl.level <= stats.unlockedLevel;
            const bestMs = stats.completedLevels[String(lvl.level)];
            const isCompleted = bestMs !== undefined;
            const isSelected = focusedLevel === lvl.level;

            return (
              <button
                key={lvl.level}
                type="button"
                disabled={!unlocked}
                onClick={() => setFocusedLevel(lvl.level)}
                aria-label={`Level ${lvl.level}, numbers 1 to ${lvl.maxNumber}${unlocked ? '' : ', locked'}`}
                className={`relative rounded-2xl py-3 px-1 flex flex-col items-center justify-center transition-all ${
                  unlocked
                    ? isSelected
                      ? 'dodo-btn-gold text-slate-950 ring-3 ring-white scale-[1.03] cursor-pointer'
                      : 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 shadow-[0_4px_0_#b45309] cursor-pointer hover:brightness-105'
                    : 'bg-purple-950/80 border border-purple-700/40 text-purple-400/60 cursor-not-allowed'
                }`}
              >
                {isCompleted ? (
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-white">
                    <IconCheck className="w-3 h-3" />
                  </span>
                ) : null}

                <span className="text-lg font-black leading-none">
                  {lvl.maxNumber}
                </span>
                <span
                  className={`text-[10px] font-extrabold mt-1 ${
                    unlocked ? 'text-slate-900/75' : 'text-purple-400/50'
                  }`}
                >
                  {unlocked ? (
                    `Lv ${lvl.level}`
                  ) : (
                    <IconLock className="w-3.5 h-3.5 mx-auto" />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Level Footer Bar */}
        <div className="bg-purple-900/80 border border-purple-400/30 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-amber-300 text-lg">★</span>
              <span className="font-black text-base">
                Level {focusedDef.level} of {TOTAL_LEVELS}
              </span>
            </div>
            <div className="text-xs font-bold text-purple-200 mt-0.5">
              Numbers: 1 – {focusedDef.maxNumber} •{' '}
              {focusedBest !== undefined
                ? `Best: ${formatDurationMs(focusedBest)}`
                : focusedDef.name}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectLevel(focusedDef.level)}
            className="dodo-btn-green px-5 py-2.5 rounded-full font-black text-sm text-white shrink-0 cursor-pointer hover:brightness-105"
          >
            Play →
          </button>
        </div>
      </div>
    </div>
  );
};
