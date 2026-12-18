import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { connectDatabase } from './connection';
import { mkdirSync } from 'node:fs';
import { seedTimeMapping } from './seed';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
try { process.loadEnvFile(path.join(root, '.env')); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
const filename = process.env.SECOND_BRAIN_DB ?? path.join(root, 'data', 'app.db');
const { sqlite, db } = connectDatabase(filename);
try {
  if (sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='settings'").get()) {
    const folder = path.join(root, 'Backups'); mkdirSync(folder, { recursive: true });
    const filename = path.join(folder, `before-migration-${Date.now()}.db`);
    sqlite.prepare('VACUUM INTO ?').run(filename);
    console.log(`Backup sebelum migrasi: ${filename}`);
  }
  migrate(db, { migrationsFolder: fileURLToPath(new URL('./migrations/', import.meta.url)) });
  seedTimeMapping(db);
  console.log(`Migrasi selesai: ${filename}`);
} finally { sqlite.close(); }
