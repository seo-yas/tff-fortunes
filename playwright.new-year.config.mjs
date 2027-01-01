import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests-new-year',
  timeout: 45_000,
  reporter: [['list']],
  fullyParallel: true,
  workers: 2,
  use: {
    actionTimeout: 6_000,
    baseURL: 'http://localhost:4418', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: [
    { command: 'node scripts/build-new-year.mjs && node scripts/serve.mjs 4418 _new-year', url: 'http://localhost:4418/', reuseExistingServer: false },
    ...['midnight', 'morning'].map((look, i) => ({ command: `node scripts/build-new-year.mjs _new-year-readers/${look}/2027 ${look} && node scripts/serve.mjs ${4419 + i} _new-year-readers/${look}`, url: `http://localhost:${4419 + i}/2027/`, reuseExistingServer: false })),
  ],
});
