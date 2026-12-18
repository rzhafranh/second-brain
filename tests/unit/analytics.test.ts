import { expect, test, vi } from 'vitest';
import { proxyAnalytics } from '../../apps/web/src/lib/analytics/proxy';
import { liveSummary } from '../../apps/web/src/lib/time/aggregate';
import sample from '../../Inputs/sample-data.json';
import type { Block, Category } from '../../apps/web/src/lib/time/types';
test('analytics proxy fails safely when Python is off and restricts paths', async () => {
  const offline = vi.fn<typeof fetch>().mockRejectedValue(new Error('offline'));
  const result = await proxyAnalytics(new Request('http://localhost/api/analytics/utilization'), ['utilization'], offline);
  expect(result.status).toBe(503); expect(await result.json()).toMatchObject({ error: { code: 'ANALYTICS_UNAVAILABLE' } });
  expect((await proxyAnalytics(new Request('http://localhost/api/analytics/x'), ['..', 'health'], offline)).status).toBe(404);
  expect((await proxyAnalytics(new Request('http://localhost/api/analytics/x?from=bad'), ['utilization'], offline)).status).toBe(400);
});
test('analytics proxy forwards approved queries and custom pair without caching', async () => {
  const send = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ n: 7 }));
  const result = await proxyAnalytics(new Request('http://localhost/api/analytics/correlations/custom?from=2026-11-02&compare=previous', { method: 'POST', body: JSON.stringify({ x: 'mood', y: 'expenses' }) }), ['correlations', 'custom'], send);
  expect(result.status).toBe(200); expect(await result.json()).toEqual({ n: 7 });
  expect(String(send.mock.calls[0][0])).toContain('/analytics/correlations/custom?from=2026-11-02&compare=previous');
  expect(send.mock.calls[0][1]).toMatchObject({ cache: 'no-store', method: 'POST', redirect: 'error' });
});
test('local live Dashboard uses Actual only, clipped at now, without Python', () => {
  const blocks = sample.time_blocks.map(b => ({ ...b, tag_id: b.tag_ids[0] })) as Block[];
  const context = { now: () => new Date(sample.meta.reference_now), timezone: sample.meta.timezone };
  const result = liveSummary(blocks, sample.tags, sample.tag_categories as Category[], sample.settings.sleep_tag_id, context);
  expect(result.tracked_min).toBeGreaterThan(0);
  expect(result.tracked_min + result.untracked_min).toBe(540);
  expect(liveSummary(blocks.filter(b => b.layer === 'actual'), sample.tags, sample.tag_categories as Category[], sample.settings.sleep_tag_id, context)).toEqual(result);
});
