import { test, expect } from '@playwright/test';
test('all placeholder routes render without analytics running', async ({ page }) => {
  for (const [route, title] of [['', 'Dashboard'], ['calendar', 'Kalender'], ['insights', 'Insights'], ['habits', 'Habits'], ['journal', 'Jurnal'], ['expenses', 'Expenses'], ['tasks', 'Tasks'], ['resources', 'Resources'], ['para', 'PARA'], ['settings', 'Settings'], ['trash', 'Sampah']]) {
    await page.goto(`/${route}`);
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  }
  await page.goto('/missing');
  await expect(page.getByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeVisible();
});
test('sidebar persists collapse and pins Settings to the bottom', async ({ page }) => {
  await page.goto('/');
  const settings = page.getByRole('navigation').locator('..').getByRole('link', { name: 'Settings' });
  const box = await settings.boundingBox();
  expect(box?.y).toBeGreaterThan(700);
  await page.getByRole('button', { name: 'Ciutkan sidebar' }).click();
  await page.reload();
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('button', { name: 'Perluas sidebar' })).toBeVisible();
  await expect(page.locator('aside')).toHaveCSS('width', '56px');
  await page.getByRole('button', { name: 'Perluas sidebar' }).click();
  await expect(page.locator('aside')).toHaveCSS('width', '232px');
});
test('command palette supports keyboard search and navigation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Cari halaman', exact: true }).waitFor();
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox').fill('Kalender');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/calendar');
  await page.keyboard.press('Control+k');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});
test('theme follows OS and explicit choices persist', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Tema', exact: true }).click(); await page.getByRole('button', { name: 'Terang', exact: true }).click(); await page.keyboard.press('Escape');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Tema', exact: true }).click(); await page.getByRole('button', { name: 'Gelap', exact: true }).click(); await page.keyboard.press('Escape');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Tema', exact: true }).click(); await page.getByRole('button', { name: 'Sistem', exact: true }).click(); await page.keyboard.press('Escape');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
