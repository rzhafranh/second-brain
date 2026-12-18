import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
const routes = ['/', '/calendar', '/settings', '/tasks', '/para', '/resources', '/trash', '/insights', '/habits', '/journal', '/expenses'];
for (const width of [1024, 1280]) for (const theme of ['light', 'dark']) for (const route of routes) {
  test(`${route} ${theme} ${width}`, async ({ page, request }) => {
    if (route === '/tasks' && theme === 'light' && width === 1024) { const response = await request.post('/api/tasks', { data: { task: { title: 'Meninjau rencana mingguan', priority: 'high', estimate_min: 60 } } }); expect(response.ok()).toBeTruthy(); }
    if (route === '/para' && theme === 'light' && width === 1024) { const response = await request.post('/api/projects', { data: { value: { name: 'Ruang kerja pribadi', description: 'Menata referensi dan rutinitas mingguan.', status: 'active' } } }); expect(response.ok()).toBeTruthy(); }
    if (route === '/resources' && theme === 'light' && width === 1024) { const response = await request.post('/api/resources', { data: { name: 'Panduan kerja terfokus', description: 'Referensi lokal untuk rutinitas kerja.', tags: ['belajar'], status: 'not_reviewed', notes_md: '# Catatan referensi' } }); expect(response.ok()).toBeTruthy(); }
    if (route === '/trash' && theme === 'light' && width === 1024) { const response = await request.post('/api/tasks', { data: { task: { title: 'Draf lama untuk dipulihkan' } } }); expect(response.ok()).toBeTruthy(); const task = await response.json(); expect((await request.delete(`/api/tasks?id=${task.id}`)).ok()).toBeTruthy(); }
    await page.setViewportSize({ width, height: width === 1024 ? 768 : 800 });
    await page.addInitScript(theme => localStorage.setItem('theme', theme), theme);
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message)); page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(route); await page.waitForLoadState('networkidle'); await page.evaluate(() => document.fonts.ready);
    const folder = path.resolve('docs/ui-shots'); mkdirSync(folder, { recursive: true });
    await page.screenshot({ path: path.join(folder, `${route === '/' ? 'dashboard' : route.slice(1)}-${theme}-${width}.png`), fullPage: true });
    expect(errors).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const smallTargets = await page.locator('button, a, input:not([type=hidden]), select, textarea, summary').evaluateAll(elements => elements.flatMap(el => { const rect = el.getBoundingClientRect(); const style = getComputedStyle(el); return rect.width && rect.height && style.visibility !== 'hidden' && (rect.width < 32 || rect.height < 32) ? [{ text: el.getAttribute('aria-label') ?? el.textContent?.slice(0, 60), width: rect.width, height: rect.height }] : []; }));
    expect(smallTargets).toEqual([]);
    await expect(page.locator('header h1')).toHaveCount(1);
    await expect(page.locator('main')).not.toContainText(/NaN|undefined|\d+[.,]\d+\s*(?:mnt|menit)/);
  });
}
