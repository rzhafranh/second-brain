import { eq } from 'drizzle-orm';
import { handle } from '@/lib/api/handlers';
import { connectDatabase } from '@/db/connection';
import { databasePath } from '@/db/paths';
import { settings } from '@/db/schema';
import { defaultTaskColors, taskColorsSchema } from '@/lib/tasks/colors';
export async function GET() { return handle(() => { const db = connectDatabase(databasePath).db; const row = db.select().from(settings).where(eq(settings.key, 'task_colors')).get(); return taskColorsSchema.catch(defaultTaskColors).parse(row?.value); }); }
export async function PUT(request: Request) { return handle(async () => { const value = taskColorsSchema.parse(await request.json()); const db = connectDatabase(databasePath).db; const now = new Date().toISOString(); db.insert(settings).values({ key: 'task_colors', value, createdAt: now, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } }).run(); return value; }); }
