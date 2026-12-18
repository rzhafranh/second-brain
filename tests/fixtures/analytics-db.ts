import { readFileSync } from 'node:fs';
import path from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { connectDatabase } from '../../apps/web/src/db/connection';
import { seedTimeMapping } from '../../apps/web/src/db/seed';
import { importSample } from '../../apps/web/src/db/sample';
const { sqlite, db } = connectDatabase(process.argv[2]);
try {
  migrate(db, { migrationsFolder: path.resolve('apps/web/src/db/migrations') });
  seedTimeMapping(db);
  importSample(sqlite, JSON.parse(readFileSync('Inputs/sample-data.json', 'utf8')));
} finally { sqlite.close(); }
