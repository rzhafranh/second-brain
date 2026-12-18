import { test, expect } from '@playwright/test';
import { mockAnalytics } from '../ui/insights-fixture';
test('Insights filter compare PVA neutral custom pairs and CSV PNG exports', async ({ page }) => {
  await mockAnalytics(page); await page.goto('/insights'); await expect(page.getByRole('heading', { name: 'Pemanfaatan waktu' })).toBeVisible();
  await page.getByLabel('Rentang', { exact: true }).selectOption('30');
  await page.getByRole('button', { name: 'Opsi Insights' }).click(); await page.getByRole('switch').click(); await expect(page.getByText('Dibandingkan dengan periode sebelumnya', { exact: false })).toBeVisible();
  const csv = page.waitForEvent('download'); await page.getByRole('button', { name: 'Ekspor CSV' }).click(); expect((await csv).suggestedFilename()).toBe('insights.csv');
  const png = page.waitForEvent('download'); await page.getByRole('button', { name: 'Ekspor PNG' }).click(); expect((await png).suggestedFilename()).toBe('insights.png'); await page.keyboard.press('Escape');
  await page.locator('details').filter({ hasText: '02 Nov 2026 · Skor kepatuhan' }).locator('summary').click(); await expect(page.getByText('Netral', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Tambah pasangan', exact: true }).click(); await page.getByLabel('Metrik X').selectOption('mood'); await page.getByLabel('Metrik Y').selectOption('tasks_done'); await page.getByRole('button', { name: 'Simpan', exact: true }).click(); await expect(page.getByRole('dialog')).toHaveCount(0);
  const pairs = await (await page.request.get('/api/correlation-pairs')).json(); expect(pairs.pairs).toContainEqual({ x: 'mood', y: 'tasks_done' });
  await page.goto('/settings'); await page.getByRole('tab', { name: 'Korelasi', exact: true }).click(); await expect(page.getByText('Mood × Task selesai', { exact: true })).toBeVisible();
});
test('Insights Python offline offers retry then recovers', async ({ page }) => {
  await page.route('**/api/analytics/**', route => route.fulfill({ status: 503, json: { error: { code: 'ANALYTICS_UNAVAILABLE', message: 'Layanan analitik tidak aktif' } } })); await page.goto('/insights'); await expect(page.getByRole('button', { name: 'Coba lagi' })).toBeVisible(); await page.unroute('**/api/analytics/**'); await mockAnalytics(page); await page.getByRole('button', { name: 'Coba lagi' }).click(); await expect(page.getByRole('heading', { name: 'Distribusi waktu' })).toBeVisible();
});
