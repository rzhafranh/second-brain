import { test, expect } from '@playwright/test';
test('Dashboard SQL widgets, persisted visibility and streak preset editor', async ({ page }) => {
  await page.goto('/'); await expect(page.getByRole('heading', { name: 'PARA', exact: true })).toBeVisible(); await expect(page.getByText('Rekor terbaik:', { exact: false })).toBeVisible();
  await page.getByRole('link', { name: 'Customize' }).click(); await expect(page.getByRole('heading', { name: 'Widget Dashboard' })).toBeVisible();
  await page.getByRole('button', { name: 'Atur Time map hari ini', exact: true }).click(); await page.getByRole('switch', { name: 'Time map hari ini', exact: true }).click(); await expect(page.getByRole('status')).toContainText('Saved');
  await page.goto('/'); await expect(page.getByRole('heading', { name: 'Time map hari ini' })).toHaveCount(0);
  await page.goto('/settings?tab=dashboard'); await page.getByRole('button', { name: 'Atur Time map hari ini', exact: true }).click(); await page.getByRole('switch', { name: 'Time map hari ini' }).click(); await expect(page.getByRole('status')).toContainText('Saved'); await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: 'Streak', exact: true }).click(); await page.getByRole('button', { name: 'Tambah preset' }).click();
  await page.getByRole('textbox', { name: 'Nama preset' }).fill('Review harian'); await page.getByRole('button', { name: 'Simpan', exact: true }).click(); await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Aksi Review harian' }).click(); await page.getByRole('button', { name: 'Aktifkan', exact: true }).click();
  await expect(page.getByRole('article').filter({ hasText: 'Review harian' })).toContainText('Aktif');
  await page.getByRole('button', { name: 'Gunakan default' }).click();
});
