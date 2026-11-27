import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getDailyPrayerCounts, getFajrOnTimeRate, type PrayerLog } from './prayer-math';

const week = new Date(2026, 10, 23);
const log: PrayerLog = {
  '2026-11-23': { Fajr: { completedAt: 1, onTime: true }, Isha: { completedAt: 2, onTime: true } },
  '2026-11-24': { Fajr: { completedAt: 3, onTime: false } },
};

test('daily counts include only recorded prayers on each local date', () => {
  assert.deepEqual(getDailyPrayerCounts(log, week, 3), [2, 1, 0]);
});

test('Fajr rate counts on-time entries and missing days as misses', () => {
  assert.equal(getFajrOnTimeRate(log, week, 2), 50);
  assert.equal(getFajrOnTimeRate(log, week, 0), 0);
});
