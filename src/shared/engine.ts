import {
  getEffectiveBeatWindowMs,
  getLevelDefinition,
} from './levels.ts';
import type {
  FailureReason,
  GamePhase,
  PlaybackSpeed,
  TempoId,
} from './types.ts';

export const DODO_TAPS_PER_NUMBER = 4;

export type GameEngineState = {
  phase: GamePhase;
  level: number;
  maxNumber: number;
  tempo: TempoId;
  playbackSpeed: PlaybackSpeed;
  targetNumber: number;
  dodoTaps: number;
  dodoTapsRequired: number;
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
  tempo: TempoId,
  playbackSpeed: PlaybackSpeed = 1
): GameEngineState => {
  const def = getLevelDefinition(level);
  return {
    phase: 'READY',
    level: def.level,
    maxNumber: def.maxNumber,
    tempo,
    playbackSpeed,
    targetNumber: 1,
    dodoTaps: 0,
    dodoTapsRequired: DODO_TAPS_PER_NUMBER,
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

export const setPlaybackSpeed = (
  state: GameEngineState,
  playbackSpeed: PlaybackSpeed
): GameEngineState => {
  // Changing speed preserves current targetNumber, completedNumbers, and progress.
  return {
    ...state,
    playbackSpeed,
  };
};

export const startGame = (
  state: GameEngineState,
  nowMs: number
): GameEngineState => {
  if (state.phase !== 'READY') return state;
  const windowMs = getEffectiveBeatWindowMs(state.tempo, state.playbackSpeed);
  return {
    ...state,
    phase: 'PLAYING',
    dodoTaps: 0,
    startedAtMs: nowMs,
    pausedAtMs: null,
    totalPausedMs: 0,
    phaseChangedAtMs: nowMs,
    beatDeadlineMs: nowMs + windowMs,
    elapsedMs: 0,
  };
};

export const tapDodoButton = (
  state: GameEngineState,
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

  if (state.dodoTaps >= state.dodoTapsRequired) {
    return {
      ...state,
      elapsedMs,
    };
  }

  const windowMs = getEffectiveBeatWindowMs(state.tempo, state.playbackSpeed);
  const nextDodoTaps = state.dodoTaps + 1;

  return {
    ...state,
    dodoTaps: nextDodoTaps,
    elapsedMs,
    phaseChangedAtMs: nowMs,
    beatDeadlineMs: nowMs + windowMs,
  };
};

export const tickGameEngine = (
  state: GameEngineState,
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

  // Must tap the central DODO button 4 times before selecting the number
  if (state.dodoTaps < state.dodoTapsRequired) {
    return {
      ...state,
      phase: 'FAILED',
      wrongTaps: state.wrongTaps + 1,
      elapsedMs,
      failureReason: 'early_number_tap',
      failedTappedNumber: tappedNumber,
      beatDeadlineMs: null,
    };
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

  const windowMs = getEffectiveBeatWindowMs(state.tempo, state.playbackSpeed);
  return {
    ...state,
    targetNumber: state.targetNumber + 1,
    dodoTaps: 0,
    completedNumbers: nextCompleted,
    correctTaps: nextCorrectTaps,
    elapsedMs,
    phaseChangedAtMs: nowMs,
    beatDeadlineMs: nowMs + windowMs,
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
  updatedTempo?: TempoId,
  updatedSpeed?: PlaybackSpeed
): GameEngineState => {
  if (state.phase !== 'PAUSED' || state.pausedAtMs === null) {
    return state;
  }
  const pauseDuration = Math.max(0, nowMs - state.pausedAtMs);
  const nextTempo = updatedTempo ?? state.tempo;
  const nextSpeed = updatedSpeed ?? state.playbackSpeed;
  const windowMs = getEffectiveBeatWindowMs(nextTempo, nextSpeed);
  const remainingBeatMs =
    state.beatDeadlineMs !== null
      ? Math.max(400, state.beatDeadlineMs - state.pausedAtMs)
      : windowMs;

  return {
    ...state,
    phase: 'PLAYING',
    tempo: nextTempo,
    playbackSpeed: nextSpeed,
    pausedAtMs: null,
    totalPausedMs: state.totalPausedMs + pauseDuration,
    beatDeadlineMs: nowMs + Math.min(windowMs, remainingBeatMs),
  };
};

export const restartGameFromOne = (
  state: GameEngineState
): GameEngineState => {
  return createInitialGameState(state.level, state.tempo, state.playbackSpeed);
};
