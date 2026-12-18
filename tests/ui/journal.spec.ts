import { test, expect } from '@playwright/test';
import path from 'node:path';
for (const width of [1024, 1280]) for (const theme of ['light', 'dark']) test(`journal ${theme} ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 1024 ? 768 : 800 }); await page.addInitScript(theme => localStorage.setItem('theme', theme), theme);
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/journal'); await expect(page.getByLabel('Mood', { exact: true })).toBeVisible(); await expect(page.getByRole('textbox', { name: 'Catatan jurnal' })).toBeVisible();
  await page.screenshot({ path: path.resolve(`docs/ui-shots/journal-editor-${theme}-${width}.png`), fullPage: true });
  for (const [name, file] of [['Mingguan', 'week'], ['Bulanan', 'month'], ['Sampah jurnal', 'trash']]) { await page.getByRole('button', { name, exact: true }).click(); if (file !== 'trash') await expect(page.getByText('Refleksi tersimpan otomatis. Minggu selalu dimulai Senin.')).toBeVisible(); else await expect(page.getByText('Sampah jurnal kosong')).toBeVisible(); await page.screenshot({ path: path.resolve(`docs/ui-shots/journal-${file}-${theme}-${width}.png`), fullPage: true }); }
  await page.goto('/settings'); await page.getByRole('tab', { name: 'Jurnal', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Template jurnal' })).toBeVisible(); await expect(page.getByText('Pencapaian/Wins', { exact: true })).toBeVisible(); await expect(page.getByLabel('Happy', { exact: true })).toBeVisible(); await page.screenshot({ path: path.resolve(`docs/ui-shots/journal-settings-${theme}-${width}.png`), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); expect(errors).toEqual([]);
});
for (const width of [1024, 1280]) test(`journal slow loading keyboard and target sizes ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  await page.route('**/api/journal?*', async route => { await new Promise(resolve => setTimeout(resolve, 700)); await route.continue(); });
  await page.goto('/journal'); await expect(page.locator('.ui-list-skeleton')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Catatan jurnal' })).toBeVisible();
  const toolbar = page.locator('.ui-toolbar'); const before = await toolbar.boundingBox(); await page.waitForTimeout(900); const after = await toolbar.boundingBox(); expect(after?.y).toBe(before?.y);
  const small = await page.locator('button, input:not([type=file]), select, textarea').evaluateAll(elements => elements.filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.width < 32 || r.height < 32); }).map(el => el.outerHTML)); expect(small).toEqual([]);
  await page.getByLabel('Judul', { exact: true }).focus(); await expect(page.getByLabel('Judul', { exact: true })).toBeFocused(); await page.keyboard.press('Tab'); await expect(page.getByLabel('Mood', { exact: true })).toBeFocused();
  expect(await page.locator('main').innerText()).not.toMatch(/NaN|undefined/);
});
