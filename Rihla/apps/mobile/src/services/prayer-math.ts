import { addDays, dateKey } from './date-key';

export const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const;
export type Prayer = (typeof PRAYERS)[number];
export type DayLog = Partial<Record<Prayer, { completedAt: number; onTime: boolean }>>;
export type PrayerLog = Record<string, DayLog>;

export function getDailyPrayerCounts(log: PrayerLog, start: Date, days: number): number[] {
  return Array.from({ length: days }, (_, i) => {
    const day = log[dateKey(addDays(start, i))] ?? {};
    return PRAYERS.filter(prayer => day[prayer]).length;
  });
}

export function getFajrOnTimeRate(log: PrayerLog, weekStart: Date, daysElapsed: number): number {
  if (daysElapsed <= 0) return 0;
  let onTimeDays = 0;
  for (let i = 0; i < daysElapsed; i++) {
    if (log[dateKey(addDays(weekStart, i))]?.Fajr?.onTime) onTimeDays++;
  }
  return Math.round((onTimeDays / daysElapsed) * 100);
}
