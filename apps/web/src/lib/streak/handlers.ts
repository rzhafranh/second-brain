import { z } from 'zod';
import { calendarOperations } from '../api/handlers';
import { StreakService } from './service';
export function streakService() { const r = calendarOperations().repo; return new StreakService(r.db, r.now, r.context().timezone); }
export async function streakHandler(request: Request) {
  z.object({}).strict().parse(Object.fromEntries(new URL(request.url).searchParams));
  const service = streakService();
  if (request.method === 'GET' || new URL(request.url).pathname.endsWith('/advance')) return service.advance();
  const body = z.object({ active_id: z.ulid().nullable() }).strict().parse(await request.json());
  return service.activate(body.active_id);
}
export async function presetsHandler(request: Request) {
  const q = z.object({ id: z.ulid().optional() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams));
  const service = streakService();
  return request.method === 'GET' ? service.list() : service.save(await request.json(), q.id);
}
