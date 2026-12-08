import type {
  GameSettings,
  LevelDefinition,
  PlaybackSpeed,
  TempoConfig,
  TempoId,
} from './types.ts';

const LEVEL_NAMES = [
  'First Chirp',
  'Warm-Up Nest',
  'Stepping Stones',
  'Quick Glimpse',
  'Beat Keeper',
  'Counting Sprint',
  'Sharp Eyes',
  'Rhythm Groove',
  'Midway March',
  'Half-Century',
  'Feather Focus',
  'Speedy Scan',
  'Pulse Finder',
  'Cascade Run',
  'Master Rhythm',
  'Eagle Vision',
  'Turbo Count',
  'Grand Gauntlet',
  'Dodo Century',
] as const;

const BADGE_COLORS = [
  '#fbbf24',
  '#34d399',
  '#38bdf8',
  '#fb7185',
  '#a78bfa',
  '#f97316',
] as const;

export const TOTAL_LEVELS = 19;

export const LEVELS: readonly LevelDefinition[] = Array.from(
  { length: TOTAL_LEVELS },
  (_, index) => {
    const level = index + 1;
    const maxNumber = 5 + level * 5;
    const name = LEVEL_NAMES[index] ?? `Level ${level}`;
    const badgeColor = BADGE_COLORS[index % BADGE_COLORS.length] ?? '#fbbf24';
    return {
      level,
      maxNumber,
      name,
      badgeColor,
    };
  }
);

export const getLevelDefinition = (level: number): LevelDefinition => {
  const clamped = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(level)));
  return LEVELS[clamped - 1] ?? {
    level: 1,
    maxNumber: 10,
    name: 'First Chirp',
    badgeColor: '#fbbf24',
  };
};

export const TEMPO_CONFIGS: Record<TempoId, TempoConfig> = {
  slow: {
    id: 'slow',
    label: 'Slow',
    subtitle: 'Original',
    beatWindowMs: 3200,
    countInMs: 1200,
    subBeatMs: 800,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    subtitle: 'Steady',
    beatWindowMs: 2200,
    countInMs: 900,
    subBeatMs: 550,
  },
  fast: {
    id: 'fast',
    label: 'Fast',
    subtitle: 'Turbo',
    beatWindowMs: 1500,
    countInMs: 650,
    subBeatMs: 375,
  },
};

export const PLAYBACK_SPEEDS: readonly PlaybackSpeed[] = [
  0.75, 1, 1.25, 1.5, 2,
];

export const getTempoConfig = (tempo: TempoId): TempoConfig => {
  return TEMPO_CONFIGS[tempo];
};

export const getEffectiveBeatWindowMs = (
  tempo: TempoId,
  playbackSpeed: PlaybackSpeed = 1
): number => {
  const base = TEMPO_CONFIGS[tempo].beatWindowMs;
  return Math.max(650, Math.round(base / playbackSpeed));
};

export const getEffectiveSubBeatMs = (
  tempo: TempoId,
  playbackSpeed: PlaybackSpeed = 1
): number => {
  const base = TEMPO_CONFIGS[tempo].subBeatMs;
  return Math.max(160, Math.round(base / playbackSpeed));
};

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  dodoBeatEnabled: true,
  spokenNumbersEnabled: true,
  volume: 0.75,
  tempo: 'slow',
  playbackSpeed: 1,
  reducedMotion: false,
  customAudioName: null,
};
