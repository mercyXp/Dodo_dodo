import { getLevelDefinition, getTempoConfig } from './levels.ts';
import type { FailureReason, GamePhase, TempoId } from './types.ts';

export type GameEngineState = {
  phase: GamePhase;
  level: number;
  maxNumber: number;
  tempo: TempoId;
  targetNumber: number;
  completedNumbers: readonly number[];
  correctTaps: number;
  wrongTaps: number;
  startedAtMs: number | null;
  pausedAtMs: number | null;
  totalPausedMs: number;
  phaseChangedAtMs: number;
  beatDeadlineMs: number | null;
  elapsedMs: number;
  failureReason: FailureReason | null;
  failedTappedNumber: number | null;
};

export const createInitialGameState = (
  level: number,
  tempo: TempoId
): GameEngineState => {
  const def = getLevelDefinition(level);
  return {
    phase: 'READY',
    level: def.level,
    maxNumber: def.maxNumber,
    tempo,
    targetNumber: 1,
    completedNumbers: [],
    correctTaps: 0,
    wrongTaps: 0,
    startedAtMs: null,
    pausedAtMs: null,
    totalPausedMs: 0,
    phaseChangedAtMs: 0,
    beatDeadlineMs: null,
    elapsedMs: 0,
    failureReason: null,
    failedTappedNumber: null,
  };
};

export const setTempoBeforeStart = (
  state: GameEngineState,
  tempo: TempoId
): GameEngineState => {
  if (state.phase !== 'READY') return state;
  return {
    ...state,
    tempo,
  };
};

export const startCountIn = (
  state: GameEngineState,
  nowMs: number
): GameEngineState => {
  if (state.phase !== 'READY') return state;
  const tempoCfg = getTempoConfig(state.tempo);
  return {
    ...state,
    phase: 'COUNTING',
    phaseChangedAtMs: nowMs,
    beatDeadlineMs: nowMs + tempoCfg.countInMs,
  };
};

export const enterPlayingPhase = (
  state: GameEngineState,
  nowMs: number
): GameEngineState => {
  if (state.phase !== 'COUNTING') return state;
  const tempoCfg = getTempoConfig(state.tempo);
  return {
    ...state,
    phase: 'PLAYING',
    startedAtMs: nowMs,
    pausedAtMs: null,
    totalPausedMs: 0,
    phaseChangedAtMs: nowMs,
    beatDeadlineMs: nowMs + tempoCfg.beatWindowMs,
    elapsedMs: 0,
  };
};

export const tickGameEngine = (
  state: GameEngineState,
  nowMs: number
): GameEngineState => {
  if (state.phase === 'COUNTING') {
    if (state.beatDeadlineMs !== null && nowMs >= state.beatDeadlineMs) {
      return enterPlayingPhase(state, nowMs);
    }
    return state;
  }

  if (state.phase !== 'PLAYING' || state.startedAtMs === null) {
    return state;
  }

  const elapsedMs = Math.max(0, nowMs - state.startedAtMs - state.totalPausedMs);

  if (state.beatDeadlineMs !== null && nowMs >= state.beatDeadlineMs) {
    return {
      ...state,
      phase: 'FAILED',
      elapsedMs,
      failureReason: 'missed_beat',
      failedTappedNumber: null,
      beatDeadlineMs: null,
    };
  }

  return {
    ...state,
    elapsedMs,
  };
};

export const selectTile = (
  state: GameEngineState,
  tappedNumber: number,
  nowMs: number
): GameEngineState => {
  if (state.phase !== 'PLAYING' || state.startedAtMs === null) {
    return state;
  }

  const elapsedMs = Math.max(0, nowMs - state.startedAtMs - state.totalPausedMs);

  if (state.beatDeadlineMs !== null && nowMs >= state.beatDeadlineMs) {
    return {
      ...state,
      phase: 'FAILED',
      elapsedMs,
      failureReason: 'missed_beat',
      failedTappedNumber: null,
      beatDeadlineMs: null,
    };
  }

  // Ignore already-completed tiles
  if (tappedNumber < state.targetNumber) {
    return state;
  }

  if (tappedNumber !== state.targetNumber) {
    return {
      ...state,
      phase: 'FAILED',
      wrongTaps: state.wrongTaps + 1,
      elapsedMs,
      failureReason: 'wrong_number',
      failedTappedNumber: tappedNumber,
      beatDeadlineMs: null,
    };
  }

  const nextCompleted = [...state.completedNumbers, tappedNumber];
  const nextCorrectTaps = state.correctTaps + 1;

  if (tappedNumber >= state.maxNumber) {
    return {
      ...state,
      phase: 'COMPLETED',
      completedNumbers: nextCompleted,
      correctTaps: nextCorrectTaps,
      elapsedMs,
      beatDeadlineMs: null,
    };
  }

  const tempoCfg = getTempoConfig(state.tempo);
  return {
    ...state,
    targetNumber: state.targetNumber + 1,
    completedNumbers: nextCompleted,
    correctTaps: nextCorrectTaps,
    elapsedMs,
    phaseChangedAtMs: nowMs,
    beatDeadlineMs: nowMs + tempoCfg.beatWindowMs,
  };
};

export const pauseGame = (
  state: GameEngineState,
  nowMs: number
): GameEngineState => {
  if (state.phase !== 'PLAYING' || state.startedAtMs === null) {
    return state;
  }
  const elapsedMs = Math.max(0, nowMs - state.startedAtMs - state.totalPausedMs);
  return {
    ...state,
    phase: 'PAUSED',
    pausedAtMs: nowMs,
    elapsedMs,
  };
};

export const resumeGame = (
  state: GameEngineState,
  nowMs: number,
  updatedTempo?: TempoId
): GameEngineState => {
  if (state.phase !== 'PAUSED' || state.pausedAtMs === null) {
    return state;
  }
  const pauseDuration = Math.max(0, nowMs - state.pausedAtMs);
  const nextTempo = updatedTempo ?? state.tempo;
  const tempoCfg = getTempoConfig(nextTempo);
  const remainingBeatMs =
    state.beatDeadlineMs !== null
      ? Math.max(400, state.beatDeadlineMs - state.pausedAtMs)
      : tempoCfg.beatWindowMs;

  return {
    ...state,
    phase: 'PLAYING',
    tempo: nextTempo,
    pausedAtMs: null,
    totalPausedMs: state.totalPausedMs + pauseDuration,
    beatDeadlineMs: nowMs + Math.min(tempoCfg.beatWindowMs, remainingBeatMs),
  };
};

export const restartGameFromOne = (
  state: GameEngineState
): GameEngineState => {
  return createInitialGameState(state.level, state.tempo);
};
