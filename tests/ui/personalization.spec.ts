import { test, expect } from '@playwright/test';
import path from 'node:path';
for (const width of [1024, 1280]) for (const theme of ['light', 'dark']) test(`personalization ${theme} ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 1024 ? 768 : 800 }); await page.addInitScript(theme => localStorage.setItem('theme', theme), theme);
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('/para'); await page.getByRole('button', { name: 'Bantuan', exact: true }).click(); await expect(page.getByText('Atur informasi dengan Projects', { exact: false })).toBeVisible(); await page.screenshot({ path: path.resolve(`docs/ui-shots/help-${theme}-${width}.png`) }); await page.keyboard.press('Escape');
  await page.goto('/settings'); await page.getByRole('tab', { name: 'Jurnal', exact: true }).click(); await page.waitForLoadState('networkidle'); await page.screenshot({ path: path.resolve(`docs/ui-shots/moods-${theme}-${width}.png`), fullPage: true });
  await page.goto('/journal'); await page.getByLabel('Mood', { exact: true }).click(); await page.waitForLoadState('networkidle'); await page.screenshot({ path: path.resolve(`docs/ui-shots/mood-picker-${theme}-${width}.png`) }); await page.keyboard.press('Escape');
  await page.goto('/settings'); await page.getByRole('tab', { name: 'Umum', exact: true }).click(); await page.getByLabel('Bahasa', { exact: true }).selectOption('en'); await page.getByRole('tab', { name: 'General', exact: true }).click(); await page.waitForLoadState('networkidle'); await page.screenshot({ path: path.resolve(`docs/ui-shots/language-${theme}-${width}.png`) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); expect(errors).toEqual([]);
});
