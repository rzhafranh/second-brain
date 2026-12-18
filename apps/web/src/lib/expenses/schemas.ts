import { z } from 'zod';
import { habitDate } from '../habits/schemas';
export const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
export const money = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
export const transactionInput = z.object({ name: z.string().trim().min(1).max(300), date: habitDate, flow: z.enum(['income', 'outcome', 'reserved']), amount_idr: money.positive(), description: z.string().max(100000).default(''), project_id: z.ulid().nullable().default(null), area_id: z.ulid().nullable().default(null), time_block_id: z.ulid().nullable().default(null), category_ids: z.array(z.ulid()).min(1).max(100).refine(ids => new Set(ids).size === ids.length), primary_category_id: z.ulid() }).strict().refine(v => v.category_ids.includes(v.primary_category_id), { path: ['primary_category_id'] });
export const budgetInput = z.object({ category_id: z.ulid(), year_month: yearMonth.nullable(), amount_idr: money }).strict();
