import { handle } from '@/lib/api/handlers';
import { appOpenHandler } from '@/lib/habits/handlers';
export const runtime = 'nodejs';
export function POST(r: Request) { return handle(() => appOpenHandler(r)); }
