import { blockCollection, handle } from '@/lib/api/handlers';
export const runtime = 'nodejs';
export function GET(request: Request) { return handle(() => blockCollection(request)); }
export function POST(request: Request) { return handle(() => blockCollection(request)); }
