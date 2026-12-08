import type {
  DailyChallengeConfig,
  LeaderboardEntry,
  PlayerStats,
} from '../../shared/types';
import { formatDurationMs } from '../../shared/scoring';
import { TOTAL_LEVELS } from '../../shared/levels';
import { IconSettings, PlayerAvatar } from '../components/DodoArt';
import { useUtcMidnightCountdown } from '../hooks/useCountdown';

type MainMenuScreenProps = {
  stats: PlayerStats;
  daily: DailyChallengeConfig;
  todayResult: LeaderboardEntry | null;
  totalPlayersToday: number;
  onStartDaily: () => void;
  onStartPractice: () => void;
  onStartPassAndPlay: () => void;
  onOpenLevels: () => void;
  onOpenLeaderboard: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
  onOpenHowToPlay: () => void;
};

export const MainMenuScreen = ({
  stats,
  daily,
  todayResult,
  totalPlayersToday,
  onStartDaily,
  onStartPractice,
  onStartPassAndPlay,
  onOpenLevels,
  onOpenLeaderboard,
  onOpenStats,
  onOpenSettings,
  onOpenHowToPlay,
}: MainMenuScreenProps) => {
  const countdown = useUtcMidnightCountdown();
  const completedCount = Object.keys(stats.completedLevels).length;
  const dailyDone = todayResult?.completed === true;

  return (
    <div className="dodo-bg min-h-screen w-full flex flex-col items-center px-4 py-5 text-white">
      <div className="w-full max-w-md flex flex-col gap-3.5">
        {/* Top Player Header */}
        <div className="flex items-center justify-between bg-purple-900/70 border border-purple-400/30 rounded-2xl px-3.5 py-2.5 shadow-lg">
          <button
            type="button"
            onClick={onOpenStats}
            className="flex items-center gap-3 text-left cursor-pointer group"
          >
            <PlayerAvatar size={46} />
            <div>
              <div className="font-black text-base text-white group-hover:text-amber-200 transition-colors">
                {stats.isAuthenticated ? `u/${stats.username}` : 'Guest Player'}
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <span>🔥 {stats.streak} day streak</span>
                <span className="text-purple-300">•</span>
                <span className="text-purple-200">
                  {completedCount}/{TOTAL_LEVELS} cleared
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="w-10 h-10 rounded-xl bg-purple-800/80 border border-purple-300/25 flex items-center justify-center text-purple-100 cursor-pointer hover:bg-purple-700"
          >
            <IconSettings className="w-5 h-5" />
          </button>
        </div>

        {/* Daily Challenge Primary Card */}
        <button
          type="button"
          onClick={onStartDaily}
          className="dodo-btn-gold w-full rounded-2xl px-4 py-3.5 text-left text-slate-950 cursor-pointer transition-transform hover:brightness-105"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-white/85 flex flex-col items-center justify-center shadow-sm shrink-0">
                <span className="text-[10px] font-black uppercase text-rose-600 leading-none">
                  UTC
                </span>
                <span className="text-lg font-black text-slate-900 leading-tight">
                  {daily.dateUtc.slice(8, 10)}
                </span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-xl leading-tight">
                    Daily Challenge
                  </span>
                  {dailyDone ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black uppercase">
                      Done
                    </span>
                  ) : null}
                </div>
                <div className="text-xs font-extrabold text-slate-900/80 mt-0.5">
                  Level {daily.level} (1–{daily.maxNumber}) •{' '}
                  {dailyDone && todayResult
                    ? `Your best: ${formatDurationMs(todayResult.elapsedMs)}`
                    : `Next in ${countdown}`}
                </div>
              </div>
            </div>
            <span className="text-xs font-black px-2.5 py-1 rounded-full bg-slate-950/15">
              {dailyDone ? 'Practice' : 'Play'} →
            </span>
          </div>
        </button>

        {/* Solo Practice Card */}
        <button
          type="button"
          onClick={onStartPractice}
          className="dodo-btn-green w-full rounded-2xl px-4 py-3.5 text-left text-white cursor-pointer transition-transform hover:brightness-105"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center text-2xl shrink-0">
                🎯
              </div>
              <div>
                <div className="font-black text-lg leading-tight">
                  Solo Practice
                </div>
                <div className="text-xs font-bold text-emerald-50/90">
                  Play Level {stats.unlockedLevel} with a fresh random board
                </div>
              </div>
            </div>
            <span className="text-sm font-black">Go →</span>
          </div>
        </button>

        {/* Pass & Play Card */}
        <button
          type="button"
          onClick={onStartPassAndPlay}
          className="dodo-btn-purple w-full rounded-2xl px-4 py-3.5 text-left text-white cursor-pointer transition-transform hover:brightness-110 border border-purple-400/30"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center text-2xl shrink-0">
                👥
              </div>
              <div>
                <div className="font-black text-lg leading-tight">
                  Pass &amp; Play
                </div>
                <div className="text-xs font-bold text-purple-200">
                  2 Players • Take turns on the same device
                </div>
              </div>
            </div>
            <span className="text-sm font-black text-purple-100">2P →</span>
          </div>
        </button>

        {/* Levels 1 - 19 Card */}
        <button
          type="button"
          onClick={onOpenLevels}
          className="w-full rounded-2xl px-4 py-3.5 text-left text-white cursor-pointer transition-transform hover:brightness-110 bg-gradient-to-b from-indigo-500 to-indigo-700 shadow-[0_4px_0_#312e81,0_8px_18px_rgba(0,0,0,0.3)] active:translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center text-2xl shrink-0">
                🏆
              </div>
              <div>
                <div className="font-black text-lg leading-tight">
                  Levels 1 – {TOTAL_LEVELS}
                </div>
                <div className="text-xs font-bold text-indigo-100">
                  Progress from 1–10 all the way to 1–100
                </div>
              </div>
            </div>
            <span className="text-xs font-black px-2.5 py-1 rounded-full bg-white/15">
              {stats.unlockedLevel}/{TOTAL_LEVELS}
            </span>
          </div>
        </button>

        {/* Bottom Utility Row */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="rounded-xl bg-purple-900/75 border border-purple-400/25 py-2.5 px-2 text-center cursor-pointer hover:bg-purple-800/80 transition-colors"
          >
            <div className="text-xs font-black text-amber-300">Leaderboard</div>
            <div className="text-[11px] font-bold text-purple-200">
              {totalPlayersToday} today
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            className="rounded-xl bg-purple-900/75 border border-purple-400/25 py-2.5 px-2 text-center cursor-pointer hover:bg-purple-800/80 transition-colors"
          >
            <div className="text-xs font-black text-sky-300">Your Stats</div>
            <div className="text-[11px] font-bold text-purple-200">
              {stats.bestTimeMs !== null
                ? formatDurationMs(stats.bestTimeMs)
                : 'No record'}
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="rounded-xl bg-purple-900/75 border border-purple-400/25 py-2.5 px-2 text-center cursor-pointer hover:bg-purple-800/80 transition-colors"
          >
            <div className="text-xs font-black text-emerald-300">
              How to Play
            </div>
            <div className="text-[11px] font-bold text-purple-200">
              Quick demo
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
