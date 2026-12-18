import { afterEach, beforeEach, expect, test } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { connectDatabase } from '../../apps/web/src/db/connection';
import { seedTimeMapping } from '../../apps/web/src/db/seed';
import { hasRealData, importSample, resetSample } from '../../apps/web/src/db/sample';
let connection: ReturnType<typeof connectDatabase>, directory: string;
const fixture = JSON.parse(readFileSync('Inputs/sample-data.json', 'utf8'));
beforeEach(() => { directory = mkdtempSync(path.join(process.env.LOCALAPPDATA!, 'Temp', 'opencode', 'sample-')); connection = connectDatabase(path.join(directory, 'app.db')); migrate(connection.db, { migrationsFolder: path.resolve('apps/web/src/db/migrations') }); seedTimeMapping(connection.db); });
afterEach(() => { connection.sqlite.close(); rmSync(directory, { recursive: true, force: true }); });
const counts = () => connection.sqlite.prepare("SELECT table_name,count(*) n FROM sample_rows GROUP BY table_name ORDER BY table_name").all();
test('sample import twice is idempotent, remaps IDs and matches README layer counts', () => {
  expect(hasRealData(connection.sqlite)).toBe(false); expect(importSample(connection.sqlite, fixture)).toEqual({ actual: { n: 373 }, plan: { n: 426 } }); const first = counts(); importSample(connection.sqlite, fixture); expect(counts()).toEqual(first);
  for (const [table, n] of [['tasks', 18], ['habit_logs', 288], ['journal_entries', 29], ['transactions', 131]]) expect(connection.sqlite.prepare(`SELECT count(*) n FROM ${table}`).get()).toEqual({ n });
  expect(connection.sqlite.prepare("SELECT id FROM time_blocks LIMIT 1").get()).toMatchObject({ id: expect.stringMatching(/^[0-9A-HJKMNP-TV-Z]{26}$/) });
  expect(connection.sqlite.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
});
test('reset sample preserves real records and shared seeded vocabulary', () => {
  importSample(connection.sqlite, fixture); connection.sqlite.prepare("INSERT INTO tasks(id,title,created_at,updated_at) VALUES ('real','Personal task','now','now')").run();
  expect(() => importSample(connection.sqlite, fixture, { reset: true })).toThrow(/data nyata/); importSample(connection.sqlite, fixture, { reset: true, force: true }); expect(connection.sqlite.prepare("SELECT title FROM tasks WHERE id='real'").get()).toEqual({ title: 'Personal task' }); expect(connection.sqlite.prepare('SELECT count(*) n FROM tasks').get()).toEqual({ n: 19 }); expect(connection.sqlite.prepare('SELECT count(*) n FROM tags').get()).toEqual({ n: 13 });
});
test('invalid rules version and late invalid reference leave database unchanged', () => {
  expect(() => importSample(connection.sqlite, { ...fixture, meta: { ...fixture.meta, rules_version: 2 } })).toThrow();
  const invalid = structuredClone(fixture); invalid.transactions[0].category_ids = ['missing']; invalid.transactions[0].primary_category_id = 'missing'; expect(() => importSample(connection.sqlite, invalid)).toThrow(); expect(counts()).toEqual([]); expect(connection.sqlite.prepare('SELECT count(*) n FROM time_blocks').get()).toEqual({ n: 0 });
});
test('reset refuses to delete sample referenced by real data and rolls back', () => {
  importSample(connection.sqlite, fixture); const sample = connection.sqlite.prepare('SELECT id FROM projects LIMIT 1').get() as { id: string }; connection.sqlite.prepare("INSERT INTO tasks(id,title,project_id,created_at,updated_at) VALUES ('real','Keep',?,'now','now')").run(sample.id); const first = counts(); expect(() => importSample(connection.sqlite, fixture, { force: true, reset: true })).toThrow(/non-sample/); expect(counts()).toEqual(first); expect(connection.sqlite.prepare("SELECT title FROM tasks WHERE id='real'").get()).toEqual({ title: 'Keep' });
});
test('standalone reset deletes only owned sample rows and FTS and is repeatable', () => {
  importSample(connection.sqlite, fixture); const tags = connection.sqlite.prepare('SELECT * FROM tags ORDER BY id').all(); resetSample(connection.sqlite); resetSample(connection.sqlite); expect(counts()).toEqual([]); expect(connection.sqlite.prepare('SELECT count(*) n FROM time_blocks').get()).toEqual({ n: 0 }); expect(connection.sqlite.prepare('SELECT count(*) n FROM journal_fts').get()).toEqual({ n: 0 }); expect(connection.sqlite.prepare('SELECT * FROM tags ORDER BY id').all()).toEqual(tags); expect(hasRealData(connection.sqlite)).toBe(false);
});
test('edited sample reset refuses and all-or-nothing rollback preserves edits', () => {
  importSample(connection.sqlite, fixture); connection.sqlite.prepare("UPDATE journal_entries SET title='Edited personally' WHERE date='2026-11-02'").run(); const first = counts(); expect(() => resetSample(connection.sqlite)).toThrow(/telah diedit/); expect(counts()).toEqual(first); expect(connection.sqlite.prepare('SELECT count(*) n FROM transactions').get()).toEqual({ n: 131 });
});
