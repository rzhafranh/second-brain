import { z } from 'zod';
export const widgetKeys = ['para', 'habits', 'streak', 'journal', 'expenses', 'tasks', 'time', 'resources'] as const;
export type WidgetKey = typeof widgetKeys[number];
export const layoutSchema = z.array(z.object({ id: z.enum(widgetKeys), width: z.enum(['half', 'full']) }).strict()).length(widgetKeys.length).refine(rows => new Set(rows.map(r => r.id)).size === widgetKeys.length);
export type WidgetLayout = z.infer<typeof layoutSchema>;
export const defaultLayout: WidgetLayout = widgetKeys.map(id => ({ id, width: id === 'para' || id === 'resources' ? 'full' : 'half' }));
