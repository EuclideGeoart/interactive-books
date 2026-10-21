import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e2e', workers: 1, fullyParallel: false,
  use: { baseURL: process.env.BOOK_TEST_URL || 'http://127.0.0.1:4471/', trace: 'retain-on-failure' },
  outputDir: 'validation-results/playwright',
  projects: [
    { name: 'desktop-light', use: { viewport: { width: 1440, height: 900 }, colorScheme: 'light' } },
    { name: 'desktop-dark', use: { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' } },
    { name: 'tablet-light', use: { viewport: { width: 820, height: 1180 }, colorScheme: 'light' } },
    { name: 'tablet-dark', use: { viewport: { width: 820, height: 1180 }, colorScheme: 'dark' } },
    { name: 'mobile-light', use: { viewport: { width: 390, height: 844 }, colorScheme: 'light', isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
    { name: 'mobile-dark', use: { viewport: { width: 390, height: 844 }, colorScheme: 'dark', isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
  ],
});
