import { Temporal } from '@js-temporal/polyfill';
import type { JournalValues } from '../../db/schema';
export const defaultMoodScores = { Angry: 1, Sad: 1, Anxious: 2, Stressed: 2, 'Low Energy': 2, Normal: 3, Calm: 4, Motivated: 4, Happy: 5, Excited: 5 } as const;
export function journalFilled(entry: { title: string; mood: string; body_md: string; sections: JournalValues } | undefined) {
  return Boolean(entry && (entry.mood || entry.title.trim() || entry.body_md.trim() || Object.values(entry.sections).some(v => typeof v === 'string' ? v.trim() : v.some(item => typeof item === 'string' ? item.trim() : item.text.trim()))));
}
export function reviewPeriod(type: 'week' | 'month', date: string) {
  const day = Temporal.PlainDate.from(date);
  const start = type === 'week' ? day.subtract({ days: day.dayOfWeek - 1 }) : day.with({ day: 1 });
  const end = type === 'week' ? start.add({ days: 6 }) : start.add({ months: 1 }).subtract({ days: 1 });
  return { period_start: start.toString(), period_end: end.toString() };
}
