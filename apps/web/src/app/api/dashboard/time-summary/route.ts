import { dashboardTimeSummary, handle } from '../../../../lib/api/handlers';
export const runtime = 'nodejs';
export async function GET() { return handle(dashboardTimeSummary); }
