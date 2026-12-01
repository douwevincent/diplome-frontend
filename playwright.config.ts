import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    channel: 'chrome',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'corepack pnpm dev:admin --host 127.0.0.1',
    url: 'http://127.0.0.1:5173/admin/login',
    reuseExistingServer: true,
  },
});
