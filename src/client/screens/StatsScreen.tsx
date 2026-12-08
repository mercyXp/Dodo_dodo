import { TOTAL_LEVELS } from '../../shared/levels';
import { computeAccuracy, formatDurationMs } from '../../shared/scoring';
import type { PlayerStats } from '../../shared/types';
import { IconBack, PlayerAvatar } from '../components/DodoArt';

type StatsScreenProps = {
  stats: PlayerStats;
  onBack: () => void;
};

export const StatsScreen = ({ stats, onBack }: StatsScreenProps) => {
  const completedCount = Object.keys(stats.completedLevels).length;
  const accuracy = computeAccuracy(stats.totalCorrectTaps, stats.totalWrongTaps);
  const progressPct = Math.round((completedCount / TOTAL_LEVELS) * 100);

  return (
    <div className="dodo-bg min-h-screen w-full flex flex-col items-center px-4 py-5 text-white">
      <div className="w-full max-w-md flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to main menu"
            className="w-10 h-10 rounded-full bg-purple-900/80 border border-purple-400/30 flex items-center justify-center cursor-pointer hover:bg-purple-800"
          >
            <IconBack className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-black">Your Statistics</h1>
          <div className="w-10" />
        </div>

        {/* Profile Summary */}
        <div className="bg-purple-900/75 border border-purple-400/30 rounded-3xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <PlayerAvatar size={56} />
            <div>
              <div className="text-lg font-black">
                {stats.isAuthenticated ? `u/${stats.username}` : 'Guest Player'}
              </div>
              <div className="text-xs font-extrabold text-amber-300">
                🔥 {stats.streak} day streak
              </div>
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-2xl bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-black">
            Lv {stats.unlockedLevel}/{TOTAL_LEVELS}
          </div>
        </div>

        {/* Stat Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-purple-900/70 border border-purple-400/25 rounded-2xl p-4 text-center">
            <div className="text-xs font-bold text-purple-200">Best Time</div>
            <div className="text-2xl font-black text-amber-300 mt-1">
              {stats.bestTimeMs !== null
                ? formatDurationMs(stats.bestTimeMs)
                : '—'}
            </div>
          </div>

          <div className="bg-purple-900/70 border border-purple-400/25 rounded-2xl p-4 text-center">
            <div className="text-xs font-bold text-purple-200">
              Levels Completed
            </div>
            <div className="text-2xl font-black text-emerald-300 mt-1">
              {completedCount} / {TOTAL_LEVELS}
            </div>
          </div>

          <div className="bg-purple-900/70 border border-purple-400/25 rounded-2xl p-4 text-center">
            <div className="text-xs font-bold text-purple-200">
              Games Played
            </div>
            <div className="text-2xl font-black text-sky-300 mt-1">
              {stats.gamesPlayed}
            </div>
          </div>

          <div className="bg-purple-900/70 border border-purple-400/25 rounded-2xl p-4 text-center">
            <div className="text-xs font-bold text-purple-200">Accuracy</div>
            <div className="text-2xl font-black text-rose-300 mt-1">
              {accuracy}%
            </div>
          </div>
        </div>

        {/* Level Progress */}
        <div className="bg-purple-900/70 border border-purple-400/25 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-extrabold mb-2">
            <span className="text-purple-200">Level Progress</span>
            <span className="text-amber-300">
              {completedCount} / {TOTAL_LEVELS}
            </span>
          </div>
          <div className="h-3.5 w-full rounded-full bg-purple-950 overflow-hidden border border-purple-700/50">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-400"
              style={{ width: `${Math.max(4, progressPct)}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] font-bold text-purple-300 mt-1.5">
            <span>10</span>
            <span>55</span>
            <span>100</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="dodo-btn-purple w-full py-3.5 rounded-full text-white font-black text-base cursor-pointer"
        >
          Back
        </button>
      </div>
    </div>
  );
};
