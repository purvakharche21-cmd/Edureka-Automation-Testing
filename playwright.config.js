const fs = require('node:fs');
const path = require('node:path');
const { defineConfig } = require('@playwright/test');
const EvidenceManager = require('./utils/EvidenceManager');

// Share one Run Date + Run ID across all parallel Playwright Test workers
EvidenceManager.ensureSharedRunContext(path.resolve(__dirname, '.evidence-temp'));

const authFile = path.resolve(__dirname, '.auth', 'state.json');
const runAllSpecs = process.env.PW_SUITE === 'all';

module.exports = defineConfig({
  testDir: './tests/TestScript',
  // Default runs Purva's StudyPlan cross-browser spec; set PW_SUITE=all to run every team spec in parallel
  testMatch: runAllSpecs ? '**/*.spec.js' : process.env.PW_MATCH || 'StudyPlanCrossBrowser.spec.js',
  timeout: 120000,
  fullyParallel: true,
  workers: Number(process.env.PW_WORKERS) || 3,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/playwright-report', open: 'never' }],
  ],
  outputDir: '.evidence-temp/pw-test-results',

  use: {
    baseURL: 'https://www.edureka.co/',
    ...(fs.existsSync(authFile) ? { storageState: authFile } : {}),
    headless: process.env.HEADLESS === 'true',
    launchOptions: {
      slowMo: runAllSpecs ? 0 : 300,
    },
    viewport: { width: 1366, height: 768 },
    acceptDownloads: true,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  // Cross-browser projects: Chrome/Chromium, Edge, Firefox, and WebKit
  projects: runAllSpecs
    ? [
        { name: 'chromium', use: { browserName: 'chromium' } },
        { name: 'firefox', use: { browserName: 'firefox' } },
        { name: 'webkit', use: { browserName: 'webkit' } },
      ]
    : [
        { name: 'chrome', use: { channel: 'chrome' } },
        { name: 'edge', use: { channel: 'msedge' } },
        { name: 'webkit', use: { browserName: 'webkit' } },
      ],
});
