import { handle } from '@/lib/api/handlers';
import { metadataHandler } from '@/lib/resources/handlers';
export const runtime = 'nodejs';
export function POST(r: Request) { return handle(() => metadataHandler(r)); }
