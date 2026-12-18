import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireDatabaseReady } from './database-status.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
try { process.loadEnvFile(path.join(root, '.env')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
if (!process.argv.includes('--test') && !requireDatabaseReady()) process.exit(1);
const cwd = path.join(root, 'services', 'analytics');
const python = path.join(cwd, '.venv', process.platform === 'win32' ? 'Scripts' : 'bin', process.platform === 'win32' ? 'python.exe' : 'python');
if (!existsSync(python)) { console.error('Venv belum tersedia. Jalankan npm run setup:python.'); process.exit(1); }
const args = process.argv.includes('--test') ? ['-m', 'pytest', '-q'] : ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', process.env.ANALYTICS_PORT ?? '8001'];
const child = spawn(python, args, { cwd, stdio: 'inherit' });
child.on('exit', code => process.exit(code ?? 1));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
