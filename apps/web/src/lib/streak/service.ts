import { and, eq, gte, lt, lte, desc } from 'drizzle-orm';
import { ulid } from 'ulid';
import type { connectDatabase } from '../../db/connection';
import { activityLog, habits, journalEntries, streakDays, streakPresets, streakRuleHistory, streakState, tags, tasks, timeBlocks, transactions } from '../../db/schema';
import { addDays, dayStart, localDate, ms } from '../time/clock';
import { HabitService } from '../habits/service';
import { journalFilled } from '../journal/domain';
import { DomainError } from '../time/errors';
import { initialState, presetInput, qualifies, step, type Rule } from './domain';
type DB = ReturnType<typeof connectDatabase>['db'];
export class StreakService {
  constructor(public db: DB, public now: () => Date = () => new Date(), public timezone = 'Asia/Jakarta') {}
  today() { return localDate(this.now().toISOString(), this.timezone); }
  evidence(day: string) {
    const start = dayStart(day, this.timezone), end = dayStart(addDays(day, 1), this.timezone), cutoff = this.now().toISOString() < end ? this.now().toISOString() : end;
    const actual: Record<string, number> = {};
    for (const b of this.db.select().from(timeBlocks).where(and(eq(timeBlocks.layer, 'actual'), lt(timeBlocks.start_at, cutoff), gte(timeBlocks.end_at, start))).all()) actual[b.tag_id] = (actual[b.tag_id] ?? 0) + Math.max(0, Math.min(ms(cutoff), ms(b.end_at)) - Math.max(ms(start), ms(b.start_at))) / 60000;
    return { activity: Boolean(this.db.select({ id: activityLog.id }).from(activityLog).where(eq(activityLog.local_date, day)).limit(1).get()), habits: new HabitService(this.db, this.now, this.timezone).range(day, day).days[0].rows,
      journal: journalFilled(this.db.select().from(journalEntries).where(eq(journalEntries.date, day)).all().find(j => !j.deleted_at)),
      transaction: this.db.select().from(transactions).where(eq(transactions.date, day)).all().some(t => !t.deleted_at),
      tasks: this.db.select().from(tasks).where(and(gte(tasks.completed_at, start), lt(tasks.completed_at, cutoff))).all().filter(t => !t.deleted_at).length, actual };
  }
  rule(day: string): Rule | null { return this.db.select().from(streakRuleHistory).where(lte(streakRuleHistory.effective_from, `${day}T99`)).orderBy(desc(streakRuleHistory.effective_from), desc(streakRuleHistory.id)).limit(1).get()?.snapshot ?? null; }
  qualified(day: string, rule: Rule | null) { return rule ? qualifies(rule, this.evidence(day)) : Boolean(this.db.select({ id: activityLog.id }).from(activityLog).where(eq(activityLog.local_date, day)).limit(1).get()); }
  advance() {
    return this.db.transaction(() => {
      const today = this.today(), stamp = this.now().toISOString();
      const stored = this.db.select().from(streakState).where(eq(streakState.id, 'singleton')).get();
      let value = stored?.value ?? initialState();
      const firstActivity = this.db.select().from(activityLog).orderBy(activityLog.local_date).limit(1).get()?.local_date;
      let cursor = stored ? addDays(stored.processed_through, 1) : firstActivity && firstActivity < today ? firstActivity : today;
      for (; cursor < today; cursor = addDays(cursor, 1)) {
        const frozen = this.db.select().from(streakDays).where(eq(streakDays.date, cursor)).get();
        const rule = this.rule(cursor), qualified = frozen?.qualified ?? this.qualified(cursor, rule);
        value = step(value, cursor, qualified, true, this.timezone);
        this.db.insert(streakDays).values({ date: cursor, qualified, qualified_at: qualified ? stamp : null, rule_preset_id: rule?.id ?? null, created_at: stamp, updated_at: stamp }).onConflictDoNothing().run();
      }
      // Persist completed-day state only. Today's qualification is derived, so changing
      // the active rule or removing today's evidence cannot double-count the day.
      this.db.insert(streakState).values({ id: 'singleton', processed_through: addDays(today, -1), value, created_at: stamp, updated_at: stamp }).onConflictDoUpdate({ target: streakState.id, set: { processed_through: addDays(today, -1), value, updated_at: stamp } }).run();
      const rule = this.rule(today), qualified = this.qualified(today, rule);
      return { ...step(value, today, qualified, false, this.timezone), today, now: stamp, qualified, rule, timezone: this.timezone };
    }, { behavior: 'immediate' });
  }
  list() { return this.db.select().from(streakPresets).orderBy(streakPresets.created_at).all(); }
  save(raw: unknown, id?: string) {
    const input = presetInput.parse(raw);
    return this.db.transaction(() => {
      for (const condition of input.conditions) {
        if (condition.type === 'habits_specific' && condition.params.habit_ids.some(id => !this.db.select().from(habits).where(eq(habits.id, id)).get())) throw new DomainError('INVALID_INPUT');
        if (condition.type === 'actual_minutes_tags' && condition.params.tag_ids.some(id => !this.db.select().from(tags).where(eq(tags.id, id)).get())) throw new DomainError('INVALID_INPUT');
      }
      this.advance(); const stamp = this.now().toISOString();
      const previous = id ? this.list().find(p => p.id === id) : undefined;
      if (id && !previous) throw new DomainError('NOT_FOUND', undefined, 404);
      const row = previous ? this.db.update(streakPresets).set({ ...input, updated_at: stamp }).where(eq(streakPresets.id, id!)).returning().get()! : this.db.insert(streakPresets).values({ id: ulid(), ...input, created_at: stamp, updated_at: stamp }).returning().get()!;
      if (row.is_on) this.history({ ...input, id: row.id });
      return row;
    }, { behavior: 'immediate' });
  }
  history(rule: Rule | null) { const stamp = this.now().toISOString(); this.db.insert(streakRuleHistory).values({ id: ulid(), effective_from: `${this.today()}T${stamp}`, preset_id: rule?.id ?? null, snapshot: rule, created_at: stamp, updated_at: stamp }).run(); }
  activate(id: string | null) {
    return this.db.transaction(() => {
      this.advance(); const preset = id ? this.list().find(p => p.id === id) : null; if (id && !preset) throw new DomainError('NOT_FOUND', undefined, 404);
      this.db.update(streakPresets).set({ is_on: false }).run();
      if (preset) this.db.update(streakPresets).set({ is_on: true }).where(eq(streakPresets.id, preset.id)).run();
      this.history(preset ? { id: preset.id, name: preset.name, gate: preset.gate, conditions: preset.conditions } : null);
      return this.advance();
    }, { behavior: 'immediate' });
  }
}
