import type { SVGProps } from 'react';

export const DodoLogo = ({ compact = false }: { compact?: boolean }) => {
  return (
    <div className="flex flex-col items-center select-none">
      <div
        className={
          compact
            ? 'text-3xl font-black tracking-tight leading-none text-amber-300 drop-shadow-[0_4px_0_#4c1d95]'
            : 'text-5xl font-black tracking-tight leading-none text-amber-300 drop-shadow-[0_5px_0_#4c1d95]'
        }
        style={{
          WebkitTextStroke: compact ? '1.5px #2e1065' : '2px #2e1065',
        }}
      >
        Dodo
      </div>
      <div
        className={
          compact
            ? 'text-3xl font-black tracking-tight leading-none text-white -mt-1 drop-shadow-[0_4px_0_#4c1d95]'
            : 'text-5xl font-black tracking-tight leading-none text-white -mt-1.5 drop-shadow-[0_5px_0_#4c1d95]'
        }
        style={{
          WebkitTextStroke: compact ? '1.5px #2e1065' : '2px #2e1065',
        }}
      >
        Dodo
      </div>
    </div>
  );
};

export const StopwatchPlayArt = ({ size = 84 }: { size?: number }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
    >
      <rect x="40" y="6" width="16" height="8" rx="4" fill="#FDE047" stroke="#2E1065" strokeWidth="3" />
      <rect x="44" y="13" width="8" height="6" fill="#F59E0B" />
      <path d="M68 18L76 26" stroke="#FDE047" strokeWidth="6" strokeLinecap="round" />
      <circle cx="48" cy="54" r="34" fill="#FACC15" stroke="#2E1065" strokeWidth="4" />
      <circle cx="48" cy="54" r="26" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="3" />
      <polygon points="42,41 63,54 42,67" fill="#6D28D9" stroke="#2E1065" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
};

export const PlayerAvatar = ({ size = 44 }: { size?: number }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="32" cy="32" r="30" fill="#7C3AED" stroke="#FDE047" strokeWidth="3" />
      <ellipse cx="32" cy="39" rx="16" ry="15" fill="#FDE047" />
      <ellipse cx="32" cy="43" rx="11" ry="9" fill="#FEF9C3" />
      <circle cx="26" cy="27" r="3.2" fill="#1E1B4B" />
      <circle cx="38" cy="27" r="3.2" fill="#1E1B4B" />
      <circle cx="27" cy="26" r="1.1" fill="#FFFFFF" />
      <circle cx="39" cy="26" r="1.1" fill="#FFFFFF" />
      <path d="M27 33C29 37 35 37 37 33L32 30L27 33Z" fill="#EA580C" stroke="#9A3412" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M26 16C28 11 33 11 35 15" stroke="#FDE047" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
};

export const OopsDodoArt = () => {
  return (
    <svg
      width="110"
      height="110"
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="60" cy="62" r="46" fill="#4C1D95" opacity="0.55" />
      <ellipse cx="60" cy="70" rx="34" ry="30" fill="#FBBF24" stroke="#2E1065" strokeWidth="4" />
      <ellipse cx="60" cy="76" rx="22" ry="18" fill="#FEF3C7" />
      <path d="M41 53L51 59M51 53L41 59" stroke="#1E1B4B" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M69 53L79 59M79 53L69 59" stroke="#1E1B4B" strokeWidth="3.5" strokeLinecap="round" />
      <ellipse cx="60" cy="68" rx="9" ry="6" fill="#FB7185" stroke="#9F1239" strokeWidth="2" />
      <path d="M25 42L18 33M95 42L102 33M60 22V12" stroke="#F87171" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
};

export const VictoryTrophyArt = () => {
  return (
    <svg
      width="116"
      height="104"
      viewBox="0 0 120 110"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="60" cy="54" r="46" fill="#7C3AED" opacity="0.45" />
      <path d="M35 30H85V52C85 67 74 78 60 78C46 78 35 67 35 52V30Z" fill="#FACC15" stroke="#92400E" strokeWidth="4" />
      <path d="M35 36H22C22 50 28 57 36 58" stroke="#FDE047" strokeWidth="5" strokeLinecap="round" />
      <path d="M85 36H98C98 50 92 57 84 58" stroke="#FDE047" strokeWidth="5" strokeLinecap="round" />
      <rect x="53" y="77" width="14" height="14" fill="#F59E0B" stroke="#92400E" strokeWidth="3" />
      <rect x="40" y="90" width="40" height="10" rx="5" fill="#FDE047" stroke="#92400E" strokeWidth="3" />
      <polygon points="60,39 64,48 74,49 66,55 68,65 60,60 52,65 54,55 46,49 56,48" fill="#FEF9C3" />
    </svg>
  );
};

export const IconPause = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <rect x="6" y="4" width="4" height="16" rx="1.5" />
    <rect x="14" y="4" width="4" height="16" rx="1.5" />
  </svg>
);

export const IconSettings = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <circle cx="12" cy="12" r="3.2" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

export const IconVolume = ({
  muted,
  ...props
}: SVGProps<SVGSVGElement> & { muted: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
    {muted ? (
      <>
        <line x1="22" y1="9" x2="16" y2="15" />
        <line x1="16" y1="9" x2="22" y2="15" />
      </>
    ) : (
      <>
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
      </>
    )}
  </svg>
);

export const IconBack = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

export const IconLock = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 1 1 8 0v4" />
  </svg>
);

export const IconCheck = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
