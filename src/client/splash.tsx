import './index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { getDailyChallengeConfig } from '../shared/daily';
import { DodoLogo, StopwatchPlayArt } from './components/DodoArt';

export const Splash = () => {
  const daily = getDailyChallengeConfig();
  const username = context.username;

  return (
    <div className="dodo-bg flex flex-col justify-between items-center min-h-screen w-full px-5 py-5 text-white overflow-hidden">
      <div className="flex items-center justify-between w-full max-w-md text-xs font-bold text-purple-200">
        <span className="px-3 py-1 rounded-full bg-purple-900/70 border border-purple-400/30">
          {daily.dateUtc} UTC
        </span>
        <span className="px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200">
          Daily: 1–{daily.maxNumber}
        </span>
      </div>

      <div className="flex flex-col items-center gap-3 my-2">
        <DodoLogo />
        <div className="animate-dodo-float my-1">
          <StopwatchPlayArt size={78} />
        </div>
        <p className="text-sm sm:text-base font-bold text-center text-purple-100 max-w-xs leading-snug">
          Find the number. Keep the rhythm. Don&apos;t lose your place.
        </p>
        {username ? (
          <p className="text-xs font-semibold text-purple-300">
            Ready to count, <span className="text-amber-300">u/{username}</span>?
          </p>
        ) : null}
      </div>

      <div className="flex flex-col items-center gap-2 w-full max-w-xs">
        <button
          type="button"
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
          className="dodo-btn-gold w-full py-3.5 rounded-full text-slate-950 font-black text-xl tracking-wide cursor-pointer transition-transform hover:brightness-105"
        >
          Play Daily Challenge
        </button>
        <p className="text-[11px] text-purple-300/90 font-semibold text-center">
          19 Levels • Solo Practice • Pass &amp; Play • Daily Leaderboard
        </p>
      </div>
    </div>
  );
};

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <Splash />
    </StrictMode>
  );
}
