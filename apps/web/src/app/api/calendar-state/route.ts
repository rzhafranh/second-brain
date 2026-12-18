import { z } from 'zod';
import { calendarOperations, handle } from '@/lib/api/handlers';
export const runtime = 'nodejs';
export function GET(request: Request) { return handle(() => { const q = z.object({ date: z.iso.date() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); return calendarOperations().state(q.date); }); }
