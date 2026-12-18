import { blockItem, handle } from '@/lib/api/handlers';
export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };
export function GET(request: Request, context: Context) { return handle(async () => blockItem(request, (await context.params).id)); }
export function PATCH(request: Request, context: Context) { return handle(async () => blockItem(request, (await context.params).id)); }
export function DELETE(request: Request, context: Context) { return handle(async () => blockItem(request, (await context.params).id)); }
