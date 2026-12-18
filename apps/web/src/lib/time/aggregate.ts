import { Temporal } from '@js-temporal/polyfill';
import { addDays, dayStart, duration, localDate, ms } from './clock';
import { overlaps } from './blocks';
import { averagePva, planVsActual, round4 } from './planVsActual';
import type { Block, Category, Context, Tag } from './types';
export interface TimeStats { tracked_min: number; untracked_min: number; productive_min: number; wasted_min: number; sleep_min: number; utilization: number | null; tag_min: Record<string, number>; category_min: Record<string, number> }
export function clipBlocks(blocks: readonly Block[], from: string, to: string): Block[] {
  const range = { start_at: from, end_at: to };
  return blocks.filter(b => overlaps(b, range)).map(b => ({ ...b, start_at: ms(b.start_at) < ms(from) ? from : b.start_at, end_at: ms(b.end_at) > ms(to) ? to : b.end_at }));
}
export function aggregate(blocks: readonly Block[], tags: readonly Tag[], categories: readonly Category[], sleepTag: string, from: string, to: string, wasteCountsUntracked = false): TimeStats {
  const result: TimeStats = { tracked_min: 0, untracked_min: 0, productive_min: 0, wasted_min: 0, sleep_min: 0, utilization: null, tag_min: {}, category_min: {} };
  for (const block of clipBlocks(blocks, from, to).filter(b => b.layer === 'actual')) {
    const tag = tags.find(t => t.id === block.tag_id); const category = categories.find(c => c.id === tag?.category_id);
    if (!tag || !category) throw new Error('Missing tag/category');
    const min = duration(block); result.tracked_min += min;
    result.tag_min[tag.name] = (result.tag_min[tag.name] ?? 0) + min; result.category_min[category.name] = (result.category_min[category.name] ?? 0) + min;
    if (category.kind === 'productive') result.productive_min += min;
    if (category.kind === 'wasted') result.wasted_min += min;
    if (tag.id === sleepTag) result.sleep_min += min;
  }
  const period = (ms(to) - ms(from)) / 60000;
  result.untracked_min = period - result.tracked_min;
  if (wasteCountsUntracked) result.wasted_min += result.untracked_min;
  result.utilization = period > result.sleep_min ? round4(result.productive_min / (period - result.sleep_min)) : null;
  return result;
}
export function completedRange(context: Context, days = 7) { const today = localDate(context.now().toISOString(), context.timezone); return { from: addDays(today, -days), to: addDays(today, -1) }; }
export function liveSummary(blocks: readonly Block[], tags: readonly Tag[], categories: readonly Category[], sleepTag: string, context: Context, wasteCountsUntracked = false) {
  const now = context.now().toISOString();
  return aggregate(blocks, tags, categories, sleepTag, dayStart(localDate(now, context.timezone), context.timezone), now, wasteCountsUntracked);
}
export function aggregatePeriod(blocks: readonly Block[], tags: readonly Tag[], categories: readonly Category[], sleepTag: string, from: string, to: string, context: Context, weekStart = 0, wasteCountsUntracked = false) {
  const today = localDate(context.now().toISOString(), context.timezone);
  const days: Record<string, TimeStats & { plan_vs_actual: ReturnType<typeof planVsActual> }> = {};
  for (let date = from; date <= to && date < today; date = addDays(date, 1)) {
    const start = dayStart(date, context.timezone), end = dayStart(addDays(date, 1), context.timezone);
    days[date] = { ...aggregate(blocks, tags, categories, sleepTag, start, end, wasteCountsUntracked), plan_vs_actual: planVsActual(clipBlocks(blocks, start, end), tags, categories) };
  }
  function periods(type: 'week' | 'month') {
    const groups: Record<string, string[]> = {};
    for (const date of Object.keys(days)) {
      const key = type === 'month' ? date.slice(0, 7) : addDays(date, -((Temporal.PlainDate.from(date).dayOfWeek - 1 - weekStart + 7) % 7));
      (groups[key] ??= []).push(date);
    }
    return Object.fromEntries(Object.entries(groups).map(([key, dates]) => {
      const time = { tracked_min: 0, untracked_min: 0, productive_min: 0, wasted_min: 0, sleep_min: 0 };
      for (const date of dates) for (const field of Object.keys(time) as (keyof typeof time)[]) time[field] += days[date][field];
      const pva = dates.map(date => days[date].plan_vs_actual);
      return [key, { days: dates.length, ...(type === 'week' ? { complete: dates.length === 7 } : {}), time, pva_per_category: averagePva(pva, 'per_category'), pva_per_tag: averagePva(pva, 'per_tag') }];
    }));
  }
  return { days, weeks: periods('week'), months: periods('month') };
}
