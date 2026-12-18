import { test, expect } from '@playwright/test';
import path from 'node:path';
import { mockAnalytics } from './insights-fixture';
for (const width of [1024, 1280]) for (const theme of ['light', 'dark']) test(`Insights ${theme} ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 1024 ? 768 : 800 }); await page.addInitScript(theme => localStorage.setItem('theme', theme), theme);
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await mockAnalytics(page); await page.goto('/insights'); await page.waitForLoadState('networkidle');
  await expect(page.getByRole('heading', { name: 'Pemanfaatan waktu' })).toBeVisible(); await expect(page.getByText('Scroll/Terbuang naik 35%', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); expect(errors).toEqual([]);
  await expect(page.locator('main')).not.toContainText(/NaN|undefined/);
  await page.screenshot({ path: path.resolve(`docs/ui-shots/insights-${theme}-${width}.png`), fullPage: true });
  await page.getByRole('button', { name: 'Tambah pasangan', exact: true }).click(); await page.waitForLoadState('networkidle');
  await page.screenshot({ path: path.resolve(`docs/ui-shots/insights-pair-${theme}-${width}.png`) });
  await page.keyboard.press('Escape'); await page.goto('/settings?tab=correlations'); await page.waitForLoadState('networkidle');
  await page.screenshot({ path: path.resolve(`docs/ui-shots/correlations-settings-${theme}-${width}.png`), fullPage: true });
});
for (const width of [1024, 1280]) test(`Insights slow network ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  page.on('console', m => { if (m.text().startsWith('shift:')) console.log(m.text()); });
  await page.addInitScript(() => { const values: number[] = []; Object.assign(window, { insightShifts: values }); new PerformanceObserver(list => { for (const entry of list.getEntries()) { const e = entry as PerformanceEntry & { hadRecentInput: boolean; value: number; sources: { node: Element; previousRect: DOMRect; currentRect: DOMRect }[] }; if (!e.hadRecentInput) { values.push(e.value); console.log('shift:', JSON.stringify(e.sources.map(s => ({ node: s.node?.outerHTML.slice(0, 140), before: s.previousRect, after: s.currentRect })))); } } }).observe({ type: 'layout-shift', buffered: true }); });
  await mockAnalytics(page);
  await page.route('**/api/analytics/**', async route => { await new Promise(resolve => setTimeout(resolve, 600)); await route.fallback(); });
  await page.goto('/insights'); await page.waitForLoadState('networkidle');
  const shifts = await page.evaluate(() => (window as unknown as { insightShifts: number[] }).insightShifts);
  expect(shifts.reduce((sum, n) => sum + n, 0)).toBe(0);
});
