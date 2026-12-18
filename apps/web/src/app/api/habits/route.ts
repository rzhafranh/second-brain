import { handle } from '@/lib/api/handlers';
import { habitsHandler } from '@/lib/habits/handlers';
export const runtime = 'nodejs';
export function GET(r: Request) { return handle(() => habitsHandler(r)); }
export function POST(r: Request) { return handle(() => habitsHandler(r)); }
export function PATCH(r: Request) { return handle(() => habitsHandler(r)); }
export function DELETE(r: Request) { return handle(() => habitsHandler(r)); }
