import { handle } from '@/lib/api/handlers';
import { moodHandler } from '@/lib/journal/handlers';
export const runtime = 'nodejs';
export function PATCH(r: Request) { return handle(() => moodHandler(r)); }
