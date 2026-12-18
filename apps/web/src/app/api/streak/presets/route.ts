import { handle } from '../../../../lib/api/handlers';
import { presetsHandler } from '../../../../lib/streak/handlers';
export async function GET(request: Request) { return handle(() => presetsHandler(request)); }
export const POST = GET;
export const PATCH = GET;
