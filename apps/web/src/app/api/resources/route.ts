import { handle } from '@/lib/api/handlers';
import { resourceHandler } from '@/lib/resources/handlers';
export const runtime = 'nodejs';
export function GET(r: Request) { return handle(() => resourceHandler(r)); }
export function POST(r: Request) { return handle(() => resourceHandler(r)); }
export function PATCH(r: Request) { return handle(() => resourceHandler(r)); }
export function DELETE(r: Request) { return handle(() => resourceHandler(r)); }
