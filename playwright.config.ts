import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end smoke tests: start the real build in a browser and play through the main flows.
 * `npm run e2e` builds the game, serves dist/ with `vite preview` and runs the tests.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  // lokaal 4 tegelijk (de pc heeft 20 threads: de hele set duurt dan ~9 min in plaats van ~12); in CI de standaard,
  // en daar worden de tests ook nog over 3 jobs verdeeld (--shard, zie de workflow)
  workers: process.env.CI ? undefined : 4,
  // één herkansing, ook lokaal: valt een test één keer om door een hapering van de pc, dan heet hij "flaky" in plaats van fout
  retries: 1,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173/',
    viewport: { width: 960, height: 540 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
