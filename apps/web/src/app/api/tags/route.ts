import { catalogCollection, handle } from '@/lib/api/handlers';
export const runtime = 'nodejs';
export function GET(request: Request) { return handle(() => catalogCollection(request, 'tags')); }
export function POST(request: Request) { return handle(() => catalogCollection(request, 'tags')); }
