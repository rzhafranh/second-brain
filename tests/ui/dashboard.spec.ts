import { test, expect } from '@playwright/test';
import path from 'node:path';
for (const width of [1024, 1280]) for (const theme of ['light', 'dark']) test(`Dashboard and streak ${theme} ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 1024 ? 768 : 800 });
  await page.addInitScript(theme => localStorage.setItem('theme', theme), theme);
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/'); await expect(page.getByRole('heading', { name: 'PARA', exact: true })).toBeVisible(); await page.waitForLoadState('networkidle');
  const data = await (await page.request.get('/api/dashboard')).json();
  if (!data.tasks.rows.some((row: { title: string }) => row.title === 'Review harian Dashboard')) await page.request.post('/api/tasks', { data: { task: { title: 'Review harian Dashboard', due_date: data.today } } });
  if (!data.resources.rows.some((row: { name: string }) => row.name === 'Catatan fokus Dashboard')) await page.request.post('/api/resources', { data: { name: 'Catatan fokus Dashboard', status: 'inbox', pinned: true } });
  await page.reload(); await page.waitForLoadState('networkidle');
  async function check() {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('main')).not.toContainText(/NaN|undefined|\d+\.\d+\s*(mnt|min)/);
    const small = await page.locator('button,a,input:not([type=hidden]),select').evaluateAll(nodes => nodes.filter(el => { const r = el.getBoundingClientRect(); return r.width && r.height && (r.width < 31 || r.height < 31); }).map(el => el.outerHTML.slice(0, 140)));
    expect(small).toEqual([]);
    expect(errors).toEqual([]);
  }
  await check(); await page.screenshot({ path: path.resolve(`docs/ui-shots/dashboard-${theme}-${width}.png`), fullPage: true });
  await page.goto('/settings?tab=streak'); await expect(page.getByRole('heading', { name: 'Preset streak' })).toBeVisible(); await page.waitForLoadState('networkidle'); await check();
  await page.screenshot({ path: path.resolve(`docs/ui-shots/streak-settings-${theme}-${width}.png`), fullPage: true });
  await page.getByRole('button', { name: 'Tambah preset' }).click(); await check();
  await page.screenshot({ path: path.resolve(`docs/ui-shots/streak-form-${theme}-${width}.png`) }); await page.keyboard.press('Escape');
  await page.goto('/settings?tab=dashboard'); await expect(page.getByRole('heading', { name: 'Widget Dashboard' })).toBeVisible(); await page.waitForLoadState('networkidle'); await check();
  await page.screenshot({ path: path.resolve(`docs/ui-shots/dashboard-settings-${theme}-${width}.png`), fullPage: true });
});
