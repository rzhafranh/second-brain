import { z } from 'zod';
import { DomainError } from '../time/errors';
const id = z.ulid();
const nullableId = id.nullable().optional();
const timestamp = z.iso.datetime({ offset: true });
export const blockInput = z.object({
  layer: z.enum(['plan', 'actual']), tag_id: id,
  start_at: timestamp, end_at: timestamp,
  title: z.string().max(500).nullable().optional(), note: z.string().max(10000).nullable().optional(),
  task_id: nullableId, project_id: nullableId, area_id: nullableId,
}).strict();
export const blockPatch = blockInput.partial().extend({ apply_to_group: z.boolean().default(true) }).strict();
export const blockQuery = z.object({ layer: z.enum(['plan', 'actual']).optional(), from: timestamp, to: timestamp }).strict().refine(v => Date.parse(v.to) > Date.parse(v.from));
export const idInput = id;
export const deleteQuery = z.object({ apply_to_group: z.enum(['true', 'false']).default('true') }).strict();
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const categoryInput = z.object({ name: z.string().trim().min(1).max(100), kind: z.enum(['productive', 'maintenance', 'rest', 'wasted', 'neutral']), color, sort_order: z.number().int().min(0).default(0) }).strict();
export const tagInput = z.object({ name: z.string().trim().min(1).max(100), category_id: id, color: color.optional(), icon: z.string().max(50).nullable().optional(), description: z.string().max(5000).nullable().optional(), activities: z.array(z.string().max(500)).max(100).default([]), default_duration_min: z.number().int().positive().multipleOf(10).nullable().optional(), archived_at: timestamp.nullable().optional() }).strict();
export function assertTagInput(value: unknown) {
  if (typeof value !== 'object' || value === null) return;
  const record = value as Record<string, unknown>;
  if ('tag_ids' in record || ('tag_id' in record && (typeof record.tag_id !== 'string' || !record.tag_id))) throw new DomainError('INVALID_TAG_COUNT');
}
