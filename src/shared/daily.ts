import { getLevelDefinition } from './levels.ts';
import { hashSeed } from './rng.ts';
import type { DailyChallengeConfig, TempoId } from './types.ts';

export const GAME_DAILY_NAMESPACE = 'dodo-dodo-daily-v1';

export const getUtcDateKey = (date: Date = new Date()): string => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getPreviousUtcDateKey = (dateUtc: string): string => {
  const parts = dateUtc.split('-').map((part) => Number.parseInt(part, 10));
  const year = parts[0] ?? 2026;
  const month = (parts[1] ?? 1) - 1;
  const day = parts[2] ?? 1;
  const date = new Date(Date.UTC(year, month, day));
  date.setUTCDate(date.getUTCDate() - 1);
  return getUtcDateKey(date);
};

export const getMsUntilNextUtcMidnight = (now: Date = new Date()): number => {
  const nextMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0,
    0
  );
  return Math.max(0, nextMidnight - now.getTime());
};

export const getDailySeed = (dateUtc: string): string => {
  return `${GAME_DAILY_NAMESPACE}:${dateUtc}`;
};

export const getDailyChallengeConfig = (
  dateUtc: string = getUtcDateKey()
): DailyChallengeConfig => {
  const seed = getDailySeed(dateUtc);
  const hash = hashSeed(seed);
  // Rotate daily level between Level 2 (15) and Level 10 (55) so every day
  // is exciting yet comfortable on both mobile and desktop screens.
  const level = 2 + (hash % 9);
  const def = getLevelDefinition(level);
  const tempos: readonly TempoId[] = ['slow', 'normal', 'slow', 'normal', 'fast'];
  const recommendedTempo = tempos[(hash >>> 4) % tempos.length] ?? 'slow';

  return {
    dateUtc,
    level: def.level,
    maxNumber: def.maxNumber,
    seed,
    recommendedTempo,
  };
};
