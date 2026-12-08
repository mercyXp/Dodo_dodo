import { getTempoConfig } from '../../shared/levels';
import type { GameSettings, TempoId } from '../../shared/types';

/**
 * Clean audio integration point for your own original recorded "Dodo Dodo" beat.
 * Place an audio file at `public/audio/dodo-beat.mp3` (or `.wav` / `.ogg`),
 * or select an audio file from the Settings panel at runtime.
 * If no custom file is present, the engine uses the built-in Web Audio rhythm.
 */
export const CUSTOM_DODO_BEAT_PATHS = [
  '/audio/dodo-beat.mp3',
  '/audio/dodo-beat.wav',
  '/audio/dodo-beat.ogg',
] as const;

class DodoAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private beatTimerId: number | null = null;
  private subBeatIndex = 0;
  private customBeatElement: HTMLAudioElement | null = null;
  private customBeatUrl: string | null = null;
  private customBeatChecked = false;
  private settings: GameSettings = {
    soundEnabled: true,
    dodoBeatEnabled: true,
    volume: 0.75,
    tempo: 'slow',
    reducedMotion: false,
    customAudioName: null,
  };

  public updateSettings(next: GameSettings): void {
    this.settings = next;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(
        next.soundEnabled ? next.volume : 0,
        this.ctx.currentTime
      );
    }
    if (this.customBeatElement) {
      this.customBeatElement.volume = next.soundEnabled ? next.volume : 0;
      if (!next.soundEnabled || !next.dodoBeatEnabled) {
        this.customBeatElement.pause();
      }
    }
  }

  public async setCustomAudioFile(file: File | null): Promise<string | null> {
    if (this.customBeatUrl && this.customBeatUrl.startsWith('blob:')) {
      URL.revokeObjectURL(this.customBeatUrl);
    }
    if (this.customBeatElement) {
      this.customBeatElement.pause();
      this.customBeatElement = null;
    }

    if (!file) {
      this.customBeatUrl = null;
      this.customBeatChecked = false;
      return null;
    }

    const objectUrl = URL.createObjectURL(file);
    this.customBeatUrl = objectUrl;
    this.customBeatChecked = true;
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

  private async resolveCustomAssetUrl(): Promise<string | null> {
    if (this.customBeatUrl) return this.customBeatUrl;
    if (this.customBeatChecked) return null;
    this.customBeatChecked = true;

    for (const candidate of CUSTOM_DODO_BEAT_PATHS) {
      try {
        const res = await fetch(candidate, { method: 'HEAD' });
        const contentType = res.headers.get('content-type') ?? '';
        if (res.ok && contentType.startsWith('audio/')) {
          this.customBeatUrl = candidate;
          return candidate;
        }
      } catch {
        // Ignore missing optional custom audio asset and use synthesized beat.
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
      // "Do-"
      this.playTone(392, 0.12, 'triangle', 0.35);
    } else if (step === 1) {
      // "-do"
      this.playTone(440, 0.12, 'triangle', 0.32);
    } else if (step === 2) {
      // "Do-do"
      this.playTone(523.25, 0.09, 'triangle', 0.34, 0);
      this.playTone(587.33, 0.1, 'triangle', 0.3, 0.09);
    } else {
      // Count accent!
      this.playTone(783.99, 0.14, 'sine', 0.42);
    }
  }

  public async startBeatLoop(
    tempo: TempoId,
    onSubBeat?: (subBeat: number) => void
  ): Promise<void> {
    this.stopBeatLoop();
    this.unlockFromUserGesture();
    this.subBeatIndex = 0;

    const tempoCfg = getTempoConfig(tempo);
    const customUrl = await this.resolveCustomAssetUrl();

    if (
      customUrl &&
      this.settings.soundEnabled &&
      this.settings.dodoBeatEnabled
    ) {
      const audio = new Audio(customUrl);
      audio.loop = true;
      audio.volume = this.settings.volume;
      audio.playbackRate =
        tempo === 'slow' ? 0.88 : tempo === 'fast' ? 1.28 : 1.0;
      this.customBeatElement = audio;
      try {
        await audio.play();
      } catch {
        // Fallback to synthesized rhythm if element playback fails
        this.customBeatElement = null;
      }
    }

    const triggerTick = () => {
      if (!this.customBeatElement) {
        this.playBeatPulse(this.subBeatIndex);
      }
      onSubBeat?.(this.subBeatIndex);
      this.subBeatIndex += 1;
    };

    triggerTick();
    this.beatTimerId = window.setInterval(triggerTick, tempoCfg.subBeatMs);
  }

  public stopBeatLoop(): void {
    if (this.beatTimerId !== null) {
      window.clearInterval(this.beatTimerId);
      this.beatTimerId = null;
    }
    if (this.customBeatElement) {
      this.customBeatElement.pause();
      this.customBeatElement.currentTime = 0;
      this.customBeatElement = null;
    }
    this.subBeatIndex = 0;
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

  public previewBeatOnce(tempo: TempoId): void {
    this.unlockFromUserGesture();
    const cfg = getTempoConfig(tempo);
    const step = Math.min(220, Math.round(cfg.subBeatMs * 0.45));
    this.playTone(392, 0.11, 'triangle', 0.35, 0);
    this.playTone(440, 0.11, 'triangle', 0.35, step / 1000);
    this.playTone(523.25, 0.1, 'triangle', 0.36, (step * 2) / 1000);
    this.playTone(783.99, 0.16, 'sine', 0.44, (step * 3) / 1000);
  }
}

export const dodoAudio = new DodoAudioEngine();
