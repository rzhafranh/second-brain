import { z } from 'zod';
import { calendarOperations } from '../api/handlers';
import { habitDate } from '../habits/schemas';
import { localDate } from '../time/clock';
import { DomainError } from '../time/errors';
import { JournalService } from './service';
import { settings } from '../../db/schema';
import { eq } from 'drizzle-orm';
export function journalService() { const r = calendarOperations().repo; const service = new JournalService(r.db, r.now, r.context().timezone); service.maintenance(); return service; }
export async function journalHandler(request: Request) {
  const q = z.object({ id: z.ulid().optional(), date: habitDate.optional(), search: z.string().max(200).optional(), trash: z.enum(['true']).optional(), action: z.enum(['restore', 'purge']).optional() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams));
  const s = journalService();
  if (request.method === 'GET') return { entries: s.list(q.search, Boolean(q.trash)), template: s.template(), mood_scores: s.moodScores(), summary: s.summary(q.date ?? localDate(s.now().toISOString(), s.timezone)), reviews: s.reviewList() };
  if (request.method === 'POST') {
    const input = await request.json();
    // A client-generated ULID makes a committed POST safe to retry after a lost response.
    if (q.id) {
      try { s.get(q.id); return s.save(input, q.id); } catch (error) { if (!(error instanceof DomainError) || error.code !== 'NOT_FOUND') throw error; }
    }
    return s.save(input, undefined, q.id);
  }
  if (!q.id) throw new DomainError('INVALID_INPUT');
  if (request.method === 'DELETE') return q.action === 'purge' ? s.purge(q.id) : s.remove(q.id);
  if (q.action === 'restore') { z.object({}).strict().parse(await request.json()); return s.restore(q.id); }
  return s.save(await request.json(), q.id);
}
export async function templateHandler(request: Request) { const s = journalService(); z.object({}).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); return request.method === 'GET' ? { template: s.template(), mood_scores: s.moodScores() } : s.saveTemplate(await request.json()); }
export async function moodHandler(request: Request) {
  const s = journalService(); z.object({}).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); const shape = Object.fromEntries(Object.keys(s.moodScores()).map(key => [key, z.number().finite().min(1).max(5)])); const value = z.object(shape).strict().parse(await request.json());
  s.db.update(settings).set({ value, updatedAt: s.now().toISOString() }).where(eq(settings.key, 'mood_scores')).run(); return value;
}
export async function reviewHandler(request: Request) {
  const q = z.object({ type: z.enum(['week', 'month']), date: habitDate }).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); const s = journalService();
  if (request.method === 'GET') return s.review(q.type, q.date);
  const input = z.object({ reflection_md: z.string().max(1000000) }).strict().parse(await request.json()); return s.saveReview(q.type, q.date, input.reflection_md);
}
