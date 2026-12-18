import { handle } from '@/lib/api/handlers';
import { paraHandler } from '@/lib/tasks/handlers';
export const runtime = 'nodejs';
export function GET(r: Request) { return handle(() => paraHandler(r, 'projects')); }
export function POST(r: Request) { return handle(() => paraHandler(r, 'projects')); }
export function PATCH(r: Request) { return handle(() => paraHandler(r, 'projects')); }
export function DELETE(r: Request) { return handle(() => paraHandler(r, 'projects')); }
