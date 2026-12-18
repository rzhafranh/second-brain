import path from 'node:path';
// All web/CLI commands run in apps/web; the launcher supplies an absolute root.
export const databasePath = process.env.SECOND_BRAIN_DB ?? path.join(process.env.SECOND_BRAIN_ROOT ?? path.join(process.cwd(), '..', '..'), 'data', 'app.db');
