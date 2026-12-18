import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { ulid } from 'ulid';
import type { connectDatabase } from '../../db/connection';
import { areas, projects, tasks, taskSeries, taskChecklistItems, timeBlocks, activeTimer, resources } from '../../db/schema';
import { DomainError } from '../time/errors';
import { addDays, localDate } from '../time/clock';
import { completionChanges, descendants, dayDifference, horizon, occurrenceDates, progress, shiftDue } from './domain';
import { areaInput, projectInput, recurrence, taskInput, taskPatch } from './schemas';
import { ResourceService } from '../resources/service';
import { recordActivity } from '../habits/activity';
type DB = ReturnType<typeof connectDatabase>['db'];
type Task = typeof tasks.$inferSelect;
interface Tree { title: string; notes?: string; priority?: 'low' | 'medium' | 'high'; estimate_min?: number | null; checklist?: string[]; children?: Tree[] }
const treeSchema: z.ZodType<Tree> = z.lazy(() => z.object({ title: z.string().min(1), notes: z.string().optional(), priority: z.enum(['low', 'medium', 'high']).optional(), estimate_min: z.number().nullable().optional(), checklist: z.array(z.string()).optional(), children: z.array(treeSchema).optional() }));
const templateSchema = z.object({ root: taskInput, children: z.array(treeSchema), checklist: z.array(z.string()), anchor: z.string() });
export class TaskService {
  constructor(public db: DB, public now: () => Date = () => new Date(), public timezone = 'Asia/Jakarta') {}
  all(includeDeleted = false) { const rows = this.db.select().from(tasks).all(); return includeDeleted ? rows : rows.filter(t => !t.deleted_at); }
  get(id: string, deleted = false) { const task = this.all(deleted).find(t => t.id === id); if (!task) throw new DomainError('NOT_FOUND', undefined, 404); return task; }
  list() { const rows = this.all(); const actual = this.db.select().from(timeBlocks).all().filter(b => b.layer === 'actual'); return rows.map(t => ({ ...t, complete: t.status === 'completed', actual_min: actual.filter(b => b.task_id === t.id).reduce((s, b) => s + (Date.parse(b.end_at) - Date.parse(b.start_at)) / 60000, 0), progress: progress(rows, t.id), checklist: this.db.select().from(taskChecklistItems).where(eq(taskChecklistItems.task_id, t.id)).all() })); }
  references(value: { project_id?: string | null; area_id?: string | null; parent_task_id?: string | null }, currentId?: string) {
    if (value.project_id) { const p = this.db.select().from(projects).where(eq(projects.id, value.project_id)).get(); if (!p) throw new DomainError('NOT_FOUND', undefined, 404); if (value.area_id === undefined) value.area_id = p.area_id; }
    if (value.area_id && !this.db.select().from(areas).where(eq(areas.id, value.area_id)).get()) throw new DomainError('NOT_FOUND', undefined, 404);
    if (value.parent_task_id) { this.get(value.parent_task_id); if (currentId && descendants(this.all(true), currentId).some(t => t.id === value.parent_task_id)) throw new DomainError('INVALID_INPUT'); }
  }
  private insert(value: z.input<typeof taskInput>, seriesId?: string, parentId?: string): Task {
    const input = taskInput.parse(value); this.references(input); const now = this.now().toISOString();
    return this.db.insert(tasks).values({ ...input, id: ulid(), parent_task_id: parentId ?? input.parent_task_id, series_id: seriesId, completed_at: input.status === 'completed' ? now : null, created_at: now, updated_at: now }).returning().get();
  }
  private insertChildren(children: Tree[], parent: Task) {
    const stack = children.map(tree => ({ tree, parent }));
    while (stack.length) { const { tree, parent } = stack.pop()!; const child = this.insert({ title: tree.title, notes: tree.notes, priority: tree.priority, estimate_min: tree.estimate_min, due_date: parent.due_date, project_id: parent.project_id, area_id: parent.area_id }, parent.series_id ?? undefined, parent.id); for (const text of tree.checklist ?? []) this.checklist(child.id, { text, done: false }); stack.push(...(tree.children ?? []).map(tree => ({ tree, parent: child }))); }
  }
  create(raw: unknown) {
    const input = z.object({ task: taskInput, recurrence: recurrence.optional(), children: z.array(treeSchema).default([]), checklist: z.array(z.string().min(1).max(1000)).default([]) }).strict().parse(raw);
    return this.db.transaction(() => {
      if (!input.recurrence) { const root = this.insert(input.task); this.insertChildren(input.children, root); input.checklist.forEach(text => this.checklist(root.id, { text, done: false })); return root; }
      if (!input.task.due_date || input.task.parent_task_id) throw new DomainError('INVALID_INPUT');
      const anchor = input.task.due_date.slice(0, 10); const rule = input.recurrence;
      if (rule.until && rule.until < anchor) throw new DomainError('INVALID_INPUT');
      if (rule.frequency === 'weekly' && !rule.weekdays.length) rule.weekdays = [new Date(`${anchor}T12:00:00Z`).getUTCDay() === 0 ? 6 : new Date(`${anchor}T12:00:00Z`).getUTCDay() - 1];
      const through = rule.until ?? horizon(anchor); const now = this.now().toISOString();
      const series = this.db.insert(taskSeries).values({ id: ulid(), ...rule, generated_through: through, template: { root: input.task, children: input.children, checklist: input.checklist, anchor }, created_at: now, updated_at: now }).returning().get();
      this.generate(series.id, anchor, through); return { series_id: series.id };
    }, { behavior: 'immediate' });
  }
  generate(seriesId: string, start: string, through: string) {
    const series = this.db.select().from(taskSeries).where(eq(taskSeries.id, seriesId)).get()!; const template = templateSchema.parse(series.template);
    for (const date of occurrenceDates(start, series, through)) {
      if (series.ended_at && date >= series.ended_at.slice(0, 10)) continue;
      const root = this.insert({ ...template.root, due_date: `${date}${template.root.due_date?.slice(10) ?? ''}` }, series.id);
      template.checklist.forEach(text => this.checklist(root.id, { text, done: false })); this.insertChildren(template.children, root);
    }
  }
  patch(id: string, raw: unknown) {
    const input = taskPatch.parse(raw);
    return this.db.transaction(() => {
      const target = this.get(id); const all = this.all(); const { scope, recurrence: changeRule, complete, ...value } = input;
      if (complete !== undefined && value.status !== undefined && (value.status === 'completed') !== complete) throw new DomainError('INVALID_INPUT');
      this.references(value, id);
      const status = complete === undefined ? value.status : complete ? 'completed' : 'inbox';
      const series = target.series_id ? this.db.select().from(taskSeries).where(eq(taskSeries.id, target.series_id)).get() : undefined;
      let selected = series && scope !== 'this' ? all.filter(t => t.series_id === series.id && !t.parent_task_id && (scope === 'all' || (t.due_date ?? '') >= (target.due_date ?? ''))) : [target];
      const delta = value.due_date && target.due_date ? dayDifference(target.due_date, value.due_date) : 0;
      if (changeRule && !series) throw new DomainError('INVALID_INPUT');
      if (changeRule && series && scope !== 'this') {
        const template = templateSchema.parse(series.template); const from = scope === 'all' ? template.anchor : target.due_date!.slice(0, 10);
        const keepCompleted = selected.filter(t => t.status === 'completed').map(t => t.due_date?.slice(0, 10));
        const removed = selected.filter(t => t.status !== 'completed');
        for (const root of removed) this.softDeleteTree(root.id);
      const nextAnchor = scope === 'all' ? shiftDue(template.anchor, delta)! : value.due_date?.slice(0, 10) ?? from; const until = changeRule.until;
        const nextTemplate = { ...template, root: { ...template.root, ...value, status: template.root.status }, anchor: scope === 'all' ? nextAnchor : template.anchor };
        if (scope === 'following') {
          this.db.update(taskSeries).set({ ended_at: `${from}T00:00:00Z`, updated_at: this.now().toISOString() }).where(eq(taskSeries.id, series.id)).run();
          const now = this.now().toISOString(); const newId = ulid(); const through = until ?? horizon(nextAnchor);
          this.db.insert(taskSeries).values({ id: newId, ...changeRule, weekdays: changeRule.weekdays.length ? changeRule.weekdays : series.weekdays, generated_through: through, template: { ...nextTemplate, anchor: nextAnchor }, created_at: now, updated_at: now }).run();
          for (const date of occurrenceDates(nextAnchor, { ...changeRule, weekdays: changeRule.weekdays.length ? changeRule.weekdays : series.weekdays }, through)) if (!keepCompleted.includes(date)) this.generate(newId, date, date);
        } else {
          const through = until ?? horizon(nextAnchor);
          this.db.update(taskSeries).set({ ...changeRule, weekdays: changeRule.weekdays.length ? changeRule.weekdays : series.weekdays, template: nextTemplate, generated_through: through, ended_at: null, updated_at: this.now().toISOString() }).where(eq(taskSeries.id, series.id)).run();
          for (const date of occurrenceDates(nextAnchor, { ...changeRule, weekdays: changeRule.weekdays.length ? changeRule.weekdays : series.weekdays }, through)) if (!keepCompleted.includes(date)) this.generate(series.id, date, date);
        }
        selected = selected.filter(t => t.status === 'completed');
      }
      for (const row of selected) {
        const now = this.now().toISOString(); const patch = { ...value, ...(value.due_date && row.id !== id ? { due_date: shiftDue(row.due_date, delta) } : {}), updated_at: now };
        // Status/Complete never propagates to sibling occurrences in a series.
        delete patch.status;
        this.db.update(tasks).set(patch).where(eq(tasks.id, row.id)).run();
        if (delta) for (const child of descendants(all, row.id).filter(t => t.id !== row.id)) this.db.update(tasks).set({ due_date: shiftDue(child.due_date, delta), updated_at: now }).where(eq(tasks.id, child.id)).run();
      }
      if (status !== undefined) {
        if (status === 'completed' && target.status !== 'completed') recordActivity(this.db, 'task_done', 'task', id, this.now, this.timezone);
        if (status === 'completed' || (complete === false) || (target.status === 'completed' && status === 'inbox')) for (const row of completionChanges(this.all(), id, status === 'completed', this.now().toISOString())) this.db.update(tasks).set({ status: row.status, completed_at: row.completed_at, updated_at: this.now().toISOString() }).where(eq(tasks.id, row.id)).run();
        else this.db.update(tasks).set({ status, completed_at: null, updated_at: this.now().toISOString() }).where(eq(tasks.id, id)).run();
      }
      if (series && scope !== 'this' && !changeRule) {
        const template = templateSchema.parse(series.template); const { status: _, archived_at: __, ...metadata } = value; void _; void __;
        const now = this.now().toISOString();
        const anchor = shiftDue(template.anchor, delta)!;
        const nextTemplate = { ...template, anchor, root: { ...template.root, ...metadata, due_date: shiftDue(template.root.due_date ?? null, delta) } };
        if (scope === 'following') {
          const newId = ulid(); const from = target.due_date!.slice(0, 10);
          this.db.update(taskSeries).set({ ended_at: `${from}T00:00:00Z`, updated_at: now }).where(eq(taskSeries.id, series.id)).run();
          this.db.insert(taskSeries).values({ ...series, id: newId, template: { ...nextTemplate, anchor: shiftDue(from, delta)! }, until: shiftDue(series.until, delta), generated_through: shiftDue(series.generated_through, delta)!, created_at: now, updated_at: now }).run();
          for (const root of selected) for (const node of descendants(this.all(), root.id)) this.db.update(tasks).set({ series_id: newId, updated_at: now }).where(eq(tasks.id, node.id)).run();
        } else this.db.update(taskSeries).set({ template: nextTemplate, generated_through: shiftDue(series.generated_through, delta)!, until: shiftDue(series.until, delta), updated_at: now }).where(eq(taskSeries.id, series.id)).run();
      }
      return this.list();
    }, { behavior: 'immediate' });
  }
  softDeleteTree(id: string) { const now = this.now().toISOString(); for (const node of descendants(this.all(true), id)) if (!node.deleted_at) this.db.update(tasks).set({ deleted_at: now, updated_at: now }).where(eq(tasks.id, node.id)).run(); }
  remove(id: string, scope: 'this' | 'following' | 'all') {
    return this.db.transaction(() => { const target = this.get(id); const roots = target.series_id && scope !== 'this' ? this.all().filter(t => t.series_id === target.series_id && !t.parent_task_id && (scope === 'all' || (t.due_date ?? '') >= (target.due_date ?? ''))) : [target]; roots.forEach(t => this.softDeleteTree(t.id)); if (target.series_id && scope !== 'this') this.db.update(taskSeries).set({ ended_at: scope === 'all' ? '0001-01-01T00:00:00Z' : `${target.due_date!.slice(0, 10)}T00:00:00Z`, updated_at: this.now().toISOString() }).where(eq(taskSeries.id, target.series_id)).run(); return { removed: roots.length }; }, { behavior: 'immediate' });
  }
  restore(id: string) { return this.db.transaction(() => { const all = this.all(true), target = this.get(id, true); if (!target.deleted_at) return target; const parent = all.find(t => t.id === target.parent_task_id); if (parent?.deleted_at) throw new DomainError('TRASH_PARENT_DELETED', undefined, 409); const nodes = descendants(all, id).filter(t => t.deleted_at === target.deleted_at); nodes.forEach(t => this.db.update(tasks).set({ deleted_at: null, updated_at: this.now().toISOString() }).where(eq(tasks.id, t.id)).run()); return { restored: nodes.length }; }); }
  purge(id?: string) { return this.db.transaction(() => { const cutoff = new Date(this.now().getTime() - 30 * 86400000).toISOString(); const all = this.all(true); const roots = id ? [this.get(id, true)] : all.filter(t => t.deleted_at && t.deleted_at <= cutoff); if (roots.some(t => !t.deleted_at)) throw new DomainError('INVALID_INPUT'); const selected = new Set(roots.flatMap(t => descendants(all, t.id).filter(n => n.deleted_at).map(n => n.id))); for (const key of selected) { this.db.update(timeBlocks).set({ task_id: null }).where(eq(timeBlocks.task_id, key)).run(); this.db.update(activeTimer).set({ task_id: null }).where(eq(activeTimer.task_id, key)).run(); this.db.delete(tasks).where(eq(tasks.id, key)).run(); } return { purged: selected.size }; }); }
  checklist(taskId: string, raw: unknown, itemId?: string, remove = false) {
    this.get(taskId); if (remove && itemId) return this.db.delete(taskChecklistItems).where(and(eq(taskChecklistItems.id, itemId), eq(taskChecklistItems.task_id, taskId))).returning().get();
    const input = z.object({ text: z.string().trim().min(1).max(1000), done: z.boolean().default(false), position: z.number().int().default(0) }).strict().parse(raw); const now = this.now().toISOString();
    return itemId ? this.db.update(taskChecklistItems).set({ ...input, updated_at: now }).where(and(eq(taskChecklistItems.id, itemId), eq(taskChecklistItems.task_id, taskId))).returning().get() : this.db.insert(taskChecklistItems).values({ ...input, id: ulid(), task_id: taskId, created_at: now, updated_at: now }).returning().get();
  }
  maintenance() {
    return this.db.transaction(() => { const today = localDate(this.now().toISOString(), this.timezone); for (const series of this.db.select().from(taskSeries).all()) if (!series.until && !series.ended_at && series.generated_through < horizon(today, 1)) { const through = horizon(today); this.generate(series.id, addDays(series.generated_through, 1), through); this.db.update(taskSeries).set({ generated_through: through, updated_at: this.now().toISOString() }).where(eq(taskSeries.id, series.id)).run(); } this.purge(); new ResourceService(this.db, this.now, this.timezone).purge(); });
  }
  autoProgress(taskId: string) { const task = this.get(taskId); if (task.status === 'inbox' || task.status === 'hold') this.db.update(tasks).set({ status: 'in_progress', updated_at: this.now().toISOString() }).where(eq(tasks.id, taskId)).run(); }
  para(kind: 'areas' | 'projects', raw?: unknown, id?: string, remove = false) {
    const table = kind === 'areas' ? areas : projects;
    if (raw === undefined && !remove) return this.db.select().from(table).all();
    return this.db.transaction(() => {
      const found = id ? this.db.select().from(table).where(eq(table.id, id)).get() : undefined; if (id && !found) throw new DomainError('NOT_FOUND', undefined, 404);
      if (remove && id && this.db.select().from(resources).all().some(r => kind === 'projects' ? r.project_id === id : r.area_id === id)) throw new DomainError('REFERENCE_IN_USE', undefined, 409);
      if (remove && id) { if (this.all(true).some(t => kind === 'projects' ? t.project_id === id : t.area_id === id) || (kind === 'areas' && this.db.select().from(projects).where(eq(projects.area_id, id)).get())) throw new DomainError('REFERENCE_IN_USE', undefined, 409); return this.db.delete(table).where(eq(table.id, id)).returning().get(); }
      const envelope = z.object({ value: z.unknown(), archive_tasks: z.boolean().optional() }).strict().parse(raw);
      const input = kind === 'areas' ? (id ? areaInput.partial() : areaInput).parse(envelope.value) : (id ? projectInput.partial() : projectInput).parse(envelope.value);
      const now = this.now().toISOString();
      if (id && input.archived_at) { const open = this.all().filter(t => (kind === 'projects' ? t.project_id === id : t.area_id === id) && t.status !== 'completed' && t.status !== 'canceled'); if (open.length && envelope.archive_tasks === undefined) throw new DomainError('ARCHIVE_CONFIRM_REQUIRED', undefined, 409); if (envelope.archive_tasks) for (const task of open) for (const node of descendants(this.all(), task.id)) this.db.update(tasks).set({ archived_at: input.archived_at, updated_at: now }).where(eq(tasks.id, node.id)).run(); }
      if (kind === 'projects' && 'area_id' in input && input.area_id) this.references({ area_id: input.area_id });
      return id ? this.db.update(table).set({ ...input, updated_at: now }).where(eq(table.id, id)).returning().get() : this.db.insert(table).values({ ...input, name: input.name!, id: ulid(), created_at: now, updated_at: now }).returning().get();
    });
  }
}
