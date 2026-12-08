import { getLevelDefinition } from './levels.ts';
import { createSeededRng, shuffleArray } from './rng.ts';
import type { BoardLayout, BoardTile, TileColor } from './types.ts';

const TILE_COLORS: readonly TileColor[] = [
  'gold',
  'sky',
  'mint',
  'coral',
  'violet',
  'peach',
  'cyan',
];

type GridSpec = {
  cols: number;
  rows: number;
};

export const getGridSpecForMaxNumber = (maxNumber: number): GridSpec => {
  if (maxNumber <= 12) return { cols: 4, rows: 4 };
  if (maxNumber <= 20) return { cols: 6, rows: 4 };
  if (maxNumber <= 32) return { cols: 6, rows: 6 };
  if (maxNumber <= 44) return { cols: 8, rows: 6 };
  if (maxNumber <= 60) return { cols: 8, rows: 8 };
  if (maxNumber <= 76) return { cols: 8, rows: 10 };
  if (maxNumber <= 96) return { cols: 10, rows: 10 };
  return { cols: 10, rows: 12 };
};

export const isInsideCenterHub = (
  row: number,
  col: number,
  centerRowStart: number,
  centerRowSpan: number,
  centerColStart: number,
  centerColSpan: number
): boolean => {
  return (
    row >= centerRowStart &&
    row < centerRowStart + centerRowSpan &&
    col >= centerColStart &&
    col < centerColStart + centerColSpan
  );
};

export const generateBoardLayout = (
  level: number,
  seed: string
): BoardLayout => {
  const def = getLevelDefinition(level);
  const { cols, rows } = getGridSpecForMaxNumber(def.maxNumber);
  const centerColSpan = 2;
  const centerRowSpan = 2;
  const centerColStart = Math.floor((cols - centerColSpan) / 2);
  const centerRowStart = Math.floor((rows - centerRowSpan) / 2);

  const availableSlots: Array<{ slotIndex: number; row: number; col: number }> =
    [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if (
        !isInsideCenterHub(
          row,
          col,
          centerRowStart,
          centerRowSpan,
          centerColStart,
          centerColSpan
        )
      ) {
        availableSlots.push({
          slotIndex: row * cols + col,
          row,
          col,
        });
      }
    }
  }

  const rng = createSeededRng(`${seed}:level:${def.level}`);
  const numbers = Array.from({ length: def.maxNumber }, (_, i) => i + 1);
  const shuffledNumbers = shuffleArray(numbers, rng);
  const shuffledSlots = shuffleArray(availableSlots, rng);

  const tiles: BoardTile[] = [];
  for (let i = 0; i < shuffledNumbers.length; i += 1) {
    const value = shuffledNumbers[i];
    const slot = shuffledSlots[i];
    if (value === undefined || slot === undefined) continue;
    const color =
      TILE_COLORS[Math.floor(rng() * TILE_COLORS.length)] ?? 'gold';
    // Bounded jitter keeps each tile well inside its own cell without overlap.
    const offsetX = Number(((rng() - 0.5) * 0.14).toFixed(3));
    const offsetY = Number(((rng() - 0.5) * 0.14).toFixed(3));
    tiles.push({
      value,
      slotIndex: slot.slotIndex,
      row: slot.row,
      col: slot.col,
      offsetX,
      offsetY,
      color,
    });
  }

  tiles.sort((a, b) => a.slotIndex - b.slotIndex);

  return {
    level: def.level,
    maxNumber: def.maxNumber,
    cols,
    rows,
    centerRowStart,
    centerRowSpan,
    centerColStart,
    centerColSpan,
    seed,
    tiles,
  };
};
