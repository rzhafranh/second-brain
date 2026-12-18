import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { settings, tags, tagCategories } from '../../../db/schema';
import { calendarOperations, handle } from '../../../lib/api/handlers';
import { pairsSchema } from '../../../lib/insights/domain';
import { DomainError } from '../../../lib/time/errors';
export async function GET(request: Request) { return handle(() => { z.object({}).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); const r = calendarOperations().repo; return { pairs: r.db.select().from(settings).where(eq(settings.key, 'correlation_pairs')).get()?.value ?? [] }; }); }
export async function PUT(request: Request) { return handle(async () => {
  z.object({}).strict().parse(Object.fromEntries(new URL(request.url).searchParams));
  const { pairs } = pairsSchema.parse(await request.json()), r = calendarOperations().repo;
  return r.db.transaction(() => {
    const available = new Set(['mood', 'sleep_prev_night', 'productive_min', 'habit_progress', 'expenses', 'tasks_done', ...r.db.select().from(tags).all().map(t => `tag:${t.id}`), ...r.db.select().from(tagCategories).all().map(c => `category:${c.id}`)]);
    if (pairs.some(p => !available.has(p.x) || !available.has(p.y))) throw new DomainError('INVALID_INPUT');
    const stamp = r.now().toISOString(); r.db.insert(settings).values({ key: 'correlation_pairs', value: pairs, createdAt: stamp, updatedAt: stamp }).onConflictDoUpdate({ target: settings.key, set: { value: pairs, updatedAt: stamp } }).run(); return { pairs };
  });
}); }
