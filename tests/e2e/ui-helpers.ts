import type { Page, Locator } from '@playwright/test';
export async function pickDate(root: Page | Locator, label: string, value: string, page: Page) {
  await root.getByRole('button', { name: label, exact: true }).click();
  await page.getByLabel(`${label} ISO`, { exact: true }).fill(value);
  await page.keyboard.press('Escape');
}
export async function pickDateTime(root: Page | Locator, label: string, value: string, page: Page) {
  await pickDate(root, label, value.slice(0, 10), page);
  await root.getByLabel(`${label} jam`, { exact: true }).fill(value.slice(11, 16));
}
