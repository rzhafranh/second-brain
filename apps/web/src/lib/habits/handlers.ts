import { z } from 'zod';
import { calendarOperations } from '../api/handlers';
import { addDays, localDate } from '../time/clock';
import { DomainError } from '../time/errors';
import { HabitService } from './service';
import { habitDate } from './schemas';
import { recordActivity } from './activity';
import { ExpenseService } from '../expenses/service';
import { JournalService } from '../journal/service';
import { StreakService } from '../streak/service';
const maintained = new WeakMap<object, string>();
export function habitService() { const r = calendarOperations().repo; return new HabitService(r.db, r.now, r.context().timezone); }
export async function habitsHandler(request: Request) {
  const q = z.object({ id: z.ulid().optional(), from: habitDate.optional(), to: habitDate.optional() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); const service = habitService();
  if (request.method === 'GET') { const today = localDate(service.now().toISOString(), service.timezone), from = q.from ?? today, to = q.to ?? from; if (to < from || to > addDays(from, 365)) throw new DomainError('INVALID_INPUT'); return service.range(from, to); }
  if (request.method === 'DELETE' || request.method === 'PATCH') { if (!q.id) throw new DomainError('INVALID_INPUT'); return request.method === 'DELETE' ? service.remove(q.id) : service.save(await request.json(), q.id); }
  return service.save(await request.json());
}
export async function habitLogsHandler(request: Request) { const service = habitService(); if (request.method === 'DELETE') { const q = z.object({ habit_id: z.ulid(), date: habitDate }).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); return service.reset(q.habit_id, q.date); } z.object({}).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); return service.log(await request.json()); }
export async function appOpenHandler(request: Request) { z.object({}).strict().parse(await request.json()); const service = habitService(); const day = localDate(service.now().toISOString(), service.timezone); if (maintained.get(service.db) !== day) { new ExpenseService(service.db, service.now, service.timezone).maintenance(); new JournalService(service.db, service.now, service.timezone).maintenance(); recordActivity(service.db, 'app_open', 'app', null, service.now, service.timezone); maintained.set(service.db, day); } return { ok: true, streak: new StreakService(service.db, service.now, service.timezone).advance() }; }
