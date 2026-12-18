import { handle } from '@/lib/api/handlers';
import { habitLogsHandler } from '@/lib/habits/handlers';
export const runtime = 'nodejs';
export function POST(r: Request) { return handle(() => habitLogsHandler(r)); }
export function DELETE(r: Request) { return handle(() => habitLogsHandler(r)); }
