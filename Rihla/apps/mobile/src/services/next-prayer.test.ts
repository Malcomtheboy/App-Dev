import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CalculationMethod, Coordinates, PrayerTimes } from 'adhan';
import { getNextPrayer, validPrayerTimes } from './next-prayer';

const oslo = { latitude: 59.9139, longitude: 10.7522 };
const method = 'MuslimWorldLeague';

test('next prayer skips sunrise and advances after Isha to tomorrow Fajr', () => {
  const date = new Date(2026, 1, 10, 12);
  const today = new PrayerTimes(new Coordinates(oslo.latitude, oslo.longitude), date, CalculationMethod[method]());
  const afterFajr = new Date(today.fajr.getTime() + 60_000);
  const next = getNextPrayer(today, afterFajr, oslo, method);
  assert.equal(next?.name, 'dhuhr');
  const afterIsha = new Date(today.isha.getTime() + 60_000);
  const tomorrow = getNextPrayer(today, afterIsha, oslo, method);
  assert.equal(tomorrow?.name, 'fajr');
  assert.equal(tomorrow?.tomorrow, true);
  assert.ok(tomorrow && tomorrow.time.getTime() > afterIsha.getTime());
});

test('invalid polar-day prayer times are not treated as usable', () => {
  const tromso = new PrayerTimes(new Coordinates(69.6492, 18.9553), new Date(2026, 5, 21, 12), CalculationMethod[method]());
  assert.equal(validPrayerTimes(tromso), false);
});
