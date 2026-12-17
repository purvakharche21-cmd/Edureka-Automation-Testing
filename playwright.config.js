// Playwright configuration for standalone TestScript execution and multi-browser projects
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/testscript',
  timeout: 60000,
  expect: {
    timeout: 10000
  },
  reporter: [
    ['html', { outputFolder: 'reports/playwright-report', open: 'never' }],
    ['./BDD/utils/playwrightExtentReporter.js']
  ],
  use: {
    baseURL: 'https://www.edureka.co',
    headless: false,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] }
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] }
    }
  ]
});
