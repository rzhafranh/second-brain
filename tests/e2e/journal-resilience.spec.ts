import { test, expect } from '@playwright/test';
test('Journal create retry after committed response loss is idempotent', async ({ page }) => {
  await page.goto('/journal'); await page.getByLabel('Tanggal jurnal', { exact: true }).click(); await page.getByLabel('Tanggal jurnal ISO', { exact: true }).fill('2026-11-19'); await page.keyboard.press('Escape'); await expect(page.getByLabel('Mood', { exact: true })).toBeVisible();
  let dropped = false;
  await page.route('**/api/journal?id=*', async route => { if (route.request().method() === 'POST' && !dropped) { dropped = true; await route.fetch(); await route.abort(); } else await route.continue(); });
  await page.getByLabel('Mood', { exact: true }).click(); await page.getByRole('button', { name: 'Happy 5', exact: true }).click(); await expect(page.getByRole('alert').filter({ hasText: 'Jurnal belum tersimpan' })).toBeVisible(); await page.getByRole('button', { name: 'Coba lagi', exact: true }).click(); await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
  const result = await (await page.request.get('/api/journal')).json(); expect(result.entries.filter((e: { date: string }) => e.date === '2026-11-19')).toHaveLength(1);
});
test('Journal failed autosave keeps local draft, blocks navigation and retries newest revision', async ({ page }) => {
  await page.goto('/journal'); await page.getByLabel('Mood', { exact: true }).click(); await page.getByRole('button', { name: 'Happy 5', exact: true }).click(); await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
  let fail = true;
  await page.route('**/api/journal?id=*', async route => { if (route.request().method() === 'PATCH' && fail) await route.abort(); else await route.continue(); });
  await page.getByLabel('Judul', { exact: true }).fill('Draft bertahan saat gagal'); await expect(page.getByRole('alert').filter({ hasText: 'Jurnal belum tersimpan' })).toBeVisible();
  await page.getByRole('link', { name: 'Expenses', exact: true }).click(); await expect(page).toHaveURL(/journal/);
  expect(await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('journal-draft:')))).toBe(true);
  page.once('dialog', dialog => void dialog.accept()); await page.reload(); await expect(page.getByLabel('Judul', { exact: true })).toHaveValue('Draft bertahan saat gagal'); await expect(page.getByRole('alert').filter({ hasText: 'Jurnal belum tersimpan' })).toBeVisible();
  fail = false; await page.getByRole('button', { name: 'Coba lagi', exact: true }).click(); await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
  await page.reload(); await expect(page.getByLabel('Judul', { exact: true })).toHaveValue('Draft bertahan saat gagal');
});
test('Review failure blocks period and command-palette navigation, then retries', async ({ page }) => {
  await page.goto('/journal'); await page.getByRole('button', { name: 'Mingguan', exact: true }).click(); let fail = true;
  await page.route('**/api/reviews?*', async route => { if (fail && route.request().method() === 'PATCH') await route.abort(); else await route.continue(); });
  await page.getByRole('textbox', { name: 'Catatan jurnal' }).fill('Refleksi draft gagal'); await expect(page.getByRole('status').filter({ hasText: 'Jurnal belum tersimpan' })).toBeVisible();
  await page.getByRole('button', { name: 'Bulanan', exact: true }).click(); await expect(page.getByRole('button', { name: 'Mingguan', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Control+k'); await page.getByRole('option', { name: 'Expenses', exact: true }).click(); await expect(page).toHaveURL(/journal/);
  fail = false; await page.getByRole('button', { name: 'Coba lagi', exact: true }).click(); await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
});
test('Journal slow saves serialize edits and weekly reflection retries without overwriting newer text', async ({ page }) => {
  await page.goto('/journal'); await page.getByLabel('Mood', { exact: true }).click(); await page.getByRole('button', { name: 'Calm 4', exact: true }).click(); await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
  let active = 0, maximum = 0;
  await page.route('**/api/journal?id=*', async route => { if (route.request().method() !== 'PATCH') return route.continue(); active++; maximum = Math.max(maximum, active); await new Promise(resolve => setTimeout(resolve, 900)); await route.continue(); active--; });
  await page.getByLabel('Judul', { exact: true }).fill('Versi pertama'); await page.waitForTimeout(700); await page.getByLabel('Judul', { exact: true }).fill('Versi terakhir'); await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible(); expect(maximum).toBe(1); await page.reload(); await expect(page.getByLabel('Judul', { exact: true })).toHaveValue('Versi terakhir');
  await page.getByRole('button', { name: 'Mingguan', exact: true }).click(); const editor = page.getByRole('textbox', { name: 'Catatan jurnal' }); await editor.fill('Refleksi pertama'); await editor.fill('Refleksi terbaru'); await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible(); await page.reload(); await page.getByRole('button', { name: 'Mingguan', exact: true }).click(); await expect(editor).toContainText('Refleksi terbaru');
});
