import { Hono } from 'hono';
import { context, reddit } from '@devvit/web/server';
import { getDailyChallengeConfig } from '../../shared/daily';
import { TOTAL_LEVELS } from '../../shared/levels';
import { validateDailySubmission } from '../../shared/scoring';
import type {
  ApiErrorResponse,
  BootstrapResponse,
  RecordPracticeRequest,
  RecordPracticeResponse,
  SubmitDailyApiResponse,
  SubmitDailyRequest,
} from '../../shared/api';
import {
  getDailyLeaderboard,
  getPlayerStats,
  recordPracticeRun,
  submitDailyRun,
} from '../storage/store';

export const api = new Hono();

api.get('/bootstrap', async (c) => {
  const { postId, subredditName } = context;

  if (!postId) {
    return c.json<ApiErrorResponse>(
      {
        status: 'error',
        message: 'postId is required but missing from Devvit context',
      },
      400
    );
  }

  try {
    const daily = getDailyChallengeConfig();
    const username = await reddit.getCurrentUsername();
    const [stats, leaderboard] = await Promise.all([
      getPlayerStats(username),
      getDailyLeaderboard(daily.dateUtc),
    ]);

    const todayResult = username
      ? (leaderboard.find((entry) => entry.username === username) ?? null)
      : null;

    return c.json<BootstrapResponse>({
      postId,
      subredditName: subredditName ?? 'reddit',
      daily,
      stats,
      todayResult,
      leaderboard: leaderboard.slice(0, 25),
      totalPlayersToday: leaderboard.length,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load game data';
    return c.json<ApiErrorResponse>({ status: 'error', message }, 500);
  }
});

api.post('/daily/submit', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'postId is required' },
      400
    );
  }

  try {
    const username = await reddit.getCurrentUsername();
    if (!username) {
      return c.json<ApiErrorResponse>(
        {
          status: 'error',
          message: 'Sign in to Reddit to submit to the Daily Leaderboard',
        },
        401
      );
    }

    const body = await c.req.json<SubmitDailyRequest>();
    const daily = getDailyChallengeConfig();
    const validation = validateDailySubmission(
      body,
      daily.dateUtc,
      daily.level,
      daily.maxNumber
    );

    if (!validation.valid) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: validation.reason },
        400
      );
    }

    const result = await submitDailyRun(username, body);
    return c.json<SubmitDailyApiResponse>(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to submit daily score';
    return c.json<ApiErrorResponse>({ status: 'error', message }, 500);
  }
});

api.post('/practice/record', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'postId is required' },
      400
    );
  }

  try {
    const username = await reddit.getCurrentUsername();
    const body = await c.req.json<RecordPracticeRequest>();

    if (
      !Number.isInteger(body.level) ||
      body.level < 1 ||
      body.level > TOTAL_LEVELS ||
      !Number.isFinite(body.elapsedMs) ||
      body.elapsedMs < 0
    ) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Invalid practice run payload' },
        400
      );
    }

    await recordPracticeRun(username, body);
    return c.json<RecordPracticeResponse>({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to save practice run';
    return c.json<ApiErrorResponse>({ status: 'error', message }, 500);
  }
});
