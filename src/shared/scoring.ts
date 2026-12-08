import type {
  DailyScoreSubmission,
  LeaderboardEntry,
  PassAndPlayPlayerResult,
  TempoId,
} from './types.ts';

export const computeAccuracy = (
  correctTaps: number,
  wrongTaps: number
): number => {
  const total = correctTaps + wrongTaps;
  if (total <= 0) return 100;
  return Math.round((correctTaps / total) * 100);
};

export const compareLeaderboardEntries = (
  a: LeaderboardEntry,
  b: LeaderboardEntry
): number => {
  if (a.completed !== b.completed) {
    return a.completed ? -1 : 1;
  }
  if (a.completed && b.completed) {
    if (a.elapsedMs !== b.elapsedMs) {
      return a.elapsedMs - b.elapsedMs;
    }
    if (a.accuracy !== b.accuracy) {
      return b.accuracy - a.accuracy;
    }
    return a.submittedAt.localeCompare(b.submittedAt);
  }
  if (a.progress !== b.progress) {
    return b.progress - a.progress;
  }
  if (a.elapsedMs !== b.elapsedMs) {
    return b.elapsedMs - a.elapsedMs;
  }
  return a.submittedAt.localeCompare(b.submittedAt);
};

export const isBetterLeaderboardEntry = (
  candidate: LeaderboardEntry,
  existing: LeaderboardEntry
): boolean => {
  return compareLeaderboardEntries(candidate, existing) < 0;
};

export const rankLeaderboardEntries = (
  entries: readonly LeaderboardEntry[]
): LeaderboardEntry[] => {
  const sorted = [...entries].sort(compareLeaderboardEntries);
  return sorted.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));
};

export const isValidTempo = (tempo: string): tempo is TempoId => {
  return tempo === 'slow' || tempo === 'normal' || tempo === 'fast';
};

export const validateDailySubmission = (
  submission: DailyScoreSubmission,
  expectedDateUtc: string,
  expectedLevel: number,
  expectedMaxNumber: number
): { valid: true } | { valid: false; reason: string } => {
  if (submission.dateUtc !== expectedDateUtc) {
    return { valid: false, reason: 'Submission date does not match today UTC' };
  }
  if (
    submission.level !== expectedLevel ||
    submission.maxNumber !== expectedMaxNumber
  ) {
    return { valid: false, reason: 'Submission level does not match daily level' };
  }
  if (!isValidTempo(submission.tempo)) {
    return { valid: false, reason: 'Invalid tempo value' };
  }
  if (
    !Number.isFinite(submission.elapsedMs) ||
    submission.elapsedMs < 0 ||
    submission.elapsedMs > 3_600_000
  ) {
    return { valid: false, reason: 'Invalid elapsed time' };
  }
  if (
    !Number.isInteger(submission.progress) ||
    submission.progress < 0 ||
    submission.progress > expectedMaxNumber
  ) {
    return { valid: false, reason: 'Invalid progress count' };
  }
  if (
    !Number.isInteger(submission.correctTaps) ||
    submission.correctTaps < 0 ||
    submission.correctTaps > expectedMaxNumber
  ) {
    return { valid: false, reason: 'Invalid correct tap count' };
  }
  if (
    !Number.isInteger(submission.wrongTaps) ||
    submission.wrongTaps < 0 ||
    submission.wrongTaps > 1
  ) {
    return { valid: false, reason: 'Invalid wrong tap count' };
  }
  if (submission.completed) {
    if (
      submission.progress !== expectedMaxNumber ||
      submission.correctTaps !== expectedMaxNumber ||
      submission.wrongTaps !== 0
    ) {
      return { valid: false, reason: 'Inconsistent completed run stats' };
    }
    // Minimum physically plausible human reaction floor: 120ms per number
    if (submission.elapsedMs < expectedMaxNumber * 120) {
      return { valid: false, reason: 'Completion time below plausible minimum' };
    }
  }
  return { valid: true };
};

export const comparePassAndPlayResults = (
  p1: PassAndPlayPlayerResult,
  p2: PassAndPlayPlayerResult
): 'p1' | 'p2' | 'tie' => {
  if (p1.completed !== p2.completed) {
    return p1.completed ? 'p1' : 'p2';
  }
  if (p1.completed && p2.completed) {
    if (p1.elapsedMs !== p2.elapsedMs) {
      return p1.elapsedMs < p2.elapsedMs ? 'p1' : 'p2';
    }
    if (p1.accuracy !== p2.accuracy) {
      return p1.accuracy > p2.accuracy ? 'p1' : 'p2';
    }
    return 'tie';
  }
  if (p1.progress !== p2.progress) {
    return p1.progress > p2.progress ? 'p1' : 'p2';
  }
  if (p1.elapsedMs !== p2.elapsedMs) {
    return p1.elapsedMs > p2.elapsedMs ? 'p1' : 'p2';
  }
  return 'tie';
};

export const formatDurationMs = (ms: number): string => {
  const safeMs = Math.max(0, Math.round(ms));
  const totalSeconds = Math.floor(safeMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const tenths = Math.floor((safeMs % 1000) / 100);
  if (minutes > 0) {
    return `${minutes}:${String(seconds).padStart(2, '0')}.${tenths}`;
  }
  return `${seconds}.${tenths}s`;
};

export const formatClockMs = (ms: number): string => {
  const safeMs = Math.max(0, Math.round(ms));
  const totalSeconds = Math.floor(safeMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
};
