import { handle, ruleHandler } from '@/lib/api/handlers';
export const runtime = 'nodejs';
export function GET(request: Request) { return handle(() => ruleHandler(request)); }
export function POST(request: Request) { return handle(() => ruleHandler(request)); }
export function PATCH(request: Request) { return handle(() => ruleHandler(request)); }
export function DELETE(request: Request) { return handle(() => ruleHandler(request)); }
