import type { BoardLayout, GamePhase, TempoId, TileColor } from '../../shared/types';
import { getTempoConfig } from '../../shared/levels';

const TILE_COLOR_CLASSES: Record<TileColor, string> = {
  gold: 'bg-gradient-to-b from-amber-200 to-amber-400 text-slate-950 border-amber-600 shadow-[0_4px_0_#b45309]',
  sky: 'bg-gradient-to-b from-sky-200 to-sky-400 text-slate-950 border-sky-600 shadow-[0_4px_0_#0369a1]',
  mint: 'bg-gradient-to-b from-emerald-200 to-emerald-400 text-slate-950 border-emerald-600 shadow-[0_4px_0_#047857]',
  coral: 'bg-gradient-to-b from-rose-300 to-rose-500 text-white border-rose-700 shadow-[0_4px_0_#be123c]',
  violet: 'bg-gradient-to-b from-violet-300 to-violet-500 text-white border-violet-700 shadow-[0_4px_0_#5b21b6]',
  peach: 'bg-gradient-to-b from-orange-200 to-orange-400 text-slate-950 border-orange-600 shadow-[0_4px_0_#c2410c]',
  cyan: 'bg-gradient-to-b from-cyan-200 to-cyan-400 text-slate-950 border-cyan-600 shadow-[0_4px_0_#0e7490]',
};

type NumberBoardProps = {
  layout: BoardLayout;
  phase: GamePhase;
  tempo: TempoId;
  targetNumber: number;
  completedSet: ReadonlySet<number>;
  failedTappedNumber: number | null;
  subBeatIndex: number;
  onStart: () => void;
  onSelectTile: (value: number) => void;
};

export const NumberBoard = ({
  layout,
  phase,
  tempo,
  targetNumber,
  completedSet,
  failedTappedNumber,
  subBeatIndex,
  onStart,
  onSelectTile,
}: NumberBoardProps) => {
  const isDense = layout.cols >= 10;
  const isMedium = layout.cols >= 8 && layout.cols < 10;
  const tempoCfg = getTempoConfig(tempo);
  const beatStep = subBeatIndex % 4;

  const textSizeClass = isDense
    ? 'text-xs sm:text-sm'
    : isMedium
      ? 'text-sm sm:text-base'
      : layout.cols >= 6
        ? 'text-base sm:text-lg'
        : 'text-xl sm:text-2xl';

  const gapClass = isDense ? 'gap-1 sm:gap-1.5' : 'gap-1.5 sm:gap-2';

  const centerBeatLabel =
    phase === 'READY'
      ? 'START'
      : phase === 'COUNTING'
        ? 'DODO...'
        : beatStep === 0
          ? 'DO-'
          : beatStep === 1
            ? '-DO'
            : beatStep === 2
              ? 'DO-DO'
              : 'COUNT!';

  return (
    <div className="w-full max-w-[520px] mx-auto px-1">
      <div
        className={`grid w-full ${gapClass}`}
        style={{
          gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${layout.rows}, minmax(0, 1fr))`,
        }}
      >
        {/* Central DODO / START Hub */}
        <div
          style={{
            gridColumn: `${layout.centerColStart + 1} / span ${layout.centerColSpan}`,
            gridRow: `${layout.centerRowStart + 1} / span ${layout.centerRowSpan}`,
          }}
          className="flex items-center justify-center p-1 z-10"
        >
          {phase === 'READY' ? (
            <button
              type="button"
              onClick={onStart}
              aria-label="Start Dodo Dodo rhythm"
              className="dodo-btn-green animate-dodo-pulse w-full h-full min-h-[72px] rounded-full border-4 border-emerald-100 flex flex-col items-center justify-center cursor-pointer transition-transform hover:scale-[1.03]"
            >
              <span
                className={`${
                  isDense ? 'text-sm sm:text-lg' : 'text-lg sm:text-2xl'
                } font-black tracking-wide text-white leading-none drop-shadow-[0_2px_0_#14532d]`}
              >
                START
              </span>
              <span className="text-[10px] sm:text-xs font-extrabold text-emerald-50/95 uppercase mt-0.5">
                {tempoCfg.label} Beat
              </span>
            </button>
          ) : (
            <div
              className={`w-full h-full min-h-[72px] rounded-full border-4 flex flex-col items-center justify-center transition-transform duration-150 ${
                phase === 'COUNTING'
                  ? 'dodo-btn-orange border-amber-200 scale-105'
                  : beatStep === 3
                    ? 'dodo-btn-gold border-white scale-105 text-slate-950'
                    : 'dodo-btn-orange border-amber-200 text-white'
              }`}
            >
              <span
                className={`${
                  isDense ? 'text-xs sm:text-base' : 'text-base sm:text-xl'
                } font-black tracking-wide leading-none`}
              >
                {centerBeatLabel}
              </span>
              {phase === 'PLAYING' ? (
                <span className="text-[10px] sm:text-xs font-extrabold opacity-90 mt-0.5">
                  {completedSet.size}/{layout.maxNumber}
                </span>
              ) : null}
            </div>
          )}
        </div>

        {/* Scattered Number Tiles */}
        {layout.tiles.map((tile) => {
          const isCompleted = completedSet.has(tile.value);
          const isMissedTarget =
            phase === 'FAILED' && tile.value === targetNumber;
          const isWrongTap =
            phase === 'FAILED' && tile.value === failedTappedNumber;

          const colorClass = TILE_COLOR_CLASSES[tile.color];

          let stateClass = colorClass;
          if (isCompleted) {
            stateClass =
              'bg-emerald-950/55 text-emerald-300/45 border-emerald-500/25 shadow-none scale-90';
          } else if (isWrongTap) {
            stateClass =
              'bg-rose-600 text-white border-rose-200 shadow-[0_0_0_4px_rgba(244,63,94,0.55)] animate-dodo-shake z-20';
          } else if (isMissedTarget) {
            stateClass =
              'bg-amber-300 text-slate-950 border-white shadow-[0_0_16px_rgba(253,224,71,0.95)] scale-110 z-20';
          }

          return (
            <div
              key={tile.value}
              style={{
                gridColumn: `${tile.col + 1} / span 1`,
                gridRow: `${tile.row + 1} / span 1`,
                transform: `translate(${tile.offsetX * 100}%, ${tile.offsetY * 100}%)`,
              }}
              className="flex items-center justify-center aspect-square p-[2px]"
            >
              <button
                type="button"
                disabled={phase !== 'PLAYING' || isCompleted}
                onClick={() => onSelectTile(tile.value)}
                aria-label={`Number ${tile.value}`}
                className={`w-full h-full rounded-full border-2 font-black flex items-center justify-center transition-all duration-100 select-none ${textSizeClass} ${stateClass} ${
                  phase === 'PLAYING' && !isCompleted
                    ? 'cursor-pointer hover:scale-105 active:scale-90'
                    : 'cursor-default'
                }`}
              >
                {tile.value}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
