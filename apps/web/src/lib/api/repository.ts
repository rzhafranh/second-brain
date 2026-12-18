import { and, eq, gt, lt } from 'drizzle-orm';
import { ulid } from 'ulid';
import { z } from 'zod';
import type { connectDatabase } from '../../db/connection';
import { activeTimer, settings, tagCategories, tags, timeBlocks, timeRules, dayTemplates } from '../../db/schema';
import { canonical } from '../time/clock';
import { assertUnlocked, deleteSelection, prepareBlock } from '../time/blocks';
import { DomainError } from '../time/errors';
import type { Context } from '../time/types';
import { blockInput, blockPatch, categoryInput, tagInput } from './schemas';
import { TaskService } from '../tasks/service';
import { recordActivity } from '../habits/activity';
type DB = ReturnType<typeof connectDatabase>['db'];
export class TimeRepository {
  constructor(public db: DB, public now: () => Date = () => new Date()) {}
  context(): Context {
    const timezone = this.db.select().from(settings).where(eq(settings.key, 'timezone')).get()?.value;
    return { now: this.now, timezone: typeof timezone === 'string' ? timezone : 'Asia/Jakarta', timer: this.db.select().from(activeTimer).get() ?? null };
  }
  list(layer: 'plan' | 'actual' | undefined, from: string, to: string) {
    return this.db.select().from(timeBlocks).where(and(layer ? eq(timeBlocks.layer, layer) : undefined, lt(timeBlocks.start_at, canonical(to)), gt(timeBlocks.end_at, canonical(from)))).orderBy(timeBlocks.start_at).all();
  }
  create(input: z.infer<typeof blockInput>) {
    return this.db.transaction(tx => {
      const timestamp = this.now().toISOString(); const existing = tx.select().from(timeBlocks).all();
      this.assertTag(input.tag_id);
      const taskService = new TaskService(this.db, this.now); taskService.references(input);
      if (input.task_id) { const task = taskService.get(input.task_id); input.project_id ??= task.project_id; input.area_id ??= task.area_id; }
      const parts = prepareBlock({ ...input, id: ulid(), source: 'manual' }, existing, this.context(), ulid);
      const result = tx.insert(timeBlocks).values(parts.map(b => ({ ...b, created_at: timestamp, updated_at: timestamp }))).returning().all();
      if (input.layer === 'actual' && input.task_id) taskService.autoProgress(input.task_id);
      recordActivity(this.db, 'time_block', 'time_block', result[0].id, this.now, this.context().timezone ?? 'Asia/Jakarta');
      return result;
    }, { behavior: 'immediate' });
  }
  assertTag(id: string) {
    const tag = this.db.select().from(tags).where(eq(tags.id, id)).get();
    if (!tag || tag.archived_at) throw new DomainError('INVALID_INPUT');
  }
  update(id: string, input: z.infer<typeof blockPatch>) {
    return this.db.transaction(tx => {
      const existing = tx.select().from(timeBlocks).all(); const target = existing.find(b => b.id === id);
      if (!target) throw new DomainError('NOT_FOUND', undefined, 404);
      const { apply_to_group: group, ...patch } = input;
      if (patch.tag_id && patch.tag_id !== target.tag_id) this.assertTag(patch.tag_id);
      const selected = existing.filter(b => b.id === id || (group && target.split_group_id && b.split_group_id === target.split_group_id));
      const remaining = existing.filter(b => !selected.includes(b));
      const timestamp = this.now().toISOString();
      // Group time edits adjust the outside boundaries of the whole logical block.
      const start = selected.reduce((a, b) => a.start_at < b.start_at ? a : b).start_at;
      const end = selected.reduce((a, b) => a.end_at > b.end_at ? a : b).end_at;
      selected.forEach(b => assertUnlocked(b, this.context()));
      const parts = prepareBlock({ ...target, start_at: start, end_at: end, ...patch }, remaining, this.context(), ulid);
      selected.forEach(b => tx.delete(timeBlocks).where(eq(timeBlocks.id, b.id)).run());
      recordActivity(this.db, 'time_block', 'time_block', id, this.now, this.context().timezone ?? 'Asia/Jakarta');
      return tx.insert(timeBlocks).values(parts.map(b => ({ ...b, created_at: target.created_at, updated_at: timestamp }))).returning().all();
    }, { behavior: 'immediate' });
  }
  remove(id: string, group = true) {
    return this.db.transaction(tx => {
      const existing = tx.select().from(timeBlocks).all(); const target = existing.find(b => b.id === id);
      if (!target) throw new DomainError('NOT_FOUND', undefined, 404);
      const kept = deleteSelection(existing, target, group, this.context());
      const removed = existing.filter(b => !kept.includes(b));
      removed.forEach(b => tx.delete(timeBlocks).where(eq(timeBlocks.id, b.id)).run());
      recordActivity(this.db, 'time_block', 'time_block', id, this.now, this.context().timezone ?? 'Asia/Jakarta');
      return removed;
    }, { behavior: 'immediate' });
  }
  createCategory(input: z.infer<typeof categoryInput>) { const now = this.now().toISOString(); return this.db.insert(tagCategories).values({ ...input, id: ulid(), created_at: now, updated_at: now }).returning().get(); }
  createTag(input: z.infer<typeof tagInput>) { const now = this.now().toISOString(); const category = this.db.select().from(tagCategories).where(eq(tagCategories.id, input.category_id)).get(); if (!category) throw new DomainError('NOT_FOUND', undefined, 404); return this.db.insert(tags).values({ ...input, color: category.color, archived_at: input.archived_at ? canonical(input.archived_at) : null, id: ulid(), created_at: now, updated_at: now }).returning().get(); }
  deleteTag(id: string) {
    return this.db.transaction(tx => {
      if (!tx.select().from(tags).where(eq(tags.id, id)).get()) throw new DomainError('NOT_FOUND', undefined, 404);
      const used = tx.select().from(timeBlocks).where(eq(timeBlocks.tag_id, id)).get()
        || tx.select().from(activeTimer).where(eq(activeTimer.tag_id, id)).get()
        || tx.select().from(timeRules).where(and(eq(timeRules.subject_type, 'tag'), eq(timeRules.subject_id, id))).get()
        || tx.select().from(dayTemplates).all().some(t => t.blocks.some(b => b.tag_id === id))
        || tx.select().from(settings).where(eq(settings.key, 'sleep_tag_id')).get()?.value === id;
      if (used) throw new DomainError('REFERENCE_IN_USE', undefined, 409);
      tx.delete(tags).where(eq(tags.id, id)).run();
    });
  }
}
