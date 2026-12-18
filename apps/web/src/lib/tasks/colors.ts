import { z } from 'zod';
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
export const taskColorsSchema = z.object({ status: z.object({ inbox: color, in_progress: color, hold: color, completed: color, canceled: color }).strict(), priority: z.object({ low: color, medium: color, high: color }).strict() }).strict();
export const defaultTaskColors = { status: { inbox: '#4C8DFF', in_progress: '#8B5CF6', hold: '#E9AB35', completed: '#38A878', canceled: '#868E96' }, priority: { low: '#38A878', medium: '#E9AB35', high: '#E05A67' } };
