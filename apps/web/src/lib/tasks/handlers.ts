import { z } from 'zod';
import { calendarOperations } from '../api/handlers';
import { TaskService } from './service';
import { scope } from './schemas';
import { addDays, dayStart, localDate, ms } from '../time/clock';
import { Temporal } from '@js-temporal/polyfill';
import { DomainError } from '../time/errors';
import { ResourceService } from '../resources/service';
import { JournalService } from '../journal/service';
import { ExpenseService } from '../expenses/service';
const maintained = new WeakMap<object, string>();
export function taskService() { const r = calendarOperations().repo; const service = new TaskService(r.db, r.now, r.context().timezone); const day = localDate(r.now().toISOString(), service.timezone); if (maintained.get(r.db) !== day) { service.maintenance(); maintained.set(r.db, day); } return service; }
export async function taskHandler(request: Request) {
  const q = z.object({ id: z.ulid().optional(), scope: scope.optional(), checklist_id: z.ulid().optional() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams));
  const service = taskService();
  if (['PATCH', 'DELETE'].includes(request.method) && !q.id) throw new DomainError('INVALID_INPUT');
  if (request.method === 'GET') return { tasks: service.list(), series: service.db.query.taskSeries.findMany().sync() };
  if (q.checklist_id && q.id) return service.checklist(q.id, request.method === 'DELETE' ? null : await request.json(), q.checklist_id, request.method === 'DELETE') ?? null;
  if (request.method === 'DELETE' && q.id) return service.remove(q.id, q.scope ?? 'this');
  if (request.method === 'PATCH' && q.id) return service.patch(q.id, await request.json());
  return service.create(await request.json());
}
export async function checklistHandler(request: Request) { const q = z.object({ task_id: z.ulid() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); return taskService().checklist(q.task_id, await request.json()); }
export async function paraHandler(request: Request, kind: 'areas' | 'projects') {
  const q = z.object({ id: z.ulid().optional() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); const service = taskService();
  if (['PATCH', 'DELETE'].includes(request.method) && !q.id) throw new DomainError('INVALID_INPUT');
  if (request.method === 'GET' && q.id) {
    const entity = service.para(kind); const linked = service.db.query.timeBlocks.findMany().sync().filter(b => kind === 'projects' ? b.project_id === q.id : b.area_id === q.id);
    const today = localDate(service.now().toISOString(), service.timezone); const week = addDays(today, -(Temporal.PlainDate.from(today).dayOfWeek - 1)); const from = dayStart(week, service.timezone), to = dayStart(addDays(week, 7), service.timezone);
    return { entity: Array.isArray(entity) ? entity.find(e => e.id === q.id) : null, resources: new ResourceService(service.db, service.now).list().filter(r => kind === 'projects' ? r.project_id === q.id : r.area_id === q.id), tasks: service.list().filter(t => kind === 'projects' ? t.project_id === q.id : t.area_id === q.id), blocks: linked, total_min: linked.filter(b => b.layer === 'actual').reduce((s, b) => s + (ms(b.end_at) - ms(b.start_at)) / 60000, 0), week_min: linked.filter(b => b.layer === 'actual').reduce((s, b) => s + Math.max(0, Math.min(ms(b.end_at), ms(to)) - Math.max(ms(b.start_at), ms(from))) / 60000, 0) };
  }
  return service.para(kind, request.method === 'GET' || request.method === 'DELETE' ? undefined : await request.json(), q.id, request.method === 'DELETE') ?? null;
}
export async function trashHandler(request: Request) {
  const service = taskService(); const resourceService = new ResourceService(service.db, service.now, service.timezone); const journal = new JournalService(service.db, service.now, service.timezone); journal.maintenance(); const expenses = new ExpenseService(service.db, service.now, service.timezone);
  if (request.method === 'GET') return [...service.all(true).filter(t => t.deleted_at).map(t => ({ ...t, kind: 'task', remaining_days: Math.max(0, 30 - Math.floor((service.now().getTime() - Date.parse(t.deleted_at!)) / 86400000)) })), ...resourceService.trash(), ...journal.list('', true).map(e => ({ ...e, title: e.title || e.date, kind: 'journal', remaining_days: Math.max(0, 30 - Math.floor((service.now().getTime() - Date.parse(e.deleted_at!)) / 86400000)) })), ...expenses.list(true).map(e => ({ ...e, title: e.name, kind: 'transaction', remaining_days: Math.max(0, 30 - Math.floor((service.now().getTime() - Date.parse(e.deleted_at!)) / 86400000)) }))];
  const input = z.object({ id: z.ulid(), action: z.enum(['restore', 'purge']), kind: z.enum(['task', 'resource', 'journal', 'transaction']).default('task') }).strict().parse(await request.json()); const target = input.kind === 'transaction' ? expenses : input.kind === 'journal' ? journal : input.kind === 'resource' ? resourceService : service; return input.action === 'restore' ? target.restore(input.id) : target.purge(input.id);
}
