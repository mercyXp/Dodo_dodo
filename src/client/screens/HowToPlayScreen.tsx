import { useState } from 'react';
import { dodoAudio } from '../audio/dodoAudio';
import { IconBack } from '../components/DodoArt';

type HowToPlayScreenProps = {
  onDone: () => void;
};

const DEMO_POSITIONS = [
  { value: 3, pos: 'col-start-1 row-start-1', color: 'bg-sky-300 text-slate-950 border-sky-600' },
  { value: 1, pos: 'col-start-3 row-start-1', color: 'bg-amber-300 text-slate-950 border-amber-600' },
  { value: 4, pos: 'col-start-1 row-start-3', color: 'bg-rose-400 text-white border-rose-700' },
  { value: 2, pos: 'col-start-3 row-start-3', color: 'bg-emerald-300 text-slate-950 border-emerald-600' },
] as const;

export const HowToPlayScreen = ({ onDone }: HowToPlayScreenProps) => {
  const [demoStarted, setDemoStarted] = useState(false);
  const [demoNext, setDemoNext] = useState(1);
  const [demoStatus, setDemoStatus] = useState<string>(
    'Tap START to test the 1–4 mini board!'
  );

  const handleDemoStart = () => {
    dodoAudio.unlockFromUserGesture();
    dodoAudio.previewBeatOnce('slow');
    setDemoStarted(true);
    setDemoNext(1);
    setDemoStatus('Dodo Dodo... Find 1!');
  };

  const handleDemoTap = (value: number) => {
    if (!demoStarted) return;
    if (value === demoNext) {
      dodoAudio.playCorrectTap(value);
      if (value === 4) {
        dodoAudio.playVictory();
        setDemoStarted(false);
        setDemoNext(1);
        setDemoStatus('Awesome! You cleared the mini demo!');
      } else {
        setDemoNext(value + 1);
        setDemoStatus(`Nice! Now find ${value + 1}...`);
      }
    } else {
      dodoAudio.playWrongTap();
      setDemoStarted(false);
      setDemoNext(1);
      setDemoStatus('Oops! Wrong number restarts from 1.');
    }
  };

  return (
    <div className="dodo-bg min-h-screen w-full flex flex-col items-center px-4 py-5 text-white">
      <div className="w-full max-w-md flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onDone}
            aria-label="Back"
            className="w-10 h-10 rounded-full bg-purple-900/80 border border-purple-400/30 flex items-center justify-center cursor-pointer hover:bg-purple-800"
          >
            <IconBack className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-black">How to Play</h1>
          <div className="w-10" />
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="bg-purple-900/75 border border-purple-400/25 rounded-2xl p-3 flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-indigo-500 text-xs font-black flex items-center justify-center shrink-0">
              1
            </span>
            <div className="text-sm font-bold text-purple-100">
              Press <span className="text-emerald-300 font-black">START</span> in the center to begin the Dodo rhythm.
            </div>
          </div>

          <div className="bg-purple-900/75 border border-purple-400/25 rounded-2xl p-3 flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-indigo-500 text-xs font-black flex items-center justify-center shrink-0">
              2
            </span>
            <div className="text-sm font-bold text-purple-100">
              Tap numbers in order (<span className="text-amber-300 font-black">1, 2, 3...</span>) before the next beat arrives.
            </div>
          </div>

          <div className="bg-purple-900/75 border border-purple-400/25 rounded-2xl p-3 flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-indigo-500 text-xs font-black flex items-center justify-center shrink-0">
              3
            </span>
            <div className="text-sm font-bold text-purple-100">
              Pick your Dodo speed before starting: <span className="text-sky-300 font-black">Slow</span>, <span className="text-sky-300 font-black">Normal</span>, or <span className="text-sky-300 font-black">Fast</span>.
            </div>
          </div>

          <div className="bg-purple-900/75 border border-purple-400/25 rounded-2xl p-3 flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-rose-500 text-xs font-black flex items-center justify-center shrink-0">
              4
            </span>
            <div className="text-sm font-bold text-purple-100">
              One wrong tap or missed beat ends the run — you restart from <span className="text-rose-300 font-black">1</span>!
            </div>
          </div>
        </div>

        {/* Interactive Mini Demo Board */}
        <div className="bg-purple-950/70 border border-purple-400/30 rounded-2xl p-3.5">
          <div className="text-center text-xs font-extrabold text-amber-200 mb-2.5">
            {demoStatus}
          </div>
          <div className="grid grid-cols-3 grid-rows-3 gap-2 max-w-[210px] mx-auto">
            {DEMO_POSITIONS.map((item) => {
              const done = demoStarted && item.value < demoNext;
              return (
                <button
                  key={item.value}
                  type="button"
                  disabled={!demoStarted || done}
                  onClick={() => handleDemoTap(item.value)}
                  className={`${item.pos} h-12 rounded-full border-2 font-black text-lg flex items-center justify-center transition-all ${
                    done
                      ? 'bg-emerald-950/50 text-emerald-300/40 border-emerald-500/30 scale-90'
                      : `${item.color} ${
                          demoStarted
                            ? 'cursor-pointer hover:scale-105'
                            : 'opacity-75 cursor-default'
                        }`
                  }`}
                >
                  {item.value}
                </button>
              );
            })}

            <button
              type="button"
              onClick={handleDemoStart}
              className="col-start-2 row-start-2 h-12 rounded-full dodo-btn-green border-2 border-white text-xs font-black text-white cursor-pointer"
            >
              {demoStarted ? `FIND ${demoNext}` : 'START'}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onDone}
          className="dodo-btn-gold w-full py-3.5 rounded-full text-slate-950 font-black text-lg cursor-pointer hover:brightness-105"
        >
          Got It!
        </button>
      </div>
    </div>
  );
};
