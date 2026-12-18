import { z } from 'zod';
import { eq, inArray } from 'drizzle-orm';
import { ulid } from 'ulid';
import { activeTimer, dayTemplates, settings, tags, tagCategories, timeBlocks, timeRules } from '../../db/schema';
import { TimeRepository } from './repository';
import { blockInput, blockPatch } from './schemas';
import { DomainError } from '../time/errors';
import { applyBulk } from '../time/bulk';
import { assertUnlocked, prepareBlock, validateBlock } from '../time/blocks';
import { addDays, dayStart, localDate, ms } from '../time/clock';
import { minuteInstant, minuteOfDay } from '../time/calendar';
import { finishTimer } from '../time/timer';
import { recordActivity } from '../habits/activity';
import { copyToDate, planCopies } from '../time/copy';
import { evaluateRules } from '../time/rules';
import { TaskService } from '../tasks/service';
import type { Block } from '../time/types';
const id = z.ulid(); const date = z.iso.date(); const mode = z.enum(['fill', 'replace']).default('fill');
const ids = z.array(id).min(1).max(1000); const dates = z.array(date).min(1).max(366);
const links = { task_id: id.nullable().optional(), project_id: id.nullable().optional(), area_id: id.nullable().optional(), note: z.string().max(10000).nullable().optional() };
export const ruleInput = z.object({ subject_type: z.enum(['tag', 'category']), subject_id: id, rule: z.enum(['at_least', 'at_most']), minutes: z.number().int().min(0).max(10080), period: z.enum(['day', 'week']), active: z.boolean().default(true) }).strict();
export const commandInput = z.discriminatedUnion('action', [
  z.object({ action: z.literal('create'), value: blockInput }).strict(),
  z.object({ action: z.literal('update'), id, value: blockPatch }).strict(),
  z.object({ action: z.literal('delete'), ids, both: z.boolean().default(true) }).strict(),
  z.object({ action: z.literal('retag'), ids, tag_id: id }).strict(),
  z.object({ action: z.literal('move'), ids, delta_min: z.number().int().multipleOf(10) }).strict(),
  z.object({ action: z.literal('copy'), ids, dates: dates.optional(), delta_min: z.number().int().multipleOf(10).optional() }).strict(),
  z.object({ action: z.literal('plan-copy'), date: date.optional(), ids: ids.optional(), mode }).strict().refine(v => Boolean(v.date || v.ids)),
  z.object({ action: z.literal('template-save'), date, layer: z.enum(['plan', 'actual']), name: z.string().trim().min(1).max(100) }).strict(),
  z.object({ action: z.literal('template-delete'), id }).strict(),
  z.object({ action: z.literal('template-apply'), id, dates, layer: z.enum(['plan', 'actual']), mode, preview: z.boolean().default(false) }).strict(),
  z.object({ action: z.literal('timer-start'), tag_id: id, ...links }).strict(),
  z.object({ action: z.literal('timer-stop'), id }).strict(),
  z.object({ action: z.literal('undo'), token: z.string().optional() }).strict(),
  z.object({ action: z.literal('redo') }).strict(),
]);
type Row = typeof timeBlocks.$inferSelect;
interface Change { before: Row[]; after: Row[]; token: string; expires?: number }
interface History { undo: Change[]; redo: Change[]; touched: number }
export class CalendarService {
  private histories = new Map<string, History>();
  constructor(public repo: TimeRepository) {}
  private history(session: string) {
    const now = this.repo.now().getTime();
    for (const [key, value] of this.histories) if (now - value.touched > 86400000) this.histories.delete(key);
    if (!this.histories.has(session)) { if (this.histories.size >= 100) this.histories.delete(this.histories.keys().next().value!); this.histories.set(session, { undo: [], redo: [], touched: now }); }
    const history = this.histories.get(session)!; history.touched = now; return history;
  }
  private rows() { return this.repo.db.select().from(timeBlocks).orderBy(timeBlocks.id).all(); }
  private replaceRows(before: Row[], after: Block[]) {
    const db = this.repo.db; const stamp = this.repo.now().toISOString();
    const afterMap = new Map(after.map(b => [b.id, JSON.stringify(b)]));
    const unchanged = new Set(before.filter(b => afterMap.get(b.id) === JSON.stringify(b)).map(b => b.id));
    for (const b of before) if (!unchanged.has(b.id)) db.delete(timeBlocks).where(eq(timeBlocks.id, b.id)).run();
    for (const b of after) if (!unchanged.has(b.id)) db.insert(timeBlocks).values({ ...b, created_at: before.find(a => a.id === b.id)?.created_at ?? stamp, updated_at: stamp }).run();
  }
  execute(session: string, raw: unknown) {
    const input = commandInput.parse(raw); const r = this.repo; const db = r.db; const history = this.history(session);
    const result = db.transaction(() => {
      const before = this.rows(); const context = r.context(); const now = r.now().toISOString();
      if (!(input.action === 'template-apply' && input.preview) && !['create', 'update', 'template-save', 'template-delete'].includes(input.action)) recordActivity(db, input.action.startsWith('timer-') ? 'timer' : 'time_block', input.action.startsWith('timer-') ? 'timer' : 'calendar', null, r.now, context.timezone ?? 'Asia/Jakarta');
      if (input.action === 'undo' || input.action === 'redo') {
        const stack = input.action === 'undo' ? history.undo : history.redo; const entry = stack.at(-1);
        if (!entry || (input.action === 'undo' && input.token && input.token !== entry.token)) throw new DomainError('HISTORY_CONFLICT', undefined, 409);
        if (entry.expires !== undefined && r.now().getTime() > entry.expires) throw new DomainError('HISTORY_EXPIRED', undefined, 409);
        const expected = input.action === 'undo' ? entry.after : entry.before; const desired = input.action === 'undo' ? entry.before : entry.after;
        const affected = new Set([...expected, ...desired].map(b => b.id));
        const current = before.filter(b => affected.has(b.id));
        if (JSON.stringify(current) !== JSON.stringify(expected)) throw new DomainError('HISTORY_CONFLICT', undefined, 409);
        current.forEach(b => assertUnlocked(b, context));
        const remaining = before.filter(b => !affected.has(b.id));
        for (const block of desired) { r.assertTag(block.tag_id); validateBlock(block, remaining, context); remaining.push(block); }
        current.forEach(b => db.delete(timeBlocks).where(eq(timeBlocks.id, b.id)).run());
        desired.forEach(b => db.insert(timeBlocks).values(b).run());
        return { history_action: input.action, entry, skipped: 0 };
      }
      if (input.action === 'timer-start') {
        if (context.timer) throw new DomainError('TIMER_ALREADY_RUNNING', undefined, 409);
        r.assertTag(input.tag_id);
        const taskService = new TaskService(db, r.now); taskService.references(input);
        if (input.task_id) { const task = taskService.get(input.task_id); input.project_id ??= task.project_id; input.area_id ??= task.area_id; taskService.autoProgress(input.task_id); }
        const { action: _, ...value } = input; void _;
        const timer = { ...value, id: ulid(), started_at: now, created_at: now, updated_at: now };
        db.insert(activeTimer).values(timer).run(); return { timer, skipped: 0 };
      }
      if (input.action === 'timer-stop') {
        const timer = db.select().from(activeTimer).where(eq(activeTimer.id, input.id)).get(); if (!timer) throw new DomainError('NOT_FOUND', undefined, 404);
        const block = finishTimer(timer, context);
        if (block) {
          const parts = prepareBlock({ ...block, id: ulid() }, before, { ...context, timer: null }, ulid);
          db.insert(timeBlocks).values(parts.map(b => ({ ...b, created_at: now, updated_at: now }))).run();
        }
        db.delete(activeTimer).where(eq(activeTimer.id, timer.id)).run();
        return { short: !block, skipped: 0 };
      }
      if (input.action === 'template-save') {
        const start = dayStart(input.date, context.timezone), end = dayStart(addDays(input.date, 1), context.timezone);
        const blocks = before.filter(b => b.layer === input.layer && b.start_at >= start && b.start_at < end).map(b => ({ start_min: minuteOfDay(b.start_at, context.timezone!), end_min: b.end_at === end ? 1440 : minuteOfDay(b.end_at, context.timezone!), tag_id: b.tag_id, ...(b.title ? { title: b.title } : {}) }));
        return { template: db.insert(dayTemplates).values({ id: ulid(), name: input.name, blocks, created_at: now, updated_at: now }).returning().get(), skipped: 0 };
      }
      if (input.action === 'template-delete') { db.delete(dayTemplates).where(eq(dayTemplates.id, input.id)).run(); return { skipped: 0 }; }
      if (input.action === 'create') r.create(input.value);
      else if (input.action === 'update') r.update(input.id, input.value);
      else if (input.action === 'delete') {
        const selected = before.filter(b => input.ids.includes(b.id)); if (selected.length !== input.ids.length) throw new DomainError('NOT_FOUND', undefined, 404);
        const removed = before.filter(b => input.ids.includes(b.id) || (input.both && b.split_group_id && selected.some(s => s.split_group_id === b.split_group_id)));
        removed.forEach(b => assertUnlocked(b, context)); removed.forEach(b => db.delete(timeBlocks).where(eq(timeBlocks.id, b.id)).run());
      } else if (input.action === 'retag' || input.action === 'move') {
        const selected = before.filter(b => input.ids.includes(b.id)); if (selected.length !== input.ids.length) throw new DomainError('NOT_FOUND', undefined, 404);
        if (input.action === 'retag') r.assertTag(input.tag_id);
        const remaining: Block[] = before.filter(b => !input.ids.includes(b.id));
        for (const b of selected) {
          assertUnlocked(b, context);
          const patch = input.action === 'retag' ? { tag_id: input.tag_id } : { start_at: new Date(ms(b.start_at) + input.delta_min * 60000).toISOString(), end_at: new Date(ms(b.end_at) + input.delta_min * 60000).toISOString() };
          remaining.push(...prepareBlock({ ...b, ...patch }, remaining, context, ulid));
        }
        this.replaceRows(before, remaining);
      } else {
        let incoming: Block[] = []; let operation: 'fill' | 'replace' = 'fill';
        if (input.action === 'plan-copy') {
          if (input.date && input.date > localDate(now, context.timezone)) throw new DomainError('PLAN_IN_FUTURE');
          const plans = before.filter(b => b.layer === 'plan' && (input.ids ? input.ids.includes(b.id) : localDate(b.start_at, context.timezone) === input.date));
          if (input.ids && plans.length !== input.ids.length) throw new DomainError('NOT_FOUND', undefined, 404);
          incoming = planCopies(plans, context); operation = input.mode;
        } else if (input.action === 'copy') {
          const selected = before.filter(b => input.ids.includes(b.id)); if (selected.length !== input.ids.length) throw new DomainError('NOT_FOUND', undefined, 404);
          incoming = selected.flatMap(b => input.dates ? [...new Set(input.dates)].map(day => copyToDate(b, day, context.timezone)) : [{ ...b, id: '', source: 'copy' as const, split_group_id: null, start_at: new Date(ms(b.start_at) + (input.delta_min ?? (ms(b.end_at) - ms(b.start_at)) / 60000) * 60000).toISOString(), end_at: new Date(ms(b.end_at) + (input.delta_min ?? (ms(b.end_at) - ms(b.start_at)) / 60000) * 60000).toISOString() }]);
          // Unlike fill templates/copy-plan, duplicate must reject locked spans entirely.
          incoming.forEach(b => assertUnlocked(b, context));
        } else if (input.action === 'template-apply') {
          const template = db.select().from(dayTemplates).where(eq(dayTemplates.id, input.id)).get(); if (!template) throw new DomainError('NOT_FOUND', undefined, 404);
          operation = input.mode;
          incoming = [...new Set(input.dates)].flatMap(day => template.blocks.map(b => ({ id: '', layer: input.layer, tag_id: b.tag_id, title: b.title, source: 'template' as const, start_at: minuteInstant(day, b.start_min, context.timezone!), end_at: minuteInstant(day, b.end_min, context.timezone!) })));
        }
        incoming.forEach(b => r.assertTag(b.tag_id));
        const bulk = applyBulk(before, incoming, operation, context, ulid);
        if (operation === 'replace') for (const block of before) if (!bulk.blocks.some(b => b.id === block.id && b.start_at === block.start_at && b.end_at === block.end_at)) assertUnlocked(block, context);
        if (input.action === 'template-apply' && input.preview) return { preview: true, created: bulk.created, removed: before.filter(b => !bulk.blocks.some(a => JSON.stringify(a) === JSON.stringify(b))), skipped: bulk.skipped };
        this.replaceRows(before, bulk.blocks);
        return { skipped: bulk.skipped, limited: operation === 'replace' };
      }
      return { skipped: 0 };
    }, { behavior: 'immediate' });
    if ('history_action' in result && result.entry) {
      const source = result.history_action === 'undo' ? history.undo : history.redo; const dest = result.history_action === 'undo' ? history.redo : history.undo;
      source.pop(); dest.push(result.entry); return { skipped: 0 };
    }
    return result;
  }
  dispatch(session: string, raw: unknown) {
    const input = commandInput.parse(raw); const history = this.history(session);
    return this.repo.db.transaction(() => {
      const before = this.rows(); const result = this.execute(session, input); const after = this.rows();
      if (input.action !== 'undo' && input.action !== 'redo') {
        const beforeMap = new Map(before.map(b => [b.id, JSON.stringify(b)])), afterMap = new Map(after.map(b => [b.id, JSON.stringify(b)]));
        const old = before.filter(b => afterMap.get(b.id) !== JSON.stringify(b));
        const fresh = after.filter(b => beforeMap.get(b.id) !== JSON.stringify(b));
        if (old.length || fresh.length) {
          const entry = { before: old, after: fresh, token: ulid(), ...('limited' in result && result.limited ? { expires: this.repo.now().getTime() + 10000 } : {}) };
          history.undo.push(entry); if (history.undo.length > 50) history.undo.shift(); history.redo = [];
          return { ...result, undo_token: entry.token, undo_expires: entry.expires };
        }
      }
      return result;
    }, { behavior: 'immediate' });
  }
  state(dateValue: string) {
    const r = this.repo; const config = Object.fromEntries(r.db.select().from(settings).all().map(s => [s.key, s.value]));
    return { timer: r.db.select().from(activeTimer).get() ?? null, now: r.now().toISOString(), reminder_min: typeof config.timer_reminder_min === 'number' ? Math.max(1, config.timer_reminder_min) : 60,
      templates: r.db.select().from(dayTemplates).all(), rules: evaluateRules(r.db.select().from(timeRules).all(), this.rows(), r.db.select().from(tags).all(), dateValue, r.context(), typeof config.week_start === 'number' ? config.week_start : 0) };
  }
  saveRule(value: z.infer<typeof ruleInput>, ruleId?: string) {
    const r = this.repo; const table = value.subject_type === 'tag' ? tags : tagCategories;
    if (!r.db.select().from(table).where(eq(table.id, value.subject_id)).get()) throw new DomainError('NOT_FOUND', undefined, 404);
    const now = r.now().toISOString();
    if (ruleId) { const found = r.db.update(timeRules).set({ ...value, updated_at: now }).where(eq(timeRules.id, ruleId)).returning().get(); if (!found) throw new DomainError('NOT_FOUND', undefined, 404); return found; }
    return r.db.insert(timeRules).values({ ...value, id: ulid(), created_at: now, updated_at: now }).returning().get();
  }
  deleteRule(id: string) { return this.repo.db.delete(timeRules).where(inArray(timeRules.id, [id])).returning().get(); }
}
