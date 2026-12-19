import { useEffect } from 'react';
import { AppState } from 'react-native';

import { addReadingSeconds } from '@/services/reading-goal/reading-goal';

const FLUSH_MS = 5000;

/** Counts the seconds a reader is open and the app is in the foreground, for the reading goal. */
export function useReadingTimer() {
  useEffect(() => {
    let pending = 0;
    let since: number | null = AppState.currentState === 'active' ? Date.now() : null;

    const collect = () => {
      if (since === null) return;
      const now = Date.now();
      pending += (now - since) / 1000;
      since = now;
    };
    const flush = () => {
      collect();
      const seconds = Math.floor(pending);
      if (seconds < 1) return;
      pending -= seconds;
      addReadingSeconds(seconds);
    };

    const interval = setInterval(flush, FLUSH_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      flush();
      since = state === 'active' ? Date.now() : null;
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
      flush();
    };
  }, []);
}
