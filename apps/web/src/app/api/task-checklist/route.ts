import { handle } from '@/lib/api/handlers';
import { checklistHandler } from '@/lib/tasks/handlers';
export const runtime = 'nodejs';
export function POST(r: Request) { return handle(() => checklistHandler(r)); }
