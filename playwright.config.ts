import { defineConfig } from '@playwright/test';
import { testDatabasePath } from './tests/e2e/setup';
const database = process.env.CALENDAR_TEST_DB ??= testDatabasePath();
export default defineConfig({
  testDir: './tests/e2e', fullyParallel: false, workers: 1,
  globalSetup: './tests/e2e/setup.ts',
  use: { baseURL: 'http://127.0.0.1:3100', viewport: { width: 1280, height: 800 } },
  webServer: { command: 'npm run db:migrate && npm run dev -w @second-brain/web', env: { WEB_PORT: '3100', ANALYTICS_PORT: '18109', NEXT_DIST_DIR: '.next-test', SECOND_BRAIN_DB: database }, url: 'http://127.0.0.1:3100', reuseExistingServer: false, timeout: 120000 },
});
