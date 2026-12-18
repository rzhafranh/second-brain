import { afterEach, expect, test } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { connectDatabase } from '../../apps/web/src/db/connection';
import { settings, attachments } from '../../apps/web/src/db/schema';
import { pages, pageHref } from '../../apps/web/src/lib/navigation';
import messages from '../../apps/web/src/i18n/id.json';
const directories: string[] = [];
afterEach(() => { for (const dir of directories.splice(0)) rmSync(dir, { recursive: true, force: true }); });
test('migration is repeatable, only creates core tables, enables WAL and foreign keys', () => {
  const temporaryRoot = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Temp', 'opencode') : process.cwd();
  mkdirSync(temporaryRoot, { recursive: true });
  const directory = mkdtempSync(path.join(temporaryRoot, 'second-brain-test-'));
  directories.push(directory);
  const { db, sqlite } = connectDatabase(path.join(directory, 'app.db'));
  try {
    const config = { migrationsFolder: path.resolve('apps/web/src/db/migrations') };
    migrate(db, config); migrate(db, config);
    expect(sqlite.pragma('journal_mode', { simple: true })).toBe('wal');
    expect(sqlite.pragma('foreign_keys', { simple: true })).toBe(1);
    const tables = sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '__drizzle_%' AND name <> 'sample_rows' AND name NOT LIKE 'streak_%' ORDER BY name").all();
    expect(sqlite.prepare("SELECT name FROM sqlite_master WHERE name='sample_rows'").get()).toEqual({ name: 'sample_rows' });
    expect(tables).toEqual(['active_timer', 'activity_log', 'areas', 'attachments', 'auto_reserved_log', 'budgets', 'day_templates', 'expense_categories', 'habit_logs', 'habit_tags', 'habits', 'journal_entries', 'journal_fts', 'journal_fts_config', 'journal_fts_content', 'journal_fts_data', 'journal_fts_docsize', 'journal_fts_idx', 'journal_templates', 'projects', 'resource_tags', 'resource_types', 'resources', 'resources_fts', 'resources_fts_config', 'resources_fts_content', 'resources_fts_data', 'resources_fts_docsize', 'resources_fts_idx', 'reviews', 'settings', 'tag_categories', 'tags', 'tags_free', 'task_checklist_items', 'task_series', 'tasks', 'time_blocks', 'time_rules', 'transaction_categories', 'transactions'].map(name => ({ name })));
    const now = new Date().toISOString();
    db.insert(settings).values({ key: 'app_name', value: 'Second Brain', createdAt: now, updatedAt: now }).run();
    expect(db.select().from(settings).get()?.value).toBe('Second Brain');
    expect(() => db.transaction(tx => { tx.insert(attachments).values({ id: 'test', entityType: 'test', entityId: 'test', filePath: 'test', originalName: 'test', mime: 'text/plain', sizeBytes: 1, createdAt: now, updatedAt: now }).run(); throw new Error('rollback'); })).toThrow('rollback');
    expect(db.select().from(attachments).all()).toHaveLength(0);
  } finally { sqlite.close(); }
});
test('navigation order and Indonesian labels are complete', () => {
  expect(pages.slice(0, 9)).toEqual(['dashboard', 'calendar', 'insights', 'habits', 'journal', 'expenses', 'tasks', 'resources', 'para']);
  for (const page of pages) { expect(messages.nav[page]).toBeTruthy(); expect(pageHref(page)).toMatch(/^\//); }
});
