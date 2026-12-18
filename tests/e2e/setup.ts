import { mkdirSync, mkdtempSync } from 'node:fs';
import path from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { ulid } from 'ulid';
import { eq } from 'drizzle-orm';
import { connectDatabase } from '../../apps/web/src/db/connection';
import { seedTimeMapping } from '../../apps/web/src/db/seed';
import { settings, tags, tagCategories, timeBlocks } from '../../apps/web/src/db/schema';
import sample from '../../Inputs/sample-data.json' with { type: 'json' };
import type { Block } from '../../apps/web/src/lib/time/types';
import { canonical } from '../../apps/web/src/lib/time/clock';
export default function setup() {
  const dbPath = process.env.CALENDAR_TEST_DB!;
  mkdirSync(path.dirname(dbPath), { recursive: true });
  const { db, sqlite } = connectDatabase(dbPath);
  try {
    migrate(db, { migrationsFolder: path.resolve('apps/web/src/db/migrations') });
    seedTimeMapping(db);
    db.transaction(tx => {
      const stamp = new Date().toISOString();
      const categories = tx.select().from(tagCategories).all(); const tagRows = tx.select().from(tags).all();
      const tagMap = new Map(sample.tags.map(tag => [tag.id, tagRows.find(t => t.name === tag.name)!.id]));
      const groupMap = new Map<string, string>();
      for (const block of sample.time_blocks) {
        if (block.split_group_id && !groupMap.has(block.split_group_id)) groupMap.set(block.split_group_id, ulid());
        tx.insert(timeBlocks).values({ ...block, id: ulid(), layer: block.layer as Block['layer'], source: block.source as Block['source'], tag_id: tagMap.get(block.tag_ids[0])!, start_at: canonical(block.start_at), end_at: canonical(block.end_at), split_group_id: block.split_group_id ? groupMap.get(block.split_group_id) : null, task_id: null, project_id: null, area_id: null, created_at: stamp, updated_at: stamp }).run();
      }
      for (const category of categories) { const source = sample.tag_categories.find(c => c.name === category.name); if (source) tx.update(tagCategories).set({ color: source.color }).where(eq(tagCategories.id, category.id)).run(); }
    });
  } finally { sqlite.close(); }
}
export function testDatabasePath() {
  const base = path.join(process.env.LOCALAPPDATA ?? process.cwd(), 'Temp', 'opencode'); mkdirSync(base, { recursive: true });
  return path.join(mkdtempSync(path.join(base, 'calendar-e2e-')), 'app.db');
}
