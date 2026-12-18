import { z } from 'zod';
export const habitSchema = z.object({ id: z.string(), name: z.string(), type: z.enum(['check', 'number', 'duration']), target_value: z.number().nullable(), unit: z.string().nullable(), schedule_days: z.array(z.number()), area_id: z.string().nullable(), sort_order: z.number(), archived_at: z.string().nullable(), builtin: z.string().nullable(), tag_ids: z.array(z.string()) });
export type Habit = z.infer<typeof habitSchema>;
export const habitRangeSchema = z.object({ habits: z.array(habitSchema), days: z.array(z.object({ date: z.string(), total: z.number(), done: z.number(), percent: z.number(), rows: z.array(z.object({ habit_id: z.string(), applicable: z.boolean(), value: z.number(), completed: z.boolean(), source: z.enum(['manual', 'auto']) })) })) });
