import { proxyAnalytics } from '../../../../lib/analytics/proxy';
export const runtime = 'nodejs';
export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return proxyAnalytics(request, (await context.params).path);
}
export const POST = GET;
