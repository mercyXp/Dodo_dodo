import { formatDurationMs } from '../../shared/scoring';
import type {
  DailyChallengeConfig,
  LeaderboardEntry,
  PlayerStats,
} from '../../shared/types';
import { IconBack, VictoryTrophyArt } from '../components/DodoArt';
import { useUtcMidnightCountdown } from '../hooks/useCountdown';

type LeaderboardScreenProps = {
  daily: DailyChallengeConfig;
  stats: PlayerStats;
  todayResult: LeaderboardEntry | null;
  leaderboard: LeaderboardEntry[];
  totalPlayersToday: number;
  onPlayDaily: () => void;
  onShareResult: () => void;
  onBack: () => void;
};

export const LeaderboardScreen = ({
  daily,
  stats,
  todayResult,
  leaderboard,
  totalPlayersToday,
  onPlayDaily,
  onShareResult,
  onBack,
}: LeaderboardScreenProps) => {
  const countdown = useUtcMidnightCountdown();

  return (
    <div className="dodo-bg min-h-screen w-full flex flex-col items-center px-4 py-5 text-white">
      <div className="w-full max-w-md flex flex-col gap-3.5">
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
          <div className="text-center">
            <h1 className="text-lg font-black leading-tight">Daily Challenge</h1>
            <div className="text-[11px] font-bold text-amber-300">
              {daily.dateUtc} UTC • Level {daily.level} (1–{daily.maxNumber})
            </div>
          </div>
          <div className="w-10" />
        </div>

        {/* Today's Result Card */}
        <div className="bg-purple-900/75 border border-purple-400/30 rounded-3xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 shrink-0 flex items-center justify-center">
              <VictoryTrophyArt />
            </div>
            <div>
              <div className="text-xs font-bold text-purple-200">
                Today&apos;s Result
              </div>
              {todayResult ? (
                <>
                  <div className="text-2xl font-black text-amber-300 leading-tight">
                    {todayResult.completed
                      ? formatDurationMs(todayResult.elapsedMs)
                      : `${todayResult.progress}/${todayResult.maxNumber}`}
                  </div>
                  <div className="text-xs font-extrabold text-emerald-300">
                    Rank #{todayResult.rank} of {totalPlayersToday} •{' '}
                    {todayResult.completed ? 'Completed' : 'In Progress'}
                  </div>
                </>
              ) : (
                <>
                  <div className="text-base font-black text-white">
                    Not played yet
                  </div>
                  <div className="text-xs font-bold text-purple-200">
                    Next puzzle in {countdown}
                  </div>
                </>
              )}
            </div>
          </div>

          {!todayResult?.completed ? (
            <button
              type="button"
              onClick={onPlayDaily}
              className="dodo-btn-gold px-4 py-2 rounded-full text-slate-950 font-black text-xs shrink-0 cursor-pointer"
            >
              Play
            </button>
          ) : null}
        </div>

        {/* Leaderboard List */}
        <div className="bg-purple-900/70 border border-purple-400/25 rounded-3xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-black text-base">Leaderboard</h2>
            <span className="text-xs font-bold text-purple-200">
              Top {Math.max(1, leaderboard.length)} • {totalPlayersToday}{' '}
              {totalPlayersToday === 1 ? 'player' : 'players'}
            </span>
          </div>

          {leaderboard.length === 0 ? (
            <div className="text-center py-6 text-sm font-bold text-purple-200">
              No scores recorded for {daily.dateUtc} yet. Be the first Dodo Master today!
            </div>
          ) : (
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {leaderboard.map((entry) => {
                const isSelf =
                  stats.isAuthenticated && entry.username === stats.username;
                const badgeClass =
                  entry.rank === 1
                    ? 'bg-amber-400 text-slate-950'
                    : entry.rank === 2
                      ? 'bg-slate-200 text-slate-950'
                      : entry.rank === 3
                        ? 'bg-orange-400 text-slate-950'
                        : 'bg-purple-800 text-purple-100';

                return (
                  <div
                    key={`${entry.username}-${entry.rank}`}
                    className={`flex items-center justify-between rounded-2xl px-3 py-2 border ${
                      isSelf
                        ? 'bg-amber-400/20 border-amber-300'
                        : 'bg-purple-950/60 border-purple-500/20'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-full text-xs font-black flex items-center justify-center shrink-0 ${badgeClass}`}
                      >
                        {entry.rank}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-black truncate">
                          u/{entry.username}
                          {isSelf ? ' (You)' : ''}
                        </div>
                        <div className="text-[11px] font-bold text-purple-200">
                          {entry.completed
                            ? `${entry.accuracy}% accuracy • ${entry.tempo}`
                            : `${entry.progress}/${entry.maxNumber} reached`}
                        </div>
                      </div>
                    </div>
                    <div className="text-sm font-black text-amber-300 shrink-0 ml-2">
                      {formatDurationMs(entry.elapsedMs)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Share + Reddit Comments Callout */}
        <div className="bg-purple-950/75 border border-purple-400/25 rounded-2xl p-3 text-center">
          <p className="text-xs font-bold text-purple-200 mb-2.5">
            Compare strategies &amp; post your time in the Reddit comments below! Next Daily Challenge in{' '}
            <span className="text-amber-300 font-black">{countdown}</span>.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onShareResult}
              className="dodo-btn-gold py-2.5 rounded-full text-slate-950 font-black text-sm cursor-pointer"
            >
              Share Result
            </button>
            <button
              type="button"
              onClick={onBack}
              className="dodo-btn-purple py-2.5 rounded-full text-white font-extrabold text-sm cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
