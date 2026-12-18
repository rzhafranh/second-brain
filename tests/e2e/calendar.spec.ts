import { test, expect, type Page } from '@playwright/test';
import { localDate, ms, snap } from '../../apps/web/src/lib/time/clock';
import { minuteOfDay } from '../../apps/web/src/lib/time/calendar';
import { pickDate, pickDateTime } from './ui-helpers';
async function open(page: Page, date: string, layer = 'Plan') {
  await page.goto('/calendar');
  await expect(page.locator('.day-column')).toBeVisible();
  await pickDate(page, 'Tanggal', date, page);
  await page.getByRole('button', { name: layer, exact: true }).click();
  await expect(page.locator(`[data-day="${date}"]`)).toBeVisible();
}
async function drag(page: Page, date: string, start: number, end: number) {
  const column = page.locator(`[data-day="${date}"]`);
  await page.getByTestId('calendar-scroll').evaluate((el, minute) => { el.scrollTop = minute * 1.2 - 80; }, start);
  const rect = await column.boundingBox();
  await page.mouse.move(rect!.x + rect!.width / 2, rect!.y + start * 1.2 + 1);
  await page.mouse.down(); await page.mouse.move(rect!.x + rect!.width / 2, rect!.y + end * 1.2, { steps: 10 }); await page.mouse.up();
}
test('drag one hour in three interactions, edit, resize and reject overlap', async ({ page }) => {
  await open(page, '2027-02-01');
  await drag(page, '2027-02-01', 480, 540);
  const form = page.getByRole('dialog'); await expect(form).toBeVisible();
  await form.getByRole('radio', { name: 'Deep Work', exact: true }).check();
  await form.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(form).not.toBeVisible();
  const block = page.locator('.calendar-block'); await expect(block).toHaveCount(1); await expect(block).toContainText('1j');
  let rect = await block.boundingBox();
  await page.mouse.move(rect!.x + rect!.width / 2, rect!.y + rect!.height - 2); await page.mouse.down(); await page.mouse.move(rect!.x + rect!.width / 2, rect!.y + rect!.height + 36, { steps: 5 }); await page.mouse.up();
  await expect(block).toContainText('1j30m');
  await drag(page, '2027-02-01', 600, 660); await form.getByRole('radio', { name: 'Deep Work', exact: true }).check(); await form.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(form).not.toBeVisible();
  const second = block.filter({ hasText: /^.*1j$/ }); rect = await second.boundingBox();
  await page.mouse.move(rect!.x + 40, rect!.y + 20); await page.mouse.down(); await page.mouse.move(rect!.x + 40, rect!.y - 52, { steps: 8 }); await page.mouse.up();
  await expect(page.getByRole('status')).toContainText('Blok tidak boleh overlap.'); await expect(block).toHaveCount(2);
});
test('Actual refuses future form and clips drag at now', async ({ page }) => {
  await page.route('**/api/calendar-context', async route => { const response = await route.fetch(); const data = await response.json(); await route.fulfill({ json: { ...data, now: '2026-12-03T04:46:00.000Z' } }); });
  await open(page, '2026-12-03', 'Actual');
  await drag(page, '2026-12-03', 600, 660);
  const form = page.getByRole('dialog'); await form.getByRole('radio', { name: 'Deep Work', exact: true }).check();
  // Use an unquestionably future date: domain clock remains authoritative on server.
  await pickDateTime(form, 'Selesai', '2099-12-03T12:00', page);
  await form.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(form.getByRole('alert')).toContainText('Blok Actual tidak boleh melewati waktu sekarang');
  await page.keyboard.press('Escape'); await expect(form).not.toBeVisible();
  await drag(page, '2026-12-03', 660, 740);
  await expect(form.getByRole('button', { name: 'Selesai', exact: true })).toContainText('03 Des 2026'); await expect(form.getByLabel('Selesai jam', { exact: true })).toHaveValue('11:40');
});
test('Actual resize past now is rejected and original position stays', async ({ page, request }) => {
  const context = await (await request.get('/api/calendar-context')).json();
  const tags = await (await request.get('/api/tags')).json();
  const end = snap(context.now, 'floor', context.timezone); const start = new Date(ms(end) - 600000).toISOString();
  const createdResponse = await request.post('/api/time-blocks', { data: { layer: 'actual', tag_id: tags[0].id, start_at: start, end_at: end } });
  expect(createdResponse.ok()).toBeTruthy(); const [created] = await createdResponse.json();
  const day = localDate(start, context.timezone); await open(page, day, 'Actual');
  await page.getByTestId('calendar-scroll').evaluate((el, minute) => { el.scrollTop = minute * 1.2 - 100; }, minuteOfDay(start, context.timezone));
  const block = page.locator(`[data-block-id="${created.id}"]`); const rect = await block.boundingBox();
  await page.mouse.move(rect!.x + 50, rect!.y + rect!.height - 2); await page.mouse.down(); await page.mouse.move(rect!.x + 50, rect!.y + rect!.height + 36, { steps: 6 }); await page.mouse.up();
  await expect(page.getByRole('status')).toContainText('Blok Actual tidak boleh melewati waktu sekarang');
  await expect(block).toContainText('10m');
  expect((await (await request.get(`/api/time-blocks/${created.id}`)).json()).end_at).toBe(end);
  await request.delete(`/api/time-blocks/${created.id}`);
});
test('midnight split shown in week, edit/delete both parts', async ({ page }) => {
  await open(page, '2027-02-08'); await page.getByRole('button', { name: 'Buat blok', exact: true }).click();
  const form = page.getByRole('dialog'); await form.getByRole('radio', { name: 'Tidur', exact: true }).check();
  await pickDateTime(form, 'Mulai', '2027-02-08T22:00', page); await pickDateTime(form, 'Selesai', '2027-02-09T04:10', page); await form.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(form).not.toBeVisible(); await page.getByRole('button', { name: 'Minggu', exact: true }).click();
  await expect(page.locator('.day-column')).toHaveCount(7); await expect(page.locator('.calendar-block')).toHaveCount(2);
  await page.locator('.calendar-block').last().focus(); await page.keyboard.press('Enter');
  await expect(form.getByLabel('Terapkan ke kedua bagian')).toBeChecked();
  await form.getByLabel('Judul', { exact: true }).fill('Tidur malam'); await form.getByRole('button', { name: 'Simpan', exact: true }).click(); await expect(form).not.toBeVisible();
  await expect(page.locator('.calendar-block').first()).toContainText('Tidur malam');
  await page.locator('.calendar-block').last().focus(); await page.keyboard.press('Enter'); await form.getByRole('button', { name: 'Hapus', exact: true }).click(); await form.getByRole('button', { name: 'Hapus', exact: true }).click(); await expect(page.locator('.calendar-block')).toHaveCount(0);
});
test('sample data, three views and Realization read-only overlay', async ({ page }) => {
  await page.route('**/api/calendar-context', async route => { const response = await route.fetch(); await route.fulfill({ json: { ...await response.json(), realization_actual_width_pct: 75 } }); });
  await open(page, '2026-11-02', 'Realization');
  await expect(page.locator('.calendar-block.plan').first()).toHaveCSS('width', await page.locator('.day-column').first().evaluate(el => `${el.clientWidth}px`));
  const actual = page.locator('.calendar-block.actual').first();
  const sizes = await actual.evaluate(el => ({ width: el.getBoundingClientRect().width, parent: el.parentElement!.clientWidth })); expect(sizes.width / sizes.parent).toBeCloseTo(.75, 2);
  await expect(page.getByRole('button', { name: 'Buat blok', exact: true })).toHaveCount(0);
  await drag(page, '2026-11-02', 480, 540); await expect(page.getByRole('dialog')).toHaveCount(0);
  await actual.focus(); await page.keyboard.press('Enter'); const detail = page.getByRole('dialog'); await expect(detail).toContainText('Realization hanya-lihat'); await expect(detail.getByRole('button', { name: 'Simpan' })).toHaveCount(0);
  await detail.getByRole('button', { name: 'Buka di Actual' }).click(); await expect(detail.getByRole('button', { name: 'Simpan', exact: true })).toBeVisible(); await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Minggu', exact: true }).click(); await expect(page.locator('.day-column')).toHaveCount(7);
  await page.getByRole('button', { name: 'Bulan', exact: true }).click(); await expect(page.locator('.month-day')).toHaveCount(42); await expect(page.locator('.category-strip i').first()).toBeVisible();
  await page.getByRole('button', { name: '02 Nov 2026', exact: true }).click(); await expect(page.locator('.day-column')).toHaveCount(1);
  await page.getByRole('button', { name: 'Rentang tampilan', exact: true }).click(); await page.getByLabel('Tampilkan gap Actual').uncheck(); await page.keyboard.press('Escape'); await expect(page.getByTestId('calendar-gap')).toHaveCount(0);
});
test('Realization width setting validates bounds and persists', async ({ page, request }) => {
  expect((await request.patch('/api/calendar-context', { data: { realization_actual_width_pct: 49 } })).status()).toBe(400);
  await page.goto('/settings');
  const slider = page.getByRole('slider', { name: 'Lebar Actual pada Realization' });
  await page.waitForLoadState('networkidle');
  await expect(slider).toBeEnabled(); await expect(page.getByRole('button', { name: 'Simpan', exact: true })).toHaveCount(0);
  await slider.fill('65');
  await expect(page.locator('.ui-toast')).toContainText('Pengaturan tersimpan'); await page.reload(); await expect(slider).toHaveValue('65');
  await request.patch('/api/calendar-context', { data: { realization_actual_width_pct: 75 } });
});
