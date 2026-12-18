import { Temporal } from '@js-temporal/polyfill';
import { addDays, dayStart, ms } from './clock';
import { clipBlocks } from './aggregate';
import type { Block, Context, Tag } from './types';
export interface TimeRule { id: string; subject_type: 'tag' | 'category'; subject_id: string; rule: 'at_least' | 'at_most'; minutes: number; period: 'day' | 'week'; active: boolean }
export function evaluateRules(rules: readonly TimeRule[], blocks: readonly Block[], tags: readonly Tag[], date: string, context: Context, weekStart = 0) {
  return rules.filter(r => r.active).map(rule => {
    const start = rule.period === 'day' ? date : addDays(date, -((Temporal.PlainDate.from(date).dayOfWeek - 1 - weekStart + 7) % 7));
    const from = dayStart(start, context.timezone); const last = dayStart(addDays(start, rule.period === 'day' ? 1 : 7), context.timezone);
    const to = ms(last) > context.now().getTime() ? context.now().toISOString() : last;
    const actual = ms(to) <= ms(from) ? 0 : clipBlocks(blocks, from, to).filter(b => b.layer === 'actual' && (rule.subject_type === 'tag' ? b.tag_id === rule.subject_id : tags.find(t => t.id === b.tag_id)?.category_id === rule.subject_id)).reduce((sum, b) => sum + (ms(b.end_at) - ms(b.start_at)) / 60000, 0);
    return { ...rule, actual_min: actual, color: (rule.rule === 'at_least' ? actual >= rule.minutes : actual <= rule.minutes) ? 'green' as const : 'red' as const };
  });
}
