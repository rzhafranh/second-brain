import { expect, test } from '@playwright/test';
import { addDays } from '../../apps/web/src/lib/time/clock';
test('habit source actions deep-link and only source data completes automatic habits', async ({ page }) => {
  await page.goto('/habits'); await expect(page.locator('.ui-habit-card')).toHaveCount(10);
  const data = await (await page.request.get('/api/habits')).json(), day: string = data.days[0].date;
  const calendar = page.locator('.ui-habit-card[data-source=calendar]').first();
  const h = data.habits.find((h: { type: string; tag_ids: string[] }) => h.type === 'duration' && h.tag_ids.length);
  const denied = await page.request.post('/api/habit-logs', { data: { habit_id: h.id, date: day, value: 999 } }); expect(denied.ok()).toBe(false);
  await calendar.getByRole('button', { name: 'Kalender', exact: true }).click(); await expect(page).toHaveURL(new RegExp(`/calendar\\?date=${day}&layer=actual`));
  await expect(page.getByRole('button', { name: 'Actual', exact: true })).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator(`[data-day="${day}"]`)).toBeVisible();
  await page.goto('/habits'); const scheduling = page.locator('.ui-habit-card[data-source=tomorrow_plan]');
  await scheduling.getByRole('button', { name: 'Kalender', exact: true }).click(); const tomorrow = addDays(day, 1);
  await expect(page).toHaveURL(new RegExp(`/calendar\\?date=${tomorrow}&layer=plan`)); await expect(page.getByRole('button', { name: 'Plan', exact: true })).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator(`[data-day="${tomorrow}"]`)).toBeVisible();
  await page.getByRole('button', { name: 'Buat blok', exact: true }).click(); const form = page.getByRole('dialog'); await form.getByRole('radio', { name: 'Deep Work', exact: true }).check(); await form.getByRole('button', { name: 'Simpan', exact: true }).click(); await expect(form).not.toBeVisible();
  await page.goto('/habits'); await expect(scheduling.getByRole('button', { name: 'Selesai', exact: true })).toBeDisabled();
  const journal = page.locator('.ui-habit-card[data-source=journal]'); await journal.getByRole('button', { name: 'Jurnal', exact: true }).click(); await expect(page).toHaveURL(new RegExp(`/journal\\?date=${day}`));
  await page.getByRole('button', { name: 'Mood', exact: true }).click(); await page.getByRole('button', { name: /^Happy/ }).click(); await page.getByLabel('Judul', { exact: true }).fill('Jurnal sumber habit');
  await expect(page.getByText('Saved', { exact: true }).first()).toBeVisible();
  await page.goto('/habits'); await expect(journal.getByRole('button', { name: 'Selesai', exact: true })).toBeDisabled();
  const tidy = page.getByRole('article', { name: 'Tidy Up', exact: true }); await tidy.getByRole('button', { name: 'Isi', exact: true }).click(); await expect(tidy.getByRole('button', { name: 'Selesai', exact: true })).toBeDisabled();
  // Leave the shared E2E database clean for the remaining suites.
  const journalData = await (await page.request.get(`/api/journal?date=${day}`)).json(); const entry = journalData.entries.find((e: { date: string }) => e.date === day); await page.request.delete(`/api/journal?id=${entry.id}`); await page.request.delete(`/api/journal?id=${entry.id}&action=purge`);
  const blocks = await (await page.request.get(`/api/time-blocks?from=${encodeURIComponent(`${tomorrow}T00:00:00+07:00`)}&to=${encodeURIComponent(`${addDays(tomorrow, 1)}T00:00:00+07:00`)}`)).json(); for (const b of blocks) await page.request.delete(`/api/time-blocks/${b.id}`);
  const tidyHabit = data.habits.find((h: { name: string }) => h.name === 'Tidy Up'); await page.request.delete(`/api/habit-logs?habit_id=${tidyHabit.id}&date=${day}`);
});
