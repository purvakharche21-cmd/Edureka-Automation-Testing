const path = require('node:path');
const {
  saveFailureScreenshot,
  normalizeStatus,
  writeExtentReport,
  formatDisplayDateTime
} = require('./extentReportGenerator');

class PlaywrightExtentReporter {
  constructor(options = {}) {
    this.projectRoot = options.projectRoot || process.cwd();
    this.suiteName = options.suiteName || 'Playwright Cross-Browser Test Suite';
    this.projectName = options.projectName || 'Edureka Home Page Automation';
    this.startedAt = new Date();
    this.browsers = new Set();
    this.tests = [];
  }

  onBegin(config) {
    this.startedAt = new Date();
    this.tests = [];
    this.browsers = new Set(
      (config?.projects || [])
        .map((p) => p.name)
        .filter(Boolean)
    );
  }

  onTestEnd(test, result) {
    const projectName = test.parent?.project()?.name || 'chromium';
    this.browsers.add(projectName);

    const titleParts = typeof test.titlePath === 'function' ? test.titlePath() : [test.title];
    // titlePath() is [root, projectName, file, ...describeTitles, testTitle]
    const suiteHierarchy = titleParts.slice(2, -1).filter(Boolean);
    const suiteLabel = suiteHierarchy.join(' › ') || path.basename(test.location?.file || 'TestScript');

    const status = normalizeStatus(result.status);
    const errors = Array.isArray(result.errors) && result.errors.length > 0
      ? result.errors
      : (result.error ? [result.error] : []);

    const errorMessage = errors.map((e) => e.message || String(e)).filter(Boolean).join('\n\n');
    const stackTrace = errors.map((e) => e.stack || '').filter(Boolean).join('\n\n');

    let screenshotPath = null;
    if (status === 'failed' && Array.isArray(result.attachments)) {
      const imageAttachment = result.attachments.find(
        (att) => att && typeof att.contentType === 'string' && att.contentType.startsWith('image/')
      );
      if (imageAttachment) {
        screenshotPath = saveFailureScreenshot({
          projectRoot: this.projectRoot,
          sourcePath: imageAttachment.path,
          buffer: imageAttachment.body,
          testName: `${projectName}-${test.title}`
        });
      }
    }

    const descriptionAnnotation = (test.annotations || []).find((a) => a.type === 'description');
    const steps = (result.steps || [])
      .filter((s) => s.category === 'test.step' || s.category === 'expect' || s.category === 'pw:api')
      .slice(0, 40)
      .map((s) => ({
        name: s.title,
        status: s.error ? 'failed' : 'passed',
        durationMs: s.duration || 0
      }));

    const location = test.location
      ? `${path.relative(this.projectRoot, test.location.file).replace(/\\/g, '/')}:${test.location.line}`
      : '-';

    this.tests.push({
      name: test.title,
      description: descriptionAnnotation?.description || suiteLabel,
      suite: suiteLabel,
      browser: projectName,
      status,
      durationMs: result.duration || 0,
      location,
      tags: Array.isArray(test.tags) ? test.tags : [],
      steps,
      errorMessage,
      stackTrace,
      screenshotPath
    });
  }

  onEnd() {
    const totalWallDurationMs = Date.now() - this.startedAt.getTime();
    const reportPath = writeExtentReport({
      projectRoot: this.projectRoot,
      reportTag: 'Playwright',
      reportData: {
        projectName: this.projectName,
        suiteName: this.suiteName,
        executionDate: formatDisplayDateTime(this.startedAt),
        browsers: [...this.browsers],
        totalWallDurationMs,
        tests: this.tests
      }
    });
    console.log(`\n[ExtentReport] Generated: ${reportPath}`);
  }
}

module.exports = PlaywrightExtentReporter;
