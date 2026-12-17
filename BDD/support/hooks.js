const fs = require('node:fs');
const path = require('node:path');
const { BeforeAll, AfterAll, Before, After, AfterStep, setDefaultTimeout, Status } = require('@cucumber/cucumber');
const { createBrowserSession, closeBrowserSession, resolveBrowserName } = require('../utils/browserUtils');
const {
  saveFailureScreenshot,
  normalizeStatus,
  writeExtentReport,
  formatDisplayDateTime
} = require('../utils/extentReportGenerator');
const HomeActions = require('../../tests/pageaction/HomeActions');
const FooterActions = require('../../tests/pageaction/FooterActions');
const HomePageBannerActions = require('../../tests/pageaction/HomePageBannerActions');
const AllCoursesActions = require('../../tests/pageaction/AllCoursesActions');
const NavigationTargetActions = require('../../tests/pageaction/NavigationTargetActions');

// Set default step timeout to 60 seconds for live website navigation
setDefaultTimeout(60 * 1000);

const projectRoot = path.resolve(__dirname, '../..');
let scenarioCounter = 0;
let suiteStartedAt = new Date();
const extentScenarios = [];
const extentBrowsers = new Set();

BeforeAll(async function () {
  suiteStartedAt = new Date();
  extentScenarios.length = 0;
  extentBrowsers.clear();
});

function sanitizeFileName(name) {
  return String(name || 'scenario')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'scenario';
}

function getStatusLabel(status) {
  switch (status) {
    case Status.PASSED:
      return 'passed';
    case Status.FAILED:
      return 'failed';
    case Status.SKIPPED:
      return 'skipped';
    case Status.PENDING:
      return 'pending';
    case Status.UNDEFINED:
      return 'undefined';
    case Status.AMBIGUOUS:
      return 'ambiguous';
    default:
      return 'unknown';
  }
}

Before(async function () {
  const browserName = resolveBrowserName(this.browserName || process.env.BROWSER || 'chromium');
  extentBrowsers.add(browserName);
  this._extentStartMs = Date.now();
  this._extentSteps = [];
  const screenshotDir = path.join(projectRoot, 'screenshots', browserName);
  const videoDir = path.join(projectRoot, 'videos', browserName);

  fs.mkdirSync(screenshotDir, { recursive: true });
  fs.mkdirSync(videoDir, { recursive: true });

  const session = await createBrowserSession({ browserName, videoDir });
  this.browserName = session.browserName;
  this.browser = session.browser;
  this.context = session.context;
  this.page = session.page;

  // Initialize action classes for the scenario
  this.homeActions = new HomeActions(this.page);
  this.footerActions = new FooterActions(this.page);
  this.bannerActions = new HomePageBannerActions(this.page);
  this.allCoursesActions = new AllCoursesActions(this.page);
  this.targetActions = new NavigationTargetActions(this.page);
});

After(async function (scenario) {
  scenarioCounter += 1;
  const browserName = this.browserName || resolveBrowserName(process.env.BROWSER || 'chromium');
  const statusLabel = getStatusLabel(scenario?.result?.status);
  const baseName = `${sanitizeFileName(scenario?.pickle?.name)}-${statusLabel}-${Date.now()}-${scenarioCounter}`;

  const screenshotDir = path.join(projectRoot, 'screenshots', browserName);
  const videoDir = path.join(projectRoot, 'videos', browserName);
  const screenshotPath = path.join(screenshotDir, `${baseName}.png`);
  const targetVideoPath = path.join(videoDir, `${baseName}.webm`);

  const video = this.page ? this.page.video() : null;

  try {
    // Capture screenshot without waiting indefinitely for web fonts or animations
    if (this.page && !this.page.isClosed()) {
      try {
        const screenshot = await this.page.screenshot({
          path: screenshotPath,
          fullPage: false,
          animations: 'disabled',
          timeout: 10000
        });
        await this.attach(screenshot, 'image/png');
      } catch (screenshotError) {
        this.log(`Screenshot capture skipped: ${screenshotError.message}`);
      }
    }

    // Close context first to finalize video recording
    if (this.context) {
      await this.context.close().catch(() => {});
      this.context = null;
    }

    // Save video to a unique scenario filename and clean up temporary raw file
    if (video) {
      try {
        const rawVideoPath = await video.path();
        await video.saveAs(targetVideoPath);
        if (rawVideoPath && rawVideoPath !== targetVideoPath && fs.existsSync(rawVideoPath)) {
          fs.unlinkSync(rawVideoPath);
        }
        this.videoPath = targetVideoPath;
      } catch (videoError) {
        this.log(`Video save skipped: ${videoError.message}`);
      }
    }
  } finally {
    await closeBrowserSession({ context: this.context, browser: this.browser });
    this.browser = null;
    this.page = null;
  }

  const mappedStatus = normalizeStatus(statusLabel);
  const rawMessage = scenario?.result?.message || scenario?.result?.exception?.message || '';
  const rawStack = scenario?.result?.exception?.stack || '';
  const extentScreenshot = (mappedStatus === 'failed' && fs.existsSync(screenshotPath))
    ? saveFailureScreenshot({
        projectRoot,
        sourcePath: screenshotPath,
        testName: `${browserName}-${scenario?.pickle?.name || 'scenario'}`
      })
    : null;

  const featureUri = scenario?.gherkinDocument?.uri || scenario?.pickle?.uri || '';
  const featureTitle = scenario?.gherkinDocument?.feature?.name || path.basename(featureUri || 'Feature');
  const tags = (scenario?.pickle?.tags || []).map((t) => t.name);

  extentScenarios.push({
    name: scenario?.pickle?.name || 'Scenario',
    description: featureTitle,
    suite: featureTitle,
    browser: browserName,
    status: mappedStatus,
    durationMs: Date.now() - (this._extentStartMs || Date.now()),
    location: featureUri ? path.relative(projectRoot, path.resolve(projectRoot, featureUri)).replace(/\\/g, '/') : '-',
    tags,
    steps: this._extentSteps || [],
    errorMessage: mappedStatus === 'failed' ? rawMessage : '',
    stackTrace: mappedStatus === 'failed' ? rawStack : '',
    screenshotPath: extentScreenshot
  });
});

AfterStep(async function (step) {
  if (!this._extentSteps) this._extentSteps = [];
  const durationObj = step?.result?.duration || {};
  const durationMs = Math.round(
    (Number(durationObj.seconds) || 0) * 1000 + (Number(durationObj.nanos) || 0) / 1e6
  );
  this._extentSteps.push({
    name: step?.pickleStep?.text || 'Step',
    status: normalizeStatus(getStatusLabel(step?.result?.status)),
    durationMs
  });
});

AfterAll(async function () {
  if (extentScenarios.length === 0) return;
  const browsersList = [...extentBrowsers];
  const browserTag = browsersList.join('-') || resolveBrowserName(process.env.BROWSER || 'chromium');
  const reportPath = writeExtentReport({
    projectRoot,
    reportTag: `BDD_${browserTag}`,
    reportData: {
      projectName: 'Edureka Home Page Automation',
      suiteName: 'Cucumber BDD Playwright Suite',
      executionDate: formatDisplayDateTime(suiteStartedAt),
      browsers: browsersList,
      totalWallDurationMs: Date.now() - suiteStartedAt.getTime(),
      tests: extentScenarios
    }
  });
  console.log(`\n[ExtentReport] Generated: ${reportPath}`);
});
