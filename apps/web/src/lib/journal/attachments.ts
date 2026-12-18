import path from 'node:path';
import { existsSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { and, eq, sql } from 'drizzle-orm';
import { attachments } from '../../db/schema';
import type { TaskService } from '../tasks/service';
export function purgeJournalAttachments(db: TaskService['db'], entry: string) {
  db.delete(attachments).where(and(eq(attachments.entityType, 'journal'), eq(attachments.entityId, entry))).run();
}
// Run after DB maintenance commits. Unreferenced uploads have a one-day grace
// period so a concurrent upload is never removed between file write and INSERT.
export function cleanJournalUploadOrphans(db: TaskService['db'], now: Date) {
  const database = db.all<{ name: string; file: string }>(sql`PRAGMA database_list`).find(r => r.name === 'main')?.file;
  if (!database) return;
  const folder = path.join(path.dirname(database), 'uploads'); if (!existsSync(folder)) return;
  const referenced = new Set(db.select().from(attachments).all().map(a => a.filePath));
  for (const name of readdirSync(folder)) if (/^[0-9A-HJKMNP-TV-Z]{26}\.(png|jpg|webp)$/.test(name) && !referenced.has(name)) {
    const file = path.join(folder, name);
    try { if (statSync(file).mtimeMs <= now.getTime() - 86400000) unlinkSync(file); } catch { /* Retry locked Windows files on the next maintenance pass. */ }
  }
}
