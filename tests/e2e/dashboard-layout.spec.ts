import { test, expect } from '@playwright/test';
test('Dashboard drag, width, keyboard positioning and independent stacks persist', async ({ page }) => {
  const original = await (await page.request.get('/api/dashboard')).json();
  try {
    await page.goto('/settings?tab=dashboard');
    await page.getByRole('button', { name: 'Atur PARA', exact: true }).click(); await page.getByRole('button', { name: 'Ubah ke setengah', exact: true }).click(); await expect(page.getByRole('status')).toContainText('Saved'); await page.keyboard.press('Escape');
    await page.getByRole('article', { name: 'Streak', exact: true }).dragTo(page.getByRole('article', { name: 'PARA', exact: true }));
    await expect.poll(async () => (await (await page.request.get('/api/dashboard')).json()).layout[0].id).toBe('streak');
    await page.reload(); await expect(page.locator('.dashboard-preview').first()).toHaveAttribute('aria-label', 'Streak');
    await page.getByRole('button', { name: 'Atur Streak', exact: true }).click(); await page.getByRole('button', { name: 'Pindahkan lebih akhir', exact: true }).click(); await expect.poll(async () => (await (await page.request.get('/api/dashboard')).json()).layout[1].id).toBe('streak');
    await page.goto('/'); await expect(page.locator('.dashboard-widget-para')).toBeVisible();
    expect(await page.locator('.dashboard-widget-para .ui-metric-grid').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(2);
    await expect.poll(async () => page.locator('.dashboard-slot').evaluateAll(nodes => {
      const columns: Record<string, number> = {}; for (const n of nodes) { const style = getComputedStyle(n), col = style.gridColumn; const box = n.querySelector('[data-widget]')!.getBoundingClientRect(); if (col.includes('-1')) continue; if (columns[col] !== undefined && Math.abs(box.top - columns[col] - 16) > 2) return false; columns[col] = box.bottom; } return true;
    })).toBe(true);
  } finally { await page.request.patch('/api/dashboard', { data: { widgets: original.widgets, layout: original.layout } }); }
});
