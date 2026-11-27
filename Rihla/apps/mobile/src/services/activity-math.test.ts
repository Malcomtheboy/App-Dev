import assert from 'node:assert/strict';
import { test } from 'node:test';
import { summarizeActivity } from './activity-math';

test('summarizes streak and completions across synced days', () => {
  const today = new Date(2026, 10, 27, 12);
  const result = summarizeActivity([
    { date: '2026-11-26', active: true, completions: 2 },
    { date: '2026-11-27', active: true, completions: 3 },
    { date: '2026-11-25', active: false, completions: -1 },
  ], today);
  assert.equal(result.streak, 2);
  assert.equal(result.completions, 5);
  assert.equal(result.level, 2);
});
