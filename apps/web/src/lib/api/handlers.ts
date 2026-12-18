import { eq, and } from 'drizzle-orm';
import { tagCatalog } from './tag-catalog';
import { z, ZodError } from 'zod';
import { connectDatabase } from '../../db/connection';
import { databasePath } from '../../db/paths';
import { tags, tagCategories, timeRules, settings, timeBlocks } from '../../db/schema';
import { liveSummary } from '../time/aggregate';
import { DomainError } from '../time/errors';
import { canonical } from '../time/clock';
import { TimeRepository } from './repository';
import { CalendarService, ruleInput } from './calendar-service';
import { assertTagInput, blockInput, blockPatch, blockQuery, categoryInput, deleteQuery, idInput, tagInput } from './schemas';
let repository: TimeRepository | undefined;
function repo() { return repository ??= new TimeRepository(connectDatabase(databasePath).db); }
let calendarService: CalendarService | undefined;
export function setTestRepository(value: TimeRepository | undefined) { repository = value; calendarService = undefined; }
export function calendarOperations() { return calendarService ??= new CalendarService(repo()); }
export async function calendarCommand(request: Request) {
  z.object({}).strict().parse(Object.fromEntries(new URL(request.url).searchParams));
  const session = z.string().uuid().parse(request.headers.get('x-calendar-session'));
  const body: unknown = await request.json();
  if (typeof body === 'object' && body !== null && 'action' in body && body.action === 'timer-start') { assertTagInput(body); if (!('tag_id' in body) || !body.tag_id) throw new DomainError('INVALID_TAG_COUNT'); }
  return calendarOperations().dispatch(session, body);
}
export async function ruleHandler(request: Request) {
  const q = z.object({ id: z.ulid().optional() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams));
  const service = calendarOperations();
  if (request.method === 'GET') return service.repo.db.select().from(timeRules).all();
  if (request.method === 'DELETE') { if (!q.id) throw new DomainError('INVALID_INPUT'); return service.deleteRule(q.id) ?? null; }
  return service.saveRule(ruleInput.parse(await request.json()), q.id) ?? null;
}
export function calendarContext() {
  const r = repo(); const config = Object.fromEntries(r.db.select().from(settings).all().map(s => [s.key, s.value]));
  return { now: r.now().toISOString(), timezone: r.context().timezone,
    week_start: z.number().int().min(0).max(6).catch(0).parse(config.week_start),
    realization_actual_width_pct: z.number().min(50).max(90).catch(75).parse(config.realization_actual_width_pct),
    sleep_tag_id: typeof config.sleep_tag_id === 'string' ? config.sleep_tag_id : '',
    waste_counts_untracked: config.waste_counts_untracked === true };
}
export function dashboardTimeSummary() {
  const r = repo(), config = calendarContext();
  return r.db.transaction(() => liveSummary(r.db.select().from(timeBlocks).all(), r.db.select().from(tags).all(), r.db.select().from(tagCategories).all(), config.sleep_tag_id, r.context(), config.waste_counts_untracked));
}
export function updateCalendarWidth(value: unknown) {
  const input = z.object({ realization_actual_width_pct: z.number().int().min(50).max(90).optional(), sleep_tag_id: z.ulid().optional() }).strict().refine(v => Object.keys(v).length > 0).parse(value);
  const r = repo(); const now = r.now().toISOString();
  if (input.sleep_tag_id) r.assertTag(input.sleep_tag_id);
  r.db.transaction(tx => { for (const [key, value] of Object.entries(input)) if (value !== undefined) tx.insert(settings).values({ key, value, createdAt: now, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } }).run(); });
  return calendarContext();
}
export async function handle(action: () => unknown | Promise<unknown>) {
  try { return Response.json(await action()); }
  catch (error) {
    if (error instanceof DomainError) return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status });
    if (error instanceof ZodError || error instanceof SyntaxError) { const e = new DomainError('INVALID_INPUT'); return Response.json({ error: { code: e.code, message: e.message } }, { status: 400 }); }
    const code = error instanceof Error && /SQLITE_CONSTRAINT|FOREIGN KEY|UNIQUE constraint/.test(error.message) ? 'REFERENCE_IN_USE' : 'INTERNAL_ERROR';
    const e = new DomainError(code); return Response.json({ error: { code: e.code, message: e.message } }, { status: code === 'REFERENCE_IN_USE' ? 409 : 500 });
  }
}
export async function blockCollection(request: Request) {
  if (request.method === 'GET') { const q = blockQuery.parse(Object.fromEntries(new URL(request.url).searchParams)); return repo().list(q.layer, q.from, q.to); }
  const body: unknown = await request.json(); assertTagInput(body);
  if (typeof body === 'object' && body !== null && !('tag_id' in body)) throw new DomainError('INVALID_TAG_COUNT');
  return repo().create(blockInput.parse(body));
}
export async function blockItem(request: Request, id: string) {
  idInput.parse(id);
  if (request.method === 'GET') {
    const query = z.object({ include_group: z.enum(['true', 'false']).optional() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams));
    const found = repo().db.query.timeBlocks.findFirst({ where: (t, { eq }) => eq(t.id, id) }).sync();
    if (!found) throw new DomainError('NOT_FOUND', undefined, 404);
    if (query.include_group === 'true') return found.split_group_id ? repo().db.query.timeBlocks.findMany({ where: (t, { eq }) => eq(t.split_group_id, found.split_group_id!) }).sync() : [found];
    return found;
  }
  if (request.method === 'DELETE') { const q = deleteQuery.parse(Object.fromEntries(new URL(request.url).searchParams)); return repo().remove(id, q.apply_to_group === 'true'); }
  const body: unknown = await request.json(); assertTagInput(body); return repo().update(id, blockPatch.parse(body));
}
export async function catalogCollection(request: Request, kind: 'tags' | 'tag-categories') {
  const r = repo();
  if (request.method === 'GET') { z.object({}).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); return kind === 'tags' ? tagCatalog(r.db) : r.db.select().from(tagCategories).orderBy(tagCategories.sort_order, tagCategories.id).all(); }
  const body: unknown = await request.json(); return kind === 'tags' ? r.createTag(tagInput.parse(body)) : r.createCategory(categoryInput.parse(body));
}
export async function catalogItem(request: Request, id: string, kind: 'tags' | 'tag-categories') {
  idInput.parse(id); z.object({}).strict().parse(Object.fromEntries(new URL(request.url).searchParams));
  const r = repo(); const now = r.now().toISOString();
  if (kind === 'tags') {
    const found = r.db.select().from(tags).where(eq(tags.id, id)).get(); if (!found) throw new DomainError('NOT_FOUND', undefined, 404);
    if (request.method === 'GET') return found;
    if (request.method === 'DELETE') { r.deleteTag(id); return { id }; }
    const input = tagInput.partial().parse(await request.json());
    const category = r.db.select().from(tagCategories).where(eq(tagCategories.id, input.category_id ?? found.category_id)).get(); if (!category) throw new DomainError('NOT_FOUND', undefined, 404);
    return r.db.update(tags).set({ ...input, color: category.color, archived_at: input.archived_at ? canonical(input.archived_at) : input.archived_at, updated_at: now }).where(eq(tags.id, id)).returning().get();
  }
  const found = r.db.select().from(tagCategories).where(eq(tagCategories.id, id)).get(); if (!found) throw new DomainError('NOT_FOUND', undefined, 404);
  if (request.method === 'GET') return found;
  if (request.method === 'DELETE') return r.db.transaction(tx => {
    if (tx.select().from(timeRules).where(and(eq(timeRules.subject_type, 'category'), eq(timeRules.subject_id, id))).get()) throw new DomainError('REFERENCE_IN_USE', undefined, 409);
    tx.delete(tagCategories).where(eq(tagCategories.id, id)).run(); return { id };
  });
  const input = categoryInput.partial().parse(await request.json());
  return r.db.transaction(tx => { const category = tx.update(tagCategories).set({ ...input, updated_at: now }).where(eq(tagCategories.id, id)).returning().get()!; tx.update(tags).set({ color: category.color, updated_at: now }).where(eq(tags.category_id, id)).run(); return category; });
}
