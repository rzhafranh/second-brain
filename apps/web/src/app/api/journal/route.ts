import { handle } from '@/lib/api/handlers';
import { journalHandler } from '@/lib/journal/handlers';
export const runtime = 'nodejs';
export function GET(r: Request) { return handle(() => journalHandler(r)); }
export function POST(r: Request) { return handle(() => journalHandler(r)); }
export function PATCH(r: Request) { return handle(() => journalHandler(r)); }
export function DELETE(r: Request) { return handle(() => journalHandler(r)); }
