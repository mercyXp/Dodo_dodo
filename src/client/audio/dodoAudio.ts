import {
  DEFAULT_SETTINGS,
  getEffectiveSubBeatMs,
  getTempoConfig,
} from '../../shared/levels';
import type { GameSettings, PlaybackSpeed, TempoId } from '../../shared/types';

/**
 * Primary continuous Dodo rhythm audio paths (no spoken numbers).
 * Place your pure Dodo Dodo beat at `public/audio/dodo_rythm.mp3`.
 */
export const RHYTHM_AUDIO_PATHS = [
  '/audio/dodo_rythm.mp3',
  '/audio/dodo-beat.mp3',
  '/audio/dodo-beat.wav',
  '/audio/dodo-beat.ogg',
  '/audio/dodo-beat.m4a',
] as const;

type ResolvedTrack = {
  url: string;
  loopContinuously: boolean;
};

const getPlaybackRate = (
  tempo: TempoId,
  playbackSpeed: PlaybackSpeed
): number => {
  const tempoMultiplier =
    tempo === 'slow' ? 0.92 : tempo === 'fast' ? 1.18 : 1.0;
  return Math.max(0.5, Math.min(3.0, tempoMultiplier * playbackSpeed));
};

class DodoAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private beatTimerId: number | null = null;
  private subBeatIndex = 0;
  private playbackGeneration = 0;
  private customBeatElement: HTMLAudioElement | null = null;
  private spokenClipElement: HTMLAudioElement | null = null;
  private uploadedBeatUrl: string | null = null;
  private cachedRhythmUrl: string | null | undefined = undefined;
  private levelAudioCache = new Map<number, string | null>();
  private numberClipCache = new Map<number, string | null>();
  private activeLoopTempo: TempoId = 'slow';
  private activeOnSubBeat: ((subBeat: number) => void) | undefined = undefined;
  private isLoopRunning = false;
  private settings: GameSettings = { ...DEFAULT_SETTINGS };

  public updateSettings(next: GameSettings): void {
    const prevSpeed = this.settings.playbackSpeed;
    const prevBeatEnabled = this.settings.dodoBeatEnabled;
    const prevSoundEnabled = this.settings.soundEnabled;
    this.settings = next;

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(
        next.soundEnabled ? next.volume : 0,
        this.ctx.currentTime
      );
    }

    if (!next.soundEnabled || !next.spokenNumbersEnabled) {
      this.stopSpokenNumber();
    }

    if (this.customBeatElement) {
      this.customBeatElement.volume = next.soundEnabled ? next.volume : 0;
      this.customBeatElement.playbackRate = getPlaybackRate(
        this.activeLoopTempo,
        next.playbackSpeed
      );
      if (!next.soundEnabled || !next.dodoBeatEnabled) {
        this.customBeatElement.pause();
      } else if (
        this.isLoopRunning &&
        (!prevSoundEnabled || !prevBeatEnabled)
      ) {
        void this.customBeatElement.play().catch(() => {});
      }
    }

    // Re-sync the sub-beat timer interval live if speed changed mid-run
    if (this.isLoopRunning && prevSpeed !== next.playbackSpeed) {
      this.restartBeatTicker();
    }
  }

  public async setCustomAudioFile(file: File | null): Promise<string | null> {
    if (this.uploadedBeatUrl && this.uploadedBeatUrl.startsWith('blob:')) {
      URL.revokeObjectURL(this.uploadedBeatUrl);
    }
    this.stopBeatLoop();

    if (!file) {
      this.uploadedBeatUrl = null;
      return null;
    }

    this.uploadedBeatUrl = URL.createObjectURL(file);
    return file.name;
  }

  public unlockFromUserGesture(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtor = window.AudioContext;
      if (!AudioCtor) return;
      this.ctx = new AudioCtor();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.settings.soundEnabled
        ? this.settings.volume
        : 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private async probeAudioUrl(candidate: string): Promise<boolean> {
    try {
      const res = await fetch(candidate, { method: 'HEAD' });
      const contentType = res.headers.get('content-type') ?? '';
      return (
        res.ok &&
        (contentType.startsWith('audio/') ||
          contentType === 'video/mp4' ||
          contentType === 'application/ogg')
      );
    } catch {
      return false;
    }
  }

  private async resolveRhythmTrack(
    levelMaxNumber?: number
  ): Promise<ResolvedTrack | null> {
    if (this.uploadedBeatUrl) {
      return { url: this.uploadedBeatUrl, loopContinuously: true };
    }

    if (this.cachedRhythmUrl === undefined) {
      let found: string | null = null;
      for (const candidate of RHYTHM_AUDIO_PATHS) {
        if (await this.probeAudioUrl(candidate)) {
          found = candidate;
          break;
        }
      }
      this.cachedRhythmUrl = found;
    }

    if (this.cachedRhythmUrl) {
      return { url: this.cachedRhythmUrl, loopContinuously: true };
    }

    // Optional fallback for level-specific recordings (e.g. Level_1-10.mp3)
    if (levelMaxNumber !== undefined) {
      let levelUrl = this.levelAudioCache.get(levelMaxNumber);
      if (levelUrl === undefined) {
        const candidate = `/audio/Level_1-${levelMaxNumber}.mp3`;
        levelUrl = (await this.probeAudioUrl(candidate)) ? candidate : null;
        this.levelAudioCache.set(levelMaxNumber, levelUrl);
      }
      if (levelUrl) {
        return { url: levelUrl, loopContinuously: false };
      }
    }

    return null;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    gainScale: number,
    delaySec = 0
  ): void {
    if (!this.settings.soundEnabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime + delaySec;
    const osc = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.exponentialRampToValueAtTime(
      Math.max(0.01, gainScale),
      now + 0.012
    );
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(noteGain);
    noteGain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playBeatPulse(stepIndex: number): void {
    if (!this.settings.soundEnabled || !this.settings.dodoBeatEnabled) return;
    this.unlockFromUserGesture();

    const step = stepIndex % 4;
    if (step === 0) {
      this.playTone(392, 0.12, 'triangle', 0.35);
    } else if (step === 1) {
      this.playTone(440, 0.12, 'triangle', 0.32);
    } else if (step === 2) {
      this.playTone(523.25, 0.09, 'triangle', 0.34, 0);
      this.playTone(587.33, 0.1, 'triangle', 0.3, 0.09);
    } else {
      this.playTone(783.99, 0.14, 'sine', 0.42);
    }
  }

  private restartBeatTicker(): void {
    if (this.beatTimerId !== null) {
      window.clearInterval(this.beatTimerId);
      this.beatTimerId = null;
    }

    const subBeatMs = getEffectiveSubBeatMs(
      this.activeLoopTempo,
      this.settings.playbackSpeed
    );

    const triggerTick = () => {
      if (!this.isLoopRunning) return;
      if (!this.customBeatElement) {
        this.playBeatPulse(this.subBeatIndex);
      }
      this.activeOnSubBeat?.(this.subBeatIndex);
      this.subBeatIndex += 1;
    };

    this.beatTimerId = window.setInterval(triggerTick, subBeatMs);
  }

  public async startBeatLoop(
    tempo: TempoId,
    onSubBeat?: (subBeat: number) => void,
    levelMaxNumber?: number
  ): Promise<void> {
    this.stopBeatLoop();
    this.unlockFromUserGesture();

    const myGeneration = this.playbackGeneration;
    this.isLoopRunning = true;
    this.activeLoopTempo = tempo;
    this.activeOnSubBeat = onSubBeat;
    this.subBeatIndex = 0;

    const track = await this.resolveRhythmTrack(levelMaxNumber);
    if (myGeneration !== this.playbackGeneration || !this.isLoopRunning) {
      return;
    }

    if (track && this.settings.soundEnabled && this.settings.dodoBeatEnabled) {
      const audio = new Audio(track.url);
      audio.loop = track.loopContinuously;
      audio.volume = this.settings.volume;
      audio.preservesPitch = true;
      audio.playbackRate = getPlaybackRate(tempo, this.settings.playbackSpeed);
      if (!track.loopContinuously) {
        audio.onended = () => {
          if (myGeneration === this.playbackGeneration && this.customBeatElement === audio) {
            this.customBeatElement = null;
          }
        };
      }
      this.customBeatElement = audio;
      try {
        await audio.play();
      } catch {
        if (this.customBeatElement === audio) {
          this.customBeatElement = null;
        }
      }
      if (myGeneration !== this.playbackGeneration || !this.isLoopRunning) {
        audio.pause();
        if (this.customBeatElement === audio) {
          this.customBeatElement = null;
        }
        return;
      }
    }

    if (!this.customBeatElement) {
      this.playBeatPulse(this.subBeatIndex);
    }
    this.activeOnSubBeat?.(this.subBeatIndex);
    this.subBeatIndex += 1;
    this.restartBeatTicker();
  }

  public stopBeatLoop(): void {
    this.playbackGeneration += 1;
    this.isLoopRunning = false;
    this.activeOnSubBeat = undefined;

    if (this.beatTimerId !== null) {
      window.clearInterval(this.beatTimerId);
      this.beatTimerId = null;
    }
    if (this.customBeatElement) {
      this.customBeatElement.onended = null;
      this.customBeatElement.pause();
      this.customBeatElement.currentTime = 0;
      this.customBeatElement = null;
    }
    this.stopSpokenNumber();
    this.subBeatIndex = 0;
  }

  public stopSpokenNumber(): void {
    if (this.spokenClipElement) {
      this.spokenClipElement.pause();
      this.spokenClipElement.currentTime = 0;
      this.spokenClipElement = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech synthesis errors on restricted webviews
      }
    }
  }

  public async speakNumber(targetNumber: number): Promise<void> {
    if (!this.settings.soundEnabled || !this.settings.spokenNumbersEnabled) {
      return;
    }
    if (targetNumber < 1 || targetNumber > 100) return;

    this.stopSpokenNumber();
    const myGeneration = this.playbackGeneration;

    // 1. Optional individual recorded number clip (`/audio/numbers/1.mp3` .. `100.mp3`)
    let clipUrl = this.numberClipCache.get(targetNumber);
    if (clipUrl === undefined) {
      const candidate = `/audio/numbers/${targetNumber}.mp3`;
      clipUrl = (await this.probeAudioUrl(candidate)) ? candidate : null;
      this.numberClipCache.set(targetNumber, clipUrl);
    }

    if (myGeneration !== this.playbackGeneration || !this.isLoopRunning) {
      return;
    }

    if (clipUrl) {
      const clip = new Audio(clipUrl);
      clip.volume = this.settings.volume;
      clip.preservesPitch = true;
      clip.playbackRate = Math.max(
        0.75,
        Math.min(2, this.settings.playbackSpeed)
      );
      this.spokenClipElement = clip;
      try {
        await clip.play();
        return;
      } catch {
        if (this.spokenClipElement === clip) {
          this.spokenClipElement = null;
        }
      }
    }

    // 2. Browser Text-to-Speech fallback (supports 1 through 100)
    if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    ) {
      try {
        const utterance = new SpeechSynthesisUtterance(String(targetNumber));
        utterance.volume = this.settings.volume;
        utterance.rate = Math.max(
          0.75,
          Math.min(2, this.settings.playbackSpeed)
        );
        utterance.pitch = 1.05;
        window.speechSynthesis.speak(utterance);
        return;
      } catch {
        // Fall through to subtle chime fallback
      }
    }

    // 3. Minimal tone cue fallback if speech synthesis is unsupported
    this.playTone(880, 0.08, 'sine', 0.25);
  }

  public playDodoTap(tapCount: number): void {
    if (!this.settings.soundEnabled) return;
    this.unlockFromUserGesture();
    const notes = [392, 440, 523.25, 659.25];
    const freq = notes[(tapCount - 1) % notes.length] ?? 440;
    this.playTone(freq, 0.11, 'triangle', 0.42);
  }

  public playCorrectTap(stepNumber: number): void {
    if (!this.settings.soundEnabled) return;
    this.unlockFromUserGesture();
    const semitone = stepNumber % 8;
    const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];
    const freq = scale[semitone] ?? 659.25;
    this.playTone(freq, 0.16, 'sine', 0.45);
    this.playTone(freq * 1.5, 0.12, 'triangle', 0.18, 0.03);
  }

  public playWrongTap(): void {
    if (!this.settings.soundEnabled) return;
    this.unlockFromUserGesture();
    this.playTone(196, 0.18, 'sawtooth', 0.35, 0);
    this.playTone(146.83, 0.28, 'sawtooth', 0.32, 0.11);
  }

  public playMissedBeat(): void {
    if (!this.settings.soundEnabled) return;
    this.unlockFromUserGesture();
    this.playTone(330, 0.14, 'triangle', 0.35, 0);
    this.playTone(246.94, 0.18, 'triangle', 0.32, 0.1);
    this.playTone(174.61, 0.26, 'sine', 0.3, 0.22);
  }

  public playVictory(): void {
    if (!this.settings.soundEnabled) return;
    this.unlockFromUserGesture();
    this.playTone(523.25, 0.18, 'triangle', 0.38, 0);
    this.playTone(659.25, 0.18, 'triangle', 0.38, 0.1);
    this.playTone(783.99, 0.2, 'triangle', 0.4, 0.2);
    this.playTone(1046.5, 0.45, 'sine', 0.46, 0.32);
  }

  public previewBeatOnce(
    tempo: TempoId,
    playbackSpeed: PlaybackSpeed = this.settings.playbackSpeed
  ): void {
    this.unlockFromUserGesture();
    const cfg = getTempoConfig(tempo);
    const step = Math.min(
      240,
      Math.round((cfg.subBeatMs * 0.45) / playbackSpeed)
    );
    this.playTone(392, 0.11, 'triangle', 0.35, 0);
    this.playTone(440, 0.11, 'triangle', 0.35, step / 1000);
    this.playTone(523.25, 0.1, 'triangle', 0.36, (step * 2) / 1000);
    this.playTone(783.99, 0.16, 'sine', 0.44, (step * 3) / 1000);
  }
}

export const dodoAudio = new DodoAudioEngine();
