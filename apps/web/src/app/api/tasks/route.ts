import { handle } from '@/lib/api/handlers';
import { taskHandler } from '@/lib/tasks/handlers';
export const runtime = 'nodejs';
export function GET(r: Request) { return handle(() => taskHandler(r)); }
export function POST(r: Request) { return handle(() => taskHandler(r)); }
export function PATCH(r: Request) { return handle(() => taskHandler(r)); }
export function DELETE(r: Request) { return handle(() => taskHandler(r)); }
