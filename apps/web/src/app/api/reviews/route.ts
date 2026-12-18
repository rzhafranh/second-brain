import { handle } from '@/lib/api/handlers';
import { reviewHandler } from '@/lib/journal/handlers';
export const runtime = 'nodejs';
export function GET(r: Request) { return handle(() => reviewHandler(r)); }
export function PATCH(r: Request) { return handle(() => reviewHandler(r)); }
