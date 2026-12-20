const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');

const projectRoot = __dirname;
const reportsDir = path.join(projectRoot, 'reports');
const cucumberJsonPath = path.join(reportsDir, 'cucumber-report.json');

function resolveCucumberJsonPath() {
  if (fs.existsSync(cucumberJsonPath)) return cucumberJsonPath;
  const browser = (process.env.BROWSER || 'chromium').toLowerCase();
  const coursesJson = path.join(reportsDir, `courses-cucumber-${browser}.json`);
  if (fs.existsSync(coursesJson)) return coursesJson;
  if (fs.existsSync(reportsDir)) {
    const match = fs.readdirSync(reportsDir).find((f) => /^courses-cucumber-.*\.json$/i.test(f));
    if (match) return path.join(reportsDir, match);
  }
  return cucumberJsonPath;
}

function extractFeatureFolder(featureUri) {
  const normalized = String(featureUri || '').replace(/\\/g, '/');
  const match = normalized.match(/(?:^|\/)BDD\/features\/([^/]+)\//i);
  if (match) return safeFileName(match[1], 'General');
  return 'General';
}

const REPORT_TITLE = 'Edureka — My Profile Test Execution Report';
const REPORT_SUBTITLE = 'Playwright + Cucumber BDD Customized Extent-Style Report';
const TESTER_NAME = 'Purva Chandrakant Kharche';
const PROJECT_KEY = 'edureka_my_profile';

/**
 * Formats local timestamp as YYYY-MM-DD_HH-MM-SS for report filenames.
 */
function formatFileTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_` +
    `${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`
  );
}

/**
 * Formats human-readable display timestamp.
 */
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

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

function nsToMs(nanoseconds) {
  return (Number(nanoseconds) || 0) / 1e6;
}

function normalizeStatus(rawStatus) {
  const s = String(rawStatus || 'skipped').toLowerCase();
  if (s === 'passed') return 'passed';
  if (s === 'failed' || s === 'ambiguous' || s === 'undefined') return 'failed';
  return 'skipped';
}

function getPackageVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
    return pkg.version || '1.0.0';
  } catch {
    return '1.0.0';
  }
}

function getOsLabel() {
  const type = os.type();
  const rel = os.release();
  const arch = os.arch();
  if (type === 'Windows_NT') {
    return `Windows (${rel}, ${arch})`;
  }
  return `${type} ${rel} (${arch})`;
}

const MODULE_ALIASES = [
  { name: 'UserDetails', patterns: ['userdetails', 'personalanduserdetails'] },
  { name: 'LearningGoals', patterns: ['learninggoals'] },
  { name: 'StudyPlan', patterns: ['studyplan'] },
  { name: 'CareerInterests', patterns: ['careerinterests'] },
  { name: 'ProfessionalDetails', patterns: ['professionaldetails'] },
  { name: 'OtherDetails', patterns: ['otherdetails'] },
  { name: 'CareerServices', patterns: ['careerservices'] },
  { name: 'KnownDefects', patterns: ['knowndefect', 'knowndefects'] },
];

function normalizeIdentifier(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function safeFileName(value, fallback = 'report') {
  let name = String(value || '')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
    .replace(/[. ]+$/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[. ]+|[. ]+$/g, '')
    .slice(0, 120);
  if (!name || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(name)) name = fallback;
  return name;
}

function extractTestCaseIds(name, tags = []) {
  const pattern = /(?:^|[^A-Za-z0-9])@?((?:[A-Za-z][A-Za-z0-9]*_)*TC\d+(?:_TC\d+)*)/gi;
  const extract = (source) => {
    const ids = new Set();
    let match;
    while ((match = pattern.exec(String(source || ''))) !== null) {
      ids.add(match[1]);
    }
    pattern.lastIndex = 0;
    return [...ids];
  };
  const nameIds = extract(name);
  return nameIds.length > 0 ? nameIds : [...new Set(tags.flatMap(extract))];
}

function detectModule(featureName, featureUri, tags = []) {
  const folderName = extractFeatureFolder(featureUri);
  if (folderName !== 'General') {
    return folderName;
  }

  const uri = String(featureUri || '').replace(/\\/g, '/');
  const featureFileName = path.posix.basename(uri, path.posix.extname(uri));
  const featureText = `${featureFileName} ${featureName}`;
  const tagText = tags.join(' ');

  for (const module of MODULE_ALIASES) {
    if (module.patterns.some((pattern) => normalizeIdentifier(tagText).includes(pattern))) {
      return module.name;
    }
  }
  for (const module of MODULE_ALIASES) {
    if (module.patterns.some((pattern) => normalizeIdentifier(featureText).includes(pattern))) {
      return module.name;
    }
  }

  const moduleTag = tags.find((tag) => /^@?module[-_:]/i.test(tag));
  if (moduleTag) return safeFileName(moduleTag.replace(/^@?module[-_:]/i, ''), 'General');
  if (featureFileName) return safeFileName(featureFileName, 'General');
  if (featureName && featureName !== 'Unnamed Feature') return safeFileName(featureName, 'General');
  return 'General';
}

function summarizeScenarios(scenarios) {
  const stepStats = { total: 0, passed: 0, failed: 0, skipped: 0 };
  for (const scenario of scenarios) {
    for (const step of scenario.steps) {
      stepStats.total += 1;
      stepStats[step.status] += 1;
    }
  }
  const scenarioStats = {
    total: scenarios.length,
    passed: scenarios.filter((scenario) => scenario.status === 'passed').length,
    failed: scenarios.filter((scenario) => scenario.status === 'failed').length,
    skipped: scenarios.filter((scenario) => scenario.status === 'skipped').length,
    totalDurationMs: scenarios.reduce((sum, scenario) => sum + scenario.durationMs, 0),
  };
  scenarioStats.passRate = scenarioStats.total
    ? ((scenarioStats.passed / scenarioStats.total) * 100).toFixed(1)
    : '0.0';
  stepStats.passRate = stepStats.total
    ? ((stepStats.passed / stepStats.total) * 100).toFixed(1)
    : '0.0';
  return { scenarioStats, stepStats };
}

/**
 * Deletes stale generated reports before creating fresh ones.
 * Set fullClean=true before starting a brand-new Cucumber run.
 */
function cleanReportsDirectory(fullClean = false) {
  fs.mkdirSync(reportsDir, { recursive: true });
  const entries = fs.readdirSync(reportsDir, { withFileTypes: true });
  const preservedFiles = new Set([
    'cucumber-report.json',
    'cucumber-report.html',
    'failed-report.html',
    'rerun.txt',
  ]);
  const preservedDirs = new Set([
    'ContactUs',
    'CourseDetails',
    'HomePage',
    'MyProfile',
    'Resources',
  ]);

  for (const entry of entries) {
    if (entry.name === '.gitkeep') continue;
    const fullPath = path.join(reportsDir, entry.name);
    if (entry.isFile() && (preservedFiles.has(entry.name) || /^courses-cucumber-.*\.json$/i.test(entry.name))) continue;
    if (!fullClean && entry.isDirectory() && preservedDirs.has(entry.name)) continue;
    fs.rmSync(fullPath, { recursive: true, force: true });
  }
}

/**
 * Extracts base64 PNG screenshots from Cucumber hook/step embeddings,
 * falling back to Screenshots: paths in text/plain metadata if needed.
 */
function extractScreenshotsFromEmbeddings(hooksOrSteps = []) {
  const images = [];
  const seenData = new Set();

  for (const item of hooksOrSteps) {
    const embeddings = Array.isArray(item.embeddings) ? item.embeddings : [];
    for (const emb of embeddings) {
      const mime = String(emb.mime_type || emb.media?.type || '').toLowerCase();
      if (mime === 'image/png' && emb.data) {
        const uri = `data:image/png;base64,${emb.data}`;
        if (!seenData.has(uri)) {
          seenData.add(uri);
          images.push({ src: uri, caption: item.name || item.keyword || 'Failure Screenshot' });
        }
      }
    }
  }

  // Fallback: read file paths logged in text/plain EvidenceManager summary if no inline PNG was found
  if (images.length === 0) {
    for (const item of hooksOrSteps) {
      for (const emb of item.embeddings || []) {
        const mime = String(emb.mime_type || '').toLowerCase();
        if (mime === 'text/plain' && emb.data) {
          const text = Buffer.from(emb.data, 'base64').toString('utf8');
          const match = text.match(/Screenshots:\s*(.+)/i);
          if (match && match[1] && match[1].trim() !== 'None') {
            const firstPath = match[1].split('|')[0].trim();
            const abs = path.isAbsolute(firstPath) ? firstPath : path.resolve(projectRoot, firstPath);
            if (fs.existsSync(abs)) {
              const b64 = fs.readFileSync(abs).toString('base64');
              images.push({ src: `data:image/png;base64,${b64}`, caption: path.basename(abs) });
            }
          }
        }
      }
    }
  }

  return images;
}

/**
 * Extracts browser name from EvidenceManager text/plain embedding or tags/env fallback.
 */
function detectBrowserFromElement(element) {
  for (const hook of [...(element.before || []), ...(element.after || [])]) {
    for (const emb of hook.embeddings || []) {
      if (String(emb.mime_type || '').toLowerCase() === 'text/plain' && emb.data) {
        const decoded = Buffer.from(emb.data, 'base64').toString('utf8');
        const match = decoded.match(/Browser:\s*([^\r\n]+)/i);
        if (match) return match[1].trim();
      }
    }
  }
  const raw = process.env.BROWSER || 'Chrome';
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

/**
 * Parses Cucumber JSON output into normalized scenarios, step counts, and failure screenshots.
 */
function parseCucumberJson(jsonFilePath) {
  if (!fs.existsSync(jsonFilePath)) {
    throw new Error(
      `Cucumber JSON report not found at "${jsonFilePath}". Run Cucumber tests with json formatter first.`
    );
  }

  const rawText = fs.readFileSync(jsonFilePath, 'utf8').trim();
  const features = rawText ? JSON.parse(rawText) : [];

  const scenarios = [];
  const stepStats = { total: 0, passed: 0, failed: 0, skipped: 0 };
  const detectedBrowsers = new Set();

  for (const feature of features) {
    const featureName = feature.name || 'Unnamed Feature';
    const featureUri = feature.uri || '';

    for (const element of feature.elements || []) {
      if (element.type && !['scenario', 'scenario_outline'].includes(element.type)) continue;

      const tags = (element.tags || []).map((t) => t.name).filter(Boolean);
      const browser = detectBrowserFromElement(element);
      detectedBrowsers.add(browser);
      const moduleName = detectModule(featureName, featureUri, tags);
      const testCaseIds = extractTestCaseIds(element.name, tags);

      let scenarioDurationMs = 0;
      const steps = [];
      let hasFailed = false;
      let hasSkippedOnly = true;

      for (const st of element.steps || []) {
        // Hidden Before/After hook entries live in st.hidden when serialized in steps
        if (st.hidden) {
          scenarioDurationMs += nsToMs(st.result?.duration);
          continue;
        }

        const stStatus = normalizeStatus(st.result?.status);
        const stDurationMs = nsToMs(st.result?.duration);
        scenarioDurationMs += stDurationMs;

        stepStats.total += 1;
        stepStats[stStatus] += 1;

        if (stStatus === 'failed') hasFailed = true;
        if (stStatus !== 'skipped') hasSkippedOnly = false;

        let tableRows = null;
        if (Array.isArray(st.rows) && st.rows.length > 0) {
          tableRows = st.rows.map((r) => r.cells || []);
        }

        steps.push({
          keyword: String(st.keyword || '').trim(),
          name: st.name || '',
          line: st.line || '',
          status: stStatus,
          durationMs: stDurationMs,
          errorMessage: st.result?.error_message || '',
          tableRows,
        });
      }

      // Include hook duration in total scenario duration
      for (const hk of [...(element.before || []), ...(element.after || [])]) {
        scenarioDurationMs += nsToMs(hk.result?.duration);
        if (normalizeStatus(hk.result?.status) === 'failed') {
          hasFailed = true;
        }
      }

      const scenarioStatus = hasFailed ? 'failed' : hasSkippedOnly && steps.length > 0 ? 'skipped' : 'passed';
      const allHolders = [...(element.before || []), ...(element.steps || []), ...(element.after || [])];
      const screenshots = scenarioStatus === 'failed' ? extractScreenshotsFromEmbeddings(allHolders) : [];

      const failedStep = steps.find((s) => s.status === 'failed');
      const hookError = [...(element.before || []), ...(element.after || [])]
        .map((h) => h.result?.error_message)
        .find(Boolean);
      const scenarioError = failedStep?.errorMessage || hookError || '';

      scenarios.push({
        id: scenarios.length + 1,
        featureName,
        featureUri,
        name: element.name || 'Unnamed Scenario',
        moduleName,
        testCaseIds,
        testCaseId: testCaseIds.join(', ') || 'Not identified',
        line: element.line || '',
        tags,
        browser,
        status: scenarioStatus,
        durationMs: scenarioDurationMs,
        steps,
        screenshots,
        errorMessage: scenarioError,
      });
    }
  }

  const { scenarioStats, stepStats: computedStepStats } = summarizeScenarios(scenarios);
  Object.assign(stepStats, computedStepStats);

  return {
    scenarios,
    scenarioStats,
    stepStats,
    browsers: detectedBrowsers.size > 0 ? [...detectedBrowsers].join(', ') : 'Chrome',
  };
}

/**
 * Generates an SVG donut chart with Passed, Failed, and Skipped segments.
 */
function buildDonutChartSvg({ passed, failed, skipped, total, centerLabel }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const safeTotal = total > 0 ? total : 1;

  const segments = [
    { count: passed, color: '#10b981' },
    { count: failed, color: '#ef4444' },
    { count: skipped, color: '#f59e0b' },
  ];

  let offset = 0;
  const circles = segments
    .filter((seg) => seg.count > 0)
    .map((seg) => {
      const length = (seg.count / safeTotal) * circumference;
      const circle = `<circle cx="70" cy="70" r="${radius}" fill="transparent" stroke="${seg.color}" stroke-width="16" stroke-dasharray="${length.toFixed(
        2
      )} ${circumference.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(
        2
      )}" transform="rotate(-90 70 70)" stroke-linecap="butt" />`;
      offset += length;
      return circle;
    })
    .join('');

  return `
    <svg viewBox="0 0 140 140" width="144" height="144" class="donut-svg" role="img" aria-label="${escapeHtml(
      centerLabel
    )}">
      <circle cx="70" cy="70" r="${radius}" fill="transparent" stroke="#e2e8f0" stroke-width="16" />
      ${circles}
      <text x="70" y="66" text-anchor="middle" fill="#0f172a" font-size="20" font-weight="700">${escapeHtml(
        centerLabel
      )}</text>
      <text x="70" y="84" text-anchor="middle" fill="#475569" font-size="11">${total} Total</text>
    </svg>`;
}

/**
 * Renders an Extent-style dark HTML report for either all scenarios or failed-only scenarios.
 */
function renderExtentHtml({ parsed, mode = 'full', generatedDate, scopeLabel = '' }) {
  const isFailedMode = mode === 'failed';
  const targetScenarios = isFailedMode
    ? parsed.scenarios.filter((s) => s.status === 'failed')
    : parsed.scenarios;

  const { scenarioStats, stepStats, browsers } = parsed;
  const moduleNames = [...new Set(targetScenarios.map((scenario) => scenario.moduleName))].sort();
  const osLabel = getOsLabel();
  const nodeVersion = process.version;
  const pkgVersion = getPackageVersion();
  const generatedAt = formatDisplayTimestamp(generatedDate);

  const displayTitle = isFailedMode
    ? `${REPORT_TITLE} — Failed Scenarios`
    : scopeLabel
      ? `${REPORT_TITLE} — ${scopeLabel}`
      : REPORT_TITLE;
  const displaySubtitle = isFailedMode
    ? 'Filtered Failure Analysis, Stack Traces & Failure Screenshots'
    : scopeLabel
      ? `${REPORT_SUBTITLE} — ${scopeLabel}`
      : REPORT_SUBTITLE;

  const scenarioDonut = buildDonutChartSvg({
    passed: scenarioStats.passed,
    failed: scenarioStats.failed,
    skipped: scenarioStats.skipped,
    total: scenarioStats.total,
    centerLabel: `${scenarioStats.passRate}%`,
  });

  const stepDonut = buildDonutChartSvg({
    passed: stepStats.passed,
    failed: stepStats.failed,
    skipped: stepStats.skipped,
    total: stepStats.total,
    centerLabel: `${stepStats.passRate}%`,
  });

  const moduleBreakdownHtml =
    !scopeLabel && !isFailedMode
      ? `<section class="module-section">
          <h2>Module-wise Breakdown</h2>
          <div class="module-grid">
            ${moduleNames
              .map((moduleName) => {
                const moduleScenarios = targetScenarios.filter((scenario) => scenario.moduleName === moduleName);
                const { scenarioStats: stats } = summarizeScenarios(moduleScenarios);
                return `<article class="module-card">
                  <h3>${escapeHtml(moduleName)}</h3>
                  <div class="module-counts">
                    <span class="c-pass">Pass ${stats.passed}</span>
                    <span class="c-fail">Fail ${stats.failed}</span>
                    <span class="c-skip">Skipped ${stats.skipped}</span>
                  </div>
                  <div class="module-meta">${stats.total} scenarios · ${escapeHtml(stats.passRate)}% pass rate · ${escapeHtml(
                  formatDuration(stats.totalDurationMs)
                )}</div>
                </article>`;
              })
              .join('')}
          </div>
        </section>`
      : '';

  const scenarioCardsHtml =
    targetScenarios.length === 0
      ? `<div class="empty-card">${
          isFailedMode
            ? 'No failed scenarios recorded in this run. All executed scenarios passed!'
            : 'No scenarios found in reports/cucumber-report.json.'
        }</div>`
      : targetScenarios
          .map((sc) => {
            const tagsHtml = sc.tags.map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join('');
            const stepRowsHtml = sc.steps
              .map((st, idx) => {
                const tableHtml = st.tableRows
                  ? `<div class="step-table-wrap"><table class="data-table">${st.tableRows
                      .map((row) => `<tr>${row.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
                      .join('')}</table></div>`
                  : '';
                const errHtml = st.errorMessage
                  ? `<pre class="error-pre">${escapeHtml(st.errorMessage)}</pre>`
                  : '';
                return `
                  <tr class="step-row step-${st.status}">
                    <td class="col-idx">${idx + 1}</td>
                    <td class="col-kw"><span class="kw">${escapeHtml(st.keyword)}</span></td>
                    <td>${escapeHtml(st.name)}${tableHtml}${errHtml}</td>
                    <td class="col-status"><span class="badge badge-${st.status}">${st.status.toUpperCase()}</span></td>
                    <td class="col-dur">${escapeHtml(formatDuration(st.durationMs))}</td>
                  </tr>`;
              })
              .join('');

            const screenshotsHtml =
              sc.screenshots.length > 0
                ? `<div class="shot-section">
                    <div class="section-label">Failure Screenshots (${sc.screenshots.length})</div>
                    <div class="shot-grid">
                      ${sc.screenshots
                        .map(
                          (shot) => `
                        <div class="shot-card">
                          <img src="${shot.src}" alt="${escapeHtml(shot.caption)}" onclick="openLightbox(this.src)" />
                          <div class="shot-cap">${escapeHtml(shot.caption)}</div>
                        </div>`
                        )
                        .join('')}
                    </div>
                  </div>`
                : '';

            return `
              <details class="scenario-card status-${sc.status}" data-status="${sc.status}" data-module="${escapeHtml(
              sc.moduleName
            )}" open>
                <summary class="scenario-header">
                  <div class="scenario-title-block">
                    <span class="badge badge-${sc.status}">${sc.status.toUpperCase()}</span>
                    <div>
                      <div class="scenario-name">${sc.id}. ${escapeHtml(sc.name)}</div>
                      <div class="scenario-sub">Module: ${escapeHtml(sc.moduleName)} · Test Case ID: ${escapeHtml(
              sc.testCaseId
            )} · Feature: ${escapeHtml(sc.featureName)} • <code>${escapeHtml(
              sc.featureUri
            )}${sc.line ? `:${sc.line}` : ''}</code> • Browser: ${escapeHtml(sc.browser)}</div>
                    </div>
                  </div>
                  <div class="scenario-right">
                    <span class="dur-pill">${escapeHtml(formatDuration(sc.durationMs))}</span>
                    <span class="count-pill">${sc.steps.length} steps</span>
                  </div>
                </summary>
                <div class="scenario-body">
                  ${tagsHtml ? `<div class="tags-row">${tagsHtml}</div>` : ''}
                  ${
                    sc.errorMessage
                      ? `<div class="section-label">Error Details / Stack Trace</div><pre class="error-pre">${escapeHtml(
                          sc.errorMessage
                        )}</pre>`
                      : ''
                  }
                  <table class="steps-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Keyword</th>
                        <th>Step Description</th>
                        <th>Status</th>
                        <th>Duration</th>
                      </tr>
                    </thead>
                    <tbody>${stepRowsHtml}</tbody>
                  </table>
                  ${screenshotsHtml}
                </div>
              </details>`;
          })
          .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(displayTitle)}</title>
  <style>
    :root {
      --bg: #f1f5f9;
      --surface: #ffffff;
      --card: #ffffff;
      --card-hover: #f8fafc;
      --border: #cbd5e1;
      --text: #0f172a;
      --muted: #475569;
      --pass: #059669;
      --pass-bg: #ecfdf5;
      --fail: #dc2626;
      --fail-bg: #fef2f2;
      --skip: #d97706;
      --skip-bg: #fffbeb;
      --accent: #0284c7;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background: linear-gradient(180deg, #f8fafc 0%, var(--bg) 100%);
      color: var(--text);
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      line-height: 1.5;
    }
    .container { max-width: 1360px; margin: 0 auto; }
    .hero {
      background: linear-gradient(135deg, #ffffff 0%, #f0f9ff 100%);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 22px 24px;
      margin-bottom: 18px;
      box-shadow: 0 6px 20px rgba(15, 23, 42, 0.06);
    }
    .extent-badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.12em;
      color: #ffffff;
      background: linear-gradient(90deg, #0284c7, #0ea5e9);
      padding: 4px 10px;
      border-radius: 999px;
      margin-bottom: 10px;
    }
    .hero h1 { margin: 0 0 4px; font-size: 24px; color: #0f172a; }
    .hero .subtitle { color: var(--muted); font-size: 13.5px; margin-bottom: 14px; }
    .pills-row { display: flex; flex-wrap: wrap; gap: 10px; }
    .header-pill {
      background: #ffffff;
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 5px 12px;
      font-size: 12px;
      color: #334155;
    }
    .header-pill strong { color: var(--accent); font-weight: 600; }
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
      gap: 12px;
      margin-bottom: 18px;
    }
    .metric-card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 15px 18px;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
    }
    .metric-label { font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); font-weight: 600; }
    .metric-value { font-size: 26px; font-weight: 700; margin-top: 4px; color: #0f172a; }
    .c-pass { color: var(--pass); }
    .c-fail { color: var(--fail); }
    .c-skip { color: var(--skip); }
    .c-accent { color: var(--accent); }
    .analytics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(310px, 1fr));
      gap: 14px;
      margin-bottom: 20px;
    }
    .panel {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px 20px;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
    }
    .panel h2 {
      margin: 0 0 14px;
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #1e293b;
    }
    .chart-flex { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
    .legend { display: flex; flex-direction: column; gap: 8px; flex: 1; min-width: 140px; }
    .legend-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      padding: 5px 10px;
      background: #f8fafc;
      border: 1px solid var(--border);
      border-radius: 8px;
      color: #1e293b;
    }
    .dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; margin-right: 8px; }
    .meta-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .meta-table td { padding: 7px 6px; border-bottom: 1px solid #e2e8f0; }
    .meta-table tr:last-child td { border-bottom: none; }
    .meta-key { color: var(--muted); width: 42%; font-weight: 500; }
    .meta-val { color: #0f172a; font-weight: 600; word-break: break-word; }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-bottom: 14px;
    }
    .filter-group { display: flex; gap: 8px; flex-wrap: wrap; }
    .filter-btn {
      background: var(--card);
      color: var(--muted);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 6px 12px;
      font-size: 12.5px;
      cursor: pointer;
    }
    .filter-btn.active, .filter-btn:hover { background: var(--accent); color: #ffffff; font-weight: 600; border-color: var(--accent); }
    .search-box {
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 7px 12px;
      min-width: 240px;
      font-size: 13px;
    }
    .scenario-card {
      background: var(--card);
      border: 1px solid var(--border);
      border-left: 4px solid var(--border);
      border-radius: 12px;
      margin-bottom: 12px;
      overflow: hidden;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
    }
    .scenario-card.status-passed { border-left-color: var(--pass); }
    .scenario-card.status-failed { border-left-color: var(--fail); }
    .scenario-card.status-skipped { border-left-color: var(--skip); }
    .scenario-header {
      list-style: none;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 14px 18px;
      cursor: pointer;
    }
    .scenario-header:hover { background: var(--card-hover); }
    .scenario-title-block { display: flex; align-items: flex-start; gap: 12px; }
    .scenario-name { font-weight: 600; font-size: 15px; color: #0f172a; }
    .scenario-sub { font-size: 12px; color: var(--muted); margin-top: 2px; }
    .scenario-right { display: flex; gap: 8px; align-items: center; flex-shrink: 0; }
    .dur-pill, .count-pill {
      font-size: 12px;
      padding: 3px 9px;
      border-radius: 999px;
      background: #f8fafc;
      border: 1px solid var(--border);
      color: #334155;
    }
    .scenario-body { padding: 0 18px 18px; border-top: 1px solid #e2e8f0; }
    .tags-row { padding: 10px 0 4px; display: flex; flex-wrap: wrap; gap: 6px; }
    .tag-pill {
      font-size: 11px;
      background: #e0f2fe;
      color: #0369a1;
      border: 1px solid #bae6fd;
      border-radius: 6px;
      padding: 2px 8px;
    }
    .badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 999px;
      letter-spacing: 0.03em;
    }
    .badge-passed { background: var(--pass-bg); color: #047857; border: 1px solid rgba(5,150,105,0.35); }
    .badge-failed { background: var(--fail-bg); color: #b91c1c; border: 1px solid rgba(220,38,38,0.35); }
    .badge-skipped { background: var(--skip-bg); color: #b45309; border: 1px solid rgba(217,119,6,0.35); }
    .steps-table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
    .steps-table th, .steps-table td {
      border: 1px solid var(--border);
      padding: 8px 10px;
      text-align: left;
      vertical-align: top;
    }
    .steps-table th { background: #f1f5f9; color: #1e293b; font-weight: 600; }
    .col-idx { width: 42px; color: var(--muted); }
    .col-kw { width: 80px; }
    .col-status { width: 100px; }
    .col-dur { width: 95px; color: var(--muted); }
    .kw { color: var(--accent); font-weight: 700; }
    code {
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      padding: 1px 6px;
      border-radius: 5px;
      font-family: Consolas, monospace;
      font-size: 12px;
      color: #0f172a;
    }
    .error-pre {
      margin: 8px 0 0;
      padding: 10px 12px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      border-radius: 8px;
      color: #991b1b;
      font-family: Consolas, monospace;
      font-size: 12px;
      white-space: pre-wrap;
      overflow-x: auto;
    }
    .step-table-wrap { margin-top: 6px; overflow-x: auto; }
    .data-table { border-collapse: collapse; font-size: 12px; width: auto; }
    .data-table td { border: 1px solid var(--border); padding: 4px 8px; background: #f8fafc; }
    .shot-section { margin-top: 14px; }
    .section-label { font-size: 12.5px; font-weight: 600; color: #b91c1c; margin-bottom: 8px; text-transform: uppercase; }
    .shot-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; }
    .shot-card {
      background: #f8fafc;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 8px;
    }
    .shot-card img {
      width: 100%;
      max-height: 280px;
      object-fit: contain;
      border-radius: 6px;
      cursor: zoom-in;
      display: block;
      background: #ffffff;
    }
    .shot-cap { font-size: 11px; color: var(--muted); margin-top: 6px; }
    .empty-card {
      background: var(--card);
      border: 1px dashed var(--border);
      border-radius: 12px;
      padding: 36px 20px;
      text-align: center;
      color: var(--muted);
    }
    .module-section { margin: 0 0 20px; }
    .module-section h2 { margin: 0 0 12px; font-size: 15px; text-transform: uppercase; letter-spacing: 0.05em; color: #1e293b; }
    .module-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; }
    .module-card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 14px 16px; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04); }
    .module-card h3 { margin: 0 0 10px; font-size: 15px; color: #0f172a; }
    .module-counts { display: flex; flex-wrap: wrap; gap: 12px; font-size: 12px; font-weight: 700; }
    .module-meta { color: var(--muted); font-size: 12px; margin-top: 9px; }
    #lightbox {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.85);
      z-index: 9999;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    #lightbox img { max-width: 95%; max-height: 92%; border-radius: 8px; border: 1px solid var(--border); }
  </style>
</head>
<body>
  <div class="container">
    <header class="hero">
      <div class="extent-badge">EXTENT REPORT</div>
      <h1>${escapeHtml(displayTitle)}</h1>
      <div class="subtitle">${escapeHtml(displaySubtitle)}</div>
      <div class="pills-row">
        <span class="header-pill"><strong>Tester:</strong> ${escapeHtml(TESTER_NAME)}</span>
        <span class="header-pill"><strong>Project:</strong> ${escapeHtml(PROJECT_KEY)}</span>
        <span class="header-pill"><strong>Browser:</strong> ${escapeHtml(browsers)}</span>
        <span class="header-pill"><strong>OS:</strong> ${escapeHtml(osLabel)}</span>
      </div>
    </header>

    <section class="metrics-grid">
      <div class="metric-card"><div class="metric-label">Total Scenarios</div><div class="metric-value c-accent">${scenarioStats.total}</div></div>
      <div class="metric-card"><div class="metric-label">Passed</div><div class="metric-value c-pass">${scenarioStats.passed}</div></div>
      <div class="metric-card"><div class="metric-label">Failed</div><div class="metric-value c-fail">${scenarioStats.failed}</div></div>
      <div class="metric-card"><div class="metric-label">Skipped</div><div class="metric-value c-skip">${scenarioStats.skipped}</div></div>
      <div class="metric-card"><div class="metric-label">Pass Rate</div><div class="metric-value">${escapeHtml(scenarioStats.passRate)}%</div></div>
      <div class="metric-card"><div class="metric-label">Total Duration</div><div class="metric-value">${escapeHtml(formatDuration(scenarioStats.totalDurationMs))}</div></div>
    </section>

    <section class="analytics-grid">
      <div class="panel">
        <h2>Scenarios Pass / Fail Chart</h2>
        <div class="chart-flex">
          ${scenarioDonut}
          <div class="legend">
            <div class="legend-item"><span><span class="dot" style="background:var(--pass)"></span>Passed</span><strong>${scenarioStats.passed}</strong></div>
            <div class="legend-item"><span><span class="dot" style="background:var(--fail)"></span>Failed</span><strong>${scenarioStats.failed}</strong></div>
            <div class="legend-item"><span><span class="dot" style="background:var(--skip)"></span>Skipped</span><strong>${scenarioStats.skipped}</strong></div>
          </div>
        </div>
      </div>

      <div class="panel">
        <h2>Steps Execution Chart</h2>
        <div class="chart-flex">
          ${stepDonut}
          <div class="legend">
            <div class="legend-item"><span><span class="dot" style="background:var(--pass)"></span>Passed</span><strong>${stepStats.passed}</strong></div>
            <div class="legend-item"><span><span class="dot" style="background:var(--fail)"></span>Failed</span><strong>${stepStats.failed}</strong></div>
            <div class="legend-item"><span><span class="dot" style="background:var(--skip)"></span>Skipped</span><strong>${stepStats.skipped}</strong></div>
          </div>
        </div>
      </div>

      <div class="panel">
        <h2>Environment &amp; Execution Metadata</h2>
        <table class="meta-table">
          <tr><td class="meta-key">Project</td><td class="meta-val">${escapeHtml(`${PROJECT_KEY} v${pkgVersion}`)}</td></tr>
          <tr><td class="meta-key">Tester</td><td class="meta-val">${escapeHtml(TESTER_NAME)}</td></tr>
          <tr><td class="meta-key">Browser</td><td class="meta-val">${escapeHtml(browsers)}</td></tr>
          <tr><td class="meta-key">OS</td><td class="meta-val">${escapeHtml(osLabel)}</td></tr>
          <tr><td class="meta-key">Node.js Runtime</td><td class="meta-val">${escapeHtml(nodeVersion)}</td></tr>
          <tr><td class="meta-key">Generated At</td><td class="meta-val">${escapeHtml(generatedAt)}</td></tr>
        </table>
      </div>
    </section>

    ${moduleBreakdownHtml}

    <div class="toolbar">
      <div class="filter-group">
        <button class="filter-btn active" onclick="filterScenarios('all', this)">All (${targetScenarios.length})</button>
        <button class="filter-btn" onclick="filterScenarios('passed', this)">Passed (${targetScenarios.filter((s) => s.status === 'passed').length})</button>
        <button class="filter-btn" onclick="filterScenarios('failed', this)">Failed (${targetScenarios.filter((s) => s.status === 'failed').length})</button>
        <button class="filter-btn" onclick="filterScenarios('skipped', this)">Skipped (${targetScenarios.filter((s) => s.status === 'skipped').length})</button>
      </div>
      ${
        moduleNames.length > 1
          ? `<select class="search-box" aria-label="Filter by module" onchange="filterModule(this.value)">
              <option value="all">All modules</option>
              ${moduleNames.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('')}
            </select>`
          : ''
      }
      <input type="search" class="search-box" placeholder="Search scenario or feature..." oninput="searchScenarios(this.value)" />
    </div>

    <main id="scenarios-list">
      ${scenarioCardsHtml}
    </main>
  </div>

  <div id="lightbox" onclick="this.style.display='none'">
    <img id="lightbox-img" src="" alt="Screenshot preview" />
  </div>

  <script>
    let currentStatusFilter = 'all';
    let currentModuleFilter = 'all';
    let currentSearch = '';
    function applyFilters() {
      const cards = document.querySelectorAll('.scenario-card');
      cards.forEach((card) => {
        const st = card.getAttribute('data-status');
        const text = card.textContent.toLowerCase();
        const matchStatus = currentStatusFilter === 'all' || st === currentStatusFilter;
        const matchModule = currentModuleFilter === 'all' || card.getAttribute('data-module') === currentModuleFilter;
        const matchSearch = !currentSearch || text.includes(currentSearch);
        card.style.display = matchStatus && matchModule && matchSearch ? '' : 'none';
      });
    }
    function filterScenarios(status, btn) {
      currentStatusFilter = status;
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      applyFilters();
    }
    function filterModule(moduleName) {
      currentModuleFilter = moduleName;
      applyFilters();
    }
    function searchScenarios(val) {
      currentSearch = String(val || '').toLowerCase().trim();
      applyFilters();
    }
    function openLightbox(src) {
      document.getElementById('lightbox-img').src = src;
      document.getElementById('lightbox').style.display = 'flex';
    }
  </script>
</body>
</html>`;
}

/**
 * Generates the timestamped custom Extent-style HTML report and failed-only HTML report.
 */
function generateReports() {
  cleanReportsDirectory(false);

  const parsed = parseCucumberJson(resolveCucumberJsonPath());
  const now = new Date();
  const timestamp = formatFileTimestamp(now);

  const customExtentFile = `custom-extent-report_${timestamp}.html`;
  const customExtentPath = path.join(reportsDir, customExtentFile);
  const failedReportPath = path.join(reportsDir, 'failed-report.html');
  const modulesDir = path.join(reportsDir, 'modules');
  const scenariosDir = path.join(reportsDir, 'scenarios');
  fs.mkdirSync(modulesDir, { recursive: true });
  fs.mkdirSync(scenariosDir, { recursive: true });

  // Ensure all 5 BDD/features folders exist in reports/
  const bddFeaturesDir = path.join(projectRoot, 'BDD', 'features');
  if (fs.existsSync(bddFeaturesDir)) {
    for (const entry of fs.readdirSync(bddFeaturesDir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        fs.mkdirSync(path.join(reportsDir, entry.name), { recursive: true });
      }
    }
  }

  fs.writeFileSync(
    customExtentPath,
    renderExtentHtml({ parsed, mode: 'full', generatedDate: now }),
    'utf8'
  );
  fs.writeFileSync(
    failedReportPath,
    renderExtentHtml({ parsed, mode: 'failed', generatedDate: now }),
    'utf8'
  );

  const scenariosByModule = new Map();
  for (const scenario of parsed.scenarios) {
    const scenarios = scenariosByModule.get(scenario.moduleName) || [];
    scenarios.push(scenario);
    scenariosByModule.set(scenario.moduleName, scenarios);
  }

  for (const [moduleName, scenarios] of scenariosByModule) {
    const moduleFile = `${safeFileName(moduleName)}-report_${timestamp}.html`;
    const moduleParsed = { ...parsed, scenarios, ...summarizeScenarios(scenarios) };
    fs.writeFileSync(
      path.join(modulesDir, moduleFile),
      renderExtentHtml({
        parsed: moduleParsed,
        generatedDate: now,
        scopeLabel: `${moduleName} Module`,
      }),
      'utf8'
    );
  }

  const scenarioFileCounts = new Map();
  for (const scenario of parsed.scenarios) {
    const baseName = safeFileName(scenario.testCaseIds.join('_') || scenario.name, `scenario-${scenario.id}`);
    const occurrence = (scenarioFileCounts.get(baseName) || 0) + 1;
    scenarioFileCounts.set(baseName, occurrence);
    const scenarioName = occurrence > 1 ? `${baseName}-${occurrence}` : baseName;
    const scenarioParsed = {
      ...parsed,
      scenarios: [scenario],
      ...summarizeScenarios([scenario]),
    };
    const scenarioHtml = renderExtentHtml({
      parsed: scenarioParsed,
      generatedDate: now,
      scopeLabel: `Scenario — ${scenario.name}`,
    });
    fs.writeFileSync(
      path.join(scenariosDir, `${scenarioName}_${timestamp}.html`),
      scenarioHtml,
      'utf8'
    );
    const featureFolder = extractFeatureFolder(scenario.featureUri);
    const featureFolderDir = path.join(reportsDir, featureFolder);
    fs.mkdirSync(featureFolderDir, { recursive: true });
    for (const existing of fs.readdirSync(featureFolderDir)) {
      if (existing === `${scenarioName}.html` || existing.startsWith(`${scenarioName}_`)) {
        fs.rmSync(path.join(featureFolderDir, existing), { force: true });
      }
    }
    fs.writeFileSync(
      path.join(featureFolderDir, `${scenarioName}.html`),
      scenarioHtml,
      'utf8'
    );
  }

  console.log('\n============================================================');
  console.log(' EDUREKA — MY PROFILE EXTENT REPORT SUMMARY');
  console.log('------------------------------------------------------------');
  console.log(
    ` Scenarios: ${parsed.scenarioStats.total} | Passed: ${parsed.scenarioStats.passed} | Failed: ${parsed.scenarioStats.failed} | Skipped: ${parsed.scenarioStats.skipped} | Pass Rate: ${parsed.scenarioStats.passRate}%`
  );
  console.log(` Standard HTML : reports/cucumber-report.html`);
  console.log(` Standard JSON : reports/cucumber-report.json`);
  console.log(` Failed Rerun  : reports/rerun.txt`);
  console.log(` Failed HTML   : reports/failed-report.html`);
  console.log(` Extent HTML   : reports/${customExtentFile}`);
  console.log(` Module HTML   : reports/modules/ (${scenariosByModule.size} modules)`);
  console.log(` Scenario HTML : reports/scenarios/ (${parsed.scenarios.length} scenarios)`);
  for (const scenario of parsed.scenarios) {
    const folder = extractFeatureFolder(scenario.featureUri);
    const name = safeFileName(scenario.testCaseIds.join('_') || scenario.name, `scenario-${scenario.id}`);
    console.log(` Folder Report : reports/${folder}/${name}.html`);
  }
  console.log('============================================================\n');

  try {
    const ExtentReport = require('./utils/ExtentReport');
    new ExtentReport(projectRoot).rebuildAllReports();
  } catch (err) {
    console.warn(`[generateReport] ExtentReport rebuild skipped: ${err.message}`);
  }

  return { customExtentPath, failedReportPath, parsed, modulesDir, scenariosDir };
}

/**
 * Cleans reports/, executes Cucumber tests, and always generates Extent + failed HTML reports.
 */
function runWithCleanAndReport(cucumberArgs = ['-p', 'all']) {
  cleanReportsDirectory(true);

  const cucumberBin = path.join(projectRoot, 'node_modules', '@cucumber', 'cucumber', 'bin', 'cucumber.js');
  const args = cucumberArgs.length > 0 ? cucumberArgs : ['-p', 'all'];
  const result = spawnSync(process.execPath, [cucumberBin, ...args], {
    cwd: projectRoot,
    stdio: 'inherit',
  });

  if (fs.existsSync(resolveCucumberJsonPath())) {
    generateReports();
  } else {
    console.warn('[generateReport] cucumber-report.json was not produced (possible hook or config abort).');
  }

  process.exitCode = result.status ?? 0;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.includes('--clean')) {
    cleanReportsDirectory(true);
    console.log('[generateReport] Cleared previous files in reports/.');
  } else if (args.includes('--run')) {
    const cucumberArgs = args.filter((a) => a !== '--run');
    runWithCleanAndReport(cucumberArgs);
  } else {
    generateReports();
  }
}

module.exports = {
  cleanReportsDirectory,
  generateReports,
  parseCucumberJson,
  renderExtentHtml,
};
