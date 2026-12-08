import { type ChangeEvent, useRef } from 'react';
import { PLAYBACK_SPEEDS, TEMPO_CONFIGS } from '../../shared/levels';
import type { GameSettings, PlaybackSpeed, TempoId } from '../../shared/types';
import { dodoAudio } from '../audio/dodoAudio';

type SettingsModalProps = {
  isPauseMode: boolean;
  canChangeTempo: boolean;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onClose: () => void;
  onRestart?: () => void;
  onQuit?: () => void;
  onOpenHowToPlay: () => void;
};

const TEMPO_ORDER: readonly TempoId[] = ['slow', 'normal', 'fast'];

export const SettingsModal = ({
  isPauseMode,
  canChangeTempo,
  settings,
  onUpdateSettings,
  onClose,
  onRestart,
  onQuit,
  onOpenHowToPlay,
}: SettingsModalProps) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleTempoSelect = (tempo: TempoId) => {
    if (!canChangeTempo) return;
    onUpdateSettings({ ...settings, tempo });
  };

  const handleSpeedSelect = (playbackSpeed: PlaybackSpeed) => {
    onUpdateSettings({ ...settings, playbackSpeed });
  };

  const handleCustomAudioChange = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0] ?? null;
    const fileName = await dodoAudio.setCustomAudioFile(file);
    onUpdateSettings({
      ...settings,
      customAudioName: fileName,
    });
  };

  const handleClearCustomAudio = async () => {
    await dodoAudio.setCustomAudioFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onUpdateSettings({
      ...settings,
      customAudioName: null,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="animate-dodo-pop w-full max-w-sm bg-slate-50 text-slate-900 rounded-3xl p-5 shadow-2xl border-4 border-purple-300/60 my-auto">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-2xl font-black text-purple-950">
            {isPauseMode ? 'Pause' : 'Settings'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-purple-100 text-purple-900 font-black flex items-center justify-center cursor-pointer hover:bg-purple-200"
          >
            ✕
          </button>
        </div>

        {/* Dodo Tempo Mode */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-black uppercase tracking-wider text-purple-700">
              Dodo Speed
            </span>
            {!canChangeTempo ? (
              <span className="text-[10px] font-bold text-slate-500">
                Tempo locked during run
              </span>
            ) : null}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {TEMPO_ORDER.map((tempoId) => {
              const cfg = TEMPO_CONFIGS[tempoId];
              const active = settings.tempo === tempoId;
              const icon =
                tempoId === 'slow' ? '🐢' : tempoId === 'normal' ? '🐇' : '⚡';
              return (
                <button
                  key={tempoId}
                  type="button"
                  disabled={!canChangeTempo}
                  onClick={() => handleTempoSelect(tempoId)}
                  className={`rounded-2xl py-2 px-2 flex flex-col items-center border-2 transition-all ${
                    active
                      ? 'bg-amber-300 border-amber-500 text-slate-950 shadow-sm'
                      : 'bg-purple-100/70 border-purple-200 text-purple-950'
                  } ${
                    canChangeTempo
                      ? 'cursor-pointer hover:brightness-98'
                      : 'opacity-70 cursor-not-allowed'
                  }`}
                >
                  <span className="text-base leading-none mb-0.5">{icon}</span>
                  <span className="text-xs font-black">{cfg.label}</span>
                  <span className="text-[10px] font-bold text-slate-600">
                    ({cfg.subtitle})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Playback Speed (0.75x - 2x) */}
        <div className="mb-3.5">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-black uppercase tracking-wider text-purple-700">
              Playback Speed
            </span>
            <span className="text-[10px] font-bold text-purple-600">
              Syncs rhythm &amp; voice
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {PLAYBACK_SPEEDS.map((speed) => {
              const active = settings.playbackSpeed === speed;
              return (
                <button
                  key={speed}
                  type="button"
                  onClick={() => handleSpeedSelect(speed)}
                  className={`py-1.5 rounded-xl text-xs font-black border-2 cursor-pointer transition-colors ${
                    active
                      ? 'bg-purple-700 border-purple-900 text-white'
                      : 'bg-purple-100/70 border-purple-200 text-purple-950 hover:bg-purple-200/70'
                  }`}
                >
                  {speed}x
                </button>
              );
            })}
          </div>
        </div>

        {/* Audio Toggles & Volume */}
        <div className="space-y-2 bg-purple-50 rounded-2xl p-3 border border-purple-200 mb-3">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm font-extrabold text-purple-950">
              🔊 Sound Effects
            </span>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  soundEnabled: e.target.checked,
                })
              }
              className="w-5 h-5 accent-emerald-600 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm font-extrabold text-purple-950">
              🎵 Dodo Beat Rhythm
            </span>
            <input
              type="checkbox"
              checked={settings.dodoBeatEnabled}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  dodoBeatEnabled: e.target.checked,
                })
              }
              className="w-5 h-5 accent-emerald-600 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm font-extrabold text-purple-950">
              🗣️ Spoken Numbers (1–100)
            </span>
            <input
              type="checkbox"
              checked={settings.spokenNumbersEnabled}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  spokenNumbersEnabled: e.target.checked,
                })
              }
              className="w-5 h-5 accent-emerald-600 cursor-pointer"
            />
          </label>

          <div className="pt-1">
            <div className="flex items-center justify-between text-xs font-bold text-purple-900 mb-1">
              <span>Volume</span>
              <span>{Math.round(settings.volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.volume * 100)}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  volume: Number(e.target.value) / 100,
                })
              }
              aria-label="Audio volume"
              className="w-full accent-purple-700 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                dodoAudio.previewBeatOnce(
                  settings.tempo,
                  settings.playbackSpeed
                )
              }
              className="text-xs font-black px-3 py-1.5 rounded-full bg-purple-200 text-purple-950 cursor-pointer hover:bg-purple-300"
            >
              ▶ Test Beat
            </button>
            <label className="flex items-center gap-1.5 text-xs font-bold text-purple-900 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    reducedMotion: e.target.checked,
                  })
                }
                className="w-4 h-4 accent-purple-700 cursor-pointer"
              />
              Reduced motion
            </label>
          </div>
        </div>

        {/* Custom Dodo Beat Recording Integration */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 mb-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-black text-amber-950">
                Custom Rhythm Audio
              </div>
              <div className="text-[11px] font-semibold text-amber-800 truncate max-w-[170px]">
                {settings.customAudioName ?? 'Auto: dodo_rythm.mp3 / built-in'}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                onChange={(e) => {
                  void handleCustomAudioChange(e);
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs font-black px-2.5 py-1.5 rounded-full bg-amber-300 text-slate-950 cursor-pointer hover:bg-amber-400"
              >
                Load File
              </button>
              {settings.customAudioName ? (
                <button
                  type="button"
                  onClick={() => {
                    void handleClearCustomAudio();
                  }}
                  className="text-xs font-black px-2 py-1.5 rounded-full bg-slate-200 text-slate-700 cursor-pointer"
                >
                  Reset
                </button>
              ) : null}
            </div>
          </div>
          <p className="text-[10px] font-semibold text-amber-800/80 mt-1.5">
            Save pure Dodo rhythm at{' '}
            <code className="font-mono">public/audio/dodo_rythm.mp3</code> to loop continuously up to 100.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="w-full py-2 rounded-full bg-purple-100 text-purple-950 font-extrabold text-sm cursor-pointer hover:bg-purple-200"
          >
            ? How to Play
          </button>

          {isPauseMode ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="dodo-btn-gold w-full py-3 rounded-full text-slate-950 font-black text-base cursor-pointer"
              >
                Resume
              </button>
              <div className="grid grid-cols-2 gap-2">
                {onRestart ? (
                  <button
                    type="button"
                    onClick={onRestart}
                    className="py-2.5 rounded-full bg-purple-200 text-purple-950 font-black text-sm cursor-pointer hover:bg-purple-300"
                  >
                    Restart from 1
                  </button>
                ) : null}
                {onQuit ? (
                  <button
                    type="button"
                    onClick={onQuit}
                    className="py-2.5 rounded-full bg-rose-100 text-rose-800 font-black text-sm cursor-pointer hover:bg-rose-200"
                  >
                    Quit
                  </button>
                ) : null}
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="dodo-btn-gold w-full py-3 rounded-full text-slate-950 font-black text-base cursor-pointer"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
