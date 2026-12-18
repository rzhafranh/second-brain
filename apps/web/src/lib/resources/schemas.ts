import { z } from 'zod';
export const resourceStatus = z.enum(['inbox', 'not_reviewed', 'in_reviewing', 'reviewed']);
export const resourceUrl = z.url().max(4096).refine(v => ['http:', 'https:'].includes(new URL(v).protocol));
const fields = {
  name: z.string().trim().max(500), url: resourceUrl.nullable(), description: z.string().max(10000), type_id: z.ulid().nullable(), status: resourceStatus,
  pinned: z.boolean(), notes_md: z.string().max(200000), added_date: z.iso.date(), project_id: z.ulid().nullable(), area_id: z.ulid().nullable(), archived_at: z.iso.datetime({ offset: true }).nullable(), tags: z.array(z.string().trim().min(1).max(100)).max(100),
};
export const resourceInput = z.object(fields).partial().strict();
export const typeInput = z.object({ name: z.string().trim().min(1).max(100), color: z.string().regex(/^#[0-9a-fA-F]{6}$/) }).strict();
export function normalizeUrl(value: string) { const url = new URL(value); url.hash = ''; return url.href; }
