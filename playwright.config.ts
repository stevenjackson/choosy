import { defineConfig } from '@playwright/test';

export default defineConfig({
  // Runs against the dev server: alias identity and the local D1 that db:seed:local fills.
  webServer: { command: 'pnpm run dev', port: 5173, reuseExistingServer: !process.env.CI },
  testMatch: '**/*.e2e.{ts,js}'
});
