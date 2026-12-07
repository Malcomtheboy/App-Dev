import { CalculationMethod, Coordinates, PrayerTimes } from 'adhan';
import type { MethodKey } from './prayer-time-settings';

const prayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export function validPrayerTimes(times: PrayerTimes) {
  return ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].every((key) => {
    const value = times[key as keyof PrayerTimes];
    return value instanceof Date && Number.isFinite(value.getTime());
  });
}
export function getNextPrayer(times: PrayerTimes, now: Date, coords: { latitude: number; longitude: number }, method: MethodKey) {
  for (const name of prayers) {
    const time = times[name];
    if (time.getTime() > now.getTime()) return { name, time, tomorrow: false };
  }
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const next = new PrayerTimes(new Coordinates(coords.latitude, coords.longitude), tomorrow, CalculationMethod[method]());
  return validPrayerTimes(next) && next.fajr.getTime() > now.getTime() ? { name: 'fajr' as const, time: next.fajr, tomorrow: true } : null;
}
