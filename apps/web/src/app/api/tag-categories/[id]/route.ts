import { catalogItem, handle } from '@/lib/api/handlers';
export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };
export function GET(request: Request, context: Context) { return handle(async () => catalogItem(request, (await context.params).id, 'tag-categories')); }
export function PATCH(request: Request, context: Context) { return handle(async () => catalogItem(request, (await context.params).id, 'tag-categories')); }
export function DELETE(request: Request, context: Context) { return handle(async () => catalogItem(request, (await context.params).id, 'tag-categories')); }
