import { handle } from '@/lib/api/handlers';
import { transactionHandler } from '@/lib/expenses/handlers';
export const runtime = 'nodejs';
export function GET(r: Request) { return handle(() => transactionHandler(r)); }
export function POST(r: Request) { return handle(() => transactionHandler(r)); }
export function PATCH(r: Request) { return handle(() => transactionHandler(r)); }
export function DELETE(r: Request) { return handle(() => transactionHandler(r)); }
