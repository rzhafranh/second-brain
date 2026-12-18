import { z } from 'zod';
const endpoints = new Set(['time-distribution', 'daily-breakdown', 'utilization', 'heatmap', 'time-rules', 'correlations', 'correlations/custom', 'insights', 'plan-vs-actual', 'expenses']);
const query = z.object({ from: z.iso.date().optional(), to: z.iso.date().optional(), tz: z.string().max(100).optional(), compare: z.literal('previous').optional(), group_by: z.enum(['tag', 'category']).optional() }).strict();
export async function proxyAnalytics(request: Request, segments: string[], send: typeof fetch = fetch) {
  const endpoint = segments.join('/');
  if (!endpoints.has(endpoint)) return Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 });
  if (request.method !== (endpoint === 'correlations/custom' ? 'POST' : 'GET')) return Response.json({ error: { code: 'METHOD_NOT_ALLOWED' } }, { status: 405 });
  const parsed = query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return Response.json({ error: { code: 'INVALID_INPUT' } }, { status: 400 });
  let body: string | undefined;
  if (request.method === 'POST') {
    try { body = JSON.stringify(z.object({ x: z.string().max(100), y: z.string().max(100) }).strict().parse(await request.json())); }
    catch { return Response.json({ error: { code: 'INVALID_INPUT' } }, { status: 400 }); }
  }
  const port = z.coerce.number().int().min(1).max(65535).catch(8001).parse(process.env.ANALYTICS_PORT ?? 8001);
  const url = new URL(`http://127.0.0.1:${port}/analytics/${endpoint}`);
  for (const [key, value] of Object.entries(parsed.data)) if (value !== undefined) url.searchParams.set(key, value);
  try {
    const result = await send(url, { method: request.method, body, headers: body ? { 'Content-Type': 'application/json' } : undefined, signal: AbortSignal.timeout(10000), cache: 'no-store', redirect: 'error' });
    return Response.json(await result.json(), { status: result.status, headers: { 'Cache-Control': 'no-store' } });
  } catch { return Response.json({ error: { code: 'ANALYTICS_UNAVAILABLE', message: 'Layanan analytics tidak tersedia; ringkasan lokal tetap berfungsi.' } }, { status: 503 }); }
}
