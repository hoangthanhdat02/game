'use client';

import { useEffect, useState } from 'react';

export function useCountdown(phaseEndsAt: number | null, serverNow: number): number {
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() => {
    if (!phaseEndsAt) return 0;
    return Math.max(0, Math.ceil((phaseEndsAt - serverNow) / 1000));
  });

  useEffect(() => {
    if (!phaseEndsAt) {
      setRemainingSeconds(0);
      return;
    }
    const clockOffsetMs = serverNow - Date.now();
    const update = () => {
      const approxServerNow = Date.now() + clockOffsetMs;
      setRemainingSeconds(Math.max(0, Math.ceil((phaseEndsAt - approxServerNow) / 1000)));
    };
    update();
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [phaseEndsAt, serverNow]);

  return remainingSeconds;
}
