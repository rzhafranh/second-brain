import { canonical, ms, snap } from './clock';
import { assertUnlocked, lockedSpan, overlaps, splitMidnight, validateBlock, validateShape } from './blocks';
import type { Block, Context, IdFactory, Interval } from './types';
export function subtract(span: Interval, occupied: readonly Interval[]): Interval[] {
  let spans = [span];
  for (const item of occupied) spans = spans.flatMap(part => {
    if (!overlaps(part, item)) return [part];
    const result: Interval[] = [];
    if (ms(part.start_at) < ms(item.start_at)) result.push({ start_at: part.start_at, end_at: canonical(item.start_at) });
    if (ms(part.end_at) > ms(item.end_at)) result.push({ start_at: canonical(item.end_at), end_at: part.end_at });
    return result;
  });
  return spans;
}
export interface BulkResult { blocks: Block[]; created: Block[]; skipped: number; before: Block[] }
export function applyBulk(existing: readonly Block[], incoming: readonly Block[], mode: 'fill' | 'replace', context: Context, id: IdFactory): BulkResult {
  let blocks = existing.map(b => ({ ...b }));
  const created: Block[] = []; let skipped = 0;
  const boundary = snap(context.now().toISOString(), 'floor', context.timezone);
  const lock = lockedSpan(context);
  for (const candidate of incoming) {
    validateShape(candidate, context.timezone);
    if (mode === 'replace') assertUnlocked(candidate, context);
    let end = candidate.end_at;
    if (candidate.layer === 'actual' && ms(end) > ms(boundary)) { skipped++; end = boundary; }
    if (ms(end) <= ms(candidate.start_at)) continue;
    const clipped = { ...candidate, end_at: end };
    const occupied: Interval[] = blocks.filter(b => b.layer === clipped.layer);
    if (clipped.layer === 'actual' && lock && ms(lock.end_at) > ms(lock.start_at)) occupied.push(lock);
    const spans = mode === 'fill' ? subtract(clipped, occupied) : [clipped];
    if (mode === 'fill') skipped += subtract(clipped, spans).length;
    if (mode === 'replace') blocks = blocks.flatMap(b => b.layer !== clipped.layer || !overlaps(b, clipped) ? [b] : subtract(b, [clipped]).map((part, index) => ({ ...b, ...part, id: index ? id() : b.id })));
    for (const span of spans) {
      const item = { ...clipped, ...span, id: id() };
      validateBlock(item, blocks, context);
      const parts = splitMidnight(item, id, context.timezone);
      blocks.push(...parts); created.push(...parts);
    }
  }
  return { blocks, created, skipped, before: existing.map(b => ({ ...b })) };
}
export function undoBulk(result: BulkResult, appliedAt: Date, now: Date) { const elapsed = now.getTime() - appliedAt.getTime(); return elapsed >= 0 && elapsed <= 10000 ? result.before : null; }
