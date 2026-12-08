import { TOTAL_LEVELS } from '../../shared/levels';
import { comparePassAndPlayResults, formatDurationMs } from '../../shared/scoring';
import type {
  FailureReason,
  GameMode,
  PassAndPlayPlayerResult,
} from '../../shared/types';
import { OopsDodoArt, VictoryTrophyArt } from '../components/DodoArt';

type FailureOverlayProps = {
  level: number;
  maxNumber: number;
  targetNumber: number;
  progress: number;
  elapsedMs: number;
  failureReason: FailureReason | null;
  failedTappedNumber: number | null;
  onRestart: () => void;
  onLevelsOrMenu: () => void;
};

export const FailureOverlay = ({
  level,
  maxNumber,
  targetNumber,
  progress,
  elapsedMs,
  failureReason,
  failedTappedNumber,
  onRestart,
  onLevelsOrMenu,
}: FailureOverlayProps) => {
  const reasonText =
    failureReason === 'wrong_number'
      ? `Wrong number! You tapped ${failedTappedNumber ?? '?'}.`
      : failureReason === 'early_number_tap'
        ? `Tap the DODO button 4 times before tapping #${failedTappedNumber ?? '?'}!`
        : 'Missed the beat! Time ran out.';

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="animate-dodo-pop dodo-bg w-full max-w-sm rounded-3xl border-4 border-rose-400/50 p-5 text-center text-white shadow-2xl">
        <div className="text-3xl font-black text-rose-400 tracking-tight">
          Oops!
        </div>
        <div className="text-xs font-black uppercase tracking-widest text-amber-300 mt-0.5">
          You lost the rhythm!
        </div>

        <div className="flex justify-center my-2">
          <OopsDodoArt />
        </div>

        <div className="bg-purple-900/75 border border-purple-400/30 rounded-2xl p-3.5 mb-4 space-y-2">
          <p className="text-sm font-extrabold text-rose-200">{reasonText}</p>
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="bg-purple-950/70 rounded-xl p-2">
              <div className="text-[10px] font-bold text-purple-300 uppercase">
                Needed
              </div>
              <div className="text-lg font-black text-amber-300">
                #{targetNumber}
              </div>
            </div>
            <div className="bg-purple-950/70 rounded-xl p-2">
              <div className="text-[10px] font-bold text-purple-300 uppercase">
                Progress
              </div>
              <div className="text-lg font-black text-white">
                {progress}/{maxNumber}
              </div>
            </div>
            <div className="bg-purple-950/70 rounded-xl p-2">
              <div className="text-[10px] font-bold text-purple-300 uppercase">
                Survived
              </div>
              <div className="text-lg font-black text-sky-300">
                {formatDurationMs(elapsedMs)}
              </div>
            </div>
          </div>
          <p className="text-[11px] font-bold text-purple-200/90">
            Level {level} restarts from number 1!
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="dodo-btn-gold w-full py-3.5 rounded-full text-slate-950 font-black text-lg cursor-pointer hover:brightness-105"
          >
            ↻ Try Again (From 1)
          </button>
          <button
            type="button"
            onClick={onLevelsOrMenu}
            className="dodo-btn-purple w-full py-2.5 rounded-full text-white font-extrabold text-sm cursor-pointer"
          >
            Back to Menu
          </button>
        </div>
      </div>
    </div>
  );
};

type VictoryOverlayProps = {
  mode: GameMode;
  level: number;
  maxNumber: number;
  elapsedMs: number;
  accuracy: number;
  isNewRecord: boolean;
  reducedMotion: boolean;
  onNextLevel: () => void;
  onReplay: () => void;
  onShareResult: () => void;
  onOpenLeaderboard: () => void;
  onMainMenu: () => void;
};

const CONFETTI_COLORS = [
  '#fde047',
  '#4ade80',
  '#38bdf8',
  '#fb7185',
  '#a78bfa',
];

export const VictoryOverlay = ({
  mode,
  level,
  maxNumber,
  elapsedMs,
  accuracy,
  isNewRecord,
  reducedMotion,
  onNextLevel,
  onReplay,
  onShareResult,
  onOpenLeaderboard,
  onMainMenu,
}: VictoryOverlayProps) => {
  const hasNextLevel = mode === 'practice' && level < TOTAL_LEVELS;

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden">
      {!reducedMotion ? (
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          {Array.from({ length: 18 }, (_, idx) => (
            <span
              key={idx}
              className="animate-dodo-confetti absolute top-0 w-2.5 h-3.5 rounded-xs"
              style={{
                left: `${5 + ((idx * 5.2) % 90)}%`,
                backgroundColor:
                  CONFETTI_COLORS[idx % CONFETTI_COLORS.length] ?? '#fde047',
                animationDelay: `${(idx % 6) * 0.12}s`,
              }}
            />
          ))}
        </div>
      ) : null}

      <div className="animate-dodo-pop dodo-bg relative w-full max-w-sm rounded-3xl border-4 border-amber-300/60 p-5 text-center text-white shadow-2xl">
        <div className="inline-block px-4 py-1 rounded-full bg-amber-300 text-slate-950 text-xs font-black uppercase tracking-wider mb-1">
          Dodo Master!
        </div>
        <h2 className="text-2xl font-black text-white">You Did It!</h2>
        <p className="text-xs font-bold text-purple-200 mt-0.5">
          Level {level} Complete • Numbers 1 – {maxNumber}
        </p>

        <div className="flex justify-center my-2">
          <VictoryTrophyArt />
        </div>

        {isNewRecord ? (
          <div className="inline-block px-3 py-0.5 rounded-full bg-emerald-500 text-white text-xs font-black mb-2">
            ★ New Personal Record!
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2.5 mb-4">
          <div className="bg-purple-900/75 border border-purple-400/25 rounded-2xl p-3">
            <div className="text-[11px] font-bold text-purple-200">Time</div>
            <div className="text-xl font-black text-amber-300">
              {formatDurationMs(elapsedMs)}
            </div>
          </div>
          <div className="bg-purple-900/75 border border-purple-400/25 rounded-2xl p-3">
            <div className="text-[11px] font-bold text-purple-200">
              Accuracy
            </div>
            <div className="text-xl font-black text-emerald-300">
              {accuracy}%
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {mode === 'daily' ? (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="dodo-btn-gold w-full py-3.5 rounded-full text-slate-950 font-black text-base cursor-pointer"
            >
              View Daily Leaderboard →
            </button>
          ) : hasNextLevel ? (
            <button
              type="button"
              onClick={onNextLevel}
              className="dodo-btn-gold w-full py-3.5 rounded-full text-slate-950 font-black text-base cursor-pointer"
            >
              Next Level (Lv {level + 1}) →
            </button>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onReplay}
              className="dodo-btn-green py-2.5 rounded-full text-white font-black text-sm cursor-pointer"
            >
              Replay
            </button>
            <button
              type="button"
              onClick={onShareResult}
              className="dodo-btn-purple py-2.5 rounded-full text-white font-black text-sm cursor-pointer"
            >
              Share Result
            </button>
          </div>

          <button
            type="button"
            onClick={onMainMenu}
            className="w-full py-2.5 rounded-full bg-purple-950/70 border border-purple-400/25 text-purple-100 font-extrabold text-sm cursor-pointer hover:bg-purple-900"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};

type PassAndPlayHandoffProps = {
  p1Result: PassAndPlayPlayerResult;
  onStartPlayer2: () => void;
  onQuit: () => void;
};

export const PassAndPlayHandoffOverlay = ({
  p1Result,
  onStartPlayer2,
  onQuit,
}: PassAndPlayHandoffProps) => {
  return (
    <div className="fixed inset-0 z-40 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="animate-dodo-pop dodo-bg w-full max-w-sm rounded-3xl border-4 border-purple-300/50 p-5 text-center text-white shadow-2xl">
        <div className="text-xs font-black uppercase tracking-wider text-amber-300">
          Pass &amp; Play • Turn Complete
        </div>
        <h2 className="text-2xl font-black mt-1">
          {p1Result.completed ? 'Player 1 Cleared It!' : 'Player 1 Lost Rhythm!'}
        </h2>

        <div className="bg-purple-900/75 border border-purple-400/30 rounded-2xl p-3.5 my-4 grid grid-cols-2 gap-2">
          <div>
            <div className="text-[11px] font-bold text-purple-200">Progress</div>
            <div className="text-xl font-black text-white">
              {p1Result.progress}/{p1Result.maxNumber}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-bold text-purple-200">Time</div>
            <div className="text-xl font-black text-amber-300">
              {formatDurationMs(p1Result.elapsedMs)}
            </div>
          </div>
        </div>

        <p className="text-sm font-bold text-purple-100 mb-4">
          Hand the device to <span className="text-emerald-300 font-black">Player 2</span> for a fresh random board!
        </p>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onStartPlayer2}
            className="dodo-btn-green w-full py-3.5 rounded-full text-white font-black text-base cursor-pointer"
          >
            Player 2 Ready →
          </button>
          <button
            type="button"
            onClick={onQuit}
            className="py-2.5 rounded-full bg-purple-950/70 text-purple-200 font-bold text-sm cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};

type PassAndPlayWinnerProps = {
  p1: PassAndPlayPlayerResult;
  p2: PassAndPlayPlayerResult;
  onRematch: () => void;
  onMainMenu: () => void;
};

export const PassAndPlayWinnerOverlay = ({
  p1,
  p2,
  onRematch,
  onMainMenu,
}: PassAndPlayWinnerProps) => {
  const outcome = comparePassAndPlayResults(p1, p2);
  const headline =
    outcome === 'p1'
      ? 'Player 1 Wins!'
      : outcome === 'p2'
        ? 'Player 2 Wins!'
        : "It's a Tie!";

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="animate-dodo-pop dodo-bg w-full max-w-sm rounded-3xl border-4 border-amber-300/60 p-5 text-center text-white shadow-2xl">
        <div className="text-xs font-black uppercase tracking-wider text-amber-300">
          Pass &amp; Play Results • Level {p1.level}
        </div>
        <h2 className="text-2xl font-black mt-1">{headline}</h2>
        <div className="flex justify-center my-2">
          <VictoryTrophyArt />
        </div>

        <div className="space-y-2 mb-4 text-left">
          {[p1, p2].map((player, index) => {
            const isWinner =
              (index === 0 && outcome === 'p1') ||
              (index === 1 && outcome === 'p2');
            return (
              <div
                key={player.playerName}
                className={`rounded-2xl p-3 border flex items-center justify-between ${
                  isWinner
                    ? 'bg-amber-400/20 border-amber-300'
                    : 'bg-purple-900/70 border-purple-400/25'
                }`}
              >
                <div>
                  <div className="font-black text-sm">
                    {isWinner ? '👑 ' : ''}
                    {player.playerName}
                  </div>
                  <div className="text-xs font-bold text-purple-200">
                    {player.completed
                      ? `Completed (${player.accuracy}%)`
                      : `Reached ${player.progress}/${player.maxNumber}`}
                  </div>
                </div>
                <div className="text-base font-black text-amber-300">
                  {formatDurationMs(player.elapsedMs)}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRematch}
            className="dodo-btn-gold w-full py-3.5 rounded-full text-slate-950 font-black text-base cursor-pointer"
          >
            Play Rematch
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="dodo-btn-purple w-full py-2.5 rounded-full text-white font-extrabold text-sm cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
