import { test, expect } from '@playwright/test';
import path from 'node:path';
for (const width of [1024, 1280]) for (const theme of ['light', 'dark']) {
  test(`settings and drawer ${theme} ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1024 ? 768 : 800 });
    await page.addInitScript(theme => localStorage.setItem('theme', theme), theme);
    await page.goto('/settings');
    for (const [name, file] of [['Tag & Kategori', 'settings-catalog'], ['Aturan Waktu', 'settings-rules'], ['Tipe Resource', 'settings-types']]) {
      await page.getByRole('tab', { name, exact: true }).click(); await page.waitForLoadState('networkidle');
      await page.screenshot({ path: path.resolve(`docs/ui-shots/${file}-${theme}-${width}.png`), fullPage: true });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    if (width === 1024) {
      await page.goto('/calendar'); await page.waitForLoadState('networkidle');
      const trigger = page.locator('.summary-drawer-toggle');
      await trigger.click();
      const drawer = page.getByRole('dialog', { name: 'Ringkasan hari', exact: true });
      await expect(drawer).toBeVisible();
      await expect(drawer.getByRole('button', { name: 'Tutup', exact: true })).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(drawer.getByRole('button', { name: 'Tutup', exact: true })).toBeFocused();
      await page.screenshot({ path: path.resolve(`docs/ui-shots/calendar-drawer-${theme}-${width}.png`) });
      await page.keyboard.press('Escape'); await expect(drawer).not.toBeVisible(); await expect(trigger).toBeFocused();
      await trigger.click(); await drawer.getByRole('button', { name: 'Tutup', exact: true }).click();
      await expect(drawer).not.toBeVisible(); await expect(trigger).toBeFocused();
    }
  });
}
