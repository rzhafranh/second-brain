import { afterEach, beforeEach, expect, test } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { ulid } from 'ulid';
import { connectDatabase } from '../../apps/web/src/db/connection';
import { seedTimeMapping } from '../../apps/web/src/db/seed';
import { setTestRepository } from '../../apps/web/src/lib/api/handlers';
import { TimeRepository } from '../../apps/web/src/lib/api/repository';
import { dashboardData, dashboardPreferences } from '../../apps/web/src/lib/dashboard/service';
import { timeBlocks, tags, tasks } from '../../apps/web/src/db/schema';
import { addDays } from '../../apps/web/src/lib/time/clock';
let connection: ReturnType<typeof connectDatabase>, directory: string;
beforeEach(() => { directory = mkdtempSync(path.join(process.env.LOCALAPPDATA!, 'Temp/opencode/dashboard-')); connection = connectDatabase(path.join(directory, 'test.db')); migrate(connection.db, { migrationsFolder: path.resolve('apps/web/src/db/migrations') }); seedTimeMapping(connection.db); setTestRepository(new TimeRepository(connection.db, () => new Date('2026-12-03T05:00:00Z'))); });
afterEach(() => { setTestRepository(undefined); connection.sqlite.close(); rmSync(directory, { recursive: true, force: true }); });
test('Dashboard preferences validate, persist and do not require Python', () => { const d = dashboardData(); expect(d.para.areas).toBe(4); expect(d.habits.total).toBe(10); expect(d.time.tracked_min).toBe(0); dashboardPreferences({ widgets: { ...d.widgets, time: false } }); expect(dashboardData().widgets.time).toBe(false); expect(() => dashboardPreferences({ widgets: {} })).toThrow(); });
test('Dashboard layout persists widths/order, rejects duplicate or missing widgets and preserves legacy visibility updates', () => {
  const d = dashboardData(), layout = [...d.layout].reverse().map(r => ({ ...r, width: 'half' as const }));
  dashboardPreferences({ widgets: d.widgets, layout }); expect(dashboardData().layout).toEqual(layout);
  dashboardPreferences({ widgets: { ...d.widgets, para: false } }); expect(dashboardData().layout).toEqual(layout);
  expect(() => dashboardPreferences({ widgets: d.widgets, layout: layout.slice(1) })).toThrow();
  expect(() => dashboardPreferences({ widgets: d.widgets, layout: layout.map(() => layout[0]) })).toThrow();
  expect(dashboardData().layout).toEqual(layout);
});
test('FR-26 warm Dashboard snapshot under 1 second with one year of data', () => {
  const tag = connection.db.select().from(tags).get()!; const stamp = '2026-01-01T00:00:00.000Z';
  connection.db.transaction(tx => { for (let i = 0; i < 365; i++) { const day = addDays('2025-12-04', i); for (let h = 0; h < 24; h += 2) tx.insert(timeBlocks).values({ id: ulid(), tag_id: tag.id, layer: 'actual', start_at: `${day}T${String(h).padStart(2, '0')}:00:00.000Z`, end_at: `${day}T${String(h + 1).padStart(2, '0')}:00:00.000Z`, created_at: stamp, updated_at: stamp }).run(); tx.insert(tasks).values({ id: ulid(), title: 'Task', due_date: day, created_at: stamp, updated_at: stamp }).run(); } });
  dashboardData(); const start = performance.now(); const d = dashboardData(); expect(performance.now() - start).toBeLessThan(1000); expect(d.tasks.overdue).toBeGreaterThan(300); expect(d.tasks.rows.length).toBeLessThanOrEqual(5);
}, 30000);
