import { databaseStatus, root } from './database-status.mjs';
import { existsSync } from 'node:fs';
import path from 'node:path';
try { process.loadEnvFile(path.join(root, '.env')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
let failed = false;
try {
  const status = databaseStatus();
  console.log(`Database: ${status.ready ? 'SIAP' : 'BELUM SIAP'} (${status.pending} migrasi tertunda) — ${status.filename}`);
  if (!status.ready) { failed = true; console.log('Perbaikan: npm run db:migrate (backup otomatis sebelum perubahan).'); }
} catch (error) { failed = true; console.error(`Database tidak dapat diperiksa: ${error.message}`); }
const python = path.join(root, 'services/analytics/.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
console.log(`Python venv: ${existsSync(python) ? 'TERSEDIA' : 'BELUM TERSEDIA; jalankan npm run setup:python'}`);
if (!existsSync(python)) failed = true;
for (const [label, url] of [
  ['Web / Dashboard', `http://127.0.0.1:${process.env.WEB_PORT ?? '3000'}/api/dashboard`],
  ['Analytics', `http://127.0.0.1:${process.env.ANALYTICS_PORT ?? '8001'}/analytics/utilization`],
]) {
  try { const response = await fetch(url, { signal: AbortSignal.timeout(10000) }); console.log(`${label}: HTTP ${response.status}`); if (!response.ok) failed = true; }
  catch { failed = true; console.log(`${label}: tidak dapat dihubungi. Jalankan npm run dev.`); }
}
process.exitCode = failed ? 1 : 0;
