import { connectDatabase } from './connection';
import { databasePath } from './paths';
import { seedTimeMapping } from './seed';
const { db, sqlite } = connectDatabase(databasePath);
try { seedTimeMapping(db); console.log('Seed kategori dan tag selesai.'); } finally { sqlite.close(); }
