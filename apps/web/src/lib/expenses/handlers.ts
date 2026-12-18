import { z } from 'zod';
import { calendarOperations } from '../api/handlers';
import { DomainError } from '../time/errors';
import { yearMonth } from './schemas';
import { ExpenseService } from './service';
import { budgets, expenseCategories, transactionCategories } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { ulid } from 'ulid';
export function expenseService() { const r = calendarOperations().repo; const s = new ExpenseService(r.db, r.now, r.context().timezone); s.maintenance(); return s; }
export async function transactionHandler(request: Request) {
  const q = z.object({ id: z.ulid().optional(), month: yearMonth.optional(), trash: z.enum(['true']).optional(), action: z.enum(['restore', 'purge']).optional() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); const s = expenseService();
  if (request.method === 'GET') return { transactions: s.list(Boolean(q.trash)), categories: s.categories(), overview: s.overview(q.month ?? s.month()), month: q.month ?? s.month(), today: s.today() };
  if (request.method === 'POST') return s.save(await request.json());
  if (!q.id) throw new DomainError('INVALID_INPUT');
  if (request.method === 'DELETE') return q.action === 'purge' ? s.purge(q.id) : s.remove(q.id);
  if (q.action === 'restore') { z.object({}).strict().parse(await request.json()); return s.restore(q.id); }
  return s.save(await request.json(), q.id);
}
export async function budgetHandler(request: Request) { const q = z.object({ month: yearMonth.optional() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); const s = expenseService(); return request.method === 'GET' ? { categories: s.categories(), defaults: s.db.select().from(budgets).all().filter(b => b.year_month === null), budgets: s.overview(q.month ?? s.month()).budgets, month: q.month ?? s.month(), current_month: s.month() } : s.saveBudget(await request.json()); }
export async function categoryHandler(request: Request) {
  const q = z.object({ id: z.ulid().optional() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); const s = expenseService();
  if (request.method === 'GET') return s.categories();
  if (request.method !== 'POST' && !q.id) throw new DomainError('INVALID_INPUT');
  const body: unknown = request.method === 'DELETE' ? null : await request.json();
  return s.db.transaction(() => {
    const existing = s.categories().find(c => c.id === q.id); if (q.id && !existing) throw new DomainError('NOT_FOUND', undefined, 404);
    if (request.method === 'DELETE') { if (existing?.name === 'Savings' || s.db.select().from(transactionCategories).where(eq(transactionCategories.category_id, q.id!)).get() || s.db.select().from(budgets).where(eq(budgets.category_id, q.id!)).get()) throw new DomainError('REFERENCE_IN_USE'); s.db.delete(expenseCategories).where(eq(expenseCategories.id, q.id!)).run(); return { deleted: true }; }
    const input = z.object({ name: z.string().trim().min(1).max(100), color: z.string().regex(/^#[\da-fA-F]{6}$/), sort_order: z.number().int().min(0) }).strict().parse(body);
    if (existing?.name === 'Savings' && input.name !== 'Savings') throw new DomainError('INVALID_INPUT');
    const stamp = s.now().toISOString();
    return q.id ? s.db.update(expenseCategories).set({ ...input, updated_at: stamp }).where(eq(expenseCategories.id, q.id)).returning().get() : s.db.insert(expenseCategories).values({ ...input, id: ulid(), created_at: stamp, updated_at: stamp }).returning().get();
  });
}
