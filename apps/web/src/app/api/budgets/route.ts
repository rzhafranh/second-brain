import { handle } from '@/lib/api/handlers';
import { budgetHandler } from '@/lib/expenses/handlers';
export const runtime = 'nodejs';
export function GET(r: Request) { return handle(() => budgetHandler(r)); }
export function PATCH(r: Request) { return handle(() => budgetHandler(r)); }
