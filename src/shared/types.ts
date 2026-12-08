export type TempoId = 'slow' | 'normal' | 'fast';

export type PlaybackSpeed = 0.75 | 1 | 1.25 | 1.5 | 2;

export type TempoConfig = {
  id: TempoId;
  label: string;
  subtitle: string;
  beatWindowMs: number;
  countInMs: number;
  subBeatMs: number;
};

export type LevelDefinition = {
  level: number;
  maxNumber: number;
  name: string;
  badgeColor: string;
};

export type GameMode = 'daily' | 'practice' | 'pass_and_play';

export type GamePhase =
  | 'READY'
  | 'COUNTING'
  | 'PLAYING'
  | 'PAUSED'
  | 'FAILED'
  | 'COMPLETED';

export type FailureReason =
  | 'wrong_number'
  | 'missed_beat'
  | 'early_number_tap';

export type TileColor =
  | 'gold'
  | 'sky'
  | 'mint'
  | 'coral'
  | 'violet'
  | 'peach'
  | 'cyan';

export type BoardTile = {
  value: number;
  slotIndex: number;
  row: number;
  col: number;
  offsetX: number;
  offsetY: number;
  color: TileColor;
};

export type BoardLayout = {
  level: number;
  maxNumber: number;
  cols: number;
  rows: number;
  centerRowStart: number;
  centerRowSpan: number;
  centerColStart: number;
  centerColSpan: number;
  seed: string;
  tiles: BoardTile[];
};

export type PassAndPlayPlayerResult = {
  playerName: string;
  level: number;
  completed: boolean;
  progress: number;
  maxNumber: number;
  elapsedMs: number;
  correctTaps: number;
  wrongTaps: number;
  accuracy: number;
  failureReason: FailureReason | null;
};

export type GameSettings = {
  soundEnabled: boolean;
  dodoBeatEnabled: boolean;
  spokenNumbersEnabled: boolean;
  volume: number;
  tempo: TempoId;
  playbackSpeed: PlaybackSpeed;
  reducedMotion: boolean;
  customAudioName: string | null;
};

export type DailyChallengeConfig = {
  dateUtc: string;
  level: number;
  maxNumber: number;
  seed: string;
  recommendedTempo: TempoId;
};

export type DailyScoreSubmission = {
  dateUtc: string;
  level: number;
  completed: boolean;
  progress: number;
  maxNumber: number;
  elapsedMs: number;
  correctTaps: number;
  wrongTaps: number;
  tempo: TempoId;
};

export type LeaderboardEntry = {
  username: string;
  completed: boolean;
  progress: number;
  maxNumber: number;
  elapsedMs: number;
  accuracy: number;
  tempo: TempoId;
  rank: number;
  submittedAt: string;
};

export type PlayerStats = {
  username: string;
  isAuthenticated: boolean;
  unlockedLevel: number;
  completedLevels: Record<string, number>;
  bestTimeMs: number | null;
  gamesPlayed: number;
  totalCorrectTaps: number;
  totalWrongTaps: number;
  streak: number;
  lastPlayedDateUtc: string | null;
};

export type BootstrapPayload = {
  postId: string;
  subredditName: string;
  daily: DailyChallengeConfig;
  stats: PlayerStats;
  todayResult: LeaderboardEntry | null;
  leaderboard: LeaderboardEntry[];
  totalPlayersToday: number;
};

export type SubmitDailyResponse = {
  accepted: boolean;
  isNewBest: boolean;
  entry: LeaderboardEntry;
  stats: PlayerStats;
  leaderboard: LeaderboardEntry[];
  totalPlayersToday: number;
};

export type PracticeResultPayload = {
  level: number;
  completed: boolean;
  elapsedMs: number;
  correctTaps: number;
  wrongTaps: number;
};
