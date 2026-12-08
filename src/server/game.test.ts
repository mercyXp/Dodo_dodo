import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateBoardLayout, isInsideCenterHub } from '../shared/board.ts';
import {
  getDailyChallengeConfig,
  getDailySeed,
  getUtcDateKey,
} from '../shared/daily.ts';
import {
  createInitialGameState,
  pauseGame,
  restartGameFromOne,
  resumeGame,
  selectTile,
  setPlaybackSpeed,
  setTempoBeforeStart,
  startGame,
  tapDodoButton,
  tickGameEngine,
} from '../shared/engine.ts';
import {
  LEVELS,
  PLAYBACK_SPEEDS,
  TOTAL_LEVELS,
  getEffectiveBeatWindowMs,
  getLevelDefinition,
} from '../shared/levels.ts';
import {
  compareLeaderboardEntries,
  comparePassAndPlayResults,
  computeAccuracy,
  rankLeaderboardEntries,
  validateDailySubmission,
} from '../shared/scoring.ts';
import type { LeaderboardEntry } from '../shared/types.ts';

const tapDodoFourTimes = (
  state: ReturnType<typeof createInitialGameState>,
  startNowMs: number
) => {
  let next = state;
  let now = startNowMs;
  for (let i = 0; i < 4; i += 1) {
    next = tapDodoButton(next, now);
    now += 150;
  }
  return { state: next, now };
};

void describe('Level System', () => {
  void it('defines all 19 levels incrementing by 5 after level 1', () => {
    assert.equal(TOTAL_LEVELS, 19);
    assert.equal(LEVELS.length, 19);
    assert.equal(getLevelDefinition(1).maxNumber, 10);
    assert.equal(getLevelDefinition(2).maxNumber, 15);
    assert.equal(getLevelDefinition(5).maxNumber, 30);
    assert.equal(getLevelDefinition(19).maxNumber, 100);
    for (let level = 1; level <= 19; level += 1) {
      assert.equal(getLevelDefinition(level).maxNumber, 5 + level * 5);
    }
  });

  void it('supports playback speeds 0.75x, 1x, 1.25x, 1.5x, and 2x', () => {
    assert.deepEqual([...PLAYBACK_SPEEDS], [0.75, 1, 1.25, 1.5, 2]);
    assert.equal(
      getEffectiveBeatWindowMs('slow', 0.75) > getEffectiveBeatWindowMs('slow', 1),
      true
    );
    assert.equal(
      getEffectiveBeatWindowMs('slow', 2) < getEffectiveBeatWindowMs('slow', 1),
      true
    );
  });
});

void describe('Board Generation', () => {
  void it('places every number 1..10 once with no duplicates or overlaps on level 1', () => {
    const layout = generateBoardLayout(1, 'practice-seed-1');
    assert.equal(layout.tiles.length, 10);
    const values = layout.tiles.map((tile) => tile.value).sort((a, b) => a - b);
    assert.deepEqual(values, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

    const slots = new Set<number>();
    for (const tile of layout.tiles) {
      assert.equal(slots.has(tile.slotIndex), false);
      slots.add(tile.slotIndex);
      assert.equal(
        isInsideCenterHub(
          tile.row,
          tile.col,
          layout.centerRowStart,
          layout.centerRowSpan,
          layout.centerColStart,
          layout.centerColSpan
        ),
        false
      );
    }
  });

  void it('places every number 1..100 once with no duplicates or center collisions on level 19', () => {
    const layout = generateBoardLayout(19, 'practice-seed-19');
    assert.equal(layout.tiles.length, 100);
    const values = new Set(layout.tiles.map((tile) => tile.value));
    assert.equal(values.size, 100);
    for (let n = 1; n <= 100; n += 1) {
      assert.equal(values.has(n), true);
    }
    const slots = new Set(layout.tiles.map((tile) => tile.slotIndex));
    assert.equal(slots.size, 100);
    for (const tile of layout.tiles) {
      assert.equal(
        isInsideCenterHub(
          tile.row,
          tile.col,
          layout.centerRowStart,
          layout.centerRowSpan,
          layout.centerColStart,
          layout.centerColSpan
        ),
        false
      );
    }
  });

  void it('produces different boards for different practice seeds', () => {
    const boardA = generateBoardLayout(5, 'practice-alpha');
    const boardB = generateBoardLayout(5, 'practice-beta');
    const orderA = boardA.tiles.map((t) => `${t.slotIndex}:${t.value}`);
    const orderB = boardB.tiles.map((t) => `${t.slotIndex}:${t.value}`);
    assert.notDeepEqual(orderA, orderB);
  });
});

void describe('Daily Challenge Determinism', () => {
  void it('generates identical daily config and board for same UTC date', () => {
    const dateKey = getUtcDateKey(new Date('2026-12-08T18:30:00.000Z'));
    assert.equal(dateKey, '2026-12-08');
    const cfgA = getDailyChallengeConfig(dateKey);
    const cfgB = getDailyChallengeConfig('2026-12-08');
    assert.deepEqual(cfgA, cfgB);

    const boardA = generateBoardLayout(cfgA.level, cfgA.seed);
    const boardB = generateBoardLayout(cfgB.level, cfgB.seed);
    assert.deepEqual(boardA.tiles, boardB.tiles);
  });

  void it('changes daily seed across UTC calendar days', () => {
    assert.notEqual(getDailySeed('2026-12-08'), getDailySeed('2026-12-09'));
  });
});

void describe('Game Engine State Machine', () => {
  void it('progresses smoothly from 1 to 100 on level 19 without resetting at 20', () => {
    let state = createInitialGameState(19, 'slow', 1.25);
    state = startGame(state, 1000);
    let now = 1100;

    for (let n = 1; n <= 100; n += 1) {
      assert.equal(state.targetNumber, n);
      const stepped = tapDodoFourTimes(state, now);
      state = stepped.state;
      now = stepped.now;
      if (n === 21) {
        // Changing playback speed mid-run preserves counting progress
        state = setPlaybackSpeed(state, 1.5);
        assert.equal(state.targetNumber, 21);
        assert.equal(state.completedNumbers.length, 20);
      }
      state = selectTile(state, n, now);
      now += 150;
    }

    assert.equal(state.phase, 'COMPLETED');
    assert.equal(state.completedNumbers.length, 100);
    assert.equal(state.playbackSpeed, 1.5);
  });

  void it('starts in READY, switches to PLAYING on START, requires 4 DODO taps per number, and completes level 1', () => {
    let state = createInitialGameState(1, 'slow');
    assert.equal(state.phase, 'READY');
    state = setTempoBeforeStart(state, 'fast');
    assert.equal(state.tempo, 'fast');

    state = startGame(state, 1000);
    assert.equal(state.phase, 'PLAYING');
    assert.equal(state.targetNumber, 1);
    assert.equal(state.dodoTaps, 0);

    let now = 1150;
    for (let n = 1; n <= 10; n += 1) {
      const stepped = tapDodoFourTimes(state, now);
      state = stepped.state;
      now = stepped.now;
      assert.equal(state.dodoTaps, 4);
      state = selectTile(state, n, now);
      now += 200;
      if (n < 10) {
        assert.equal(state.dodoTaps, 0);
      }
    }

    assert.equal(state.phase, 'COMPLETED');
    assert.equal(state.correctTaps, 10);
    assert.equal(state.wrongTaps, 0);
    assert.equal(state.completedNumbers.length, 10);
  });

  void it('fails if a number is tapped before 4 DODO taps', () => {
    let state = createInitialGameState(1, 'normal');
    state = startGame(state, 1000);
    state = tapDodoButton(state, 1200);
    state = tapDodoButton(state, 1400);
    assert.equal(state.dodoTaps, 2);

    state = selectTile(state, 1, 1600);
    assert.equal(state.phase, 'FAILED');
    assert.equal(state.failureReason, 'early_number_tap');
    assert.equal(state.failedTappedNumber, 1);
  });

  void it('fails immediately on wrong selection after 4 DODO taps and restarts from 1', () => {
    let state = createInitialGameState(1, 'normal');
    state = startGame(state, 1000);

    let res = tapDodoFourTimes(state, 1100);
    state = selectTile(res.state, 1, res.now);
    res = tapDodoFourTimes(state, res.now + 150);
    state = selectTile(res.state, 2, res.now);
    assert.equal(state.targetNumber, 3);

    res = tapDodoFourTimes(state, res.now + 150);
    state = selectTile(res.state, 7, res.now);
    assert.equal(state.phase, 'FAILED');
    assert.equal(state.failureReason, 'wrong_number');
    assert.equal(state.failedTappedNumber, 7);
    assert.equal(state.targetNumber, 3);

    const restarted = restartGameFromOne(state);
    assert.equal(restarted.phase, 'READY');
    assert.equal(restarted.targetNumber, 1);
    assert.equal(restarted.dodoTaps, 0);
    assert.equal(restarted.completedNumbers.length, 0);
    assert.equal(restarted.elapsedMs, 0);
  });

  void it('fails immediately when beat deadline expires', () => {
    let state = createInitialGameState(1, 'fast');
    state = startGame(state, 700);
    assert.equal(state.phase, 'PLAYING');

    state = tickGameEngine(state, 2250);
    assert.equal(state.phase, 'FAILED');
    assert.equal(state.failureReason, 'missed_beat');
  });

  void it('pauses, updates playback speed without resetting progress, and resumes cleanly', () => {
    let state = createInitialGameState(1, 'slow', 1);
    state = startGame(state, 1000);
    const res = tapDodoFourTimes(state, 1100);
    state = selectTile(res.state, 1, res.now);
    const elapsedBeforePause = state.elapsedMs;

    state = pauseGame(state, 3000);
    assert.equal(state.phase, 'PAUSED');

    state = resumeGame(state, 13000, 'normal', 1.5);
    assert.equal(state.phase, 'PLAYING');
    assert.equal(state.tempo, 'normal');
    assert.equal(state.playbackSpeed, 1.5);
    assert.equal(state.targetNumber, 2);
    assert.equal(state.completedNumbers.length, 1);
    assert.equal(state.elapsedMs >= elapsedBeforePause, true);
    const nextRes = tapDodoFourTimes(state, 13200);
    state = selectTile(nextRes.state, 2, nextRes.now);
    assert.equal(state.elapsedMs < 5000, true);
  });
});

void describe('Leaderboard Ranking and Validation', () => {
  void it('ranks completed faster runs above slower and incomplete runs', () => {
    const entries: LeaderboardEntry[] = [
      {
        username: 'incomplete_far',
        completed: false,
        progress: 18,
        maxNumber: 20,
        elapsedMs: 14000,
        accuracy: 95,
        tempo: 'slow',
        rank: 0,
        submittedAt: '2026-12-08T10:00:00.000Z',
      },
      {
        username: 'winner_slow',
        completed: true,
        progress: 20,
        maxNumber: 20,
        elapsedMs: 25000,
        accuracy: 100,
        tempo: 'slow',
        rank: 0,
        submittedAt: '2026-12-08T09:00:00.000Z',
      },
      {
        username: 'winner_fast',
        completed: true,
        progress: 20,
        maxNumber: 20,
        elapsedMs: 18000,
        accuracy: 100,
        tempo: 'fast',
        rank: 0,
        submittedAt: '2026-12-08T11:00:00.000Z',
      },
    ];

    const ranked = rankLeaderboardEntries(entries);
    assert.deepEqual(
      ranked.map((e) => e.username),
      ['winner_fast', 'winner_slow', 'incomplete_far']
    );
    assert.equal(ranked[0]?.rank, 1);
    assert.equal(compareLeaderboardEntries(entries[2]!, entries[1]!) < 0, true);
  });

  void it('rejects impossible completion speeds and date mismatches', () => {
    const tooFast = validateDailySubmission(
      {
        dateUtc: '2026-12-08',
        level: 3,
        completed: true,
        progress: 20,
        maxNumber: 20,
        elapsedMs: 400,
        correctTaps: 20,
        wrongTaps: 0,
        tempo: 'fast',
      },
      '2026-12-08',
      3,
      20
    );
    assert.equal(tooFast.valid, false);

    const valid = validateDailySubmission(
      {
        dateUtc: '2026-12-08',
        level: 3,
        completed: true,
        progress: 20,
        maxNumber: 20,
        elapsedMs: 18400,
        correctTaps: 20,
        wrongTaps: 0,
        tempo: 'normal',
      },
      '2026-12-08',
      3,
      20
    );
    assert.equal(valid.valid, true);
    assert.equal(computeAccuracy(19, 1), 95);
  });

  void it('compares pass-and-play results accurately', () => {
    const winner = comparePassAndPlayResults(
      {
        playerName: 'Player 1',
        level: 2,
        completed: true,
        progress: 15,
        maxNumber: 15,
        elapsedMs: 12000,
        correctTaps: 15,
        wrongTaps: 0,
        accuracy: 100,
        failureReason: null,
      },
      {
        playerName: 'Player 2',
        level: 2,
        completed: false,
        progress: 12,
        maxNumber: 15,
        elapsedMs: 11000,
        correctTaps: 12,
        wrongTaps: 1,
        accuracy: 92,
        failureReason: 'wrong_number',
      }
    );
    assert.equal(winner, 'p1');
  });
});
