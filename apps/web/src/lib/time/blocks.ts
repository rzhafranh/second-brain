import { DomainError } from './errors';
import { addDays, boundaryLabel, canonical, dayStart, instant, localDate, ms, snap } from './clock';
import type { Block, Context, IdFactory, Interval } from './types';
export function overlaps(a: Interval, b: Interval) { return ms(a.start_at) < ms(b.end_at) && ms(b.start_at) < ms(a.end_at); }
export function validateShape(block: Block, timezone?: string) {
  if (typeof block.tag_id !== 'string' || !block.tag_id.trim()) throw new DomainError('INVALID_TAG_COUNT');
  try {
    for (const value of [block.start_at, block.end_at]) {
      const z = instant(value).toZonedDateTimeISO(timezone ?? 'Asia/Jakarta');
      if (z.minute % 10 || z.second || z.millisecond || z.microsecond || z.nanosecond) throw new Error();
    }
    if (ms(block.end_at) <= ms(block.start_at)) throw new Error();
  } catch { throw new DomainError('INVALID_GRANULARITY'); }
  if (block.layer !== 'plan' && block.layer !== 'actual') throw new DomainError('READ_ONLY_LAYER');
}
export function lockedSpan(context: Context): Interval | null {
  if (!context.timer) return null;
  return { start_at: snap(context.timer.started_at, 'nearest', context.timezone), end_at: context.now().toISOString() };
}
export function assertUnlocked(block: Block, context: Context) {
  const lock = lockedSpan(context);
  if (block.layer === 'actual' && lock && ms(lock.end_at) > ms(lock.start_at) && overlaps(block, lock)) throw new DomainError('TIMER_LOCKED_SPAN', undefined, 409);
}
export function validateBlock(block: Block, existing: readonly Block[], context: Context) {
  validateShape(block, context.timezone);
  assertUnlocked(block, context);
  const boundary = snap(context.now().toISOString(), 'floor', context.timezone);
  if (block.layer === 'actual' && ms(block.end_at) > ms(boundary)) throw new DomainError('ACTUAL_IN_FUTURE', boundaryLabel(boundary, context.timezone));
  if (existing.some(item => item.id !== block.id && item.layer === block.layer && overlaps(block, item))) throw new DomainError('BLOCK_OVERLAP', undefined, 409);
}
export function splitMidnight(block: Block, id: IdFactory, timezone?: string): Block[] {
  const result: Block[] = [];
  let start = canonical(block.start_at);
  while (ms(start) < ms(block.end_at)) {
    const midnight = dayStart(addDays(localDate(start, timezone), 1), timezone);
    const end = ms(midnight) < ms(block.end_at) ? midnight : canonical(block.end_at);
    result.push({ ...block, id: result.length ? id() : block.id, start_at: start, end_at: end }); start = end;
  }
  const group = result.length > 1 ? block.split_group_id ?? id() : block.split_group_id ?? null;
  return result.map(item => ({ ...item, split_group_id: group }));
}
export function prepareBlock(block: Block, existing: readonly Block[], context: Context, id: IdFactory) {
  validateBlock(block, existing, context);
  return splitMidnight(block, id, context.timezone);
}
export function deleteSelection(existing: readonly Block[], target: Block, both = true, context?: Context) {
  const removed = existing.filter(b => b.id === target.id || (both && target.split_group_id && b.split_group_id === target.split_group_id));
  if (context) removed.forEach(b => assertUnlocked(b, context));
  return existing.filter(b => !removed.includes(b));
}
