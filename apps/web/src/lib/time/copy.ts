import { DomainError } from './errors';
import { localDate, ms } from './clock';
import { localInput } from './calendar';
import { localToUtc } from './clock';
import type { Block, Context } from './types';
export function planCopies(plans: readonly Block[], context: Context) {
  const today = localDate(context.now().toISOString(), context.timezone);
  if (plans.some(b => localDate(b.start_at, context.timezone) > today)) throw new DomainError('PLAN_IN_FUTURE');
  return plans.map(b => ({ ...b, id: '', layer: 'actual' as const, source: 'copy' as const, split_group_id: null }));
}
export function copyToDate(block: Block, date: string, timezone?: string): Block {
  const start_at = localToUtc(`${date}T${localInput(block.start_at, timezone ?? 'Asia/Jakarta').slice(11)}`, timezone);
  return { ...block, id: '', split_group_id: null, start_at, end_at: new Date(ms(start_at) + ms(block.end_at) - ms(block.start_at)).toISOString(), source: 'copy' };
}
