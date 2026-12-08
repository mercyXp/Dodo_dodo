import { useCallback, useEffect, useState } from 'react';
import type {
  BootstrapResponse,
  RecordPracticeRequest,
  SubmitDailyApiResponse,
  SubmitDailyRequest,
} from '../../shared/api';
import { getDailyChallengeConfig } from '../../shared/daily';
import { TOTAL_LEVELS } from '../../shared/levels';
import type {
  DailyChallengeConfig,
  LeaderboardEntry,
  PlayerStats,
} from '../../shared/types';

type DevvitGameDataState = {
  loading: boolean;
  error: string | null;
  postId: string;
  subredditName: string;
  daily: DailyChallengeConfig;
  stats: PlayerStats;
  todayResult: LeaderboardEntry | null;
  leaderboard: LeaderboardEntry[];
  totalPlayersToday: number;
};

const createFallbackState = (): DevvitGameDataState => {
  const daily = getDailyChallengeConfig();
  return {
    loading: true,
    error: null,
    postId: 'local',
    subredditName: 'DodoDodo',
    daily,
    stats: {
      username: 'Player',
      isAuthenticated: false,
      unlockedLevel: 1,
      completedLevels: {},
      bestTimeMs: null,
      gamesPlayed: 0,
      totalCorrectTaps: 0,
      totalWrongTaps: 0,
      streak: 0,
      lastPlayedDateUtc: null,
    },
    todayResult: null,
    leaderboard: [],
    totalPlayersToday: 0,
  };
};

export const useDevvitGameData = () => {
  const [data, setData] = useState<DevvitGameDataState>(createFallbackState);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/bootstrap')
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const payload: BootstrapResponse = await res.json();
        if (!cancelled) {
          setData({
            loading: false,
            error: null,
            postId: payload.postId,
            subredditName: payload.subredditName,
            daily: payload.daily,
            stats: payload.stats,
            todayResult: payload.todayResult,
            leaderboard: payload.leaderboard,
            totalPlayersToday: payload.totalPlayersToday,
          });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : 'Unable to connect to server';
          setData((prev) => ({
            ...prev,
            loading: false,
            error: message,
          }));
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const applyLocalStatsUpdate = useCallback(
    (
      level: number,
      completed: boolean,
      elapsedMs: number,
      correctTaps: number,
      wrongTaps: number
    ) => {
      setData((prev) => {
        const key = String(level);
        const nextCompleted = { ...prev.stats.completedLevels };
        let nextUnlocked = prev.stats.unlockedLevel;
        let nextBest = prev.stats.bestTimeMs;
        if (completed) {
          const existing = nextCompleted[key];
          if (existing === undefined || elapsedMs < existing) {
            nextCompleted[key] = elapsedMs;
          }
          if (level >= nextUnlocked && level < TOTAL_LEVELS) {
            nextUnlocked = level + 1;
          }
          if (nextBest === null || elapsedMs < nextBest) {
            nextBest = elapsedMs;
          }
        }
        return {
          ...prev,
          stats: {
            ...prev.stats,
            unlockedLevel: nextUnlocked,
            completedLevels: nextCompleted,
            bestTimeMs: nextBest,
            gamesPlayed: prev.stats.gamesPlayed + 1,
            totalCorrectTaps: prev.stats.totalCorrectTaps + correctTaps,
            totalWrongTaps: prev.stats.totalWrongTaps + wrongTaps,
          },
        };
      });
    },
    []
  );

  const submitDaily = useCallback(
    async (
      submission: SubmitDailyRequest
    ): Promise<SubmitDailyApiResponse | null> => {
      applyLocalStatsUpdate(
        submission.level,
        submission.completed,
        submission.elapsedMs,
        submission.correctTaps,
        submission.wrongTaps
      );
      try {
        const res = await fetch('/api/daily/submit', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(submission),
        });
        if (!res.ok) {
          return null;
        }
        const result: SubmitDailyApiResponse = await res.json();
        setData((prev) => ({
          ...prev,
          stats: result.stats,
          todayResult: result.entry,
          leaderboard: result.leaderboard,
          totalPlayersToday: result.totalPlayersToday,
        }));
        return result;
      } catch {
        return null;
      }
    },
    [applyLocalStatsUpdate]
  );

  const recordPractice = useCallback(
    async (payload: RecordPracticeRequest): Promise<void> => {
      applyLocalStatsUpdate(
        payload.level,
        payload.completed,
        payload.elapsedMs,
        payload.correctTaps,
        payload.wrongTaps
      );
      try {
        await fetch('/api/practice/record', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch {
        // Local optimistic update keeps practice playable if offline.
      }
    },
    [applyLocalStatsUpdate]
  );

  return {
    ...data,
    submitDaily,
    recordPractice,
  };
};
