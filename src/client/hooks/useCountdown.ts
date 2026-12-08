import { useEffect, useState } from 'react';
import { getMsUntilNextUtcMidnight } from '../../shared/daily';

export const formatCountdown = (ms: number): string => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((unit) => String(unit).padStart(2, '0'))
    .join(':');
};

export const useUtcMidnightCountdown = (): string => {
  const [countdown, setCountdown] = useState<string>(() =>
    formatCountdown(getMsUntilNextUtcMidnight())
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(formatCountdown(getMsUntilNextUtcMidnight()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return countdown;
};
