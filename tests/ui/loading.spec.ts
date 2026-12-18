import { test, expect } from '@playwright/test';
for (const width of [1024, 1280]) for (const route of ['/', '/calendar', '/settings', '/tasks', '/para', '/resources', '/trash', '/habits']) {
  test(`slow data ${route} ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(() => {
      const shifts: number[] = []; Object.assign(window, { uiShifts: shifts });
      new PerformanceObserver(list => { for (const entry of list.getEntries()) { const shift = entry as PerformanceEntry & { value: number; hadRecentInput: boolean; sources: { node: Element; previousRect: DOMRect; currentRect: DOMRect }[] }; if (!shift.hadRecentInput) { shifts.push(shift.value); console.log('layout-shift', JSON.stringify(shift.sources.map(source => ({ node: source.node?.outerHTML?.slice(0, 220), before: source.previousRect, after: source.currentRect })))); } } }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.route('**/api/**', async route => { await new Promise(resolve => setTimeout(resolve, 600)); await route.continue(); });
    page.on('console', message => { if (message.text().startsWith('layout-shift')) console.log(message.text()); });
    await page.goto(route); await page.waitForLoadState('networkidle');
    const shifts = await page.evaluate(() => (window as unknown as { uiShifts: number[] }).uiShifts);
    expect(shifts.reduce((total, value) => total + value, 0)).toBe(0);
  });
}
