export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.NEXT_PHASE !== 'phase-production-build') {
    const { taskService } = await import('./lib/tasks/handlers');
    const { databasePath } = await import('./db/paths'); const { existsSync } = await import('node:fs');
    const { default: Database } = await import('better-sqlite3');
    const run = () => { if (!existsSync(databasePath)) return; const check = new Database(databasePath, { readonly: true }); const ready = check.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='tasks'").get(); check.close(); if (!ready) return; try { taskService().maintenance(); } catch (error) { console.error('Task maintenance failed', error instanceof Error ? error.message : 'unknown'); } };
    run(); const timer = setInterval(run, 86400000); timer.unref();
  }
}
