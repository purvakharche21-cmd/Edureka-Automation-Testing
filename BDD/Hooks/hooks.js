const fs = require('fs');
const path = require('path');
const { BeforeAll, AfterAll, Before, After, BeforeStep, AfterStep, Status, setDefaultTimeout } = require('@cucumber/cucumber');

const BrowserUtility = require('../../utils/BrowserUtility');
const EvidenceManager = require('../../utils/EvidenceManager');
const DateTimeUtils = require('../../utils/DateTimeUtils');
const ReportGenerator = require('../../utils/ReportGenerator');
const ExtentReport = require('../../utils/ExtentReport');
const Logger = require('../../utils/logger');

// MyProfile PageActions (for lazy auth verification)
const UserDetailsPageAction = require('../../tests/PageAction/MyProfile/UserDetailsPageAction');

// Resources (S1-S6) PageActions
const { ResourcesEbookPageAction } = require('../../tests/PageAction/Resources/Resources_Ebook_PageAction');
const { VisibleAccessiblePageAction } = require('../../tests/PageAction/Resources/VisibleAccessible_PageAction');
const { ResourcesCategoryPageAction } = require('../../tests/PageAction/Resources/Resources_Category_PageAction');
const { ResourcesCommunityPageAction } = require('../../tests/PageAction/Resources/Resources_Community_PageAction');
const { ResourcesS5PageAction } = require('../../tests/PageAction/Resources/Resources_S5_PageAction');
const { ResourcesS6PageAction } = require('../../tests/PageAction/Resources/Resources_S6_PageAction');

// HomePage PageActions
const HomePageNavActions = require('../../tests/PageAction/HomePage/HomeActions');
const FooterActions = require('../../tests/PageAction/HomePage/FooterActions');
const HomePageBannerActions = require('../../tests/PageAction/HomePage/HomePageBannerActions');
const HomePageAllCoursesActions = require('../../tests/PageAction/HomePage/AllCoursesActions');
const NavigationTargetActions = require('../../tests/PageAction/HomePage/NavigationTargetActions');

// ContactUs PageActions
const ContactUsAccessPageActions = require('../../tests/PageAction/ContactUs/ContactUsAccessPageActions');
const ContactInfoDisplayPageActions = require('../../tests/PageAction/ContactUs/ContactInfoDisplayPageActions');
const ContactUsFormPageActions = require('../../tests/PageAction/ContactUs/ContactUsFormPageActions');
const MandatoryValidationsPageActions = require('../../tests/PageAction/ContactUs/MandatoryValidationsPageActions');
const EnquirySubmissionPageActions = require('../../tests/PageAction/ContactUs/EnquirySubmissionPageActions');

// Unified step timeout covering all 5 team suites and cross-browser runs
setDefaultTimeout(120 * 1000);

const rootDir = path.resolve(__dirname, '../..');
const authDir = path.join(rootDir, '.auth');
const authFile = path.join(authDir, 'state.json');

const evidenceManager = new EvidenceManager(rootDir);
const extentReport = new ExtentReport(rootDir);

let sharedBrowser = null;
let activeBrowserName = 'chrome';
let myProfileAuthChecked = false;

function detectSuite(featureFile) {
  if (/UserDetails|LearningGoals|StudyPlan|CareerInterests|ProfessionalDetails|OtherDetails/i.test(featureFile)) {
    return 'myprofile';
  }
  if (/Ebook|VisibleAccessible|ResourcesCategory|ResourcesCommunity|Resources_S5|Resources_S6/i.test(featureFile)) {
    return 'resources';
  }
  if (
    /courseEnrollmentCouponValidation|doctorate_application|edureka_e2e|edureka_tc4_curriculum_validation|integratedMSDataScienceApplication|searchCourseAndQuery/i.test(
      featureFile
    )
  ) {
    return 'courses';
  }
  if (/FooterNavigation|BecomeInstructor|HireFromEdureka|HomePageBanners|HomePageNavigation/i.test(featureFile)) {
    return 'homepage';
  }
  if (/ts16_contactUsAccess|ts17_contactInfoDisplay|ts18_contactUsForm|ts19_mandatoryValidations|ts20_enquirySubmission/i.test(featureFile)) {
    return 'contactus';
  }
  return 'general';
}

async function ensureMyProfileAuth(browser) {
  if (myProfileAuthChecked) return;
  myProfileAuthChecked = true;

  if (fs.existsSync(authFile)) {
    let checkContext;
    try {
      checkContext = await browser.newContext({
        storageState: authFile,
        viewport: { width: 1366, height: 768 },
      });
      const checkPage = await checkContext.newPage();
      await checkPage.goto('https://learning.edureka.co/my-profile', {
        waitUntil: 'commit',
        timeout: 30000,
      });
      await checkPage.locator('h4:has-text("User Details")').first().waitFor({ state: 'visible', timeout: 25000 });
      await checkContext.close();
      return;
    } catch {
      if (checkContext) await checkContext.close().catch(() => {});
    }
  }

  const loginContext = await browser.newContext({
    viewport: { width: 1366, height: 768 },
  });
  try {
    const loginPage = await loginContext.newPage();
    const action = new UserDetailsPageAction(loginPage);
    const email = process.env.EDUREKA_EMAIL || 'purvawork123@gmail.com';
    const password = process.env.EDUREKA_PASSWORD || 'Work@123';
    await action.openApp();
    await action.login(email, password);

    fs.mkdirSync(authDir, { recursive: true });
    await loginContext.storageState({ path: authFile });
  } finally {
    await loginContext.close().catch(() => {});
  }
}

BeforeAll(async function () {
  activeBrowserName = (process.env.BROWSER || this.parameters?.browser || 'chrome').toLowerCase().trim();
  const headless = process.env.HEADLESS === 'true';

  sharedBrowser = await BrowserUtility.launchBrowser(activeBrowserName, headless);
  Logger.info(`Browser launched: ${activeBrowserName} (headless=${headless})`);
});

Before(async function (scenario) {
  const beforeStartedMs = Date.now();
  const rawUri = scenario.gherkinDocument?.uri || scenario.pickle?.uri || '';
  const featureFile = rawUri
    ? path.relative(rootDir, path.resolve(rootDir, rawUri)).replace(/\\/g, '/')
    : '';
  const suite = detectSuite(featureFile);

  this._suiteName = suite;
  this.browser = sharedBrowser;
  this.browserName = activeBrowserName;
  this.evidenceManager = evidenceManager;
  this.evidenceMeta = evidenceManager.beginScenario(scenario, activeBrowserName);

  if (suite === 'myprofile') {
    await ensureMyProfileAuth(sharedBrowser);
  }

  const gherkinCtx = ReportGenerator.extractGherkinScenarioContext(scenario);
  this._gherkinStepMetaMap = gherkinCtx.stepMetaMap;
  this.reportRecord = {
    runId: this.evidenceMeta.runId,
    runDate: this.evidenceMeta.runDate,
    testCaseId: this.evidenceMeta.testCaseId,
    scenarioName: scenario.pickle?.name || this.evidenceMeta.scenarioName,
    featureName: gherkinCtx.featureName,
    featureFile,
    scenarioLine: gherkinCtx.scenarioLine,
    moduleName: this.evidenceMeta.moduleName,
    category: this.evidenceMeta.testCategory,
    browser: this.evidenceMeta.browserName,
    workerId: this.evidenceMeta.workerId,
    rowId: this.evidenceMeta.rowId,
    attemptId: this.evidenceMeta.attemptId,
    tags: (scenario.pickle?.tags || []).map((t) => t.name),
    startedAt: new Date().toISOString(),
    startedAtIst: DateTimeUtils.formatIstDisplayTimestamp(new Date()),
    startedPerfMs: Date.now(),
    steps: [],
    testDataRows: [...gherkinCtx.autoTestDataRows],
    screenshots: [],
    recordings: [],
    status: 'Passed',
    errorMessage: '',
    stackTrace: '',
    failedStep: null,
  };
  this._beforeStartedMs = beforeStartedMs;

  this.recordReportTestData = (source, data) => {
    if (this.reportRecord) {
      this.reportRecord.testDataRows.push({ source, data });
    }
  };

  const contextOptions = {
    viewport: { width: 1366, height: 768 },
    ignoreHTTPSErrors: true,
    recordVideo: {
      dir: this.evidenceMeta.tempVideoDir,
      size: { width: 1280, height: 720 },
    },
  };
  if (suite === 'myprofile' && fs.existsSync(authFile)) {
    contextOptions.storageState = authFile;
  }

  this.context = await sharedBrowser.newContext(contextOptions);
  this.page = await this.context.newPage();

  this.captureStepEvidence = async (captureId = 'Step01', rowIndex = null) => {
    return await evidenceManager.captureIntermediateScreenshot(this.page, this.evidenceMeta, captureId, rowIndex);
  };

  // Suite-specific PageAction & World initialization
  if (suite === 'resources') {
    if (/Ebook\.feature/i.test(featureFile)) {
      this.ebookAction = new ResourcesEbookPageAction(this.page);
    } else if (/VisibleAccessible\.feature/i.test(featureFile)) {
      this.resourcesAction = new VisibleAccessiblePageAction(this.page);
      this.isResourcesOptionAccessible = false;
      this.failureResult = null;
    } else if (/ResourcesCategory\.feature/i.test(featureFile)) {
      this.categoryAction = new ResourcesCategoryPageAction(this.page);
      this.categoriesSummary = null;
      this.staticDescriptions = [];
      this.dataDrivenResults = [];
      this.notFoundResult = null;
    } else if (/ResourcesCommunity\.feature/i.test(featureFile)) {
      this.communityAction = new ResourcesCommunityPageAction(this.page);
      this.searchResult = null;
      this.communityDataDrivenResults = [];
    } else if (/Resources_S5\.feature/i.test(featureFile)) {
      this.s5Action = new ResourcesS5PageAction(this.page);
      this.tutorialsListResult = null;
      this.tutorialNavResult = null;
      this.s5DataDrivenResults = [];
      this.tutorialOverview = null;
      this.invalidTutorialResult = null;
    } else if (/Resources_S6\.feature/i.test(featureFile)) {
      this.s6Action = new ResourcesS6PageAction(this.page);
      this.s6LinksReport = null;
      this.s6NavResult = null;
      this.s6DataDrivenResults = [];
      this.s6InvalidResult = null;
    }
  } else if (suite === 'courses') {
    this.featureName = path.basename(featureFile || 'Unknown_Feature');
    this.scenarioName = scenario.pickle?.name || 'Scenario';
    this.stepCounter = 0;
    this.isTc4Scenario = (scenario.pickle?.tags || []).some((tag) => tag.name === '@TC4');
    if (typeof this.initPages === 'function') {
      this.initPages();
    }
  } else if (suite === 'homepage') {
    this.homeActions = new HomePageNavActions(this.page);
    this.footerActions = new FooterActions(this.page);
    this.bannerActions = new HomePageBannerActions(this.page);
    this.allCoursesActions = new HomePageAllCoursesActions(this.page);
    this.targetActions = new NavigationTargetActions(this.page);
  } else if (suite === 'contactus') {
    this.page.setDefaultTimeout(30000);
    this.contactUsAccessPage = new ContactUsAccessPageActions(this.page);
    this.contactInfoPage = new ContactInfoDisplayPageActions(this.page);
    this.contactUsFormPage = new ContactUsFormPageActions(this.page);
    this.mandatoryValidationsPage = new MandatoryValidationsPageActions(this.page);
    this.enquirySubmissionPage = new EnquirySubmissionPageActions(this.page);
  }

  if (this.reportRecord) {
    this.reportRecord.steps.push({
      keyword: 'Before',
      text: `Initialize ${this.browserName} context & ${suite} module`,
      line: '-',
      status: 'Passed',
      durationMs: Math.max(0, Date.now() - (this._beforeStartedMs || Date.now())),
      errorMessage: '',
    });
  }
});

BeforeStep(async function ({ pickleStep }) {
  if (this._suiteName === 'courses') {
    Logger.info(`Step started: ${pickleStep.text}`);
  }
});

AfterStep(async function (step) {
  if (this._suiteName === 'courses') {
    this.stepCounter = (this.stepCounter || 0) + 1;
    if (this.page && !this.page.isClosed()) {
      await evidenceManager.captureIntermediateScreenshot(
        this.page,
        this.evidenceMeta,
        `Step${String(this.stepCounter).padStart(2, '0')}`
      );
    }
  }

  if (!this.reportRecord) return;

  const astId = step.pickleStep?.astNodeIds?.[0];
  const stepMeta = (astId && this._gherkinStepMetaMap?.get(astId)) || {};
  const durationObj = step.result?.duration || {};
  const durationMs = Math.round(
    (Number(durationObj.seconds) || 0) * 1000 + (Number(durationObj.nanos) || 0) / 1e6
  );
  const status = EvidenceManager.identifyExecutionStatus(step.result);
  const errorMessage = step.result?.message || step.result?.exception?.message || '';
  const stackTrace = step.result?.exception?.stack || '';

  const entry = {
    keyword: stepMeta.keyword || 'Step',
    text: step.pickleStep?.text || stepMeta.text || '',
    line: stepMeta.line || this.reportRecord.scenarioLine || '-',
    status,
    durationMs,
    errorMessage,
    stackTrace,
  };

  this.reportRecord.steps.push(entry);
  if (status !== 'Passed' && !this.reportRecord.failedStep) {
    this.reportRecord.failedStep = entry;
    this.reportRecord.errorMessage = errorMessage;
    this.reportRecord.stackTrace = stackTrace;
  }
});

After(async function (scenario) {
  const afterStartedMs = Date.now();
  if (this.context) {
    await this.context.setOffline(false).catch(() => {});
  }

  // Capture and attach a full-page screenshot directly whenever a scenario fails
  let failureScreenshotAttached = false;
  if (scenario.result?.status === Status.FAILED && this.page && !this.page.isClosed()) {
    try {
      const failureBuffer = await this.page.screenshot({ fullPage: true });
      if (typeof this.attach === 'function') {
        await this.attach(failureBuffer, 'image/png');
        failureScreenshotAttached = true;
      }
    } catch (err) {
      console.warn(`[Evidence] Failure screenshot capture skipped (${this.evidenceMeta?.testCaseId || 'Scenario'}): ${err.message}`);
    }
  }

  if (!this.evidenceMeta) return;

  let outcome = null;
  const attachAdapter =
    typeof this.attach === 'function'
      ? async (data, mimeType) => {
          if (failureScreenshotAttached && mimeType === 'image/png') return;
          return this.attach(data, mimeType);
        }
      : null;

  try {
    outcome = await evidenceManager.finalizeScenarioEvidence({
      page: this.page,
      context: this.context,
      meta: this.evidenceMeta,
      scenarioResult: scenario.result,
      attachFn: attachAdapter,
    });
  } catch (err) {
    console.warn(`[Evidence] Error during evidence finalization (${this.evidenceMeta.testCaseId}): ${err.message}`);
  } finally {
    this.page = null;
    this.context = null;
  }

  if (this.reportRecord) {
    this.reportRecord.status =
      outcome?.executionStatus || EvidenceManager.identifyExecutionStatus(scenario.result);
    this.reportRecord.durationMs = Math.max(
      0,
      Date.now() - (this.reportRecord.startedPerfMs || Date.now())
    );
    this.reportRecord.screenshots = outcome?.savedScreenshots || [];
    this.reportRecord.recordings = outcome?.savedRecordings || [];
    if (this.reportRecord.status !== 'Passed' && !this.reportRecord.errorMessage) {
      this.reportRecord.errorMessage =
        scenario.result?.message || scenario.result?.exception?.message || '';
    }
    if (this.reportRecord.status !== 'Passed' && !this.reportRecord.stackTrace) {
      this.reportRecord.stackTrace = scenario.result?.exception?.stack || '';
    }

    this.reportRecord.steps.push({
      keyword: 'After',
      text: `Finalize evidence & close ${this.browserName || activeBrowserName} context`,
      line: '-',
      status: this.reportRecord.status === 'Failed' && this.reportRecord.failedStep ? 'Passed' : this.reportRecord.status,
      durationMs: Math.max(0, Date.now() - afterStartedMs),
      errorMessage: '',
    });

    const runTempDir = path.join(rootDir, '.evidence-temp', this.evidenceMeta.runId);
    fs.mkdirSync(runTempDir, { recursive: true });
    const recordsFile = path.join(runTempDir, `records_${process.pid}.jsonl`);
    fs.appendFileSync(recordsFile, `${JSON.stringify(this.reportRecord)}\n`, 'utf8');

    try {
      extentReport.recordAndUpdate(this.reportRecord);
    } catch (err) {
      console.warn(`[ExtentReport] Failed to update live reports: ${err.message}`);
    }
  }
});

AfterAll(async function () {
  const runId = evidenceManager.runContext.runId;
  if (!process.env.CROSS_BROWSER_PARALLEL && process.env.CUCUMBER_WORKER_ID === undefined) {
    try {
      const collectedRecords = ReportGenerator.collectRunRecords(rootDir, runId);
      if (collectedRecords.length > 0) {
        ReportGenerator.generateAllReports({
          projectRoot: rootDir,
          runId,
          runDate: evidenceManager.runContext.runDate,
          scenarios: collectedRecords,
          silent: false,
        });
      }
    } catch (err) {
      console.warn(`[ReportGenerator] Failed to generate reports in AfterAll: ${err.message}`);
    }

    const runTempDir = path.join(rootDir, '.evidence-temp', runId);
    if (fs.existsSync(runTempDir)) {
      for (const f of fs.readdirSync(runTempDir)) {
        if (f.startsWith('records_') && f.endsWith('.jsonl')) {
          fs.rmSync(path.join(runTempDir, f), { force: true });
        }
      }
    }
  }

  try {
    extentReport.rebuildAllReports();
  } catch (err) {
    console.warn(`[ExtentReport] Failed to rebuild reports in AfterAll: ${err.message}`);
  }

  if (sharedBrowser) {
    await Promise.race([
      sharedBrowser.close().catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);
    sharedBrowser = null;
  }

  evidenceManager.cleanupRunTempIfEmpty();
});
