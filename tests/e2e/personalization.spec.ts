import { test, expect } from '@playwright/test';
test('context help is hidden initially and follows current page; language persists', async ({ page }) => {
  await page.goto('/para'); await expect(page.getByText('Atur informasi dengan Projects', { exact: false })).toHaveCount(0);
  await page.getByRole('button', { name: 'Bantuan', exact: true }).click(); await expect(page.getByText('Atur informasi dengan Projects', { exact: false })).toBeVisible(); await page.keyboard.press('Escape');
  await page.goto('/settings'); await page.getByRole('tab', { name: 'Umum', exact: true }).click(); await page.getByLabel('Bahasa', { exact: true }).selectOption('en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en'); await page.getByRole('tab', { name: 'General', exact: true }).click(); await expect(page.getByLabel('Language', { exact: true })).toHaveValue('en');
  await page.getByRole('button', { name: 'Help', exact: true }).click(); await expect(page.getByText('Customize the app using the tabs on the left.')).toBeVisible(); await page.keyboard.press('Escape');
  await page.reload(); await expect(page.getByRole('button', { name: 'Help', exact: true })).toBeVisible();
});
test('moods can be added edited colored and removed from picker', async ({ page }) => {
  await page.goto('/settings'); await page.getByRole('tab', { name: 'Jurnal', exact: true }).click();
  await page.getByRole('button', { name: 'Tambah mood', exact: true }).click(); await page.getByLabel('Nama mood', { exact: true }).fill('Focused test'); await page.getByRole('dialog').getByRole('combobox').selectOption('4'); await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByText('Focused test', { exact: true })).toBeVisible();
  const response = await page.request.get('/api/moods'); const config = await response.json(); expect(config.scores['Focused test']).toBe(4); expect(config.colors['4']).toBe('#74E8AE');
  await page.goto('/journal'); await page.getByLabel('Mood', { exact: true }).click(); const mood = page.getByRole('button', { name: 'Focused test 4', exact: true }); await expect(mood.locator('.ui-color-dot')).toHaveCSS('background-color', 'rgb(116, 232, 174)'); await page.keyboard.press('Escape');
  await page.goto('/settings'); await page.getByRole('tab', { name: 'Jurnal', exact: true }).click(); await page.getByRole('button', { name: 'Aksi mood Focused test', exact: true }).click(); await page.getByRole('button', { name: 'Hapus dari pilihan', exact: true }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Hapus', exact: true }).click(); await expect(page.getByText('Focused test', { exact: true })).toHaveCount(0);
});
