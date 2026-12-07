import { computeLevel, computeStreak } from './stats-math';

export type ActivityDay = { date: string; active?: unknown; completions?: unknown };
export function summarizeActivity(days: ActivityDay[], today: Date) {
  const dates = new Set<string>();
  let completions = 0;
  for (const day of days) {
    if (day.active === true) dates.add(day.date);
    if (typeof day.completions === 'number' && Number.isFinite(day.completions)) {
      completions += Math.max(0, day.completions);
    }
  }
  return { streak: computeStreak(dates, today), level: computeLevel(completions), completions };
}
