import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';
import { connectDatabase } from './connection';
import { databasePath } from './paths';
import { hasRealData, importSample, parseSample } from './sample';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
async function main() {
  const args = process.argv.slice(2); const allowed = new Set(['--force', '--reset-sample']);
  if (args.some(a => !allowed.has(a))) throw new Error('Opsi: --force --reset-sample. Konfirmasi terminal tetap wajib.');
  const filename = [path.join(root, 'sample-data', 'sample-data.json'), path.join(root, 'Inputs', 'sample-data.json')].find(existsSync);
  if (!filename) throw new Error('sample-data.json tidak ditemukan.');
  const fixture = parseSample(JSON.parse(readFileSync(filename, 'utf8')));
  if (!existsSync(databasePath)) throw new Error('Database belum ada. Jalankan npm run db:migrate terlebih dahulu.');
  const connection = connectDatabase(databasePath);
  try {
    if (!connection.sqlite.prepare("SELECT 1 FROM sqlite_master WHERE name='sample_rows'").get()) throw new Error('Migrasi importer belum diterapkan. Jalankan npm run db:migrate (backup otomatis).');
    if (hasRealData(connection.sqlite) && !args.includes('--force')) throw new Error('Database memuat data nyata; ditolak tanpa --force.');
    if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error('Konfirmasi harus melalui terminal interaktif; tidak ada bypass --yes.');
    console.log(`Fixture: ${filename}\nDatabase: ${databasePath}\n${args.includes('--reset-sample') ? 'Reset sample lalu impor ulang' : 'Impor sample idempoten'}; data non-sample tidak ditimpa.`);
    const terminal = createInterface({ input: process.stdin, output: process.stdout });
    let answer: string; try { answer = await terminal.question('Ketik IMPOR untuk melanjutkan: '); } finally { terminal.close(); }
    if (answer !== 'IMPOR') { console.log('Dibatalkan; tidak ada data ditulis.'); return; }
    const folder = path.join(root, 'Backups'); mkdirSync(folder, { recursive: true });
    const backup = path.join(folder, `before-sample-${Date.now()}.db`); connection.sqlite.prepare('VACUUM INTO ?').run(backup);
    console.log(`Backup: ${backup}`);
    console.log(JSON.stringify(importSample(connection.sqlite, fixture, { force: args.includes('--force'), reset: args.includes('--reset-sample') })));
  } finally { connection.sqlite.close(); }
}
main().catch(error => { console.error(error instanceof Error ? error.message : 'Impor gagal.'); process.exitCode = 1; });
