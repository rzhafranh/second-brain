import { Temporal } from '@js-temporal/polyfill';
import { addDays, dayStart, ms } from '../time/clock';
export interface HabitDefinition { id: string; name?: string; tag_ids?: string[]; type: 'check' | 'number' | 'duration'; target_value: number | null; schedule_days: number[]; archived_at: string | null; builtin?: string | null }
export function habitSource(habit: Pick<HabitDefinition, 'builtin' | 'name' | 'type' | 'tag_ids'>) {
  if (habit.builtin === 'journal') return 'journal';
  if (habit.builtin === 'tomorrow_plan' || (habit.type === 'check' && habit.name?.replaceAll('’', "'").toLowerCase() === "tomorrow's scheduling")) return 'tomorrow_plan';
  return habit.type === 'duration' && habit.tag_ids?.length ? 'calendar' : 'manual';
}
export interface HabitEntry { value: number | null; completed: boolean | null; source: 'manual' | 'auto' }
export function habitWeekStart(date: string, weekStart: number) { return addDays(date, -((Temporal.PlainDate.from(date).dayOfWeek - 1 - weekStart + 7) % 7)); }
export function applies(habit: HabitDefinition, date: string) { return !habit.archived_at && habit.schedule_days.includes(Temporal.PlainDate.from(date).dayOfWeek - 1); }
export function evaluateHabit(habit: HabitDefinition, entry: HabitEntry | undefined, automatic = 0, journalFilled = false, tomorrowPlanned = false) {
  const source = habitSource(habit), manual = source === 'manual' && entry?.source === 'manual';
  const value = source === 'calendar' ? automatic : manual ? entry.value ?? 0 : 0;
  const completed = source === 'journal' ? journalFilled : source === 'tomorrow_plan' ? tomorrowPlanned : habit.type === 'check' ? manual && entry.completed === true : value >= (habit.target_value ?? Infinity);
  return { value, completed, source: manual ? 'manual' as const : 'auto' as const };
}
export function dailyProgress(rows: { applicable: boolean; completed: boolean }[]) { const relevant = rows.filter(r => r.applicable); const done = relevant.filter(r => r.completed).length; return { total: relevant.length, done, percent: relevant.length ? Math.round(done / relevant.length * 100) : 0 }; }
export function automaticMinutes(blocks: { layer: string; tag_id: string; start_at: string; end_at: string }[], tagIds: string[], date: string, timezone: string, now: string) {
  const from = ms(dayStart(date, timezone)), to = Math.min(ms(dayStart(addDays(date, 1), timezone)), ms(now));
  return blocks.filter(b => b.layer === 'actual' && tagIds.includes(b.tag_id)).reduce((total, b) => total + Math.max(0, Math.min(to, ms(b.end_at)) - Math.max(from, ms(b.start_at))) / 60000, 0);
}
