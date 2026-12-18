import { z } from 'zod';
import { handle } from '@/lib/api/handlers';
import { journalService } from '@/lib/journal/handlers';
export async function GET(request: Request) { return handle(() => { z.object({}).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); return journalService().moodConfig(); }); }
export async function PATCH(request: Request) { return handle(async () => { z.object({}).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); return journalService().configureMoods(await request.json()); }); }
