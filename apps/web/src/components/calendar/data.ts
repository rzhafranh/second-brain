import { z } from 'zod';
import { blockInput, categoryInput, tagInput } from '@/lib/api/schemas';
export const blockSchema = blockInput.extend({ id: z.string(), split_group_id: z.string().nullable(), source: z.enum(['manual', 'timer', 'template', 'copy']), created_at: z.string(), updated_at: z.string() });
export const tagSchema = tagInput.extend({ id: z.string(), created_at: z.string(), updated_at: z.string() });
export const categorySchema = categoryInput.extend({ id: z.string(), created_at: z.string(), updated_at: z.string() });
export const contextSchema = z.object({ now: z.string(), timezone: z.string(), week_start: z.number(), realization_actual_width_pct: z.number(), sleep_tag_id: z.string(), waste_counts_untracked: z.boolean() });
export type CalendarContext = z.infer<typeof contextSchema>;
export type CalendarTag = z.infer<typeof tagSchema>;
export type CalendarCategory = z.infer<typeof categorySchema>;
export async function api<T>(url: string, schema: z.ZodType<T>, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  const data: unknown = await response.json();
  if (!response.ok) {
    const parsed = z.object({ error: z.object({ message: z.string() }) }).safeParse(data);
    throw new Error(parsed.success ? parsed.data.error.message : '');
  }
  return schema.parse(data);
}
