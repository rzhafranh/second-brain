import { z } from 'zod';
import { handle } from '../../../lib/api/handlers';
import { dashboardData, dashboardPreferences } from '../../../lib/dashboard/service';
export async function GET(request: Request) { return handle(() => { z.object({}).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); return dashboardData(); }); }
export async function PATCH(request: Request) { return handle(async () => dashboardPreferences(await request.json())); }
