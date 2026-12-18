import { handle } from '@/lib/api/handlers';
import { templateHandler } from '@/lib/journal/handlers';
export const runtime = 'nodejs';
export function GET(r: Request) { return handle(() => templateHandler(r)); }
export function PATCH(r: Request) { return handle(() => templateHandler(r)); }
