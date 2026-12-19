import { useMemo, useSyncExternalStore } from 'react';

import { getSetting, setSetting, subscribeToSettings } from '@/services/settings/settings-store';

/** Reading time is kept for this many days, today included. Older days are deleted. */
export const DAYS_KEPT = 7;
export const DEFAULT_GOAL_MINUTES = 5;
export const GOAL_OPTIONS = [5, 10, 15, 20, 30, 45, 60] as const;

const GOAL_KEY = 'readingGoalMinutes';
const LOG_KEY = 'readingLog';

/** Seconds read per day, keyed by local date (YYYY-MM-DD). */
type Log = Record<string, number>;
const EMPTY_LOG: Log = {};

const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function dayKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** The kept days, oldest first, today last. */
function keptDays() {
  const days: { key: string; label: string }[] = [];
  for (let back = DAYS_KEPT - 1; back >= 0; back--) {
    const date = new Date();
    date.setDate(date.getDate() - back);
    days.push({ key: dayKey(date), label: WEEKDAY_LETTERS[date.getDay()] });
  }
  return days;
}

function getLog(): Log {
  const saved = getSetting(LOG_KEY);
  return saved && typeof saved === 'object' ? (saved as Log) : EMPTY_LOG;
}

function getGoalMinutes() {
  const saved = getSetting(GOAL_KEY);
  return typeof saved === 'number' && saved > 0 ? saved : DEFAULT_GOAL_MINUTES;
}

/** Deletes the days before the last seven. Call it every time the app opens. */
export function pruneReadingLog() {
  const log = getLog();
  const keep = new Set(keptDays().map((day) => day.key));
  const kept = Object.entries(log).filter(([key]) => keep.has(key));
  if (kept.length !== Object.keys(log).length) setSetting(LOG_KEY, Object.fromEntries(kept));
}

export function addReadingSeconds(seconds: number) {
  const log = getLog();
  const key = dayKey(new Date());
  setSetting(LOG_KEY, { ...log, [key]: (log[key] ?? 0) + seconds });
}

export function setGoalMinutes(minutes: number) {
  setSetting(GOAL_KEY, minutes);
}

export function useReadingGoal() {
  const goalMinutes = useSyncExternalStore(subscribeToSettings, getGoalMinutes, () => DEFAULT_GOAL_MINUTES);
  const log = useSyncExternalStore(subscribeToSettings, getLog, () => EMPTY_LOG);

  return useMemo(() => {
    const goalSeconds = goalMinutes * 60;
    const days = keptDays().map((day, index, all) => {
      const seconds = log[day.key] ?? 0;
      return { ...day, seconds, met: seconds >= goalSeconds, isToday: index === all.length - 1 };
    });
    const today = days[days.length - 1];

    // Consecutive days with the goal met. A today that is not done yet does not break it.
    let streak = 0;
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].met) streak++;
      else if (!days[i].isToday) break;
    }

    return { goalMinutes, goalSeconds, days, todaySeconds: today.seconds, streak };
  }, [goalMinutes, log]);
}
