import { defineConfig, devices } from '@playwright/test'

// End-to-end tests: a real browser signs in with temporary accounts (see e2e/support/accounts.ts)
// and exercises the app. Runs against a local `next dev` on port 3000 (started automatically,
// or reused if already running). NOTE: the local app talks to the LIVE beza-nexus project, so
// tests only create data tagged [E2E] and teardown deletes it.
export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'e2e/report' }]],
  globalSetup: './e2e/global-setup.ts',
  globalTeardown: './e2e/global-teardown.ts',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 180_000,
  },
})
