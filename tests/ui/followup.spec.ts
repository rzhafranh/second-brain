import { test, expect } from '@playwright/test';
import path from 'node:path';
for (const width of [1024, 1280]) for (const theme of ['light', 'dark']) test(`Updated layouts ${theme} ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 1024 ? 768 : 800 });
  await page.addInitScript(theme => localStorage.setItem('theme', theme), theme);
  await page.request.post('/api/tasks', { data: { task: { title: `Layout review ${theme} ${width}` } } });
  for (const route of ['tasks', 'journal', 'insights']) {
    await page.goto(`/${route}`); await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('.customize-header a')).toBeVisible();
    await page.screenshot({ path: path.resolve(`docs/ui-shots/followup-${route}-${theme}-${width}.png`), fullPage: true });
    if (route === 'tasks') {
      await page.getByRole('button', { name: 'Grid', exact: true }).click();
      await expect(page.locator('.task-cards-grid')).toBeVisible();
      await page.screenshot({ path: path.resolve(`docs/ui-shots/followup-task-cards-${theme}-${width}.png`), fullPage: true });
      await page.locator('.ui-toolbar').getByRole('button', { name: 'Tambah', exact: true }).click();
      await page.screenshot({ path: path.resolve(`docs/ui-shots/followup-task-form-${theme}-${width}.png`) });
      await page.keyboard.press('Escape');
    }
  }
});
