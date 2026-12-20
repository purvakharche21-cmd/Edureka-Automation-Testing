const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const FEATURE_FOLDERS = ['ContactUs', 'CourseDetails', 'HomePage', 'MyProfile', 'Resources'];

const DEFAULT_TESTER_BY_FOLDER = {
  ContactUs: 'Jayesh Birajdar',
  CourseDetails: 'Prajkta Lohar',
  HomePage: 'Aniket Waghmare',
  MyProfile: 'Purva Chandrakant Kharche',
  Resources: 'Aditi Kulkarni',
};

const PROJECT_NAME = 'Edureka Automation Testing Suite';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeFileName(value, fallback = 'TestCase') {
  let name = String(value || '')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 100);
  if (!name || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(name)) name = fallback;
  return name;
}

function formatDuration(ms) {
  const val = Number(ms) || 0;
  if (val < 1000) return `${Math.round(val)} ms`;
  const secs = val / 1000;
  if (secs < 60) return `${secs.toFixed(2)} s`;
  const mins = Math.floor(secs / 60);
  const rem = (secs % 60).toFixed(1);
  return `${mins}m ${rem}s`;
}

function formatDisplayTimestamp(date = new Date()) {
  return date.toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

function normalizeStatus(rawStatus) {
  const s = String(rawStatus || 'skipped').toLowerCase();
  if (s === 'passed') return 'passed';
  if (s === 'failed' || s === 'ambiguous' || s === 'undefined' || s === 'error') return 'failed';
  return 'skipped';
}

function extractFeatureFolder(featureFile) {
  const normalized = String(featureFile || '').replace(/\\/g, '/');
  const match = normalized.match(/(?:^|\/)BDD\/features\/([^/]+)\//i);
  if (match) {
    const found = FEATURE_FOLDERS.find((f) => f.toLowerCase() === match[1].toLowerCase());
    if (found) return found;
    return sanitizeFileName(match[1], 'General');
  }
  if (/UserDetails|LearningGoals|StudyPlan|CareerInterests|ProfessionalDetails|OtherDetails/i.test(normalized)) {
    return 'MyProfile';
  }
  if (/Ebook|VisibleAccessible|ResourcesCategory|ResourcesCommunity|Resources_S5|Resources_S6/i.test(normalized)) {
    return 'Resources';
  }
  if (/courseEnrollment|doctorate_application|edureka_e2e|curriculum_validation|integratedMS|searchCourse/i.test(normalized)) {
    return 'CourseDetails';
  }
  if (/FooterNavigation|BecomeInstructor|HireFromEdureka|HomePageBanners|HomePageNavigation/i.test(normalized)) {
    return 'HomePage';
  }
  if (/ts16_|ts17_|ts18_|ts19_|ts20_|contactUs/i.test(normalized)) {
    return 'ContactUs';
  }
  return 'General';
}

function resolveTesterName(records, fallbackFolder) {
  if (process.env.TESTER_NAME) return process.env.TESTER_NAME;
  const folders = [...new Set(records.map((r) => r.featureFolder).filter(Boolean))];
  if (folders.length === 1 && DEFAULT_TESTER_BY_FOLDER[folders[0]]) {
    return DEFAULT_TESTER_BY_FOLDER[folders[0]];
  }
  if (fallbackFolder && DEFAULT_TESTER_BY_FOLDER[fallbackFolder]) {
    return DEFAULT_TESTER_BY_FOLDER[fallbackFolder];
  }
  if (folders.length > 1) return 'Team (5 Modules)';
  return 'Purva Chandrakant Kharche';
}

function hashKey(key) {
  return crypto.createHash('sha1').update(String(key || '')).digest('hex').slice(0, 20);
}

function stripAnsi(text) {
  return String(text || '').replace(/\u001b\[[0-9;]*m/g, '');
}

/**
 * Classifies a failure into a clear human-readable category & root-cause summary
 * so reviewers immediately understand why and how the test case failed.
 */
function analyzeFailure(record) {
  const errorMsg = stripAnsi(record.errorMessage || '').trim();
  const stackTrace = stripAnsi(record.stackTrace || '').trim();
  const combined = `${errorMsg}\n${stackTrace}`;
  const failedStep =
    record.failedStep ||
    (Array.isArray(record.steps) ? record.steps.find((s) => normalizeStatus(s.status) === 'failed') : null);

  let category = 'Execution Failure';
  let summary = errorMsg ? errorMsg.split(/\r?\n/)[0].slice(0, 260) : 'Scenario failed without a detailed error message.';
  let suggestion = 'Inspect the failed step, screenshot, and video recording to verify locator or application state.';

  if (/expect\(|AssertionError|toBe|toEqual|toContain|toHaveText|toBeVisible|Expected:|Received:/i.test(combined)) {
    category = 'Assertion Mismatch';
    suggestion = 'Compare Expected vs Received values against the UI state/test data captured in the screenshot.';
  } else if (/Timeout|waiting for locator|waiting for selector|exceeded|timed out/i.test(combined)) {
    category = 'Element / Locator Timeout';
    suggestion = 'Verify the element selector, page load speed, modal overlays, or whether authentication expired.';
  } else if (/net::ERR_|Navigation|ECONNREFUSED|ENOTFOUND|ERR_ABORTED|status code/i.test(combined)) {
    category = 'Navigation / Network Error';
    suggestion = 'Check internet/server availability, target URL, and proxy/firewall status.';
  } else if (/Undefined|step definition|Ambiguous|not implemented/i.test(combined)) {
    category = 'Undefined / Ambiguous Step';
    suggestion = 'Check matching step definition pattern and cucumber.js require paths for this module.';
  } else if (/ENOENT|no such file|Sheet .* not found|JSON\.parse|Unexpected token/i.test(combined)) {
    category = 'Test Data / File Error';
    suggestion = 'Verify the referenced JSON/Excel/JS test data file path and schema under tests/TestData/.';
  } else if (/Target closed|Browser has been closed|Context closed|crashed/i.test(combined)) {
    category = 'Browser Crash / Closed';
    suggestion = 'Check browser memory/timeout settings or unhandled popup closing the active page/context.';
  } else if (/TypeError|ReferenceError|SyntaxError/i.test(combined)) {
    category = 'JavaScript / Runtime Error';
    suggestion = 'Inspect the stack trace line number for null/undefined values or missing imports.';
  }

  return {
    category,
    summary,
    suggestion,
    failedStepKeyword: failedStep?.keyword || '',
    failedStepText: failedStep?.text || '',
    failedStepLine: failedStep?.line || record.scenarioLine || '-',
    errorMessage: errorMsg,
    stackTrace,
  };
}

class ExtentReport {
  constructor(rootDir) {
    this.rootDir = rootDir;
    this.reportsDir = path.join(rootDir, 'reports');
    this.stateDir = path.join(this.reportsDir, '.state');
    this.recordsDir = path.join(this.stateDir, 'records');
    this.legacyHistoryFile = path.join(this.stateDir, 'history.json');
    this.screenshotsDir = path.join(this.reportsDir, 'screenshots');
    this.videosDir = path.join(this.reportsDir, 'videos');
    this.ensureStructure();
  }

  ensureStructure() {
    fs.mkdirSync(this.reportsDir, { recursive: true });
    fs.mkdirSync(this.stateDir, { recursive: true });
    fs.mkdirSync(this.recordsDir, { recursive: true });
    fs.mkdirSync(this.screenshotsDir, { recursive: true });
    fs.mkdirSync(this.videosDir, { recursive: true });
    for (const folder of FEATURE_FOLDERS) {
      fs.mkdirSync(path.join(this.reportsDir, folder), { recursive: true });
    }
  }

  writeFileAtomic(targetPath, content) {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2, 8)}.tmp`;
    fs.writeFileSync(tmpPath, content, 'utf8');
    try {
      fs.renameSync(tmpPath, targetPath);
    } catch {
      // Windows NTFS fallback when another parallel worker momentarily holds the target file handle
      fs.writeFileSync(targetPath, content, 'utf8');
      fs.rmSync(tmpPath, { force: true });
    }
  }

  migrateLegacyHistoryIfNeeded() {
    try {
      if (!fs.existsSync(this.legacyHistoryFile)) return;
      const existingFiles = fs.readdirSync(this.recordsDir).filter((f) => f.endsWith('.json'));
      if (existingFiles.length > 0) return;
      const legacy = JSON.parse(fs.readFileSync(this.legacyHistoryFile, 'utf8'));
      if (!Array.isArray(legacy) || legacy.length === 0) return;
      for (const rec of legacy) {
        const key = rec.key || `${rec.featureFile || ''}::${rec.scenarioName || ''}::${rec.browser || 'chrome'}`;
        rec.key = key;
        this.saveRecord(rec);
      }
    } catch {
      // Ignore corrupt legacy history
    }
  }

  saveRecord(record) {
    fs.mkdirSync(this.recordsDir, { recursive: true });
    const filePath = path.join(this.recordsDir, `${hashKey(record.key)}.json`);
    this.writeFileAtomic(filePath, JSON.stringify(record, null, 2));
  }

  loadHistory() {
    this.migrateLegacyHistoryIfNeeded();
    const map = new Map();
    try {
      if (!fs.existsSync(this.recordsDir)) return [];
      const files = fs.readdirSync(this.recordsDir).filter((f) => f.endsWith('.json'));
      for (const file of files) {
        try {
          const parsed = JSON.parse(fs.readFileSync(path.join(this.recordsDir, file), 'utf8'));
          if (!parsed || typeof parsed !== 'object') continue;
          const key =
            parsed.key || `${parsed.featureFile || ''}::${parsed.scenarioName || ''}::${parsed.browser || 'chrome'}`;
          const prev = map.get(key);
          if (!prev || (parsed.executedAtIso || '') >= (prev.executedAtIso || '')) {
            map.set(key, { ...parsed, key });
          }
        } catch {
          // Skip partially-written/corrupt record file
        }
      }
    } catch {
      return [];
    }

    return [...map.values()].sort((a, b) => {
      const folderCmp = String(a.featureFolder || '').localeCompare(String(b.featureFolder || ''));
      if (folderCmp !== 0) return folderCmp;
      const featCmp = String(a.featureFile || '').localeCompare(String(b.featureFile || ''));
      if (featCmp !== 0) return featCmp;
      const tcCmp = String(a.testCaseId || a.scenarioName || '').localeCompare(
        String(b.testCaseId || b.scenarioName || '')
      );
      if (tcCmp !== 0) return tcCmp;
      return String(a.browser || '').localeCompare(String(b.browser || ''));
    });
  }

  // Resolves screenshots/videos relative to reports/ (supports root screenshots/ & recordings/ AND reports/screenshots/ & reports/videos/)
  resolveMediaPaths(pathsList = []) {
    const seen = new Set();
    const result = [];
    for (const src of pathsList) {
      if (!src) continue;
      const candidates = path.isAbsolute(src)
        ? [src]
        : [path.resolve(this.rootDir, src), path.resolve(this.reportsDir, src)];
      const found = candidates.find((p) => fs.existsSync(p));
      if (!found) continue;
      const relFromReports = path.relative(this.reportsDir, found).replace(/\\/g, '/');
      if (!seen.has(relFromReports)) {
        seen.add(relFromReports);
        result.push(relFromReports);
      }
    }
    return result;
  }

  normalizeRecord(reportRecord) {
    const featureFolder = extractFeatureFolder(reportRecord.featureFile);
    const status = normalizeStatus(reportRecord.status);
    const browser = String(reportRecord.browser || process.env.BROWSER || 'chrome').toLowerCase().trim();
    const scenarioName = reportRecord.scenarioName || 'Unnamed Scenario';
    const testCaseId = reportRecord.testCaseId || '';
    const screenshots = this.resolveMediaPaths(reportRecord.screenshots || []);
    const videos = this.resolveMediaPaths(reportRecord.recordings || reportRecord.videos || []);
    const now = new Date();
    const rawError = stripAnsi(reportRecord.errorMessage || reportRecord.failedStep?.errorMessage || '');
    const rawStack = stripAnsi(reportRecord.stackTrace || reportRecord.failedStep?.stackTrace || '');

    const normalized = {
      key: `${reportRecord.featureFile || ''}::${scenarioName}::${browser}`,
      runId: reportRecord.runId || process.env.EVIDENCE_RUN_ID || '',
      scope: process.env.REPORT_SCOPE || reportRecord.scope || '',
      testCaseId,
      scenarioName,
      featureName: reportRecord.featureName || 'Unnamed Feature',
      featureFile: reportRecord.featureFile || '',
      featureFolder,
      scenarioLine: reportRecord.scenarioLine || '',
      tags: Array.isArray(reportRecord.tags) ? reportRecord.tags : [],
      tester: reportRecord.tester || process.env.TESTER_NAME || DEFAULT_TESTER_BY_FOLDER[featureFolder] || 'Team',
      browser,
      status,
      durationMs: Number(reportRecord.durationMs) || 0,
      executedAtIso: now.toISOString(),
      executedAt: reportRecord.startedAtIst || formatDisplayTimestamp(now),
      errorMessage: rawError,
      stackTrace: rawStack,
      failedStep: reportRecord.failedStep || null,
      steps: Array.isArray(reportRecord.steps) ? reportRecord.steps : [],
      testDataRows: Array.isArray(reportRecord.testDataRows) ? reportRecord.testDataRows : [],
      screenshots,
      videos,
    };

    if (normalized.status === 'failed') {
      normalized.failureAnalysis = analyzeFailure(normalized);
    }

    return normalized;
  }

  recordAndUpdate(reportRecord) {
    this.ensureStructure();
    const normalizedRecord = this.normalizeRecord(reportRecord);
    this.saveRecord(normalizedRecord);

    const history = this.loadHistory();
    this.writeCombinedReports(history);
    this.writeModuleReports(history, normalizedRecord.featureFolder);
    this.writeIndividualReport(history, normalizedRecord);
    this.writeScopedReportsIfConfigured(history, normalizedRecord);
  }

  rebuildAllReports({ scope = process.env.REPORT_SCOPE || '' } = {}) {
    this.ensureStructure();
    const history = this.loadHistory();
    this.writeCombinedReports(history);

    for (const folder of FEATURE_FOLDERS) {
      this.writeModuleReports(history, folder);
    }
    const extraFolders = [...new Set(history.map((r) => r.featureFolder))].filter(
      (f) => f && !FEATURE_FOLDERS.includes(f)
    );
    for (const folder of extraFolders) {
      this.writeModuleReports(history, folder);
    }

    if (scope) {
      this.writeScopedReports(history, scope);
    }
    return history;
  }

  /**
   * Builds a valid Cucumber JSON array from normalized records so standard JSON viewers & tools work seamlessly.
   */
  buildCucumberJson(records) {
    const byFeature = new Map();
    for (const r of records) {
      const featureKey = `${r.featureFolder}::${r.featureFile || r.featureName}`;
      if (!byFeature.has(featureKey)) {
        byFeature.set(featureKey, {
          description: `Module: ${r.featureFolder}`,
          id: sanitizeFileName(r.featureName, 'feature').toLowerCase(),
          keyword: 'Feature',
          line: 1,
          name: r.featureName,
          tags: [],
          uri: r.featureFile || `BDD/features/${r.featureFolder}/${sanitizeFileName(r.featureName)}.feature`,
          elements: [],
        });
      }
      const feature = byFeature.get(featureKey);
      const steps = (r.steps || []).map((st, idx) => ({
        keyword: `${st.keyword || 'Step'} `,
        line: Number(st.line) || Number(r.scenarioLine) || idx + 1,
        name: st.text || '',
        result: {
          status: normalizeStatus(st.status),
          duration: Math.round((Number(st.durationMs) || 0) * 1e6),
          ...(st.errorMessage ? { error_message: stripAnsi(st.errorMessage) } : {}),
        },
      }));

      feature.elements.push({
        description: `Browser: ${r.browser} | Tester: ${r.tester} | Executed: ${r.executedAt}`,
        id: sanitizeFileName(`${r.featureName}-${r.scenarioName}-${r.browser}`, 'scenario').toLowerCase(),
        keyword: 'Scenario',
        line: Number(r.scenarioLine) || 1,
        name: `${r.scenarioName} [${r.browser}]`,
        tags: [
          ...(r.tags || []).map((t) => ({ name: t.startsWith('@') ? t : `@${t}`, line: Number(r.scenarioLine) || 1 })),
          { name: `@browser_${sanitizeFileName(r.browser)}`, line: Number(r.scenarioLine) || 1 },
          { name: `@module_${sanitizeFileName(r.featureFolder)}`, line: Number(r.scenarioLine) || 1 },
        ],
        type: 'scenario',
        meta: {
          testCaseId: r.testCaseId,
          module: r.featureFolder,
          browser: r.browser,
          tester: r.tester,
          status: r.status,
          durationMs: r.durationMs,
          executedAt: r.executedAt,
          screenshots: r.screenshots,
          videos: r.videos,
          ...(r.failureAnalysis ? { failureAnalysis: r.failureAnalysis } : {}),
        },
        steps,
      });
    }
    return [...byFeature.values()];
  }

  /**
   * Writes the 4 combined reports directly at reports/ root (all 5 modules + all browsers):
   *   1. combined-cucumber-report.html  (HTML Report)
   *   2. combined-cucumber-report.json  (JSON Report - valid Cucumber JSON)
   *   3. extent-report.html             (Extent Report - dark dashboard, all statuses)
   *   4. custom-failed-report.html      (Customised Failed-ONLY Report - NO passed cases)
   *      (+ custom-report.html alias pointing to Failed-ONLY customised report)
   */
  writeCombinedReports(history) {
    const scopeLabel = process.env.REPORT_SCOPE || 'Full Combined Suite (All 5 Modules)';
    const cucumberJson = this.buildCucumberJson(history);

    // 1. Combined HTML report (leaving Cucumber's streaming reports/cucumber-report.html untouched)
    const htmlReport = this.renderSimpleHtmlReport({
      title: 'Edureka — Combined BDD HTML Report',
      subtitle: 'All 5 Modules & Cross-Browser Execution Summary',
      records: history,
      relPrefix: '',
      scopeLabel,
    });
    this.writeFileAtomic(path.join(this.reportsDir, 'combined-cucumber-report.html'), htmlReport);

    // 2. Combined JSON report (valid Cucumber JSON array; leaving Cucumber's native reports/cucumber-report.json untouched)
    this.writeFileAtomic(
      path.join(this.reportsDir, 'combined-cucumber-report.json'),
      JSON.stringify(cucumberJson, null, 2)
    );

    // 3. Combined Extent Report (ALL scenarios — Passed, Failed, Skipped)
    const extentHtml = this.renderDashboardHtml({
      title: 'Edureka — Combined Extent Report',
      subtitle: 'All 5 Modules • Cross-Browser & Parallel Execution Dashboard',
      records: history,
      relPrefix: '',
      failedOnly: false,
      scopeLabel,
      showModuleFilter: true,
    });
    this.writeFileAtomic(path.join(this.reportsDir, 'extent-report.html'), extentHtml);

    // 4. Combined Customised Failed-ONLY Report (ZERO passed test cases inside!)
    const failedHtml = this.renderDashboardHtml({
      title: 'Edureka — Customised Failed Test Cases Report',
      subtitle: 'Failed-Only Root Cause Analysis Across All 5 Modules & Browsers',
      records: history,
      relPrefix: '',
      failedOnly: true,
      scopeLabel,
      showModuleFilter: true,
      emptyMessage: '0 Failed Test Cases! All executed scenarios across the suite passed.',
    });
    this.writeFileAtomic(path.join(this.reportsDir, 'custom-failed-report.html'), failedHtml);
    this.writeFileAtomic(path.join(this.reportsDir, 'custom-report.html'), failedHtml);
  }

  /**
   * Writes the 4 module reports inside reports/<Module>/:
   *   1. cucumber-report.html
   *   2. cucumber-report.json
   *   3. extent-report.html
   *   4. custom-failed-report.html
   */
  writeModuleReports(history, folderName) {
    const folderDir = path.join(this.reportsDir, folderName);
    fs.mkdirSync(folderDir, { recursive: true });
    const moduleRecords = history.filter((r) => r.featureFolder === folderName);
    const scopeLabel = `${folderName} Module`;

    // 1. Module HTML report
    const htmlReport = this.renderSimpleHtmlReport({
      title: `Edureka — ${folderName} HTML Report`,
      subtitle: `Module Execution Summary (${moduleRecords.length} record(s))`,
      records: moduleRecords,
      relPrefix: '../',
      scopeLabel,
    });
    this.writeFileAtomic(path.join(folderDir, 'cucumber-report.html'), htmlReport);

    // 2. Module JSON report (valid Cucumber JSON schema)
    const moduleJson = this.buildCucumberJson(moduleRecords);
    this.writeFileAtomic(path.join(folderDir, 'cucumber-report.json'), JSON.stringify(moduleJson, null, 2));

    // 3. Module Extent Report (All statuses)
    const extentHtml = this.renderDashboardHtml({
      title: `Edureka — ${folderName} Extent Report`,
      subtitle: `Module: ${folderName} • All Executed Scenarios & Browsers`,
      records: moduleRecords,
      relPrefix: '../',
      failedOnly: false,
      scopeLabel,
      fallbackFolder: folderName,
      showModuleFilter: false,
      emptyMessage: `No scenarios executed yet for ${folderName}.`,
    });
    this.writeFileAtomic(path.join(folderDir, 'extent-report.html'), extentHtml);

    // 4. Module Customised Failed-ONLY Report (ZERO passed test cases inside!)
    const failedHtml = this.renderDashboardHtml({
      title: `Edureka — ${folderName} Customised Failed Report`,
      subtitle: `Module: ${folderName} • Failed-Only Root Cause Report`,
      records: moduleRecords,
      relPrefix: '../',
      failedOnly: true,
      scopeLabel,
      fallbackFolder: folderName,
      showModuleFilter: false,
      emptyMessage: `0 Failed Test Cases in ${folderName}! All executed scenarios passed.`,
    });
    this.writeFileAtomic(path.join(folderDir, 'custom-failed-report.html'), failedHtml);
  }

  /**
   * Writes a standalone per-test-case report inside reports/<Module>/<TC_ID>_<Scenario>.html
   * accumulating across all browsers executed for that specific scenario/test case.
   */
  writeIndividualReport(history, currentRecord) {
    const folderDir = path.join(this.reportsDir, currentRecord.featureFolder);
    fs.mkdirSync(folderDir, { recursive: true });

    const baseName = sanitizeFileName(
      currentRecord.testCaseId && currentRecord.testCaseId !== 'SCENARIO'
        ? `${currentRecord.testCaseId}_${currentRecord.scenarioName}`
        : currentRecord.scenarioName,
      'TestCase'
    );
    const filePath = path.join(folderDir, `${baseName}.html`);

    const matchingRecords = history.filter(
      (r) =>
        r.featureFile === currentRecord.featureFile &&
        r.scenarioName === currentRecord.scenarioName
    );

    const html = this.renderDashboardHtml({
      title: `${currentRecord.scenarioName} — Test Case Report`,
      subtitle: `Module: ${currentRecord.featureFolder} • Feature: ${currentRecord.featureName} • Scoped Single TC Report`,
      records: matchingRecords,
      relPrefix: '../',
      failedOnly: false,
      scopeLabel: currentRecord.testCaseId || currentRecord.scenarioName,
      fallbackFolder: currentRecord.featureFolder,
      showModuleFilter: false,
    });
    this.writeFileAtomic(filePath, html);
  }

  writeScopedReportsIfConfigured(history, currentRecord) {
    const scope = (process.env.REPORT_SCOPE || '').trim();
    if (!scope) return;
    this.writeScopedReports(history, scope, currentRecord?.runId || '');
  }

  /**
   * Generates reports/<scope>-custom-report.html and reports/<scope>-custom-failed-report.html
   * containing only records matching that scope (by REPORT_SCOPE tag/runId/module/TC ID),
   * never falsely marking unexecuted test cases as passed or failed.
   */
  writeScopedReports(history, rawScope, runId = '') {
    const scope = sanitizeFileName(rawScope, 'scoped');
    const needle = rawScope.toLowerCase();

    let scopedRecords = history.filter((r) => {
      if (runId && r.runId === runId) return true;
      if ((r.scope || '').toLowerCase() === needle) return true;
      if ((r.testCaseId || '').toLowerCase().includes(needle)) return true;
      if ((r.scenarioName || '').toLowerCase().includes(needle)) return true;
      if ((r.featureFolder || '').toLowerCase() === needle) return true;
      if ((r.featureFile || '').toLowerCase().includes(needle)) return true;
      if ((r.tags || []).some((t) => t.toLowerCase().includes(needle))) return true;
      return false;
    });

    const failedHtml = this.renderDashboardHtml({
      title: `Edureka — Scoped Failed Report (${rawScope})`,
      subtitle: `Scope: ${rawScope} • Failed-Only Root Cause Report (${scopedRecords.length} scenario(s) in scope)`,
      records: scopedRecords,
      relPrefix: '',
      failedOnly: true,
      scopeLabel: rawScope,
      showModuleFilter: true,
      emptyMessage:
        scopedRecords.length === 0
          ? `No executed test cases matched scope "${rawScope}". Unexecuted tests are not marked as passed/failed.`
          : `0 Failed Test Cases in scope "${rawScope}"! All executed tests in this scope passed.`,
    });
    this.writeFileAtomic(path.join(this.reportsDir, `${scope}-custom-failed-report.html`), failedHtml);
    this.writeFileAtomic(path.join(this.reportsDir, `${scope}-custom-report.html`), failedHtml);
  }

  /**
   * Lightweight clean HTML report for module & combined cucumber-report.html.
   */
  renderSimpleHtmlReport({ title, subtitle, records, relPrefix = '', scopeLabel = '' }) {
    const total = records.length;
    const passed = records.filter((r) => r.status === 'passed').length;
    const failed = records.filter((r) => r.status === 'failed').length;
    const skipped = records.filter((r) => r.status === 'skipped').length;
    const totalMs = records.reduce((s, r) => s + (r.durationMs || 0), 0);

    const rows = records
      .map((r, i) => {
        const stepsHtml = (r.steps || [])
          .map(
            (st) =>
              `<div class="step st-${normalizeStatus(st.status)}"><b>${escapeHtml(st.keyword || 'Step')}</b> ${escapeHtml(
                st.text || ''
              )} <span class="muted">(${escapeHtml(formatDuration(st.durationMs))})</span>${
                st.errorMessage
                  ? `<pre class="err">${escapeHtml(stripAnsi(st.errorMessage))}</pre>`
                  : ''
              }</div>`
          )
          .join('');
        const media = [
          ...(r.screenshots || []).map(
            (s) => `<a href="${escapeHtml(encodeURI(relPrefix + s))}" target="_blank">Screenshot</a>`
          ),
          ...(r.videos || []).map(
            (v) => `<a href="${escapeHtml(encodeURI(relPrefix + v))}" target="_blank">Video (${escapeHtml(path.basename(v))})</a>`
          ),
        ].join(' · ');

        return `<details class="item s-${r.status}" ${r.status === 'failed' ? 'open' : ''}>
          <summary>
            <span class="pill p-${r.status}">${r.status.toUpperCase()}</span>
            <strong>${i + 1}. ${escapeHtml(r.scenarioName)}</strong>
            <span class="muted"> [${escapeHtml(r.featureFolder)} | ${escapeHtml(r.browser)} | ${escapeHtml(formatDuration(r.durationMs))}]</span>
          </summary>
          <div class="body">
            <div class="meta">Feature: ${escapeHtml(r.featureName)} (${escapeHtml(r.featureFile)}:${escapeHtml(r.scenarioLine || '-')}) · Executed: ${escapeHtml(r.executedAt)}</div>
            ${stepsHtml || '<div class="muted">No step details recorded.</div>'}
            ${r.errorMessage ? `<pre class="err">${escapeHtml(r.errorMessage)}</pre>` : ''}
            ${media ? `<div class="media">${media}</div>` : ''}
          </div>
        </details>`;
      })
      .join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: 'Segoe UI', system-ui, sans-serif; margin: 0; padding: 24px; background: #f8fafc; color: #0f172a; }
    .wrap { max-width: 1200px; margin: 0 auto; }
    h1 { margin: 0 0 4px; font-size: 22px; }
    .sub { color: #475569; font-size: 13px; margin-bottom: 16px; }
    .stats { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
    .stat { background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 14px; font-size: 13px; }
    .item { background: #fff; border: 1px solid #cbd5e1; border-left: 4px solid #cbd5e1; border-radius: 8px; margin-bottom: 10px; }
    .item.s-passed { border-left-color: #16a34a; }
    .item.s-failed { border-left-color: #dc2626; }
    .item.s-skipped { border-left-color: #d97706; }
    summary { padding: 12px 14px; cursor: pointer; font-size: 14px; list-style: none; }
    .body { padding: 0 14px 12px; border-top: 1px solid #e2e8f0; }
    .meta { font-size: 12px; color: #475569; margin: 8px 0; }
    .pill { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; margin-right: 6px; }
    .p-passed { background: #dcfce7; color: #166534; }
    .p-failed { background: #fee2e2; color: #991b1b; }
    .p-skipped { background: #fef3c7; color: #92400e; }
    .step { padding: 4px 8px; border-left: 3px solid #cbd5e1; margin: 4px 0; font-size: 13px; background: #f8fafc; }
    .step.st-passed { border-left-color: #16a34a; }
    .step.st-failed { border-left-color: #dc2626; background: #fef2f2; }
    .step.st-skipped { border-left-color: #d97706; }
    .err { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; border-radius: 6px; padding: 8px; font-size: 12px; white-space: pre-wrap; overflow-x: auto; }
    .media { margin-top: 8px; font-size: 12.5px; }
    .media a { color: #0284c7; margin-right: 6px; }
    .muted { color: #64748b; font-size: 12px; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>${escapeHtml(title)}</h1>
    <div class="sub">${escapeHtml(subtitle)} • Scope: ${escapeHtml(scopeLabel)} • Updated: ${escapeHtml(formatDisplayTimestamp())}</div>
    <div class="stats">
      <div class="stat"><b>Total:</b> ${total}</div>
      <div class="stat"><b>Passed:</b> ${passed}</div>
      <div class="stat"><b>Failed:</b> ${failed}</div>
      <div class="stat"><b>Skipped:</b> ${skipped}</div>
      <div class="stat"><b>Duration:</b> ${escapeHtml(formatDuration(totalMs))}</div>
    </div>
    ${rows || '<div class="stat">No executed test cases recorded yet.</div>'}
  </div>
</body>
</html>`;
  }

  /**
   * Dark modern Extent-style dashboard used for both:
   *   - extent-report.html (failedOnly = false: shows All scenarios)
   *   - custom-failed-report.html / custom-report.html (failedOnly = true: STRICTLY Failed-ONLY, ZERO passed cards!)
   */
  renderDashboardHtml({
    title,
    subtitle,
    records,
    relPrefix = '',
    failedOnly = false,
    scopeLabel = 'All',
    fallbackFolder = '',
    showModuleFilter = true,
    emptyMessage = 'No test cases recorded yet.',
  }) {
    const allTotal = records.length;
    const allPassed = records.filter((r) => r.status === 'passed').length;
    const allFailed = records.filter((r) => r.status === 'failed').length;
    const allSkipped = records.filter((r) => r.status === 'skipped').length;
    const passRate = allTotal > 0 ? ((allPassed / allTotal) * 100).toFixed(1) : '0.0';
    const failPct = allTotal > 0 ? ((allFailed / allTotal) * 100).toFixed(1) : '0';
    const skipPct = allTotal > 0 ? ((allSkipped / allTotal) * 100).toFixed(1) : '0';
    const passPct = allTotal > 0 ? ((allPassed / allTotal) * 100).toFixed(1) : '0';
    const totalDurationMs = records.reduce((sum, r) => sum + (r.durationMs || 0), 0);

    // Strictly exclude ALL passed (and skipped) records when generating Failed-Only Customised Report
    const visibleRecords = failedOnly ? records.filter((r) => r.status === 'failed') : records;

    const browsers = [...new Set(records.map((r) => r.browser).filter(Boolean))];
    const browserBadge = browsers.length > 0 ? browsers.join(', ') : process.env.BROWSER || 'chrome';
    const modules = [...new Set(visibleRecords.map((r) => r.featureFolder).filter(Boolean))];
    const testerName = resolveTesterName(records, fallbackFolder);

    const browserRows = browsers
      .map((b) => {
        const bRecs = records.filter((r) => r.browser === b);
        const bPass = bRecs.filter((r) => r.status === 'passed').length;
        const bFail = bRecs.filter((r) => r.status === 'failed').length;
        const bSkip = bRecs.filter((r) => r.status === 'skipped').length;
        const bPct = bRecs.length > 0 ? Math.round((bPass / bRecs.length) * 100) : 0;
        return `<div class="bd-row">
          <div class="bd-name"><span class="dot dot-browser"></span>${escapeHtml(b.toUpperCase())}</div>
          <div class="bd-bar-wrap"><div class="bd-bar" style="width:${bPct}%"></div></div>
          <div class="bd-stats">Total: <b>${bRecs.length}</b> · <span class="c-pass">Pass: ${bPass}</span> · <span class="c-fail">Fail: ${bFail}</span> · <span class="c-skip">Skip: ${bSkip}</span></div>
        </div>`;
      })
      .join('');

    const moduleRows = FEATURE_FOLDERS.map((m) => {
      const mRecs = records.filter((r) => r.featureFolder === m);
      if (mRecs.length === 0 && !showModuleFilter) return '';
      const mPass = mRecs.filter((r) => r.status === 'passed').length;
      const mFail = mRecs.filter((r) => r.status === 'failed').length;
      const mSkip = mRecs.filter((r) => r.status === 'skipped').length;
      return `<div class="mod-chip">
        <div class="mod-name">${escapeHtml(m)}</div>
        <div class="mod-counts"><span class="c-pass">${mPass}P</span> / <span class="c-fail">${mFail}F</span> / <span class="c-skip">${mSkip}S</span></div>
      </div>`;
    })
      .filter(Boolean)
      .join('');

    const cardsHtml =
      visibleRecords.length === 0
        ? `<div class="empty-card ${failedOnly ? 'empty-ok' : ''}">
            <div class="empty-icon">${failedOnly ? '✓' : 'i'}</div>
            <div>${escapeHtml(emptyMessage)}</div>
          </div>`
        : visibleRecords
            .map((r, idx) => {
              const fa = r.status === 'failed' ? r.failureAnalysis || analyzeFailure(r) : null;

              const failureBoxHtml = fa
                ? `<div class="failure-box">
                    <div class="failure-head">
                      <span class="fail-cat">${escapeHtml(fa.category)}</span>
                      <span class="fail-loc">Failed Step: <code>${escapeHtml(fa.failedStepKeyword || 'Step')} ${escapeHtml(
                        fa.failedStepText || 'N/A'
                      )}</code> (Line ${escapeHtml(fa.failedStepLine)})</span>
                    </div>
                    <div class="fail-why"><strong>Why it failed:</strong> ${escapeHtml(fa.summary)}</div>
                    <div class="fail-fix"><strong>Suggested Action:</strong> ${escapeHtml(fa.suggestion)}</div>
                    ${
                      fa.errorMessage || fa.stackTrace
                        ? `<details class="trace-wrap" open>
                            <summary>How it failed — Error Message &amp; Stack Trace</summary>
                            <pre class="error-pre">${escapeHtml(fa.errorMessage)}${
                              fa.stackTrace && !fa.errorMessage.includes(fa.stackTrace.slice(0, 40))
                                ? `\n\n${escapeHtml(fa.stackTrace)}`
                                : ''
                            }</pre>
                          </details>`
                        : ''
                    }
                  </div>`
                : '';

              const stepsHtml =
                r.steps && r.steps.length > 0
                  ? `<div class="section-title">Step-by-Step Execution (${r.steps.length})</div>
                    <table class="steps-table">
                      <thead>
                        <tr><th>#</th><th>Keyword</th><th>Step</th><th>Line</th><th>Status</th><th>Duration</th></tr>
                      </thead>
                      <tbody>
                        ${r.steps
                          .map((st, sIdx) => {
                            const stNorm = normalizeStatus(st.status);
                            return `<tr class="step-row st-${stNorm}">
                              <td>${sIdx + 1}</td>
                              <td><span class="kw kw-${escapeHtml(String(st.keyword || 'step').toLowerCase().trim())}">${escapeHtml(
                                st.keyword || 'Step'
                              )}</span></td>
                              <td>${escapeHtml(st.text || '')}${
                                st.errorMessage
                                  ? `<div class="step-err">${escapeHtml(stripAnsi(st.errorMessage).split(/\r?\n/)[0])}</div>`
                                  : ''
                              }</td>
                              <td>${escapeHtml(st.line || '-')}</td>
                              <td><span class="mini-badge badge-${stNorm}">${stNorm.toUpperCase()}</span></td>
                              <td class="dur-cell">${escapeHtml(formatDuration(st.durationMs))}</td>
                            </tr>`;
                          })
                          .join('')}
                      </tbody>
                    </table>`
                  : `<div class="section-title">Step-by-Step Execution</div><div class="muted-note">No step timing details recorded for this execution.</div>`;

              const shotsHtml =
                r.screenshots && r.screenshots.length > 0
                  ? `<div class="attachments">
                      <div class="section-title">Screenshots (${r.screenshots.length})</div>
                      <div class="shot-grid">${r.screenshots
                        .map(
                          (s) =>
                            `<a class="shot-card" href="${escapeHtml(encodeURI(relPrefix + s))}" target="_blank">
                              <img src="${escapeHtml(encodeURI(relPrefix + s))}" alt="${escapeHtml(path.basename(s))}" loading="lazy" />
                              <span>${escapeHtml(path.basename(s))}</span>
                            </a>`
                        )
                        .join('')}</div>
                    </div>`
                  : '';

              const videosHtml =
                r.videos && r.videos.length > 0
                  ? `<div class="attachments">
                      <div class="section-title">Video Recordings (.webm)</div>
                      <div class="video-list">${r.videos
                        .map(
                          (v) =>
                            `<div class="video-item">
                              <a class="video-link" href="${escapeHtml(encodeURI(relPrefix + v))}" target="_blank">▶ ${escapeHtml(
                                path.basename(v)
                              )}</a>
                              <details class="video-player-wrap">
                                <summary>Inline Preview</summary>
                                <video controls preload="metadata" src="${escapeHtml(encodeURI(relPrefix + v))}"></video>
                              </details>
                            </div>`
                        )
                        .join('')}</div>
                    </div>`
                  : '';

              const tagsHtml =
                r.tags && r.tags.length > 0
                  ? `<div class="tags-row">${r.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>`
                  : '';

              return `<details class="card status-${r.status}" data-status="${r.status}" data-module="${escapeHtml(
                r.featureFolder
              )}" data-browser="${escapeHtml(r.browser)}" ${failedOnly || r.status === 'failed' ? 'open' : ''}>
                <summary class="card-header">
                  <div class="card-head-left">
                    <span class="badge badge-${r.status}">${r.status.toUpperCase()}</span>
                    ${r.testCaseId ? `<span class="tc-pill">${escapeHtml(r.testCaseId)}</span>` : ''}
                    <span class="card-title">${idx + 1}. ${escapeHtml(r.scenarioName)}</span>
                    <div class="card-sub">
                      Module: <strong>${escapeHtml(r.featureFolder)}</strong>
                      · Feature: ${escapeHtml(r.featureName)}
                      · Browser: <strong>${escapeHtml(r.browser.toUpperCase())}</strong>
                      · Tester: ${escapeHtml(r.tester || testerName)}
                      · Executed: ${escapeHtml(r.executedAt)}
                    </div>
                  </div>
                  <div class="dur-pill">${escapeHtml(formatDuration(r.durationMs))}</div>
                </summary>
                <div class="card-body">
                  ${tagsHtml}
                  ${failureBoxHtml}
                  ${stepsHtml}
                  ${shotsHtml}
                  ${videosHtml}
                </div>
              </details>`;
            })
            .join('');

    const moduleFilterButtons =
      showModuleFilter && modules.length > 1
        ? `<div class="filter-group">
            <span class="filter-label">Module:</span>
            <button class="btn mod-btn active" onclick="setFilter('module', 'all', this)">All</button>
            ${modules
              .map(
                (m) =>
                  `<button class="btn mod-btn" onclick="setFilter('module', '${escapeHtml(m)}', this)">${escapeHtml(m)}</button>`
              )
              .join('')}
          </div>`
        : '';

    const browserFilterButtons =
      browsers.length > 1
        ? `<div class="filter-group">
            <span class="filter-label">Browser:</span>
            <button class="btn br-btn active" onclick="setFilter('browser', 'all', this)">All</button>
            ${browsers
              .map(
                (b) =>
                  `<button class="btn br-btn" onclick="setFilter('browser', '${escapeHtml(b)}', this)">${escapeHtml(
                    b.toUpperCase()
                  )}</button>`
              )
              .join('')}
          </div>`
        : '';

    const statusFilterButtons = failedOnly
      ? `<div class="failed-only-pill">FAILED-ONLY VIEW (${visibleRecords.length}) — Passed scenarios excluded</div>`
      : `<div class="filter-group">
          <span class="filter-label">Status:</span>
          <button class="btn st-btn active" onclick="setFilter('status', 'all', this)">All (${allTotal})</button>
          <button class="btn st-btn" onclick="setFilter('status', 'passed', this)">Passed (${allPassed})</button>
          <button class="btn st-btn" onclick="setFilter('status', 'failed', this)">Failed (${allFailed})</button>
          <button class="btn st-btn" onclick="setFilter('status', 'skipped', this)">Skipped (${allSkipped})</button>
        </div>`;

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    :root {
      --bg: #0b1120;
      --surface: #111827;
      --surface-2: #172033;
      --border: #263248;
      --text: #e2e8f0;
      --muted: #94a3b8;
      --pass: #22c55e;
      --fail: #ef4444;
      --skip: #f59e0b;
      --accent: #38bdf8;
    }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 24px; background: radial-gradient(circle at top right, #162238 0%, var(--bg) 52%); color: var(--text); font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; min-height: 100vh; }
    .container { max-width: 1340px; margin: 0 auto; }
    .hero { background: linear-gradient(135deg, #131d31 0%, #0f172a 100%); border: 1px solid var(--border); border-radius: 14px; padding: 22px 24px; margin-bottom: 16px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35); }
    .hero h1 { margin: 0 0 6px; font-size: 22px; color: #f8fafc; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .hero p { margin: 0 0 14px; color: var(--muted); font-size: 13px; }
    .mode-badge { font-size: 11px; padding: 3px 9px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.4px; }
    .mode-failed { background: rgba(239,68,68,0.18); color: #fca5a5; border: 1px solid rgba(239,68,68,0.45); }
    .mode-extent { background: rgba(56,189,248,0.16); color: #7dd3fc; border: 1px solid rgba(56,189,248,0.4); }
    .env-badges { display: flex; flex-wrap: wrap; gap: 8px; }
    .env-badge { background: rgba(15, 23, 42, 0.85); border: 1px solid var(--border); border-radius: 8px; padding: 5px 10px; font-size: 12px; color: #cbd5e1; }
    .env-badge b { color: var(--accent); font-weight: 600; margin-right: 4px; }
    .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 14px; }
    .metric { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 14px 16px; }
    .metric-label { font-size: 11px; text-transform: uppercase; color: var(--muted); font-weight: 600; letter-spacing: 0.4px; }
    .metric-val { font-size: 26px; font-weight: 700; margin-top: 5px; }
    .c-pass { color: var(--pass); } .c-fail { color: var(--fail); } .c-skip { color: var(--skip); } .c-accent { color: var(--accent); }
    .breakdown-bar { display: flex; height: 10px; border-radius: 999px; overflow: hidden; background: #1e293b; border: 1px solid var(--border); margin-bottom: 16px; }
    .seg-pass { background: var(--pass); } .seg-fail { background: var(--fail); } .seg-skip { background: var(--skip); }
    .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 12px; margin-bottom: 16px; }
    .panel { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 14px 16px; }
    .panel-title { font-size: 12px; text-transform: uppercase; letter-spacing: 0.4px; color: var(--muted); margin-bottom: 10px; font-weight: 600; }
    .bd-row { display: grid; grid-template-columns: 95px 1fr auto; gap: 10px; align-items: center; padding: 6px 0; border-bottom: 1px solid rgba(38,50,72,0.55); font-size: 12.5px; }
    .bd-row:last-child { border-bottom: none; }
    .bd-name { font-weight: 600; color: #f1f5f9; display: flex; align-items: center; gap: 6px; }
    .dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
    .dot-browser { background: var(--accent); }
    .bd-bar-wrap { height: 7px; border-radius: 999px; background: #1e293b; overflow: hidden; }
    .bd-bar { height: 100%; background: linear-gradient(90deg, #22c55e, #38bdf8); }
    .bd-stats { color: #cbd5e1; white-space: nowrap; }
    .mod-grid { display: flex; flex-wrap: wrap; gap: 8px; }
    .mod-chip { background: var(--surface-2); border: 1px solid var(--border); border-radius: 9px; padding: 8px 12px; min-width: 118px; }
    .mod-name { font-size: 12px; font-weight: 600; color: #f1f5f9; }
    .mod-counts { font-size: 12px; margin-top: 3px; }
    .toolbar { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 12px 14px; display: flex; gap: 12px; flex-wrap: wrap; align-items: center; justify-content: space-between; margin-bottom: 16px; }
    .filter-group { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
    .filter-label { font-size: 12px; color: var(--muted); font-weight: 600; margin-right: 2px; }
    .btn { background: var(--surface-2); color: #cbd5e1; border: 1px solid var(--border); border-radius: 8px; padding: 5px 10px; cursor: pointer; font-size: 12px; font-weight: 500; }
    .btn:hover { border-color: var(--accent); color: #f8fafc; }
    .btn.active { background: var(--accent); color: #0b1120; border-color: var(--accent); font-weight: 700; }
    .failed-only-pill { font-size: 12px; font-weight: 700; color: #fca5a5; background: rgba(239,68,68,0.14); border: 1px solid rgba(239,68,68,0.45); border-radius: 8px; padding: 6px 12px; }
    .search { background: #0f172a; color: #f8fafc; border: 1px solid var(--border); border-radius: 8px; padding: 7px 12px; min-width: 240px; font-size: 12.5px; }
    .card { background: var(--surface); border: 1px solid var(--border); border-left: 4px solid var(--border); border-radius: 12px; margin-bottom: 12px; overflow: hidden; }
    .card.status-passed { border-left-color: var(--pass); }
    .card.status-failed { border-left-color: var(--fail); }
    .card.status-skipped { border-left-color: var(--skip); }
    .card-header { list-style: none; display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; cursor: pointer; gap: 12px; }
    .card-header:hover { background: var(--surface-2); }
    .card-head-left { flex: 1; }
    .card-title { font-weight: 600; font-size: 15px; margin-left: 6px; color: #f8fafc; }
    .card-sub { font-size: 12px; color: var(--muted); margin-top: 5px; }
    .card-body { padding: 14px 18px 18px; border-top: 1px solid var(--border); background: #0e1626; }
    .badge, .mini-badge { font-size: 10.5px; font-weight: 700; padding: 3px 8px; border-radius: 999px; letter-spacing: 0.3px; }
    .badge-passed { background: rgba(34,197,94,0.16); color: #86efac; border: 1px solid rgba(34,197,94,0.4); }
    .badge-failed { background: rgba(239,68,68,0.18); color: #fca5a5; border: 1px solid rgba(239,68,68,0.45); }
    .badge-skipped { background: rgba(245,158,11,0.16); color: #fcd34d; border: 1px solid rgba(245,158,11,0.4); }
    .tc-pill { font-size: 11px; font-weight: 600; color: #bae6fd; background: rgba(56,189,248,0.14); border: 1px solid rgba(56,189,248,0.35); border-radius: 6px; padding: 2px 7px; margin-left: 6px; }
    .dur-pill { font-size: 12px; padding: 4px 10px; border-radius: 999px; background: var(--surface-2); color: #cbd5e1; border: 1px solid var(--border); white-space: nowrap; }
    .tags-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
    .tag { font-size: 11px; color: #94a3b8; background: #1e293b; border-radius: 6px; padding: 2px 7px; }
    .failure-box { background: rgba(127, 29, 29, 0.22); border: 1px solid rgba(239, 68, 68, 0.45); border-radius: 10px; padding: 12px 14px; margin-bottom: 14px; }
    .failure-head { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 8px; }
    .fail-cat { background: rgba(239, 68, 68, 0.3); color: #fecaca; font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 999px; text-transform: uppercase; }
    .fail-loc { font-size: 12px; color: #fed7aa; }
    .fail-loc code { background: rgba(15, 23, 42, 0.65); padding: 2px 6px; border-radius: 4px; color: #fde68a; }
    .fail-why { font-size: 13px; color: #fee2e2; margin-bottom: 4px; }
    .fail-fix { font-size: 12.5px; color: #cbd5e1; margin-bottom: 8px; }
    .trace-wrap summary { cursor: pointer; font-size: 12px; color: #fca5a5; font-weight: 600; margin-bottom: 6px; }
    .error-pre { background: #090d16; border: 1px solid rgba(239,68,68,0.35); border-radius: 8px; padding: 10px; color: #fecaca; font-size: 12px; white-space: pre-wrap; overflow-x: auto; max-height: 360px; margin: 0; }
    .section-title { font-size: 12px; text-transform: uppercase; letter-spacing: 0.4px; color: var(--accent); font-weight: 700; margin: 12px 0 8px; }
    .steps-table { width: 100%; border-collapse: collapse; font-size: 12.5px; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; overflow: hidden; }
    .steps-table th { text-align: left; background: #162033; color: var(--muted); font-size: 11px; text-transform: uppercase; padding: 8px 10px; border-bottom: 1px solid var(--border); }
    .steps-table td { padding: 7px 10px; border-bottom: 1px solid rgba(38,50,72,0.55); vertical-align: top; color: #e2e8f0; }
    .step-row.st-failed td { background: rgba(127, 29, 29, 0.2); }
    .step-err { margin-top: 4px; font-size: 11.5px; color: #fca5a5; font-family: ui-monospace, Consolas, monospace; }
    .kw { font-size: 11px; font-weight: 700; color: #7dd3fc; }
    .kw-before, .kw-after { color: #c4b5fd; }
    .dur-cell { white-space: nowrap; color: var(--muted); }
    .attachments { margin-top: 12px; }
    .shot-grid { display: flex; flex-wrap: wrap; gap: 10px; }
    .shot-card { display: flex; flex-direction: column; gap: 4px; text-decoration: none; color: #cbd5e1; font-size: 11px; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 6px; max-width: 240px; }
    .shot-card:hover { border-color: var(--accent); }
    .shot-card img { width: 224px; height: 132px; object-fit: cover; border-radius: 5px; background: #000; }
    .shot-card span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .video-list { display: flex; flex-direction: column; gap: 8px; }
    .video-item { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 8px 12px; }
    .video-link { color: var(--accent); text-decoration: none; font-weight: 600; font-size: 12.5px; }
    .video-player-wrap summary { cursor: pointer; font-size: 11.5px; color: var(--muted); margin-top: 4px; }
    .video-player-wrap video { width: 100%; max-width: 640px; margin-top: 8px; border-radius: 6px; border: 1px solid var(--border); }
    .empty-card { background: var(--surface); border: 1px dashed var(--border); border-radius: 12px; padding: 36px; text-align: center; color: var(--muted); font-size: 14px; }
    .empty-card.empty-ok { border-color: rgba(34,197,94,0.45); color: #86efac; }
    .empty-icon { font-size: 28px; margin-bottom: 8px; }
    .muted-note { color: var(--muted); font-size: 12.5px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="hero">
      <h1>
        ${escapeHtml(title)}
        <span class="mode-badge ${failedOnly ? 'mode-failed' : 'mode-extent'}">${failedOnly ? 'Failed-Only' : 'Full Extent'}</span>
      </h1>
      <p>${escapeHtml(subtitle)}</p>
      <div class="env-badges">
        <span class="env-badge"><b>Project:</b> ${escapeHtml(PROJECT_NAME)}</span>
        <span class="env-badge"><b>Tester:</b> ${escapeHtml(testerName)}</span>
        <span class="env-badge"><b>Browser:</b> ${escapeHtml(browserBadge)}</span>
        <span class="env-badge"><b>OS:</b> ${escapeHtml(os.type())} ${escapeHtml(os.release())}</span>
        <span class="env-badge"><b>Node:</b> ${escapeHtml(process.version)}</span>
        <span class="env-badge"><b>Scope:</b> ${escapeHtml(scopeLabel)}</span>
        <span class="env-badge"><b>Timestamp:</b> ${escapeHtml(formatDisplayTimestamp())}</span>
      </div>
    </div>

    <div class="metrics">
      <div class="metric"><div class="metric-label">Total Scenarios</div><div class="metric-val c-accent">${allTotal}</div></div>
      <div class="metric"><div class="metric-label">Passed</div><div class="metric-val c-pass">${allPassed}</div></div>
      <div class="metric"><div class="metric-label">Failed</div><div class="metric-val c-fail">${allFailed}</div></div>
      <div class="metric"><div class="metric-label">Skipped</div><div class="metric-val c-skip">${allSkipped}</div></div>
      <div class="metric"><div class="metric-label">Pass Rate</div><div class="metric-val">${escapeHtml(passRate)}%</div></div>
      <div class="metric"><div class="metric-label">Total Duration</div><div class="metric-val">${escapeHtml(formatDuration(totalDurationMs))}</div></div>
    </div>

    <div class="breakdown-bar" title="Passed ${passPct}% | Failed ${failPct}% | Skipped ${skipPct}%">
      <div class="seg-pass" style="width:${passPct}%"></div>
      <div class="seg-fail" style="width:${failPct}%"></div>
      <div class="seg-skip" style="width:${skipPct}%"></div>
    </div>

    <div class="grid-2">
      ${browserRows ? `<div class="panel"><div class="panel-title">Browser Breakdown</div>${browserRows}</div>` : ''}
      ${moduleRows ? `<div class="panel"><div class="panel-title">Module Breakdown (Passed / Failed / Skipped)</div><div class="mod-grid">${moduleRows}</div></div>` : ''}
    </div>

    <div class="toolbar">
      ${statusFilterButtons}
      ${moduleFilterButtons}
      ${browserFilterButtons}
      <input type="search" class="search" placeholder="Search TC ID, scenario, error, step..." oninput="setQuery(this.value)" />
    </div>

    <div id="cards">${cardsHtml}</div>
  </div>

  <script>
    const state = { status: 'all', module: 'all', browser: 'all', query: '' };
    function applyFilters() {
      document.querySelectorAll('.card').forEach((card) => {
        const st = card.getAttribute('data-status') || '';
        const mod = card.getAttribute('data-module') || '';
        const br = card.getAttribute('data-browser') || '';
        const txt = card.textContent.toLowerCase();
        const okStatus = state.status === 'all' || st === state.status;
        const okMod = state.module === 'all' || mod === state.module;
        const okBr = state.browser === 'all' || br === state.browser;
        const okQ = !state.query || txt.includes(state.query);
        card.style.display = okStatus && okMod && okBr && okQ ? '' : 'none';
      });
    }
    function setFilter(kind, value, btn) {
      state[kind] = value;
      const cls = kind === 'status' ? '.st-btn' : kind === 'module' ? '.mod-btn' : '.br-btn';
      document.querySelectorAll(cls).forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      applyFilters();
    }
    function setQuery(q) {
      state.query = String(q || '').toLowerCase().trim();
      applyFilters();
    }
  </script>
</body>
</html>`;
  }
}

module.exports = ExtentReport;

if (require.main === module) {
  const rootDir = path.resolve(__dirname, '..');
  const reporter = new ExtentReport(rootDir);
  const scope = process.env.REPORT_SCOPE || '';
  const history = reporter.rebuildAllReports({ scope });
  console.log(
    `[ExtentReport] Rebuilt 4 module reports (${FEATURE_FOLDERS.join(', ')}) + combined root reports from ${history.length} record(s).` +
      (scope ? ` Scoped report: reports/${sanitizeFileName(scope, 'scoped')}-custom-failed-report.html` : '')
  );
}
