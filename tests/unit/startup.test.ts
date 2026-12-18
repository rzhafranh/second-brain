import { expect, test } from 'vitest';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import Database from 'better-sqlite3';

test('startup detects missing and outdated databases without modifying them', () => {
  const folder = mkdtempSync(path.join(tmpdir(), 'second-brain-startup-'));
  const filename = path.join(folder, 'app.db');
  const inspect = () => {
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', "import {databaseStatus} from './scripts/database-status.mjs'; console.log(JSON.stringify(databaseStatus(process.env.TEST_DB)));"], { env: { ...process.env, TEST_DB: filename }, encoding: 'utf8' });
    expect(result.status, result.stderr).toBe(0);
    return JSON.parse(result.stdout) as { ready: boolean; pending: number };
  };
  try {
    expect(inspect()).toMatchObject({ ready: false, pending: 9 });
    expect(existsSync(filename)).toBe(false);
    const db = new Database(filename);
    db.exec('CREATE TABLE __drizzle_migrations (created_at INTEGER); INSERT INTO __drizzle_migrations VALUES (1796283414452)');
    expect(inspect()).toMatchObject({ ready: false, pending: 7 });
    db.exec('INSERT INTO __drizzle_migrations VALUES (1796314124779)');
    expect(inspect()).toMatchObject({ ready: true, pending: 0 });
    db.close();
  } finally { rmSync(folder, { recursive: true, force: true }); }
});
