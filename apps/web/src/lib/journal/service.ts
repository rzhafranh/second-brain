import { and, eq, gte, isNull, lt, sql } from 'drizzle-orm';
import { ulid } from 'ulid';
import { attachments, journalEntries, journalTemplates, reviews, settings, tasks, timeBlocks, tags, projects, areas, transactions } from '../../db/schema';
import { TaskService } from '../tasks/service';
import { HabitService } from '../habits/service';
import { recordActivity } from '../habits/activity';
import { addDays, dayStart, localDate, ms } from '../time/clock';
import { DomainError } from '../time/errors';
import { entryInput, templateInput } from './schemas';
import { defaultMoodScores, reviewPeriod } from './domain';
import { cleanJournalUploadOrphans, purgeJournalAttachments } from './attachments';
import { validateJournalMarkdown } from './markdown';
import { defaultMoodColors, moodCommand } from './moods';
export class JournalService {
  constructor(public db: TaskService['db'], public now: () => Date = () => new Date(), public timezone = 'Asia/Jakarta') {}
  template() { return this.db.select().from(journalTemplates).get()!; }
  saveTemplate(raw: unknown) { const value = templateInput.parse(raw); return this.db.update(journalTemplates).set({ sections: value.sections.map((s, position) => ({ ...s, position })), updated_at: this.now().toISOString() }).where(eq(journalTemplates.id, this.template().id)).returning().get()!; }
  moodScores() { return this.db.select().from(settings).where(eq(settings.key, 'mood_scores')).get()?.value as Record<string, number> ?? defaultMoodScores; }
  moodConfig() {
    const scores = this.moodScores();
    const active = this.db.select().from(settings).where(eq(settings.key, 'mood_active')).get()?.value as string[] | undefined;
    const colors = this.db.select().from(settings).where(eq(settings.key, 'mood_colors')).get()?.value as Record<string, string> | undefined;
    return { scores, active: active ?? Object.keys(scores), colors: colors ?? defaultMoodColors };
  }
  configureMoods(raw: unknown) {
    const input = moodCommand.parse(raw);
    return this.db.transaction(() => {
      const current = this.moodConfig(); const scores = { ...current.scores }; let active = [...current.active]; let colors = current.colors;
      if (input.action === 'colors') colors = input.colors;
      else if (input.action === 'add') {
        if (active.length >= 100 || active.includes(input.name)) throw new DomainError('INVALID_INPUT');
        scores[input.name] = input.score; active.push(input.name);
      } else {
        if (!active.includes(input.name)) throw new DomainError('NOT_FOUND');
        if (input.action === 'remove') { if (active.length <= 1) throw new DomainError('INVALID_INPUT'); active = active.filter(name => name !== input.name); }
        else {
          if (input.nextName !== input.name && Object.hasOwn(scores, input.nextName)) throw new DomainError('INVALID_INPUT');
          scores[input.nextName] = input.score;
          if (input.nextName !== input.name) {
            this.db.update(journalEntries).set({ mood: input.nextName, updated_at: this.now().toISOString() }).where(eq(journalEntries.mood, input.name)).run();
            delete scores[input.name]; active = active.map(name => name === input.name ? input.nextName : name);
          }
        }
      }
      const stamp = this.now().toISOString();
      for (const [key, value] of Object.entries({ mood_scores: scores, mood_active: active, mood_colors: colors })) this.db.insert(settings).values({ key, value, createdAt: stamp, updatedAt: stamp }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: stamp } }).run();
      return this.moodConfig();
    }, { behavior: 'immediate' });
  }
  get(id: string, deleted = false) { const row = this.db.select().from(journalEntries).where(eq(journalEntries.id, id)).get(); if (!row || (!deleted && row.deleted_at)) throw new DomainError('NOT_FOUND', undefined, 404); return row; }
  private index(id: string) { this.db.run(sql`DELETE FROM journal_fts WHERE entry_id=${id}`); const r = this.get(id, true); if (!r.deleted_at) this.db.run(sql`INSERT INTO journal_fts(entry_id,title,body_md,sections) VALUES (${id},${r.title},${r.body_md},${Object.values(r.sections).flatMap(v => typeof v === 'string' ? [v] : v.map(i => typeof i === 'string' ? i : i.text)).join(' ')})`); }
  list(search = '', trash = false) {
    const query = (search.match(/[\p{L}\p{N}_]+/gu)?.slice(0, 30) ?? []).map(t => `"${t}"*`).join(' AND ');
    const ids = query ? new Set(this.db.all<{ entry_id: string }>(sql`SELECT entry_id FROM journal_fts WHERE journal_fts MATCH ${query}`).map(r => r.entry_id)) : null;
    return this.db.select().from(journalEntries).orderBy(journalEntries.date).all().filter(r => Boolean(r.deleted_at) === trash && (!ids || ids.has(r.id))).reverse();
  }
  save(raw: unknown, id?: string, createId?: string) {
    const value = entryInput.parse(raw);
    validateJournalMarkdown(value.body_md, attachment => Boolean(id && this.db.select().from(attachments).where(and(eq(attachments.id, attachment), eq(attachments.entityType, 'journal'), eq(attachments.entityId, id))).get()));
    return this.db.transaction(() => {
      const previous = id ? this.get(id) : undefined;
      if (!this.moodConfig().active.includes(value.mood) && previous?.mood !== value.mood) throw new DomainError('INVALID_INPUT');
      const existing = this.db.select().from(journalEntries).where(eq(journalEntries.date, value.date)).get();
      if (existing && existing.id !== id) throw new DomainError('INVALID_INPUT', 'Satu entri per tanggal. Pulihkan entri dari Sampah bila diperlukan.', 409);
      new TaskService(this.db, this.now, this.timezone).references(value);
      for (const section of this.template().sections) { const v = value.sections[section.id]; if (v === undefined) continue; if (section.type === 'text' ? typeof v !== 'string' : !Array.isArray(v) || v.some(item => section.type === 'list' ? typeof item !== 'string' : typeof item !== 'object' || !('done' in item))) throw new DomainError('INVALID_INPUT'); }
      const stamp = this.now().toISOString();
      const row = id ? this.db.update(journalEntries).set({ ...value, updated_at: stamp }).where(eq(journalEntries.id, id)).returning().get()! : this.db.insert(journalEntries).values({ ...value, id: createId ?? ulid(), created_at: stamp, updated_at: stamp }).returning().get();
      this.index(row.id); recordActivity(this.db, 'journal_save', 'journal', row.id, this.now, this.timezone); return row;
    }, { behavior: 'immediate' });
  }
  remove(id: string) { return this.db.transaction(() => { this.get(id); this.db.update(journalEntries).set({ deleted_at: this.now().toISOString(), updated_at: this.now().toISOString() }).where(eq(journalEntries.id, id)).run(); this.index(id); return { deleted: true }; }); }
  restore(id: string) { return this.db.transaction(() => { this.get(id, true); this.db.update(journalEntries).set({ deleted_at: null, updated_at: this.now().toISOString() }).where(eq(journalEntries.id, id)).run(); this.index(id); return this.get(id); }); }
  purge(id: string) { return this.db.transaction(() => { if (!this.get(id, true).deleted_at) throw new DomainError('INVALID_INPUT'); purgeJournalAttachments(this.db, id); this.db.run(sql`DELETE FROM journal_fts WHERE entry_id=${id}`); this.db.delete(journalEntries).where(eq(journalEntries.id, id)).run(); return { deleted: true }; }); }
  summary(from: string, to = from) {
    const start = dayStart(from, this.timezone), end = dayStart(addDays(to, 1), this.timezone);
    const blocks = this.db.select().from(timeBlocks).where(and(eq(timeBlocks.layer, 'actual'), lt(timeBlocks.start_at, end), gte(timeBlocks.end_at, start))).all();
    const time = this.db.select().from(tags).all().map(tag => ({ tag_id: tag.id, name: tag.name, minutes: blocks.filter(b => b.tag_id === tag.id).reduce((sum, b) => sum + Math.max(0, Math.min(ms(end), ms(b.end_at), this.now().getTime()) - Math.max(ms(start), ms(b.start_at))) / 60000, 0) })).filter(t => t.minutes > 0);
    const allTasks = this.db.select().from(tasks).where(isNull(tasks.deleted_at)).all(); const created = allTasks.filter(t => t.created_at >= start && t.created_at < end); const completed = allTasks.filter(t => t.completed_at && t.completed_at >= start && t.completed_at < end);
    const entries = this.list().filter(e => e.date >= from && e.date <= to);
    const expenses = this.db.select().from(transactions).where(isNull(transactions.deleted_at)).all().filter(r => r.date >= from && r.date <= to);
    const touched = [...blocks, ...created, ...completed, ...entries, ...expenses];
    const habitDays = new HabitService(this.db, this.now, this.timezone).range(from, to).days;
    const scores = this.moodScores(); const moods = entries.map(e => scores[e.mood]).filter(n => typeof n === 'number');
    return { time, tasks_created: created.length, tasks_done: completed.length, habits_done: habitDays.reduce((s, d) => s + d.done, 0), habits_total: habitDays.reduce((s, d) => s + d.total, 0), expense_total: expenses.filter(r => r.flow === 'outcome').reduce((sum, r) => sum + r.amount_idr, 0), expense_available: true, mood_average: moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : null, wins: entries.flatMap(e => { const wins = e.sections.wins; return Array.isArray(wins) ? wins.filter((v): v is string => typeof v === 'string') : []; }), projects: this.db.select().from(projects).all().filter(p => touched.some(r => r.project_id === p.id)).map(p => ({ id: p.id, name: p.name })), areas: this.db.select().from(areas).all().filter(a => touched.some(r => r.area_id === a.id)).map(a => ({ id: a.id, name: a.name })) };
  }
  maintenance() {
    const today = localDate(this.now().toISOString(), this.timezone); const entries = this.db.select().from(journalEntries).all();
    this.db.transaction(() => {
      for (const e of entries) if (e.deleted_at && ms(e.deleted_at) <= this.now().getTime() - 30 * 86400000) this.purge(e.id);
      const first = entries.map(e => e.date).sort()[0]; if (!first) return;
      for (const type of ['week', 'month'] as const) {
        let cursor = reviewPeriod(type, first).period_start;
        while (cursor < today) { const p = reviewPeriod(type, cursor); if (p.period_end >= today) break; const stamp = this.now().toISOString(); this.db.insert(reviews).values({ id: ulid(), type, ...p, reflection_md: '', created_at: stamp, updated_at: stamp }).onConflictDoNothing().run(); cursor = addDays(p.period_end, 1); }
      }
    });
    cleanJournalUploadOrphans(this.db, this.now());
  }
  reviewList() { return this.db.select().from(reviews).orderBy(reviews.period_start).all().reverse(); }
  review(type: 'week' | 'month', date: string) { const period = reviewPeriod(type, date); const row = this.db.select().from(reviews).where(and(eq(reviews.type, type), eq(reviews.period_start, period.period_start))).get(); return { ...period, type, reflection_md: row?.reflection_md ?? '', id: row?.id ?? null, summary: this.summary(period.period_start, period.period_end) }; }
  saveReview(type: 'week' | 'month', date: string, reflection_md: string) { validateJournalMarkdown(reflection_md); const period = reviewPeriod(type, date); const stamp = this.now().toISOString(); return this.db.insert(reviews).values({ id: ulid(), type, ...period, reflection_md, created_at: stamp, updated_at: stamp }).onConflictDoUpdate({ target: [reviews.type, reviews.period_start], set: { reflection_md, updated_at: stamp } }).returning().get(); }
}
