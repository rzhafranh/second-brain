import { expect, test } from '@playwright/test';
test('local Dashboard summary remains available without Python; proxy fails safely', async ({ request }) => {
  const local = await request.get('/api/dashboard/time-summary');
  expect(local.status()).toBe(200);
  expect(await local.json()).toMatchObject({ tracked_min: expect.any(Number), tag_min: expect.any(Object) });
  const remote = await request.get('/api/analytics/utilization');
  expect(remote.status()).toBe(503);
  expect(await remote.json()).toMatchObject({ error: { code: 'ANALYTICS_UNAVAILABLE' } });
  expect((await request.get('/api/analytics/unknown')).status()).toBe(404);
});
