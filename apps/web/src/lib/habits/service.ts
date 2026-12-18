import { and, eq, gte, lt } from 'drizzle-orm';
import { ulid } from 'ulid';
import { habits, habitTags, habitLogs, tags, tagCategories, areas, timeBlocks, journalEntries } from '../../db/schema';
import { journalFilled } from '../journal/domain';
import type { TaskService } from '../tasks/service';
import { DomainError } from '../time/errors';
import { addDays, dayStart, localDate } from '../time/clock';
import { applies, automaticMinutes, dailyProgress, evaluateHabit, habitSource } from './domain';
import { habitDate, habitInput, logInput } from './schemas';
import { recordActivity } from './activity';
export class HabitService {
  constructor(public db: TaskService['db'], public now: () => Date = () => new Date(), public timezone = 'Asia/Jakarta') {}
  get(id: string) { const row = this.db.select().from(habits).where(eq(habits.id, id)).get(); if (!row) throw new DomainError('NOT_FOUND', undefined, 404); return row; }
  list() { const links = this.db.select().from(habitTags).all(); return this.db.select().from(habits).orderBy(habits.sort_order, habits.created_at).all().map(h => ({ ...h, tag_ids: links.filter(t => t.habit_id === h.id).map(t => t.tag_id) })); }
  save(raw: unknown, id?: string) {
    const input = habitInput.parse(raw);
    return this.db.transaction(() => {
      const previous = id ? this.get(id) : undefined;
      if (input.area_id && !this.db.select().from(areas).where(eq(areas.id, input.area_id)).get()) throw new DomainError('NOT_FOUND', undefined, 404);
      const stamp = this.now().toISOString(); const { tag_ids, new_tag, ...fields } = input; const linked = new Set(tag_ids);
      const value = { ...fields, builtin: previous && habitSource(previous) === 'tomorrow_plan' ? 'tomorrow_plan' as const : previous?.builtin ?? null };
      if (new_tag) { if (!this.db.select().from(tagCategories).where(eq(tagCategories.id, new_tag.category_id)).get()) throw new DomainError('NOT_FOUND', undefined, 404); const tag = this.db.insert(tags).values({ ...new_tag, color: this.db.select().from(tagCategories).where(eq(tagCategories.id, new_tag.category_id)).get()!.color, id: ulid(), activities: [], created_at: stamp, updated_at: stamp }).returning().get(); linked.add(tag.id); }
      for (const tagId of linked) if (!this.db.select().from(tags).where(eq(tags.id, tagId)).get()) throw new DomainError('NOT_FOUND', undefined, 404);
      const row = id ? this.db.update(habits).set({ ...value, updated_at: stamp }).where(eq(habits.id, id)).returning().get()! : this.db.insert(habits).values({ ...value, id: ulid(), created_at: stamp, updated_at: stamp }).returning().get();
      this.db.delete(habitTags).where(eq(habitTags.habit_id, row.id)).run();
      for (const tag_id of linked) this.db.insert(habitTags).values({ id: ulid(), habit_id: row.id, tag_id, created_at: stamp, updated_at: stamp }).run();
      return { ...row, tag_ids: [...linked] };
    }, { behavior: 'immediate' });
  }
  remove(id: string) { return this.db.transaction(() => { this.get(id); this.db.delete(habits).where(eq(habits.id, id)).run(); return { deleted: true }; }); }
  log(raw: unknown) {
    const input = logInput.parse(raw);
    if (habitSource(this.list().find(h => h.id === input.habit_id) ?? this.get(input.habit_id)) !== 'manual') throw new DomainError('INVALID_INPUT');
    return this.db.transaction(() => { const habit = this.get(input.habit_id); if (habit.type === 'check' ? input.completed === undefined || input.value !== undefined : input.value === undefined || input.completed !== undefined) throw new DomainError('INVALID_INPUT');
      if (habit.archived_at || !applies(habit, input.date) || input.date > localDate(this.now().toISOString(), this.timezone)) throw new DomainError('INVALID_INPUT');
      const stamp = this.now().toISOString(); const value = { value: habit.type === 'check' ? null : input.value!, completed: habit.type === 'check' ? input.completed! : null, source: 'manual' as const, updated_at: stamp };
      const row = this.db.insert(habitLogs).values({ ...value, id: ulid(), habit_id: habit.id, date: input.date, created_at: stamp }).onConflictDoUpdate({ target: [habitLogs.habit_id, habitLogs.date], set: value }).returning().get();
      recordActivity(this.db, 'habit_log', 'habit', habit.id, this.now, this.timezone); return row;
    }, { behavior: 'immediate' });
  }
  reset(habitId: string, date: string) { habitDate.parse(date); return this.db.transaction(() => { this.get(habitId); const removed = this.db.delete(habitLogs).where(and(eq(habitLogs.habit_id, habitId), eq(habitLogs.date, date))).returning().all(); if (removed.length) recordActivity(this.db, 'habit_log', 'habit', habitId, this.now, this.timezone); return { reset: true }; }); }
  range(from: string, to: string) {
    const journals = this.db.select().from(journalEntries).where(and(gte(journalEntries.date, from), lt(journalEntries.date, addDays(to, 1)))).all().filter(e => !e.deleted_at);
    const definitions = this.list(); const entries = this.db.select().from(habitLogs).where(and(gte(habitLogs.date, from), lt(habitLogs.date, addDays(to, 1)))).all();
    const blocks = this.db.select().from(timeBlocks).where(and(eq(timeBlocks.layer, 'actual'), lt(timeBlocks.start_at, dayStart(addDays(to, 1), this.timezone)), gte(timeBlocks.end_at, dayStart(from, this.timezone)))).all();
    const plans = this.db.select().from(timeBlocks).where(and(eq(timeBlocks.layer, 'plan'), lt(timeBlocks.start_at, dayStart(addDays(to, 2), this.timezone)), gte(timeBlocks.end_at, dayStart(addDays(from, 1), this.timezone)))).all();
    const days = []; for (let date = from; date <= to; date = addDays(date, 1)) { const next = dayStart(addDays(date, 1), this.timezone), after = dayStart(addDays(date, 2), this.timezone); const rows = definitions.map(habit => ({ habit_id: habit.id, applicable: applies(habit, date), ...evaluateHabit(habit, entries.find(e => e.habit_id === habit.id && e.date === date), automaticMinutes(blocks, habit.tag_ids, date, this.timezone, this.now().toISOString()), journalFilled(journals.find(j => j.date === date)), plans.some(b => b.start_at < after && b.end_at > next)) })); days.push({ date, rows, ...dailyProgress(rows) }); }
    return { habits: definitions, days };
  }
}
