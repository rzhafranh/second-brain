import { test, expect } from '@playwright/test';
test('Tasks nested views and persisted status priority colors', async ({ page }) => {
  const initial = await (await page.request.get('/api/task-colors')).json();
  const colors = { ...initial, priority: { ...initial.priority, medium: '#DDBB33' } };
  expect((await page.request.put('/api/task-colors', { data: colors })).ok()).toBe(true);
  expect((await page.request.put('/api/task-colors', { data: { ...colors, extra: true } })).status()).toBe(400);
  await page.request.post('/api/tasks', { data: { task: { title: 'Colored task card', notes: 'Card detail' } } });
  await page.goto('/tasks'); await page.getByRole('button', { name: 'Grid', exact: true }).click();
  const card = page.locator('.task-card').filter({ hasText: 'Colored task card' });
  await expect(card.locator('.task-card-pills').getByText('Medium', { exact: true })).toHaveCSS('background-color', 'rgb(221, 187, 51)');
  await expect(card.locator('.task-card-pills')).toContainText('-');
  await expect(card).toContainText('Card detail');
  await page.getByRole('button', { name: 'Kanban', exact: true }).click();
  await page.getByRole('button', { name: 'Prioritas', exact: true }).click();
  await expect(page.locator('.task-board > section')).toHaveCount(3);
  await page.getByRole('link', { name: 'Customize' }).click();
  await expect(page).toHaveURL(/tab=tasks/);
  await expect(page.getByLabel('Prioritas Medium', { exact: true })).toHaveValue('#ddbb33');
});
