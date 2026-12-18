import { test, expect } from '@playwright/test';
import sharp from 'sharp';
test('Journal template checklist creation and local image upload validation', async ({ page }) => {
  await page.goto('/settings'); await page.getByRole('tab', { name: 'Jurnal', exact: true }).click();
  await page.getByLabel('Nama section').fill('Rutinitas'); await page.getByLabel('Tipe section').selectOption('checklist'); await page.getByRole('button', { name: 'Tambah section', exact: true }).click(); await expect(page.getByText('Rutinitas', { exact: true })).toBeVisible();
  for (const [name, score] of [['Happy', '4'], ['Calm', '3']]) { await page.getByRole('button', { name: `Aksi mood ${name}`, exact: true }).click(); await page.getByRole('button', { name: 'Ubah mood', exact: true }).click(); await page.getByRole('dialog').getByRole('combobox').selectOption(score); await page.getByRole('button', { name: 'Simpan', exact: true }).click(); await expect(page.getByRole('dialog')).toHaveCount(0); }
  await expect.poll(async () => { const data = await (await page.request.get('/api/journal-template')).json(); return [data.mood_scores.Happy, data.mood_scores.Calm]; }).toEqual([4, 3]);
  await page.goto('/journal'); await page.getByLabel('Mood', { exact: true }).click(); await page.getByRole('button', { name: 'Happy 4', exact: true }).click(); await page.getByLabel('Judul', { exact: true }).fill('Lampiran dan checklist'); await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible(); await page.waitForLoadState('networkidle');
  await page.getByLabel('Rutinitas', { exact: true }).fill('Jalan pagi'); await page.getByRole('button', { name: 'Tambah poin' }).click(); await expect(page.getByRole('checkbox', { name: /Jalan pagi/ })).toBeVisible();
  await page.getByRole('checkbox', { name: /Jalan pagi/ }).check(); await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
  const result = await (await page.request.get('/api/journal')).json(); const entry = result.entries[0];
  const bad = await page.request.post(`/api/journal-attachments?entry_id=${entry.id}`, { multipart: { file: { name: 'fake.png', mimeType: 'image/png', buffer: Buffer.from('<svg/>') } } }); expect(bad.status()).toBe(422);
  const image = await sharp({ create: { width: 32, height: 32, channels: 3, background: '#abcdef' } }).png().toBuffer();
  await page.locator('input[type=file]').setInputFiles({ name: 'local.png', mimeType: 'image/png', buffer: image }); await expect(page.locator('.ui-rich-editor img')).toBeVisible(); await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
  await page.reload(); await expect(page.locator('.ui-rich-editor img')).toBeVisible(); await expect(page.getByRole('checkbox', { name: /Jalan pagi/ })).toBeChecked();
});
