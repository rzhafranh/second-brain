import { calendarCommand, handle } from '@/lib/api/handlers';
export const runtime = 'nodejs';
export function POST(request: Request) { return handle(() => calendarCommand(request)); }
