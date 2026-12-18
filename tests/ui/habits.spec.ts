import { test, expect } from '@playwright/test';
import path from 'node:path';
for (const width of [1024, 1280]) for (const theme of ['light', 'dark']) test(`habits views ${theme} ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 1024 ? 768 : 800 }); await page.addInitScript(theme => localStorage.setItem('theme', theme), theme);
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/habits'); await page.waitForLoadState('networkidle');
  const fixture = await (await page.request.get('/api/habits')).json();
  const fixtureDate: string = fixture.days[0].date;
  const fixtureHabits: { id: string; type: string; target_value: number | null }[] = fixture.habits.slice(3, 8);
  for (const h of fixtureHabits) await page.request.post('/api/habit-logs', { data: { habit_id: h.id, date: fixtureDate, ...(h.type === 'check' ? { completed: true } : { value: h.target_value }) } });
  await page.reload(); await expect(page.getByText('5 dari 10 habit selesai')).toBeVisible();
  for (const [name, file] of [['Hari ini', 'habits-today'], ['Mingguan', 'habits-week'], ['Heatmap', 'habits-heatmap']]) {
    await page.getByRole('button', { name, exact: true }).click(); await page.waitForLoadState('networkidle');
    if (file === 'habits-heatmap') await expect(page.locator('.ui-heatmap-cell')).toHaveCount(28);
    if (file === 'habits-week') await expect(page.getByRole('table')).toBeVisible();
    if (file === 'habits-today') { await expect(page.locator('.ui-habit-card')).toHaveCount(10); await expect(page.locator('.ui-habit-card[data-completed=true] .ui-habit-action').first()).toBeDisabled(); expect(await page.locator('.ui-habit-grid').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(3); }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('main')).not.toContainText(/NaN|undefined/);
    await page.screenshot({ path: path.resolve(`docs/ui-shots/${file}-${theme}-${width}.png`), fullPage: true });
  }
  await page.getByRole('button', { name: 'Tambah habit', exact: true }).click(); await page.screenshot({ path: path.resolve(`docs/ui-shots/habits-form-${theme}-${width}.png`) }); await page.keyboard.press('Escape');
  for (const h of fixtureHabits) await page.request.delete(`/api/habit-logs?habit_id=${h.id}&date=${fixtureDate}`);
  await page.goto('/settings'); await page.getByRole('tab', { name: 'Habit', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Kelola habit' })).toBeVisible();
  await page.screenshot({ path: path.resolve(`docs/ui-shots/habits-settings-${theme}-${width}.png`), fullPage: true });
  await page.route('**/api/habits?*', route => route.fulfill({ json: { habits: [], days: [] } })); await page.goto('/habits'); await expect(page.getByText('Belum ada habit aktif')).toBeVisible();
  await page.screenshot({ path: path.resolve(`docs/ui-shots/habits-empty-${theme}-${width}.png`) });
  await page.getByRole('button', { name: 'Tambah habit', exact: true }).first().click(); await page.getByRole('dialog').getByRole('button', { name: 'Simpan', exact: true }).click(); await expect(page.getByText('Isi nama habit.')).toBeVisible(); await page.keyboard.press('Escape');
  await page.route('**/api/habits?*', route => route.fulfill({ status: 400, json: { error: { code: 'INVALID_INPUT', message: 'Habit tidak dapat diproses.' } } }));
  await page.goto('/habits'); await expect(page.getByRole('button', { name: 'Coba lagi', exact: true })).toBeVisible({ timeout: 15000 });
  await page.screenshot({ path: path.resolve(`docs/ui-shots/habits-error-${theme}-${width}.png`) });
  // The deliberately failed request emits a browser network error, not an application exception.
  errors.splice(0, errors.length, ...errors.filter(e => !e.includes('400 (Bad Request)')));
  expect(errors).toEqual([]);
});
