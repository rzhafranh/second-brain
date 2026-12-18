import Database from 'better-sqlite3';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export function databaseStatus(filename = process.env.SECOND_BRAIN_DB ?? path.join(root, 'data', 'app.db')) {
  const journal = JSON.parse(readFileSync(path.join(root, 'apps/web/src/db/migrations/meta/_journal.json'), 'utf8'));
  if (!existsSync(filename)) return { filename, ready: false, pending: journal.entries.length };
  const db = new Database(filename, { readonly: true, fileMustExist: true });
  try {
    const table = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='__drizzle_migrations'").get();
    const last = table ? db.prepare('SELECT MAX(created_at) AS stamp FROM __drizzle_migrations').get().stamp ?? 0 : 0;
    const pending = journal.entries.filter(entry => entry.when > last).length;
    return { filename, ready: pending === 0, pending };
  } finally { db.close(); }
}

export function requireDatabaseReady() {
  const status = databaseStatus();
  if (!status.ready) {
    console.error(`Database belum siap (${status.pending} migrasi tertunda): ${status.filename}`);
    console.error('Jalankan npm run db:migrate dari root proyek. Database lama dibackup otomatis sebelum migrasi. Lalu jalankan ulang npm run dev atau npm run start.');
    return false;
  }
  return true;
}
