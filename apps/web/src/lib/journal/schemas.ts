import { z } from 'zod';
import { habitDate } from '../habits/schemas';
import { moodName } from './moods';
export const sectionSchema = z.object({ id: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/), label: z.string().trim().min(1).max(100), type: z.enum(['text', 'list', 'checklist']), position: z.number().int().min(0), builtin: z.boolean() }).strict();
export const templateInput = z.object({ sections: z.array(sectionSchema).max(50).refine(rows => new Set(rows.map(r => r.id)).size === rows.length) }).strict();
export const sectionValue = z.union([z.string().max(100000), z.array(z.string().max(10000)).max(1000), z.array(z.object({ text: z.string().max(10000), done: z.boolean() }).strict()).max(1000)]);
export const entryInput = z.object({ date: habitDate, title: z.string().trim().max(300).default(''), mood: moodName, sections: z.record(z.string().max(64), sectionValue).default({}), body_md: z.string().max(1000000).default(''), project_id: z.ulid().nullable().default(null), area_id: z.ulid().nullable().default(null) }).strict();
