import { DodoLogo, StopwatchPlayArt } from '../components/DodoArt';

type WelcomeScreenProps = {
  onPlay: () => void;
  onHowToPlay: () => void;
  onOpenSettings: () => void;
};

export const WelcomeScreen = ({
  onPlay,
  onHowToPlay,
  onOpenSettings,
}: WelcomeScreenProps) => {
  return (
    <div className="dodo-bg min-h-screen w-full flex flex-col items-center justify-between px-6 py-7 text-white relative">
      <div className="w-full max-w-md flex justify-end">
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Game info and settings"
          className="w-9 h-9 rounded-full bg-purple-800/80 border border-purple-300/35 flex items-center justify-center text-sm font-black text-purple-100 cursor-pointer hover:bg-purple-700"
        >
          i
        </button>
      </div>

      <div className="flex flex-col items-center gap-5 my-auto">
        <DodoLogo />
        <div className="animate-dodo-float">
          <StopwatchPlayArt size={104} />
        </div>
        <div className="text-center max-w-xs space-y-1.5">
          <p className="text-lg font-extrabold text-amber-200 leading-snug">
            The daily number counting challenge!
          </p>
          <p className="text-sm font-semibold text-purple-200/90">
            Find the number. Keep the rhythm. Don&apos;t lose your place.
          </p>
        </div>
      </div>

      <div className="w-full max-w-xs flex flex-col gap-3 pb-2">
        <button
          type="button"
          onClick={onPlay}
          className="dodo-btn-gold w-full py-4 rounded-full text-slate-950 font-black text-2xl tracking-wide cursor-pointer transition-transform hover:brightness-105"
        >
          Play
        </button>
        <button
          type="button"
          onClick={onHowToPlay}
          className="dodo-btn-purple w-full py-3 rounded-full text-white font-extrabold text-base cursor-pointer transition-transform hover:brightness-110"
        >
          How to Play
        </button>
      </div>
    </div>
  );
};
