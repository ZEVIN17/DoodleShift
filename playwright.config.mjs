import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.mjs',
  timeout: 40000,
  workers: 1,
  fullyParallel: false,
  outputDir: '.lab/tests',
  reporter: 'list',
  expect: { timeout: 8000 },
  use: {
    locale: 'en-US',
    baseURL: 'http://127.0.0.1:4273/',
    actionTimeout: 6000,
    acceptDownloads: true,
    viewport: { width: 1280, height: 800 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chrome', use: { browserName: 'chromium', channel: 'chrome' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: 'npm exec -- vite preview --host 127.0.0.1 --port 4273 --strictPort',
    url: 'http://127.0.0.1:4273',
    reuseExistingServer: false,
  },
})
