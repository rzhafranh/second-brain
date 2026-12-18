import { and, eq, isNull, lte, sql } from 'drizzle-orm';
import { ulid } from 'ulid';
import { resourceTags, resourceTypes, resources, tagsFree } from '../../db/schema';
import { TaskService } from '../tasks/service';
import { DomainError } from '../time/errors';
import { localDate } from '../time/clock';
import { normalizeUrl, resourceInput, typeInput } from './schemas';
import { fetchMetadata, type Metadata } from './metadata';
import { recordActivity } from '../habits/activity';
type DB = TaskService['db'];
export class ResourceService {
  constructor(public db: DB, public now: () => Date = () => new Date(), public timezone = 'Asia/Jakarta', public metadata: (url: string) => Promise<Metadata> = fetchMetadata) {}
  get(id: string, deleted = false) { const row = this.db.select().from(resources).where(eq(resources.id, id)).get(); if (!row || (!deleted && row.deleted_at)) throw new DomainError('NOT_FOUND', undefined, 404); return row; }
  private tagNames(id: string) { return this.db.select({ name: tagsFree.name }).from(resourceTags).innerJoin(tagsFree, eq(tagsFree.id, resourceTags.tag_id)).where(eq(resourceTags.resource_id, id)).all().map(t => t.name); }
  private index(id: string) {
    this.db.run(sql`DELETE FROM resources_fts WHERE resource_id = ${id}`);
    const row = this.get(id, true); if (!row.deleted_at) this.db.run(sql`INSERT INTO resources_fts(resource_id,name,description,notes_md,tags) VALUES (${id},${row.name},${row.description},${row.notes_md},${this.tagNames(id).join(' ')})`);
  }
  list(search = '') {
    const terms = search.match(/[\p{L}\p{N}_]+/gu)?.slice(0, 30) ?? [];
    const query = terms.map(t => `"${t}"*`).join(' AND ');
    const matches = query ? this.db.all<{ resource_id: string; name_highlight: string; description_highlight: string; notes_highlight: string; tags_highlight: string }>(sql`SELECT resource_id, highlight(resources_fts,1,char(1),char(2)) AS name_highlight, highlight(resources_fts,2,char(1),char(2)) AS description_highlight, snippet(resources_fts,3,char(1),char(2),'…',30) AS notes_highlight, highlight(resources_fts,4,char(1),char(2)) AS tags_highlight FROM resources_fts WHERE resources_fts MATCH ${query} ORDER BY rank`) : null;
    const byId = new Map(matches?.map(row => [row.resource_id, row]));
    return this.db.select().from(resources).where(isNull(resources.deleted_at)).orderBy(resources.added_date).all().filter(row => !matches || byId.has(row.id)).map(row => ({ ...row, tags: this.tagNames(row.id), ...(byId.get(row.id) ?? {}) }));
  }
  async create(raw: unknown) {
    const input = resourceInput.parse(raw); const url = input.url ? normalizeUrl(input.url) : null;
    const metadata = url && (!input.name || !input.description) ? await this.metadata(url).catch(() => ({ title: '', description: '', ok: false })) : null;
    return this.db.transaction(() => {
      const { tags, ...value } = input; const stamp = this.now().toISOString(); new TaskService(this.db, this.now).references(value);
      const row = this.db.insert(resources).values({ ...value, id: ulid(), name: input.name || metadata?.title || url || '', url, domain: url ? new URL(url).hostname : null, description: input.description || metadata?.description || '', added_date: input.added_date ?? localDate(stamp, this.timezone), created_at: stamp, updated_at: stamp }).returning().get();
      if (!row.name) throw new DomainError('INVALID_INPUT');
      this.setTags(row.id, tags ?? []); this.index(row.id);
      recordActivity(this.db, 'resource_change', 'resource', row.id, this.now, this.timezone);
      return { resource: { ...row, tags: this.tagNames(row.id) }, duplicate_url: Boolean(url && this.db.select().from(resources).where(and(eq(resources.url, url), isNull(resources.deleted_at))).all().length > 1), metadata_failed: Boolean(metadata && !metadata.ok) };
    }, { behavior: 'immediate' });
  }
  private setTags(id: string, names: string[]) {
    this.db.delete(resourceTags).where(eq(resourceTags.resource_id, id)).run(); const now = this.now().toISOString();
    for (const name of [...new Set(names)]) {
      this.db.insert(tagsFree).values({ id: ulid(), name, created_at: now, updated_at: now }).onConflictDoNothing().run();
      const tag = this.db.select().from(tagsFree).where(eq(tagsFree.name, name)).get()!;
      this.db.insert(resourceTags).values({ id: ulid(), resource_id: id, tag_id: tag.id, created_at: now, updated_at: now }).run();
    }
  }
  patch(id: string, raw: unknown) {
    const input = resourceInput.parse(raw);
    return this.db.transaction(() => { this.get(id); const { tags, ...value } = input;
      if (value.name !== undefined && !value.name) throw new DomainError('INVALID_INPUT');
      new TaskService(this.db, this.now).references(value);
      const url = value.url ? normalizeUrl(value.url) : value.url;
      const row = this.db.update(resources).set({ ...value, ...(url !== undefined ? { url, domain: url ? new URL(url).hostname : null } : {}), updated_at: this.now().toISOString() }).where(eq(resources.id, id)).returning().get();
      if (tags) this.setTags(id, tags); this.index(id);
      recordActivity(this.db, 'resource_change', 'resource', id, this.now, this.timezone);
      return { resource: { ...row, tags: this.tagNames(id) }, duplicate_url: Boolean(row.url && this.db.select().from(resources).where(and(eq(resources.url, row.url), isNull(resources.deleted_at))).all().length > 1) };
    }, { behavior: 'immediate' });
  }
  remove(id: string) { return this.db.transaction(() => { this.get(id); const stamp = this.now().toISOString(); this.db.update(resources).set({ deleted_at: stamp, updated_at: stamp }).where(eq(resources.id, id)).run(); this.index(id); recordActivity(this.db, 'resource_change', 'resource', id, this.now, this.timezone); return { deleted: true }; }); }
  restore(id: string) { return this.db.transaction(() => { this.get(id, true); this.db.update(resources).set({ deleted_at: null, updated_at: this.now().toISOString() }).where(eq(resources.id, id)).run(); this.index(id); recordActivity(this.db, 'resource_change', 'resource', id, this.now, this.timezone); return { restored: true }; }); }
  purge(id?: string) { return this.db.transaction(() => { const cutoff = new Date(this.now().getTime() - 30 * 86400000).toISOString(); const rows = id ? [this.get(id, true)] : this.db.select().from(resources).where(lte(resources.deleted_at, cutoff)).all(); for (const row of rows) { if (!row.deleted_at) throw new DomainError('INVALID_INPUT'); this.db.run(sql`DELETE FROM resources_fts WHERE resource_id = ${row.id}`); this.db.delete(resources).where(eq(resources.id, row.id)).run(); } return { purged: rows.length }; }); }
  trash() { return this.db.select().from(resources).all().filter(r => r.deleted_at).map(r => ({ id: r.id, title: r.name, kind: 'resource' as const, deleted_at: r.deleted_at!, remaining_days: Math.max(0, 30 - Math.floor((this.now().getTime() - Date.parse(r.deleted_at!)) / 86400000)) })); }
  types(raw?: unknown, id?: string, remove = false) { if (!raw && !remove) return this.db.select().from(resourceTypes).all(); if (id && !this.db.select().from(resourceTypes).where(eq(resourceTypes.id, id)).get()) throw new DomainError('NOT_FOUND', undefined, 404); if (remove && id) return this.db.delete(resourceTypes).where(eq(resourceTypes.id, id)).returning().get(); const input = typeInput.parse(raw), now = this.now().toISOString(); return id ? this.db.update(resourceTypes).set({ ...input, updated_at: now }).where(eq(resourceTypes.id, id)).returning().get() : this.db.insert(resourceTypes).values({ ...input, id: ulid(), created_at: now, updated_at: now }).returning().get(); }
}
