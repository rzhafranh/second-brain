import { expect, test } from '@playwright/test';
import { pickDate } from './ui-helpers';
test('timer requires tag, survives reload and short stop clears', async ({ page }) => {
  await page.goto('/'); await page.getByRole('banner').getByRole('button', { name: 'Mulai timer', exact: true }).click();
  await page.getByRole('button', { name: 'Mulai', exact: true }).click(); await expect(page.getByRole('status')).toContainText('Blok harus memiliki tepat satu tag');
  const select = page.getByLabel('Tag timer', { exact: true }); await expect(select.locator('option')).not.toHaveCount(1); await select.selectOption({ label: 'Deep Work' });
  await page.getByRole('button', { name: 'Mulai', exact: true }).click(); await expect(page.getByRole('banner').getByRole('button', { name: /^Stop / })).toBeVisible();
  await page.reload(); await expect(page.getByRole('banner').getByRole('button', { name: /^Stop / })).toBeVisible(); await page.getByRole('banner').getByRole('button', { name: /^Stop / }).click();
  await expect(page.getByRole('status')).toContainText('Durasi terlalu singkat'); await expect(page.getByRole('banner').getByRole('button', { name: 'Mulai timer', exact: true })).toBeVisible();
});
test('copy Plan day and Undo/Redo through calendar commands', async ({ page, request }) => {
  const tags = await (await request.get('/api/tags')).json();
  const response = await request.post('/api/time-blocks', { data: { layer: 'plan', tag_id: tags[0].id, start_at: '2020-02-03T01:00:00.000Z', end_at: '2020-02-03T02:00:00.000Z' } }); expect(response.ok()).toBeTruthy();
  await page.goto('/calendar'); await expect(page.locator('.day-column')).toBeVisible(); await pickDate(page, 'Tanggal', '2020-02-03', page);
  await page.locator('.calendar-actionbar summary').click(); await page.getByRole('button', { name: 'Salin Plan ke Actual (hari)', exact: true }).click();
  await expect(page.locator('.calendar-block.actual')).toHaveCount(1);
  await page.getByRole('button', { name: 'Undo', exact: true }).click(); await expect(page.locator('.calendar-block.actual')).toHaveCount(0);
  await page.getByRole('button', { name: 'Redo', exact: true }).click(); await expect(page.locator('.calendar-block.actual')).toHaveCount(1);
});
test('Settings create category tag and rule then edit and delete', async ({ page }) => {
  await page.goto('/settings'); await page.getByRole('tab', { name: 'Tag & Kategori', exact: true }).click(); await page.getByRole('button', { name: 'Tambah kategori', exact: true }).click();
  const form = page.locator('.catalog-editor'); await form.getByLabel('Nama', { exact: true }).fill('Kategori test'); await form.getByRole('button', { name: 'Simpan', exact: true }).click(); await expect(form).not.toBeVisible();
  await page.getByRole('button', { name: 'Tambah tag', exact: true }).click(); await form.getByLabel('Nama', { exact: true }).fill('Tag test'); await form.getByLabel('Kategori tag', { exact: true }).selectOption({ label: 'Kategori test' }); await form.getByRole('button', { name: 'Simpan', exact: true }).click(); await expect(form).not.toBeVisible();
  await page.getByRole('tab', { name: 'Aturan Waktu', exact: true }).click(); await page.getByRole('button', { name: 'Tambah aturan', exact: true }).click(); await form.getByLabel('Subjek', { exact: true }).selectOption({ label: 'Tag test' }); await form.getByLabel('Menit', { exact: true }).fill('90'); await form.getByRole('button', { name: 'Simpan', exact: true }).click(); await expect(form).not.toBeVisible();
  const rule = page.getByRole('row').filter({ hasText: 'Tag test' }); await expect(rule).toContainText('1j30m'); await rule.getByRole('button', { name: 'Lainnya' }).click(); await page.getByRole('button', { name: 'Hapus', exact: true }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Hapus', exact: true }).click(); await expect(rule).toHaveCount(0);
  await page.keyboard.press('Escape'); await page.getByRole('tab', { name: 'Tag & Kategori', exact: true }).click();
  for (const name of ['Tag test', 'Kategori test']) { const row = page.locator('.ui-list-row').filter({ hasText: name }).filter({ has: page.getByRole('button', { name: new RegExp(name) }) }).first(); await row.getByRole('button').click(); await page.getByRole('button', { name: 'Hapus', exact: true }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Hapus', exact: true }).click(); await expect(row).toHaveCount(0); await page.keyboard.press('Escape'); }
});
test('save day template preview apply and undo', async ({ page, request }) => {
  const tags = await (await request.get('/api/tags')).json();
  await request.post('/api/time-blocks', { data: { layer: 'plan', tag_id: tags[0].id, start_at: '2020-03-02T01:00:00.000Z', end_at: '2020-03-02T02:00:00.000Z' } });
  await page.goto('/calendar'); await expect(page.locator('.day-column')).toBeVisible(); await pickDate(page, 'Tanggal', '2020-03-02', page); await page.getByRole('button', { name: 'Plan', exact: true }).click();
  await page.locator('.calendar-actionbar summary').click();
  await page.locator('.action-panel input').filter({ visible: true }).nth(1).fill('Pola kerja');
  await page.getByRole('button', { name: 'Simpan hari sebagai template', exact: true }).click();
  await page.getByRole('button', { name: 'Actual', exact: true }).click(); await page.locator('.calendar-actionbar summary').click();
  await page.locator('.action-panel select').last().selectOption({ label: 'Pola kerja' }); await page.getByRole('button', { name: 'Pratinjau', exact: true }).click();
  await expect(page.locator('.action-panel')).toContainText('1 blok dibuat'); await expect(page.locator('.calendar-block.actual')).toHaveCount(0);
  await page.getByRole('button', { name: 'Terapkan', exact: true }).click(); await expect(page.locator('.calendar-block.actual')).toHaveCount(1);
  await page.getByRole('button', { name: 'Undo', exact: true }).click(); await expect(page.locator('.calendar-block.actual')).toHaveCount(0);
});
