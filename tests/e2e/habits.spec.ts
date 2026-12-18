import { expect, test } from '@playwright/test';
test('habits log manual values edit targets weekly heatmap and inline tag creation', async ({ page }) => {
  await page.goto('/habits'); await expect(page.getByText('0 dari 10 habit selesai')).toBeVisible();
  const row = page.getByRole('article', { name: 'Water 1.5L', exact: true }); await row.getByRole('button', { name: 'Isi', exact: true }).click();
  let dialog = page.getByRole('dialog'); await dialog.getByRole('spinbutton').fill('1.5'); await dialog.getByRole('button', { name: 'Simpan', exact: true }).click(); await expect(page.getByText('1 dari 10 habit selesai')).toBeVisible();
  await row.getByRole('button', { name: 'Aksi Water 1.5L', exact: true }).click(); await page.getByRole('button', { name: 'Ubah habit', exact: true }).click(); dialog = page.getByRole('dialog'); await dialog.getByLabel('Target', { exact: true }).fill('2'); await dialog.getByRole('button', { name: 'Simpan', exact: true }).click(); await expect(page.getByText('0 dari 10 habit selesai')).toBeVisible();
  await page.getByRole('button', { name: 'Mingguan', exact: true }).click(); await expect(page.getByRole('table')).toBeVisible(); await page.getByRole('button', { name: 'Heatmap', exact: true }).click(); await expect(page.locator('.ui-heatmap-cell')).toHaveCount(28);
  await page.getByRole('button', { name: 'Tambah habit', exact: true }).click(); dialog = page.getByRole('dialog'); await dialog.getByLabel('Nama', { exact: true }).fill('Meditasi browser'); await dialog.getByRole('combobox', { name: /^Tipe/ }).selectOption('duration'); await dialog.getByLabel('Target (menit)').fill('20'); await dialog.getByLabel('Buat tag baru (opsional)').fill('Meditasi browser'); await dialog.getByLabel('Kategori tag baru').selectOption({ label: 'Istirahat' }); await dialog.getByRole('button', { name: 'Simpan', exact: true }).click(); await expect(dialog).not.toBeVisible();
  await page.getByRole('button', { name: 'Hari ini', exact: true }).click(); await expect(page.getByRole('article', { name: 'Meditasi browser', exact: true })).toBeVisible();
  await page.goto('/settings'); await page.getByRole('tab', { name: 'Habit', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Kelola habit', exact: true })).toBeVisible();
  const custom = page.locator('.ui-list-row').filter({ hasText: 'Meditasi browser' });
  await custom.getByRole('button', { name: 'Aksi Meditasi browser', exact: true }).click(); await page.getByRole('button', { name: 'Arsipkan', exact: true }).click();
  await expect(custom.getByRole('button', { name: 'Pulihkan', exact: true })).toBeVisible(); await custom.getByRole('button', { name: 'Pulihkan', exact: true }).click();
  await expect(custom.getByRole('button', { name: 'Aksi Meditasi browser', exact: true })).toBeVisible();
  await custom.getByRole('button', { name: 'Aksi Meditasi browser', exact: true }).click(); await page.getByRole('button', { name: 'Hapus', exact: true }).click();
  dialog = page.getByRole('dialog', { name: 'Hapus Meditasi browser?' }); await expect(dialog).toBeVisible(); await dialog.getByRole('button', { name: 'Batal', exact: true }).click(); await expect(dialog).not.toBeVisible(); await page.keyboard.press('Escape'); await expect(custom).toBeVisible();
  await custom.getByRole('button', { name: 'Aksi Meditasi browser', exact: true }).click(); await page.getByRole('button', { name: 'Hapus', exact: true }).click();
  await page.getByRole('dialog', { name: 'Hapus Meditasi browser?' }).getByRole('button', { name: 'Hapus', exact: true }).click(); await expect(custom).toHaveCount(0);
});
