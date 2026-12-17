const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const DateTimeUtils = require('./DateTimeUtils');
const DataReader = require('./DataReader');

const REPORT_DEFINITIONS = [
  { key: 'custom_passed', fileBase: 'custom_passed_report', title: 'Custom Passed Report', kind: 'custom', filter: 'passed' },
  { key: 'custom_failed', fileBase: 'custom_failed_report', title: 'Custom Failed Report', kind: 'custom', filter: 'failed' },
  { key: 'detailed_passed', fileBase: 'detailed_passed_report', title: 'Detailed Passed Report', kind: 'detailed', filter: 'passed' },
  { key: 'detailed_failed', fileBase: 'detailed_failed_report', title: 'Detailed Failed Report', kind: 'detailed', filter: 'failed' },
  { key: 'custom_entire', fileBase: 'custom_entire_report', title: 'Custom Entire Report', kind: 'custom', filter: 'all' },
  { key: 'detailed_entire', fileBase: 'detailed_entire_report', title: 'Detailed Entire Report', kind: 'detailed', filter: 'all' },
  { key: 'bdd_entire', fileBase: 'bdd_entire_report', title: 'BDD Entire Report', kind: 'bdd', filter: 'all' },
  { key: 'bdd_failed', fileBase: 'bdd_failed_report', title: 'BDD Failed Report', kind: 'bdd', filter: 'failed' },
];

/**
 * Escapes HTML special characters to prevent broken markup or injected scripts.
 */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Escapes pipe and newline characters for safe Markdown table cells.
 */
function mdCell(value) {
  return String(value ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, '<br/>');
}

function toPosix(filePath) {
  return String(filePath || '').replace(/\\/g, '/');
}

function formatDuration(ms) {
  const num = Number(ms) || 0;
  if (num < 1000) return `${Math.round(num)} ms`;
  const totalSeconds = num / 1000;
  if (totalSeconds < 60) return `${totalSeconds.toFixed(2)} s`;
  const mins = Math.floor(totalSeconds / 60);
  const secs = (totalSeconds % 60).toFixed(1);
  return `${mins}m ${secs}s`;
}

function isPassedStatus(status) {
  return String(status || '').toLowerCase() === 'passed';
}

function isFailedStatus(status) {
  const normalized = String(status || '').toLowerCase();
  return normalized !== 'passed';
}

function statusBadgeHtml(status) {
  const normalized = String(status || 'Unknown').toLowerCase();
  const cls = normalized === 'passed' ? 'badge-pass' : normalized === 'skipped' ? 'badge-skip' : 'badge-fail';
  return `<span class="badge ${cls}">${escapeHtml(status || 'Unknown')}</span>`;
}

/**
 * Copies evidence file into reports/screenshots/... or reports/videos/...
 * so <img src="screenshots/..."> and <video src="videos/..."> work directly inside reports/.
 */
function stageEvidenceAsset(projectRoot, reportsDir, sourceAbsPath, type) {
  if (!sourceAbsPath || !fs.existsSync(sourceAbsPath)) return null;

  const rootSubDir = type === 'screenshot' ? 'screenshots' : 'recordings';
  const reportSubDir = type === 'screenshot' ? 'screenshots' : 'videos';
  const sourceRoot = path.join(projectRoot, rootSubDir);

  let relUnderRoot = path.relative(sourceRoot, sourceAbsPath);
  if (!relUnderRoot || relUnderRoot.startsWith('..') || path.isAbsolute(relUnderRoot)) {
    relUnderRoot = path.basename(sourceAbsPath);
  }

  const destAbsPath = path.join(reportsDir, reportSubDir, relUnderRoot);
  fs.mkdirSync(path.dirname(destAbsPath), { recursive: true });
  fs.copyFileSync(sourceAbsPath, destAbsPath);

  return {
    reportRelPath: toPosix(path.join(reportSubDir, relUnderRoot)),
    projectRelPath: toPosix(path.relative(projectRoot, sourceAbsPath)),
    rootFromReportsRelPath: toPosix(path.relative(reportsDir, sourceAbsPath)),
    fileName: path.basename(sourceAbsPath),
  };
}

/**
 * Collects Gherkin scenario line number, step metadata, and Scenario Outline data rows from AST.
 */
function extractGherkinScenarioContext(scenarioHookArg) {
  const pickle = scenarioHookArg?.pickle || {};
  const feature = scenarioHookArg?.gherkinDocument?.feature;
  const featureName = feature?.name || path.basename(scenarioHookArg?.gherkinDocument?.uri || 'Feature', '.feature');
  const scenarioAstIds = new Set(pickle.astNodeIds || []);

  const stepMetaMap = new Map();
  let scenarioLine = null;
  const outlineRow = {};

  if (feature && Array.isArray(feature.children)) {
    for (const child of feature.children) {
      if (child.background?.steps) {
        for (const s of child.background.steps) {
          stepMetaMap.set(s.id, {
            keyword: String(s.keyword || '').trim(),
            line: s.location?.line || null,
            text: s.text || '',
          });
        }
      }

      const sc = child.scenario;
      if (!sc) continue;

      if (scenarioAstIds.has(sc.id)) {
        scenarioLine = sc.location?.line || null;
        for (const s of sc.steps || []) {
          stepMetaMap.set(s.id, {
            keyword: String(s.keyword || '').trim(),
            line: s.location?.line || null,
            text: s.text || '',
          });
        }

        if (Array.isArray(sc.examples)) {
          for (const ex of sc.examples) {
            const headers = (ex.tableHeader?.cells || []).map((c) => c.value);
            for (const row of ex.tableBody || []) {
              if (scenarioAstIds.has(row.id)) {
                scenarioLine = row.location?.line || scenarioLine;
                (row.cells || []).forEach((cell, idx) => {
                  outlineRow[headers[idx] || `col${idx + 1}`] = cell.value;
                });
              }
            }
          }
        }
      }
    }
  }

  // Fallback for Background steps whose AST IDs are referenced by pickleStep
  const autoTestDataRows = [];
  if (Object.keys(outlineRow).length > 0) {
    autoTestDataRows.push({ source: 'Scenario Outline Example', data: outlineRow });
  }

  for (const pStep of pickle.steps || []) {
    const arg = pStep.argument;
    if (arg?.dataTable?.rows?.length) {
      const rows = arg.dataTable.rows.map((r) => (r.cells || []).map((c) => c.value));
      if (rows.length > 1) {
        const headers = rows[0];
        rows.slice(1).forEach((vals, idx) => {
          const mapped = {};
          vals.forEach((v, colIdx) => {
            mapped[headers[colIdx] || `col${colIdx + 1}`] = v;
          });
          autoTestDataRows.push({ source: `DataTable Row ${idx + 1}`, data: mapped });
        });
      } else if (rows.length === 1) {
        autoTestDataRows.push({ source: 'DataTable', data: rows[0] });
      }
    }

    if (arg?.docString?.content) {
      autoTestDataRows.push({ source: 'DocString', data: arg.docString.content });
    }

    // Read referenced JSON/Excel test data files from step text when present
    const text = pStep.text || '';
    const quoted = [...text.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    const jsonFiles = quoted.filter((v) => /\.json$/i.test(v));
    const excelFiles = quoted.filter((v) => /\.(xlsx|xls)$/i.test(v));

    for (const jf of jsonFiles) {
      try {
        const parsed = DataReader.readJsonData(jf);
        const list = Array.isArray(parsed) ? parsed : Object.values(parsed).find((v) => Array.isArray(v)) || [parsed];
        list.slice(0, 10).forEach((entry, idx) => {
          autoTestDataRows.push({ source: `JSON (${jf} #${idx + 1})`, data: entry });
        });
      } catch {
        // Ignore if resolved outside Tests/TestData or malformed
      }
    }

    for (let i = 0; i < excelFiles.length; i++) {
      const xf = excelFiles[i];
      const nextParam = quoted.find((q) => q !== xf && !/\.(json|xlsx|xls)$/i.test(q));
      try {
        const rows = DataReader.readExcelData(xf, nextParam || 'Sheet1');
        rows.slice(0, 10).forEach((entry, idx) => {
          autoTestDataRows.push({ source: `Excel (${xf} #${idx + 1})`, data: entry });
        });
      } catch {
        // Ignore if sheet name differs or file missing
      }
    }

    if (quoted.length > 0 && jsonFiles.length === 0 && excelFiles.length === 0) {
      autoTestDataRows.push({
        source: 'Step Parameters',
        data: { step: text, values: quoted },
      });
    }
  }

  return { featureName, scenarioLine, stepMetaMap, autoTestDataRows };
}

/**
 * Builds structured Expected vs Actual, Root Cause, and Remediation metadata for failed scenarios.
 */
function analyzeFailure(record) {
  if (!isFailedStatus(record.status)) {
    return null;
  }

  const failedStep =
    record.failedStep ||
    (record.steps || []).find((s) => isFailedStatus(s.status)) || {
      keyword: 'Step',
      text: 'Unknown step',
      line: record.scenarioLine || '-',
      errorMessage: record.errorMessage || 'Scenario failed without captured step message.',
    };

  const rawError = String(record.errorMessage || failedStep.errorMessage || 'Assertion or runtime error occurred.');
  const cleanError = rawError.replace(/\u001b\[[0-9;]*m/g, '');
  const firstLines = cleanError.split(/\r?\n/).filter(Boolean).slice(0, 6).join('\n');

  const assertionStep =
    (/^(Then|But)$/i.test(failedStep.keyword) ? failedStep : null) ||
    (record.steps || []).find((s) => /^(Then|But)$/i.test(s.keyword));
  const bddExpected = assertionStep
    ? `${assertionStep.keyword} ${assertionStep.text}`
    : 'Step and assertions complete without error and satisfy the expected validation/UI state.';

  let expected = bddExpected;
  const expectedMatch = cleanError.match(/Expected(?:\s+\w+)?:\s*([^\r\n]+)/i);
  if (expectedMatch) {
    expected = `${bddExpected} [Expected: ${expectedMatch[1].trim()}]`;
  }

  let actual = '';
  const receivedMatch = cleanError.match(/Received(?:\s+\w+)?:\s*([^\r\n]+)/i);
  if (receivedMatch) {
    actual = `${receivedMatch[1].trim()} (${firstLines.split('\n')[0]})`;
  } else {
    actual = firstLines.split('\n')[0] || 'Execution stopped with failure.';
  }

  const lowerErr = cleanError.toLowerCase();
  const defectTags = (record.tags || []).filter((t) => /def_/i.test(t));
  const isKnownDefect =
    (record.tags || []).some((t) => /known[-_]?defect|def_/i.test(t)) || /def_prof/i.test(cleanError);

  let rootCause = 'Functional or UI assertion mismatch during test execution.';
  let remediation =
    'Inspect the embedded failure screenshot and video recording, verify expected UI behavior vs test assertion, and update locator/timing or raise/update the defect ticket.';

  if (isKnownDefect) {
    const defectRef = defectTags.length ? ` (${defectTags.join(', ')})` : '';
    rootCause =
      `Known application validation defect${defectRef}: application accepted invalid/blank/gibberish data instead of rejecting it with a validation message.`;
    remediation =
      'Keep scenario tagged under @known-defect until developers implement server/client-side validation; attach this HTML/MD report and evidence to the defect tracker.';
  } else if (lowerErr.includes('timeout') || lowerErr.includes('waiting for') || lowerErr.includes('page.goto')) {
    rootCause =
      'Navigation or element wait timeout: page load exceeded timeout, session expired, or target DOM element did not become visible/interactive in time.';
    remediation =
      'Check network connectivity and Edureka availability, delete stale .auth/state.json if login session expired, and verify locator stability or wait thresholds.';
  } else if (lowerErr.includes('strict mode violation')) {
    rootCause = 'Playwright strict locator matched multiple DOM elements simultaneously.';
    remediation =
      'Refine the selector in the PageObject using a more specific container, attribute, or .first() / exact text filter.';
  } else if (lowerErr.includes('target page, context or browser has been closed')) {
    rootCause = 'Browser page or context closed unexpectedly before step completion.';
    remediation =
      'Check for unexpected redirects/popups or premature browser shutdown and ensure async Playwright actions are awaited cleanly.';
  } else if (lowerErr.includes('expect(') || lowerErr.includes('tobe') || lowerErr.includes('tocontain')) {
    rootCause = 'Assertion failure: actual UI state, text, or count differed from the expected value.';
    remediation =
      'Compare Expected vs Actual values in the failure trace, confirm whether test data matches current Edureka UI state, and inspect the screenshot at failure.';
  }

  return {
    featureName: record.featureName,
    featureFile: record.featureFile,
    scenarioLine: record.scenarioLine || '-',
    failedStepKeyword: failedStep.keyword || '',
    failedStepText: failedStep.text || '',
    failedStepLine: failedStep.line || record.scenarioLine || '-',
    expected,
    actual,
    rootCause,
    remediation,
    errorTrace: firstLines,
  };
}

class ReportGenerator {
  /**
   * Merges per-worker JSONL records under .evidence-temp/<runId>/ into a unified run payload
   * and generates all 16 HTML and Markdown reports inside reports/.
   */
  static collectRunRecords(projectRoot, runId) {
    const runTempDir = path.join(projectRoot, '.evidence-temp', runId);
    if (!fs.existsSync(runTempDir)) return [];

    const files = fs
      .readdirSync(runTempDir)
      .filter((f) => f.startsWith('records_') && f.endsWith('.jsonl'))
      .sort();

    const records = [];
    for (const file of files) {
      const content = fs.readFileSync(path.join(runTempDir, file), 'utf8');
      for (const line of content.split(/\r?\n/)) {
        if (!line.trim()) continue;
        try {
          records.push(JSON.parse(line));
        } catch {
          // Skip partial/corrupt record line
        }
      }
    }

    // Deduplicate retries keeping execution order cleanly
    records.sort((a, b) => String(a.startedAt || '').localeCompare(String(b.startedAt || '')));
    return records;
  }

  /**
   * Normalizes run records, stages screenshot/video copies under reports/, persists latest-run.json,
   * writes all 16 reports (8 HTML + 8 MD), and prints a terminal summary.
   */
  static generateAllReports({ projectRoot, runId, runDate, scenarios, silent = false }) {
    const resolvedRoot = projectRoot || path.resolve(__dirname, '..');
    const reportsDir = path.join(resolvedRoot, 'reports');
    fs.mkdirSync(reportsDir, { recursive: true });

    const generatedAt = DateTimeUtils.formatIstDisplayTimestamp(new Date());
    const rawScenarios = Array.isArray(scenarios) ? scenarios : [];

    const normalizeAssetInput = (entry, fallbackDir) => {
      if (!entry) return null;
      if (typeof entry === 'string') {
        return path.isAbsolute(entry) ? entry : path.resolve(resolvedRoot, entry);
      }
      if (entry.projectRelPath) {
        return path.resolve(resolvedRoot, entry.projectRelPath);
      }
      if (entry.reportRelPath) {
        return path.resolve(reportsDir, entry.reportRelPath);
      }
      return fallbackDir ? path.resolve(fallbackDir, String(entry.fileName || '')) : null;
    };

    const normalizedScenarios = rawScenarios.map((sc, idx) => {
      const stagedScreenshots = (sc.screenshots || [])
        .map((entry) => {
          const abs = normalizeAssetInput(entry);
          return stageEvidenceAsset(resolvedRoot, reportsDir, abs, 'screenshot') || (typeof entry === 'object' ? entry : null);
        })
        .filter(Boolean);

      const stagedVideos = (sc.recordings || [])
        .map((entry) => {
          const abs = normalizeAssetInput(entry);
          return stageEvidenceAsset(resolvedRoot, reportsDir, abs, 'video') || (typeof entry === 'object' ? entry : null);
        })
        .filter(Boolean);

      const enriched = {
        index: idx + 1,
        runId: sc.runId || runId,
        runDate: sc.runDate || runDate,
        testCaseId: sc.testCaseId || `SC_${idx + 1}`,
        scenarioName: sc.scenarioName || 'Unnamed Scenario',
        featureName: sc.featureName || sc.moduleName || 'Feature',
        featureFile: toPosix(sc.featureFile || ''),
        scenarioLine: sc.scenarioLine || '-',
        moduleName: sc.moduleName || 'General',
        category: sc.category || 'Positive',
        browser: sc.browser || 'Chrome',
        workerId: sc.workerId || 'W00',
        rowId: sc.rowId || 'R01',
        attemptId: sc.attemptId || 'A01',
        tags: Array.isArray(sc.tags) ? sc.tags : [],
        status: sc.status || 'Passed',
        durationMs: Number(sc.durationMs) || 0,
        startedAt: sc.startedAt || '',
        startedAtIst: sc.startedAtIst || generatedAt,
        steps: Array.isArray(sc.steps) ? sc.steps : [],
        testDataRows: Array.isArray(sc.testDataRows) ? sc.testDataRows : [],
        screenshots: stagedScreenshots,
        recordings: stagedVideos,
        errorMessage: sc.errorMessage || '',
        failedStep: sc.failedStep || null,
      };

      enriched.failureAnalysis = analyzeFailure(enriched);
      return enriched;
    });

    const summary = ReportGenerator.computeSummary(normalizedScenarios, { runId, runDate, generatedAt });

    const runPayload = {
      runId: summary.runId,
      runDate: summary.runDate,
      generatedAt,
      summary,
      scenarios: normalizedScenarios,
    };

    const latestRunPath = path.join(reportsDir, 'latest-run.json');
    fs.writeFileSync(latestRunPath, JSON.stringify(runPayload, null, 2), 'utf8');

    const generatedFiles = [];
    for (const def of REPORT_DEFINITIONS) {
      const filtered = ReportGenerator.filterScenarios(normalizedScenarios, def.filter);
      const htmlPath = path.join(reportsDir, `${def.fileBase}.html`);
      const mdPath = path.join(reportsDir, `${def.fileBase}.md`);

      const htmlContent = ReportGenerator.renderHtmlReport(def, filtered, summary, normalizedScenarios);
      const mdContent = ReportGenerator.renderMarkdownReport(def, filtered, summary, normalizedScenarios);

      fs.writeFileSync(htmlPath, htmlContent, 'utf8');
      fs.writeFileSync(mdPath, mdContent, 'utf8');

      generatedFiles.push({
        key: def.key,
        title: def.title,
        count: filtered.length,
        htmlPath: toPosix(path.relative(resolvedRoot, htmlPath)),
        mdPath: toPosix(path.relative(resolvedRoot, mdPath)),
      });
    }

    if (!silent) {
      ReportGenerator.printTerminalSummary(summary, generatedFiles);
    }

    return { latestRunPath, generatedFiles, summary };
  }

  static computeSummary(scenarios, meta = {}) {
    const total = scenarios.length;
    const passed = scenarios.filter((s) => isPassedStatus(s.status)).length;
    const failed = scenarios.filter((s) => !isPassedStatus(s.status)).length;
    const totalDurationMs = scenarios.reduce((acc, s) => acc + (Number(s.durationMs) || 0), 0);
    const browsers = [...new Set(scenarios.map((s) => s.browser).filter(Boolean))];
    const modules = [...new Set(scenarios.map((s) => s.moduleName).filter(Boolean))];
    const passRate = total > 0 ? ((passed / total) * 100).toFixed(1) : '0.0';

    return {
      runId: meta.runId || scenarios[0]?.runId || DateTimeUtils.formatIstRunId(),
      runDate: meta.runDate || scenarios[0]?.runDate || DateTimeUtils.formatIstDateFolder(),
      generatedAt: meta.generatedAt || DateTimeUtils.formatIstDisplayTimestamp(),
      total,
      passed,
      failed,
      passRate: `${passRate}%`,
      totalDurationMs,
      totalDurationFormatted: formatDuration(totalDurationMs),
      browsers,
      modules,
    };
  }

  static filterScenarios(scenarios, filter) {
    if (filter === 'passed') return scenarios.filter((s) => isPassedStatus(s.status));
    if (filter === 'failed') return scenarios.filter((s) => isFailedStatus(s.status));
    return scenarios;
  }

  static renderHtmlHeader(def, summary, filteredCount) {
    const navLinks = REPORT_DEFINITIONS.map((d) => {
      const active = d.key === def.key ? 'active' : '';
      return `<a class="nav-pill ${active}" href="${d.fileBase}.html">${escapeHtml(d.title)}</a>`;
    }).join('\n        ');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(def.title)} - Edureka My Profile BDD</title>
  <style>
    :root {
      --bg: #0f172a;
      --surface: #111c33;
      --card: #16223d;
      --border: #263659;
      --text: #e2e8f0;
      --muted: #94a3b8;
      --pass: #10b981;
      --pass-bg: rgba(16, 185, 129, 0.14);
      --fail: #ef4444;
      --fail-bg: rgba(239, 68, 68, 0.14);
      --skip: #f59e0b;
      --skip-bg: rgba(245, 158, 11, 0.14);
      --accent: #38bdf8;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
    }
    .container { max-width: 1360px; margin: 0 auto; }
    .header {
      background: linear-gradient(135deg, #162447, #111c33);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 22px 24px;
      margin-bottom: 18px;
    }
    .header h1 { margin: 0 0 6px; font-size: 24px; color: #f8fafc; }
    .meta-row { color: var(--muted); font-size: 13px; display: flex; flex-wrap: wrap; gap: 16px; }
    .nav-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 18px;
    }
    .nav-pill {
      text-decoration: none;
      color: var(--muted);
      background: var(--surface);
      border: 1px solid var(--border);
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 12px;
      transition: all 0.15s ease;
    }
    .nav-pill:hover { border-color: var(--accent); color: #fff; }
    .nav-pill.active { background: var(--accent); color: #082f49; font-weight: 600; border-color: var(--accent); }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 12px;
      margin-bottom: 22px;
    }
    .stat-card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px 16px;
    }
    .stat-label { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
    .stat-value { font-size: 24px; font-weight: 700; margin-top: 4px; }
    .text-pass { color: var(--pass); }
    .text-fail { color: var(--fail); }
    .text-accent { color: var(--accent); }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px 20px;
      margin-bottom: 16px;
    }
    .card-title { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 10px; }
    .card-title h2, .card-title h3 { margin: 0; font-size: 17px; color: #f8fafc; }
    .badge {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
    }
    .badge-pass { background: var(--pass-bg); color: var(--pass); border: 1px solid rgba(16,185,129,0.4); }
    .badge-fail { background: var(--fail-bg); color: var(--fail); border: 1px solid rgba(239,68,68,0.4); }
    .badge-skip { background: var(--skip-bg); color: var(--skip); border: 1px solid rgba(245,158,11,0.4); }
    .tag {
      display: inline-block;
      background: rgba(56, 189, 248, 0.12);
      color: var(--accent);
      border: 1px solid rgba(56, 189, 248, 0.25);
      padding: 2px 8px;
      border-radius: 6px;
      font-size: 11px;
      margin: 2px 4px 2px 0;
    }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
    th, td {
      border: 1px solid var(--border);
      padding: 9px 10px;
      text-align: left;
      vertical-align: top;
    }
    th { background: #0f1b33; color: #cbd5e1; font-weight: 600; }
    tr:nth-child(even) td { background: rgba(15, 23, 42, 0.35); }
    code, pre {
      font-family: Consolas, 'Courier New', monospace;
      background: #0b1222;
      border: 1px solid var(--border);
      border-radius: 6px;
    }
    code { padding: 1px 5px; font-size: 12px; }
    pre { padding: 12px; overflow-x: auto; font-size: 12px; color: #fca5a5; white-space: pre-wrap; }
    .diag-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 12px;
      margin: 12px 0;
    }
    .diag-box {
      background: #0f1b33;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 12px;
    }
    .diag-box h4 { margin: 0 0 6px; font-size: 12px; text-transform: uppercase; color: var(--accent); }
    .media-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 14px;
      margin-top: 12px;
    }
    .media-item {
      background: #0b1222;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 10px;
    }
    .media-item img, .media-item video {
      width: 100%;
      max-height: 280px;
      object-fit: contain;
      border-radius: 6px;
      background: #000;
      display: block;
    }
    .media-caption { font-size: 11px; color: var(--muted); margin-top: 6px; word-break: break-all; }
    .empty-state {
      text-align: center;
      padding: 40px 20px;
      color: var(--muted);
      background: var(--card);
      border: 1px dashed var(--border);
      border-radius: 12px;
    }
    .kw { color: #38bdf8; font-weight: 700; }
    .bdd-step { padding: 6px 10px; border-left: 3px solid var(--border); margin: 4px 0; background: rgba(15,23,42,0.45); border-radius: 0 6px 6px 0; }
    .bdd-step.step-pass { border-left-color: var(--pass); }
    .bdd-step.step-fail { border-left-color: var(--fail); background: rgba(239,68,68,0.08); }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${escapeHtml(def.title)}</h1>
      <div class="meta-row">
        <span><strong>Run ID:</strong> ${escapeHtml(summary.runId)}</span>
        <span><strong>Run Date:</strong> ${escapeHtml(summary.runDate)}</span>
        <span><strong>Generated:</strong> ${escapeHtml(summary.generatedAt)}</span>
        <span><strong>Browsers:</strong> ${escapeHtml(summary.browsers.join(', ') || 'N/A')}</span>
        <span><strong>Showing:</strong> ${filteredCount} of ${summary.total} scenario(s)</span>
        <span><strong>Markdown:</strong> <a style="color:#38bdf8" href="${def.fileBase}.md">${def.fileBase}.md</a></span>
      </div>
    </div>
    <div class="nav-bar">
        ${navLinks}
    </div>
    <div class="summary-grid">
      <div class="stat-card"><div class="stat-label">Total Executed</div><div class="stat-value text-accent">${summary.total}</div></div>
      <div class="stat-card"><div class="stat-label">Passed</div><div class="stat-value text-pass">${summary.passed}</div></div>
      <div class="stat-card"><div class="stat-label">Failed</div><div class="stat-value text-fail">${summary.failed}</div></div>
      <div class="stat-card"><div class="stat-label">Pass Rate</div><div class="stat-value">${escapeHtml(summary.passRate)}</div></div>
      <div class="stat-card"><div class="stat-label">Total Duration</div><div class="stat-value">${escapeHtml(summary.totalDurationFormatted)}</div></div>
    </div>`;
  }

  static renderMediaSectionHtml(sc) {
    const imgs = (sc.screenshots || []).map(
      (s) => `
      <div class="media-item">
        <a href="${escapeHtml(s.reportRelPath)}" target="_blank">
          <img src="${escapeHtml(s.reportRelPath)}" alt="${escapeHtml(s.fileName)}" loading="lazy" />
        </a>
        <div class="media-caption">Screenshot: <code>${escapeHtml(s.reportRelPath)}</code></div>
      </div>`
    );

    const videos = (sc.recordings || []).map(
      (v) => `
      <div class="media-item">
        <video src="${escapeHtml(v.reportRelPath)}" controls preload="metadata"></video>
        <div class="media-caption">Video: <code>${escapeHtml(v.reportRelPath)}</code></div>
      </div>`
    );

    const combined = [...imgs, ...videos];
    if (combined.length === 0) {
      return '<p style="color:var(--muted);font-size:12px;">No screenshot or video evidence recorded for this scenario.</p>';
    }
    return `<div class="media-grid">${combined.join('')}</div>`;
  }

  static renderCustomHtmlBody(scenarios) {
    if (scenarios.length === 0) {
      return '<div class="empty-state">No scenarios matched this report filter for the latest test run.</div>';
    }

    const rows = scenarios
      .map((sc) => {
        const thumbs = sc.screenshots
          .map(
            (s) =>
              `<div style="margin-bottom:6px;"><img src="${escapeHtml(s.reportRelPath)}" alt="${escapeHtml(
                s.fileName
              )}" style="max-width:180px;max-height:110px;border-radius:6px;border:1px solid var(--border);display:block;" /><small>${escapeHtml(
                s.reportRelPath
              )}</small></div>`
          )
          .join('');
        const vids = sc.recordings
          .map(
            (v) =>
              `<div style="margin-bottom:6px;"><video src="${escapeHtml(
                v.reportRelPath
              )}" controls preload="metadata" style="max-width:220px;max-height:130px;border-radius:6px;display:block;"></video><small>${escapeHtml(
                v.reportRelPath
              )}</small></div>`
          )
          .join('');

        return `
        <tr>
          <td>${sc.index}</td>
          <td><code>${escapeHtml(sc.testCaseId)}</code></td>
          <td><strong>${escapeHtml(sc.scenarioName)}</strong><br/><small style="color:var(--muted)">${escapeHtml(
          sc.featureFile
        )}:${escapeHtml(sc.scenarioLine)}</small></td>
          <td>${escapeHtml(sc.moduleName)}<br/><small>${escapeHtml(sc.category)}</small></td>
          <td>${escapeHtml(sc.browser)}</td>
          <td>${statusBadgeHtml(sc.status)}</td>
          <td>${escapeHtml(formatDuration(sc.durationMs))}</td>
          <td>${thumbs || '<small style="color:var(--muted)">None</small>'}</td>
          <td>${vids || '<small style="color:var(--muted)">None</small>'}</td>
        </tr>`;
      })
      .join('');

    return `
    <div class="card">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>TestCase ID</th>
            <th>Scenario Name</th>
            <th>Module / Category</th>
            <th>Browser</th>
            <th>Status</th>
            <th>Duration</th>
            <th>Screenshot Preview</th>
            <th>Video Recording</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  }

  static renderDetailedScenarioCardHtml(sc, showFailureDiag) {
    const tagsHtml = sc.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('');
    const stepRows = sc.steps.length
      ? sc.steps
          .map(
            (st, i) => `
          <tr>
            <td>${i + 1}</td>
            <td><span class="kw">${escapeHtml(st.keyword || '')}</span></td>
            <td>${escapeHtml(st.text || '')}</td>
            <td>${escapeHtml(st.line || '-')}</td>
            <td>${statusBadgeHtml(st.status || 'Passed')}</td>
            <td>${escapeHtml(formatDuration(st.durationMs || 0))}</td>
            <td>${st.errorMessage ? `<pre>${escapeHtml(st.errorMessage)}</pre>` : '-'}</td>
          </tr>`
          )
          .join('')
      : '<tr><td colspan="7">No step records captured.</td></tr>';

    const testDataRowsHtml = sc.testDataRows.length
      ? `<table>
          <thead><tr><th>#</th><th>Source</th><th>Test Data Payload</th></tr></thead>
          <tbody>
            ${sc.testDataRows
              .map(
                (td, i) => `
              <tr>
                <td>${i + 1}</td>
                <td><strong>${escapeHtml(td.source || 'Data')}</strong></td>
                <td><code>${escapeHtml(typeof td.data === 'string' ? td.data : JSON.stringify(td.data))}</code></td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : '<p style="color:var(--muted);font-size:13px;">No parameterized, DataTable, JSON, or Excel test data rows recorded.</p>';

    const fa = sc.failureAnalysis;
    const failureHtml =
      showFailureDiag && fa
        ? `
        <div class="diag-grid">
          <div class="diag-box">
            <h4>Failure Location</h4>
            <div><strong>Feature:</strong> ${escapeHtml(fa.featureName)}</div>
            <div><strong>File / Line:</strong> <code>${escapeHtml(fa.featureFile)}:${escapeHtml(fa.failedStepLine)}</code></div>
            <div><strong>Failed Step:</strong> <span class="kw">${escapeHtml(fa.failedStepKeyword)}</span> ${escapeHtml(fa.failedStepText)}</div>
          </div>
          <div class="diag-box">
            <h4>Expected vs Actual</h4>
            <div><strong>Expected:</strong> ${escapeHtml(fa.expected)}</div>
            <div style="margin-top:6px;"><strong>Actual:</strong> ${escapeHtml(fa.actual)}</div>
          </div>
          <div class="diag-box">
            <h4>Root Cause</h4>
            <div>${escapeHtml(fa.rootCause)}</div>
          </div>
          <div class="diag-box">
            <h4>Remediation Steps</h4>
            <div>${escapeHtml(fa.remediation)}</div>
          </div>
        </div>
        ${fa.errorTrace ? `<pre>${escapeHtml(fa.errorTrace)}</pre>` : ''}`
        : '';

    return `
    <div class="card">
      <div class="card-title">
        <h2>${sc.index}. ${escapeHtml(sc.scenarioName)}</h2>
        <div>${statusBadgeHtml(sc.status)} <span class="tag">${escapeHtml(sc.browser)}</span> <span class="tag">${escapeHtml(
      formatDuration(sc.durationMs)
    )}</span></div>
      </div>
      <div class="meta-row" style="margin-bottom:8px;">
        <span><strong>TestCase ID:</strong> <code>${escapeHtml(sc.testCaseId)}</code></span>
        <span><strong>Feature:</strong> ${escapeHtml(sc.featureName)}</span>
        <span><strong>Location:</strong> <code>${escapeHtml(sc.featureFile)}:${escapeHtml(sc.scenarioLine)}</code></span>
        <span><strong>Module:</strong> ${escapeHtml(sc.moduleName)} (${escapeHtml(sc.category)})</span>
      </div>
      <div style="margin-bottom:10px;">${tagsHtml}</div>
      ${failureHtml}
      <h3 style="font-size:14px;margin:14px 0 6px;">Step-by-Step Execution</h3>
      <table>
        <thead>
          <tr><th>#</th><th>Keyword</th><th>Step</th><th>Line</th><th>Status</th><th>Duration</th><th>Notes / Error</th></tr>
        </thead>
        <tbody>${stepRows}</tbody>
      </table>
      <h3 style="font-size:14px;margin:14px 0 6px;">Test Data Rows Used</h3>
      ${testDataRowsHtml}
      <h3 style="font-size:14px;margin:14px 0 6px;">Screenshots &amp; Video Evidence</h3>
      ${ReportGenerator.renderMediaSectionHtml(sc)}
    </div>`;
  }

  static renderDetailedHtmlBody(def, scenarios) {
    if (scenarios.length === 0) {
      return '<div class="empty-state">No scenarios matched this detailed report filter for the latest test run.</div>';
    }
    const showFailureDiag = def.filter !== 'passed';
    return scenarios.map((sc) => ReportGenerator.renderDetailedScenarioCardHtml(sc, showFailureDiag)).join('\n');
  }

  static renderBddHtmlBody(scenarios) {
    if (scenarios.length === 0) {
      return '<div class="empty-state">No BDD scenarios matched this report filter for the latest test run.</div>';
    }

    const byFeature = new Map();
    for (const sc of scenarios) {
      const key = `${sc.featureName} (${sc.featureFile})`;
      if (!byFeature.has(key)) byFeature.set(key, []);
      byFeature.get(key).push(sc);
    }

    return [...byFeature.entries()]
      .map(([featureLabel, list]) => {
        const scenarioBlocks = list
          .map((sc) => {
            const tags = sc.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('');
            const stepsHtml = sc.steps
              .map((st) => {
                const cls = isPassedStatus(st.status) ? 'step-pass' : 'step-fail';
                return `<div class="bdd-step ${cls}">
                  <span class="kw">${escapeHtml(st.keyword)}</span> ${escapeHtml(st.text)}
                  <span style="float:right;">${statusBadgeHtml(st.status)} <small style="color:var(--muted)">L${escapeHtml(
                  st.line || '-'
                )} • ${escapeHtml(formatDuration(st.durationMs))}</small></span>
                  ${st.errorMessage ? `<pre style="margin-top:6px;">${escapeHtml(st.errorMessage)}</pre>` : ''}
                </div>`;
              })
              .join('');

            return `
            <div style="border-top:1px solid var(--border);padding-top:14px;margin-top:14px;">
              <div class="card-title">
                <h3>Scenario: ${escapeHtml(sc.scenarioName)}</h3>
                <div>${statusBadgeHtml(sc.status)} <span class="tag">${escapeHtml(sc.browser)}</span> <span class="tag">${escapeHtml(
              formatDuration(sc.durationMs)
            )}</span></div>
              </div>
              <div style="margin-bottom:8px;">${tags}</div>
              <div style="font-size:12px;color:var(--muted);margin-bottom:8px;">File: <code>${escapeHtml(
                sc.featureFile
              )}:${escapeHtml(sc.scenarioLine)}</code></div>
              ${stepsHtml}
              ${ReportGenerator.renderMediaSectionHtml(sc)}
            </div>`;
          })
          .join('');

        return `
        <div class="card">
          <h2 style="margin:0 0 4px;color:var(--accent);">Feature: ${escapeHtml(featureLabel)}</h2>
          <div style="font-size:12px;color:var(--muted);">Scenarios in view: ${list.length}</div>
          ${scenarioBlocks}
        </div>`;
      })
      .join('\n');
  }

  static renderHtmlReport(def, filteredScenarios, summary) {
    let body = '';
    if (def.kind === 'custom') {
      body = ReportGenerator.renderCustomHtmlBody(filteredScenarios);
    } else if (def.kind === 'detailed') {
      body = ReportGenerator.renderDetailedHtmlBody(def, filteredScenarios);
    } else {
      body = ReportGenerator.renderBddHtmlBody(filteredScenarios);
    }

    return `${ReportGenerator.renderHtmlHeader(def, summary, filteredScenarios.length)}
    ${body}
  </div>
</body>
</html>`;
  }

  static renderMediaMarkdownLines(sc) {
    const lines = [];
    if (sc.screenshots.length > 0) {
      lines.push('**Screenshots (exact relative paths):**');
      for (const s of sc.screenshots) {
        lines.push(`- \`${s.reportRelPath}\` (archive: \`${s.rootFromReportsRelPath}\`)`);
        lines.push(`  ![${s.fileName}](${encodeURI(s.reportRelPath)})`);
      }
    } else {
      lines.push('- **Screenshots:** None');
    }

    if (sc.recordings.length > 0) {
      lines.push('**Videos (exact relative paths):**');
      for (const v of sc.recordings) {
        lines.push(`- \`${v.reportRelPath}\` (archive: \`${v.rootFromReportsRelPath}\`) — [Open video](${encodeURI(v.reportRelPath)})`);
      }
    } else {
      lines.push('- **Videos:** None');
    }
    return lines;
  }

  static renderMarkdownReport(def, scenarios, summary) {
    const lines = [
      `# ${def.title}`,
      '',
      `- **Run ID:** \`${summary.runId}\``,
      `- **Run Date:** \`${summary.runDate}\``,
      `- **Generated:** ${summary.generatedAt}`,
      `- **HTML Report:** [\`${def.fileBase}.html\`](${def.fileBase}.html)`,
      `- **Summary:** Total: **${summary.total}** | Passed: **${summary.passed}** | Failed: **${summary.failed}** | Pass Rate: **${summary.passRate}** | Duration: **${summary.totalDurationFormatted}**`,
      `- **Showing:** ${scenarios.length} scenario(s)`,
      '',
    ];

    if (scenarios.length === 0) {
      lines.push('> No scenarios matched this report filter in the latest test run.');
      return lines.join('\n');
    }

    if (def.kind === 'custom') {
      lines.push(
        '| # | TestCase ID | Scenario Name | Feature Location | Module | Browser | Status | Duration | Screenshot Path | Video Path |',
        '|---|---|---|---|---|---|---|---|---|---|'
      );
      for (const sc of scenarios) {
        const ssPaths = sc.screenshots.map((s) => `\`${s.reportRelPath}\` (\`${s.rootFromReportsRelPath}\`)`).join('<br/>') || 'None';
        const vidPaths = sc.recordings.map((v) => `\`${v.reportRelPath}\` (\`${v.rootFromReportsRelPath}\`)`).join('<br/>') || 'None';
        lines.push(
          `| ${sc.index} | \`${mdCell(sc.testCaseId)}\` | ${mdCell(sc.scenarioName)} | \`${mdCell(sc.featureFile)}:${sc.scenarioLine}\` | ${mdCell(
            sc.moduleName
          )} | ${mdCell(sc.browser)} | **${mdCell(sc.status)}** | ${mdCell(formatDuration(sc.durationMs))} | ${ssPaths} | ${vidPaths} |`
        );
      }
      lines.push('', '## Embedded Evidence Preview Links', '');
      for (const sc of scenarios) {
        lines.push(`### ${sc.index}. ${sc.scenarioName} (\`${sc.testCaseId}\`)`);
        lines.push(...ReportGenerator.renderMediaMarkdownLines(sc), '');
      }
      return lines.join('\n');
    }

    if (def.kind === 'detailed') {
      const includeFailureDiag = def.filter !== 'passed';
      for (const sc of scenarios) {
        lines.push(
          `## ${sc.index}. ${sc.scenarioName}`,
          '',
          `- **TestCase ID:** \`${sc.testCaseId}\``,
          `- **Status:** **${sc.status}**`,
          `- **Duration:** ${formatDuration(sc.durationMs)}`,
          `- **Browser:** ${sc.browser}`,
          `- **Module / Category:** ${sc.moduleName} / ${sc.category}`,
          `- **Feature & Location:** ${sc.featureName} (\`${sc.featureFile}:${sc.scenarioLine}\`)`,
          `- **Tags:** ${sc.tags.map((t) => `\`${t}\``).join(' ') || 'None'}`,
          ''
        );

        if (includeFailureDiag && sc.failureAnalysis) {
          const fa = sc.failureAnalysis;
          lines.push(
            '### Failure Diagnostics',
            '',
            `- **Failed Feature / File / Line:** ${fa.featureName} (\`${fa.featureFile}:${fa.failedStepLine}\`)`,
            `- **Failed Step:** \`${fa.failedStepKeyword} ${fa.failedStepText}\``,
            `- **Expected Result:** ${fa.expected}`,
            `- **Actual Result:** ${fa.actual}`,
            `- **Root Cause:** ${fa.rootCause}`,
            `- **Remediation Steps:** ${fa.remediation}`,
            ''
          );
          if (fa.errorTrace) {
            lines.push('```text', fa.errorTrace, '```', '');
          }
        }

        lines.push(
          '### Step-by-Step Execution',
          '',
          '| # | Keyword | Step | Line | Status | Duration | Error |',
          '|---|---|---|---|---|---|---|'
        );
        sc.steps.forEach((st, idx) => {
          lines.push(
            `| ${idx + 1} | ${mdCell(st.keyword)} | ${mdCell(st.text)} | ${st.line || '-'} | **${mdCell(
              st.status
            )}** | ${mdCell(formatDuration(st.durationMs))} | ${st.errorMessage ? mdCell(st.errorMessage.split('\n')[0]) : '-'} |`
          );
        });
        lines.push('');

        lines.push('### Test Data Rows Used', '');
        if (sc.testDataRows.length > 0) {
          lines.push('| # | Source | Payload |', '|---|---|---|');
          sc.testDataRows.forEach((td, idx) => {
            const payload = typeof td.data === 'string' ? td.data : JSON.stringify(td.data);
            lines.push(`| ${idx + 1} | ${mdCell(td.source)} | \`${mdCell(payload)}\` |`);
          });
        } else {
          lines.push('_No parameterized, DataTable, JSON, or Excel test data rows recorded._');
        }
        lines.push('');

        lines.push('### Screenshots & Videos', '');
        lines.push(...ReportGenerator.renderMediaMarkdownLines(sc), '');
      }
      return lines.join('\n');
    }

    // BDD report (bdd_entire / bdd_failed)
    const byFeature = new Map();
    for (const sc of scenarios) {
      const key = `${sc.featureName} (\`${sc.featureFile}\`)`;
      if (!byFeature.has(key)) byFeature.set(key, []);
      byFeature.get(key).push(sc);
    }

    for (const [featureHeading, list] of byFeature.entries()) {
      lines.push(`## Feature: ${featureHeading}`, '');
      for (const sc of list) {
        lines.push(
          `### Scenario: ${sc.scenarioName} — **${sc.status}** (${sc.browser}, ${formatDuration(sc.durationMs)})`,
          `- **Location:** \`${sc.featureFile}:${sc.scenarioLine}\``,
          `- **Tags:** ${sc.tags.map((t) => `\`${t}\``).join(' ') || 'None'}`,
          ''
        );
        for (const st of sc.steps) {
          const icon = isPassedStatus(st.status) ? 'PASS' : 'FAIL';
          lines.push(`- **[${icon}]** \`${st.keyword} ${st.text}\` _(Line ${st.line || '-'}, ${formatDuration(st.durationMs)})_`);
          if (st.errorMessage) {
            lines.push(`  - Error: \`${st.errorMessage.split('\n')[0]}\``);
          }
        }
        lines.push('');
        lines.push(...ReportGenerator.renderMediaMarkdownLines(sc), '');
      }
    }

    return lines.join('\n');
  }

  static printTerminalSummary(summary, generatedFiles) {
    console.log('\n============================================================');
    console.log(` REPORT SUMMARY | RunID: ${summary.runId} | ${summary.generatedAt}`);
    console.log(
      ` Scenarios: ${summary.total} | Passed: ${summary.passed} | Failed: ${summary.failed} | Pass Rate: ${summary.passRate} | Duration: ${summary.totalDurationFormatted}`
    );
    console.log('------------------------------------------------------------');
    for (const item of generatedFiles) {
      console.log(` [Report] ${item.title} (${item.count})`);
      console.log(`          HTML : ${item.htmlPath}`);
      console.log(`          MD   : ${item.mdPath}`);
    }
    console.log('============================================================\n');
  }

  static openReportFile(projectRoot, reportKey, format = 'html') {
    const latestRunPath = path.join(projectRoot, 'reports', 'latest-run.json');
    if (!fs.existsSync(latestRunPath)) {
      console.error('[ReportGenerator] No reports/latest-run.json found. Run a Cucumber test suite first.');
      process.exitCode = 1;
      return;
    }

    const latest = JSON.parse(fs.readFileSync(latestRunPath, 'utf8'));
    const result = ReportGenerator.generateAllReports({
      projectRoot,
      runId: latest.runId,
      runDate: latest.runDate,
      scenarios: latest.scenarios || [],
      silent: false,
    });

    const def = REPORT_DEFINITIONS.find((d) => d.key === reportKey);
    if (!def) {
      console.error(`[ReportGenerator] Unknown report key "${reportKey}".`);
      process.exitCode = 1;
      return;
    }

    const ext = format === 'md' ? 'md' : 'html';
    const targetPath = path.join(projectRoot, 'reports', `${def.fileBase}.${ext}`);
    if (!fs.existsSync(targetPath)) {
      console.error(`[ReportGenerator] Report file not found: ${targetPath}`);
      process.exitCode = 1;
      return;
    }

    const platform = process.platform;
    let cmd = '';
    if (platform === 'win32') {
      cmd = `start "" "${targetPath}"`;
    } else if (platform === 'darwin') {
      cmd = `open "${targetPath}"`;
    } else {
      cmd = `xdg-open "${targetPath}"`;
    }

    console.log(`[ReportGenerator] Opening ${toPosix(path.relative(projectRoot, targetPath))} (${result.summary.total} scenarios)...`);
    exec(cmd, (err) => {
      if (err) {
        console.warn(`[ReportGenerator] Could not auto-open browser/viewer automatically: ${err.message}`);
        console.log(`[ReportGenerator] Open manually: ${targetPath}`);
      }
    });
  }
}

ReportGenerator.REPORT_DEFINITIONS = REPORT_DEFINITIONS;
ReportGenerator.extractGherkinScenarioContext = extractGherkinScenarioContext;

if (require.main === module) {
  const projectRoot = path.resolve(__dirname, '..');
  const args = process.argv.slice(2);
  const openArg = args.find((a) => a.startsWith('--open='));
  const format = args.includes('--md') ? 'md' : 'html';

  if (openArg) {
    const key = openArg.replace('--open=', '').trim();
    ReportGenerator.openReportFile(projectRoot, key, format);
  } else {
    const latestRunPath = path.join(projectRoot, 'reports', 'latest-run.json');
    if (!fs.existsSync(latestRunPath)) {
      console.log('[ReportGenerator] No reports/latest-run.json found yet; generating empty placeholder reports.');
      ReportGenerator.generateAllReports({
        projectRoot,
        runId: DateTimeUtils.formatIstRunId(),
        runDate: DateTimeUtils.formatIstDateFolder(),
        scenarios: [],
      });
    } else {
      const latest = JSON.parse(fs.readFileSync(latestRunPath, 'utf8'));
      ReportGenerator.generateAllReports({
        projectRoot,
        runId: latest.runId,
        runDate: latest.runDate,
        scenarios: latest.scenarios || [],
      });
    }
  }
}

module.exports = ReportGenerator;
