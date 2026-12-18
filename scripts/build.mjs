import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const cwd = fileURLToPath(new URL('../apps/web/', import.meta.url));
const require = createRequire(new URL('../apps/web/package.json', import.meta.url));
const child = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'build'], { cwd, stdio: 'inherit', env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } });
child.on('exit', code => process.exit(code ?? 1));
