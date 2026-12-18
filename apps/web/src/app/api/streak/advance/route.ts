import { handle } from '../../../../lib/api/handlers';
import { streakHandler } from '../../../../lib/streak/handlers';
export async function POST(request: Request) { return handle(() => streakHandler(request)); }
