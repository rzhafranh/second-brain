import { z } from 'zod';
import { handle, calendarContext, updateCalendarWidth } from '@/lib/api/handlers';
export const runtime = 'nodejs';
export function GET(request: Request) {
  return handle(() => { z.object({}).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); return calendarContext(); });
}
export function PATCH(request: Request) { return handle(async () => { z.object({}).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); return updateCalendarWidth(await request.json()); }); }
