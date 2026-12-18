import { handle } from '../../../lib/api/handlers';
import { streakHandler } from '../../../lib/streak/handlers';
export async function GET(request: Request) { return handle(() => streakHandler(request)); }
export const PATCH = GET;
