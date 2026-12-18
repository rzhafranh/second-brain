import { test, expect } from '@playwright/test';
import path from 'node:path';
for (const width of [1024, 1280]) for (const theme of ['light', 'dark']) test(`block form ${theme} ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 1024 ? 768 : 800 }); await page.addInitScript(theme => localStorage.setItem('theme', theme), theme);
  await page.goto('/calendar'); await page.getByRole('button', { name: 'Buat blok', exact: true }).click();
  const form = page.getByRole('dialog'); await expect(form).toBeVisible();
  await expect(form.getByRole('textbox', { name: 'Cari tag', exact: true })).toHaveCount(0);
  const catalog = await (await page.request.get('/api/tags')).json();
  const active = catalog.filter((tag: { archived_at: string | null }) => !tag.archived_at);
  expect(await form.getByRole('radio').evaluateAll(nodes => nodes.map(node => (node as HTMLInputElement).value))).toEqual(active.map((tag: { id: string }) => tag.id));
  expect(await form.getByLabel('Judul', { exact: true }).evaluate(el => !!(el.compareDocumentPosition(el.closest('form')!.querySelector('fieldset')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  for (const tag of active) { const radio = form.getByRole('radio', { name: tag.name, exact: true }); expect(await radio.evaluate((el, color) => { const probe = document.createElement('span'); probe.style.color = color; document.body.append(probe); const expected = getComputedStyle(probe).color; probe.remove(); return getComputedStyle(el.closest('label')!).borderTopColor === expected; }, tag.color)).toBe(true); }
  const tags = form.locator('.tag-options'); expect(await tags.evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
  expect(await tags.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(3);
  await form.getByRole('radio', { name: 'Deep Work', exact: true }).check(); await form.getByRole('radio', { name: 'Tidur', exact: true }).check(); await expect(form.locator('input[type=radio]:checked')).toHaveCount(1);
  await expect(form.getByRole('button', { name: 'Mulai', exact: true })).not.toContainText(/\d{2}[.:]\d{2}/);
  const start = form.getByLabel('Mulai jam', { exact: true }), end = form.getByLabel('Selesai jam', { exact: true });
  await start.fill('00:00'); await end.fill('17:00'); await expect(start).toHaveValue('00:00'); await expect(end).toHaveValue('17:00');
  expect((await end.boundingBox())!.y).toBeGreaterThan((await start.boundingBox())!.y);
  expect(await form.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await start.fill('24:00'); expect(await start.evaluate((el: HTMLInputElement) => el.validity.patternMismatch)).toBe(true);
  await start.fill('00:00'); await end.fill('23:50'); await expect(end).toHaveValue('23:50');
  const chevron = form.locator('.ui-disclosure-chevron'); expect(await chevron.evaluate(el => getComputedStyle(el).opacity)).toBe('0.5');
  await form.evaluate(el => { el.scrollTop = 0; }); await page.screenshot({ path: path.resolve(`docs/ui-shots/block-form-${theme}-${width}.png`) });
  await form.getByText('Tautan opsional', { exact: true }).scrollIntoViewIfNeeded(); await page.screenshot({ path: path.resolve(`docs/ui-shots/block-form-bottom-${theme}-${width}.png`) });
  await form.getByText('Tautan opsional', { exact: true }).click(); await expect(form.locator('.ui-disclosure')).toHaveAttribute('open', '');
});
