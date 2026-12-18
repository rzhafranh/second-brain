import { handle } from '@/lib/api/handlers';
import { trashHandler } from '@/lib/tasks/handlers';
export const runtime = 'nodejs';
export function GET(r: Request) { return handle(() => trashHandler(r)); }
export function POST(r: Request) { return handle(() => trashHandler(r)); }
