import { redis } from '@devvit/web/server';
import { getPreviousUtcDateKey } from '../../shared/daily';
import { TOTAL_LEVELS } from '../../shared/levels';
import {
  computeAccuracy,
  isBetterLeaderboardEntry,
  isValidTempo,
  rankLeaderboardEntries,
} from '../../shared/scoring';
import type {
  DailyScoreSubmission,
  LeaderboardEntry,
  PlayerStats,
  PracticeResultPayload,
} from '../../shared/types';

const PLAYER_STATS_HASH = 'dodo:v1:player_stats';

const getDailyLeaderboardKey = (dateUtc: string): string => {
  return `dodo:v1:daily:${dateUtc}:entries`;
};

export const createGuestStats = (username: string): PlayerStats => ({
  username,
  isAuthenticated: false,
  unlockedLevel: 1,
  completedLevels: {},
  bestTimeMs: null,
  gamesPlayed: 0,
  totalCorrectTaps: 0,
  totalWrongTaps: 0,
  streak: 0,
  lastPlayedDateUtc: null,
});

export const createDefaultPlayerStats = (username: string): PlayerStats => ({
  username,
  isAuthenticated: true,
  unlockedLevel: 1,
  completedLevels: {},
  bestTimeMs: null,
  gamesPlayed: 0,
  totalCorrectTaps: 0,
  totalWrongTaps: 0,
  streak: 0,
  lastPlayedDateUtc: null,
});

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const parseCompletedLevels = (raw: unknown): Record<string, number> => {
  if (!isRecord(raw)) return {};
  const result: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
      result[key] = value;
    }
  }
  return result;
};

const parsePlayerStats = (
  rawJson: string | undefined,
  username: string
): PlayerStats => {
  if (!rawJson) return createDefaultPlayerStats(username);
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!isRecord(parsed)) return createDefaultPlayerStats(username);
    return {
      username,
      isAuthenticated: true,
      unlockedLevel:
        typeof parsed.unlockedLevel === 'number'
          ? Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(parsed.unlockedLevel)))
          : 1,
      completedLevels: parseCompletedLevels(parsed.completedLevels),
      bestTimeMs:
        typeof parsed.bestTimeMs === 'number' &&
        Number.isFinite(parsed.bestTimeMs)
          ? parsed.bestTimeMs
          : null,
      gamesPlayed:
        typeof parsed.gamesPlayed === 'number' && parsed.gamesPlayed >= 0
          ? Math.floor(parsed.gamesPlayed)
          : 0,
      totalCorrectTaps:
        typeof parsed.totalCorrectTaps === 'number' &&
        parsed.totalCorrectTaps >= 0
          ? Math.floor(parsed.totalCorrectTaps)
          : 0,
      totalWrongTaps:
        typeof parsed.totalWrongTaps === 'number' && parsed.totalWrongTaps >= 0
          ? Math.floor(parsed.totalWrongTaps)
          : 0,
      streak:
        typeof parsed.streak === 'number' && parsed.streak >= 0
          ? Math.floor(parsed.streak)
          : 0,
      lastPlayedDateUtc:
        typeof parsed.lastPlayedDateUtc === 'string'
          ? parsed.lastPlayedDateUtc
          : null,
    };
  } catch {
    return createDefaultPlayerStats(username);
  }
};

const parseLeaderboardEntry = (rawJson: string): LeaderboardEntry | null => {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!isRecord(parsed)) return null;
    if (
      typeof parsed.username !== 'string' ||
      typeof parsed.completed !== 'boolean' ||
      typeof parsed.progress !== 'number' ||
      typeof parsed.maxNumber !== 'number' ||
      typeof parsed.elapsedMs !== 'number' ||
      typeof parsed.accuracy !== 'number' ||
      typeof parsed.tempo !== 'string' ||
      !isValidTempo(parsed.tempo) ||
      typeof parsed.submittedAt !== 'string'
    ) {
      return null;
    }
    return {
      username: parsed.username,
      completed: parsed.completed,
      progress: parsed.progress,
      maxNumber: parsed.maxNumber,
      elapsedMs: parsed.elapsedMs,
      accuracy: parsed.accuracy,
      tempo: parsed.tempo,
      rank: typeof parsed.rank === 'number' ? parsed.rank : 0,
      submittedAt: parsed.submittedAt,
    };
  } catch {
    return null;
  }
};

export const getPlayerStats = async (
  username: string | undefined
): Promise<PlayerStats> => {
  if (!username) {
    return createGuestStats('Guest');
  }
  const raw = await redis.hGet(PLAYER_STATS_HASH, username);
  return parsePlayerStats(raw, username);
};

export const savePlayerStats = async (stats: PlayerStats): Promise<void> => {
  if (!stats.isAuthenticated) return;
  await redis.hSet(PLAYER_STATS_HASH, {
    [stats.username]: JSON.stringify(stats),
  });
};

export const getDailyLeaderboard = async (
  dateUtc: string
): Promise<LeaderboardEntry[]> => {
  const key = getDailyLeaderboardKey(dateUtc);
  const rawMap = await redis.hGetAll(key);
  const entries: LeaderboardEntry[] = [];
  for (const rawValue of Object.values(rawMap)) {
    const entry = parseLeaderboardEntry(rawValue);
    if (entry) {
      entries.push(entry);
    }
  }
  return rankLeaderboardEntries(entries);
};

export const applyLevelProgress = (
  stats: PlayerStats,
  level: number,
  completed: boolean,
  elapsedMs: number,
  correctTaps: number,
  wrongTaps: number
): PlayerStats => {
  const levelKey = String(level);
  const nextCompletedLevels = { ...stats.completedLevels };
  let nextUnlocked = stats.unlockedLevel;
  let nextBestTime = stats.bestTimeMs;

  if (completed) {
    const prevBest = nextCompletedLevels[levelKey];
    if (prevBest === undefined || elapsedMs < prevBest) {
      nextCompletedLevels[levelKey] = elapsedMs;
    }
    if (level >= nextUnlocked && level < TOTAL_LEVELS) {
      nextUnlocked = level + 1;
    }
    if (nextBestTime === null || elapsedMs < nextBestTime) {
      nextBestTime = elapsedMs;
    }
  }

  return {
    ...stats,
    unlockedLevel: nextUnlocked,
    completedLevels: nextCompletedLevels,
    bestTimeMs: nextBestTime,
    gamesPlayed: stats.gamesPlayed + 1,
    totalCorrectTaps: stats.totalCorrectTaps + correctTaps,
    totalWrongTaps: stats.totalWrongTaps + wrongTaps,
  };
};

export const recordPracticeRun = async (
  username: string | undefined,
  payload: PracticeResultPayload
): Promise<PlayerStats> => {
  const current = await getPlayerStats(username);
  if (!current.isAuthenticated) return current;
  const updated = applyLevelProgress(
    current,
    payload.level,
    payload.completed,
    payload.elapsedMs,
    payload.correctTaps,
    payload.wrongTaps
  );
  await savePlayerStats(updated);
  return updated;
};

export const submitDailyRun = async (
  username: string,
  submission: DailyScoreSubmission
): Promise<{
  accepted: boolean;
  isNewBest: boolean;
  entry: LeaderboardEntry;
  stats: PlayerStats;
  leaderboard: LeaderboardEntry[];
  totalPlayersToday: number;
}> => {
  const dailyKey = getDailyLeaderboardKey(submission.dateUtc);
  const [existingRaw, currentStats] = await Promise.all([
    redis.hGet(dailyKey, username),
    getPlayerStats(username),
  ]);

  const existingEntry = existingRaw ? parseLeaderboardEntry(existingRaw) : null;
  const accuracy = computeAccuracy(
    submission.correctTaps,
    submission.wrongTaps
  );

  const candidateEntry: LeaderboardEntry = {
    username,
    completed: submission.completed,
    progress: submission.progress,
    maxNumber: submission.maxNumber,
    elapsedMs: Math.round(submission.elapsedMs),
    accuracy,
    tempo: submission.tempo,
    rank: 0,
    submittedAt: new Date().toISOString(),
  };

  // Once a player completes today's challenge, lock in that completion so
  // replays cannot submit duplicate completions or inflate streaks.
  if (existingEntry && existingEntry.completed) {
    const leaderboard = await getDailyLeaderboard(submission.dateUtc);
    const rankedExisting =
      leaderboard.find((item) => item.username === username) ?? existingEntry;
    return {
      accepted: false,
      isNewBest: false,
      entry: rankedExisting,
      stats: currentStats,
      leaderboard: leaderboard.slice(0, 25),
      totalPlayersToday: leaderboard.length,
    };
  }

  const shouldSaveEntry =
    existingEntry === null ||
    isBetterLeaderboardEntry(candidateEntry, existingEntry);

  if (shouldSaveEntry) {
    await redis.hSet(dailyKey, {
      [username]: JSON.stringify(candidateEntry),
    });
  }

  let nextStreak = currentStats.streak;
  let nextLastDate = currentStats.lastPlayedDateUtc;
  if (submission.completed) {
    if (currentStats.lastPlayedDateUtc === submission.dateUtc) {
      nextStreak = Math.max(1, currentStats.streak);
    } else if (
      currentStats.lastPlayedDateUtc ===
      getPreviousUtcDateKey(submission.dateUtc)
    ) {
      nextStreak = currentStats.streak + 1;
    } else {
      nextStreak = 1;
    }
    nextLastDate = submission.dateUtc;
  }

  const updatedStats: PlayerStats = {
    ...applyLevelProgress(
      currentStats,
      submission.level,
      submission.completed,
      candidateEntry.elapsedMs,
      submission.correctTaps,
      submission.wrongTaps
    ),
    streak: nextStreak,
    lastPlayedDateUtc: nextLastDate,
  };

  await savePlayerStats(updatedStats);

  const leaderboard = await getDailyLeaderboard(submission.dateUtc);
  const storedEntry =
    leaderboard.find((item) => item.username === username) ?? candidateEntry;

  return {
    accepted: shouldSaveEntry,
    isNewBest: shouldSaveEntry && submission.completed,
    entry: storedEntry,
    stats: updatedStats,
    leaderboard: leaderboard.slice(0, 25),
    totalPlayersToday: leaderboard.length,
  };
};
