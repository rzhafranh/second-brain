import { z } from 'zod';
import { calendarOperations } from '../api/handlers';
import { DomainError } from '../time/errors';
import { ResourceService } from './service';
import { fetchMetadata } from './metadata';
import { resourceUrl } from './schemas';
export function resourceService() { const r = calendarOperations().repo; return new ResourceService(r.db, r.now, r.context().timezone); }
export async function resourceHandler(request: Request) {
  const query = z.object({ id: z.ulid().optional(), q: z.string().max(500).optional() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); const service = resourceService();
  service.purge();
  if (request.method === 'GET') return query.id ? { ...service.get(query.id), tags: service.list().find(r => r.id === query.id)?.tags ?? [] } : service.list(query.q);
  if (request.method === 'POST') return service.create(await request.json());
  if (!query.id) throw new DomainError('INVALID_INPUT');
  return request.method === 'DELETE' ? service.remove(query.id) : service.patch(query.id, await request.json());
}
export async function typeHandler(request: Request) { const query = z.object({ id: z.ulid().optional() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); if (['PATCH', 'DELETE'].includes(request.method) && !query.id) throw new DomainError('INVALID_INPUT'); return resourceService().types(['GET', 'DELETE'].includes(request.method) ? undefined : await request.json(), query.id, request.method === 'DELETE'); }
export async function metadataHandler(request: Request) { z.object({}).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); const input = z.object({ url: resourceUrl }).strict().parse(await request.json()); return fetchMetadata(input.url); }
