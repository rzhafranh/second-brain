import { catalogCollection, handle } from '@/lib/api/handlers';
export const runtime = 'nodejs';
export function GET(request: Request) { return handle(() => catalogCollection(request, 'tag-categories')); }
export function POST(request: Request) { return handle(() => catalogCollection(request, 'tag-categories')); }
