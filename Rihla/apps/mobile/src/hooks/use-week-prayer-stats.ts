import { useMemo } from 'react';
import { addDays, daysElapsedThisWeek, startOfWeek } from '@/services/date-key';
import { getDailyPrayerCounts, PRAYERS, type PrayerLog } from '@/services/prayer-log';
import { weekRate } from '@/services/stats-math';

export function useWeekPrayerStats(log: PrayerLog) {
  return useMemo(() => {
    const now = new Date();
    const weekStart = startOfWeek(now);
    const elapsed = daysElapsedThisWeek(now);
    const counts = getDailyPrayerCounts(log, weekStart, 7);
    const lastWeek = getDailyPrayerCounts(log, addDays(weekStart, -7), 7);
    const score = weekRate(counts, elapsed, PRAYERS.length);
    return {
      counts,
      todayIndex: elapsed - 1,
      score,
      delta: lastWeek.some(count => count > 0) ? score - weekRate(lastWeek, 7, PRAYERS.length) : null,
    };
  }, [log]);
}
