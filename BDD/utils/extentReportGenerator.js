const fs = require('node:fs');
const path = require('node:path');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeFileName(value) {
  return String(value || 'item')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'item';
}

function stripAnsi(text) {
  return String(text ?? '').replace(/\u001b\[[0-9;]*m/g, '');
}

function formatDuration(ms) {
  const safeMs = Math.max(0, Math.round(Number(ms) || 0));
  if (safeMs < 1000) return `${safeMs} ms`;
  const totalSeconds = safeMs / 1000;
  if (totalSeconds < 60) return `${totalSeconds.toFixed(2)} s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = (totalSeconds % 60).toFixed(1);
  return `${minutes}m ${seconds}s`;
}

function formatTimestampForFile(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    '_',
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
    '_',
    String(date.getMilliseconds()).padStart(3, '0')
  ].join('');
}

function formatDisplayDateTime(date = new Date()) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'medium',
    hour12: true
  }).format(date);
}

function ensureExtentDirectories(projectRoot) {
  const reportDir = path.resolve(projectRoot, 'reports', 'extent-report');
  const screenshotDir = path.join(reportDir, 'screenshots');
  fs.mkdirSync(screenshotDir, { recursive: true });
  return { reportDir, screenshotDir };
}

/**
 * Copies a screenshot file or writes a Buffer into reports/extent-report/screenshots/
 * and returns a relative path (screenshots/<file>.png) for portable HTML rendering.
 */
function saveFailureScreenshot({ projectRoot, sourcePath, buffer, testName }) {
  const { screenshotDir } = ensureExtentDirectories(projectRoot);
  const fileName = `${sanitizeFileName(testName)}-${Date.now()}-${Math.floor(Math.random() * 1000)}.png`;
  const destPath = path.join(screenshotDir, fileName);

  if (buffer && Buffer.isBuffer(buffer)) {
    fs.writeFileSync(destPath, buffer);
  } else if (sourcePath && fs.existsSync(sourcePath)) {
    fs.copyFileSync(sourcePath, destPath);
  } else {
    return null;
  }

  return `screenshots/${fileName}`;
}

function normalizeStatus(rawStatus) {
  const value = String(rawStatus || 'unknown').toLowerCase();
  if (value === 'passed' || value === 'pass') return 'passed';
  if (value === 'failed' || value === 'fail' || value === 'timedout' || value === 'interrupted') return 'failed';
  if (value === 'skipped' || value === 'pending' || value === 'undefined' || value === 'skip') return 'skipped';
  return 'failed';
}

function computeSummary(tests) {
  const summary = {
    total: tests.length,
    passed: 0,
    failed: 0,
    skipped: 0,
    totalDurationMs: 0,
    passPercentage: '0.0'
  };

  for (const t of tests) {
    const status = normalizeStatus(t.status);
    if (status === 'passed') summary.passed += 1;
    else if (status === 'skipped') summary.skipped += 1;
    else summary.failed += 1;
    summary.totalDurationMs += Math.max(0, Number(t.durationMs) || 0);
  }

  if (summary.total > 0) {
    summary.passPercentage = ((summary.passed / summary.total) * 100).toFixed(1);
  }
  return summary;
}

function buildExtentHtml(reportData) {
  const {
    projectName = 'Edureka Home Page Automation',
    suiteName = 'Automation Test Suite',
    executionDate = formatDisplayDateTime(new Date()),
    browsers = [],
    totalWallDurationMs = 0,
    tests = []
  } = reportData;

  const summary = computeSummary(tests);
  const effectiveTotalMs = totalWallDurationMs > 0 ? totalWallDurationMs : summary.totalDurationMs;
  const browserText = browsers.length > 0 ? browsers.join(', ') : 'chromium';

  const passPctNum = summary.total > 0 ? (summary.passed / summary.total) * 100 : 0;
  const failPctNum = summary.total > 0 ? (summary.failed / summary.total) * 100 : 0;
  const skipPctNum = summary.total > 0 ? (summary.skipped / summary.total) * 100 : 0;

  const circumference = 2 * Math.PI * 46;
  const passArc = (passPctNum / 100) * circumference;
  const failArc = (failPctNum / 100) * circumference;
  const skipArc = (skipPctNum / 100) * circumference;

  const uniqueBrowsers = [...new Set(tests.map((t) => t.browser || 'chromium'))];

  const navItemsHtml = tests.map((t, index) => {
    const status = normalizeStatus(t.status);
    const icon = status === 'passed' ? '✓' : status === 'failed' ? '✕' : '↷';
    return `
      <button type="button" class="nav-item status-${status}" data-index="${index}" data-status="${status}" data-browser="${escapeHtml(t.browser || 'chromium')}" onclick="selectTest(${index})">
        <span class="nav-badge ${status}">${icon}</span>
        <span class="nav-meta">
          <span class="nav-title">${escapeHtml(t.name)}</span>
          <span class="nav-sub">${escapeHtml(t.browser || 'chromium')} · ${escapeHtml(formatDuration(t.durationMs))}</span>
        </span>
      </button>`;
  }).join('\n');

  const testCardsHtml = tests.map((t, index) => {
    const status = normalizeStatus(t.status);
    const statusLabel = status.toUpperCase();
    const cleanError = stripAnsi(t.errorMessage || '');
    const cleanStack = stripAnsi(t.stackTrace || '');
    const tagsHtml = (t.tags || [])
      .map((tag) => `<span class="tag-pill">${escapeHtml(tag)}</span>`)
      .join('');

    const stepsHtml = (t.steps && t.steps.length > 0)
      ? `<div class="detail-section">
          <h4>Execution Steps (${t.steps.length})</h4>
          <div class="steps-table">
            ${t.steps.map((step, sIdx) => {
              const sStatus = normalizeStatus(step.status);
              return `<div class="step-row ${sStatus}">
                <span class="step-idx">#${sIdx + 1}</span>
                <span class="step-status ${sStatus}">${sStatus.toUpperCase()}</span>
                <span class="step-text">${escapeHtml(step.name || step.text || '')}</span>
                <span class="step-time">${escapeHtml(formatDuration(step.durationMs))}</span>
              </div>`;
            }).join('')}
          </div>
        </div>`
      : '';

    const errorHtml = (cleanError || cleanStack)
      ? `<div class="detail-section error-box">
          <div class="error-header" onclick="toggleError(${index})">
            <h4>Failure Details &amp; Stack Trace</h4>
            <span class="toggle-hint" id="err-toggle-${index}">Hide Details ▲</span>
          </div>
          <div class="error-body" id="err-body-${index}">
            ${cleanError ? `<div class="error-message">${escapeHtml(cleanError)}</div>` : ''}
            ${cleanStack ? `<pre class="stack-trace">${escapeHtml(cleanStack)}</pre>` : ''}
          </div>
        </div>`
      : '';

    const screenshotHtml = t.screenshotPath
      ? `<div class="detail-section">
          <h4>Failure Screenshot</h4>
          <div class="screenshot-card">
            <img src="${escapeHtml(t.screenshotPath)}" alt="Failure screenshot for ${escapeHtml(t.name)}" onclick="openLightbox('${escapeHtml(t.screenshotPath)}', '${escapeHtml(t.name)}')" />
            <div class="screenshot-caption">Click screenshot to enlarge (${escapeHtml(t.screenshotPath)})</div>
          </div>
        </div>`
      : '';

    return `
      <article class="test-card status-${status}" id="test-card-${index}" data-status="${status}" data-browser="${escapeHtml(t.browser || 'chromium')}" data-search="${escapeHtml(`${t.name} ${t.description || ''} ${t.suite || ''} ${t.browser || ''} ${cleanError}`.toLowerCase())}">
        <div class="card-header" onclick="toggleCard(${index})">
          <div class="card-title-wrap">
            <span class="status-pill ${status}">${statusLabel}</span>
            <div>
              <h3 class="card-title">${escapeHtml(t.name)}</h3>
              <p class="card-desc">${escapeHtml(t.description || t.suite || 'Automated Test Case')}</p>
            </div>
          </div>
          <div class="card-right">
            <span class="browser-pill">${escapeHtml(t.browser || 'chromium')}</span>
            <span class="duration-pill">${escapeHtml(formatDuration(t.durationMs))}</span>
            <span class="chevron" id="chevron-${index}">▼</span>
          </div>
        </div>
        <div class="card-body ${status === 'failed' ? 'open' : ''}" id="card-body-${index}">
          <div class="meta-grid">
            <div><span class="meta-label">Suite / Feature:</span> <span>${escapeHtml(t.suite || '-')}</span></div>
            <div><span class="meta-label">Browser:</span> <span>${escapeHtml(t.browser || 'chromium')}</span></div>
            <div><span class="meta-label">Location:</span> <span>${escapeHtml(t.location || '-')}</span></div>
            <div><span class="meta-label">Duration:</span> <span>${escapeHtml(formatDuration(t.durationMs))}</span></div>
          </div>
          ${tagsHtml ? `<div class="tags-row">${tagsHtml}</div>` : ''}
          ${stepsHtml}
          ${errorHtml}
          ${screenshotHtml}
        </div>
      </article>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Extent Report - ${escapeHtml(projectName)}</title>
  <style>
    :root {
      --bg: #0f172a;
      --surface: #1e293b;
      --surface-2: #273449;
      --border: #334155;
      --text: #f1f5f9;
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
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
    }
    .topbar {
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
      border-bottom: 1px solid var(--border);
      padding: 20px 28px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }
    .brand h1 {
      margin: 0;
      font-size: 1.35rem;
      letter-spacing: -0.01em;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-badge {
      background: rgba(56, 189, 248, 0.16);
      color: var(--accent);
      border: 1px solid rgba(56, 189, 248, 0.35);
      font-size: 0.72rem;
      padding: 2px 8px;
      border-radius: 999px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .brand p { margin: 4px 0 0; color: var(--muted); font-size: 0.9rem; }
    .run-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      font-size: 0.85rem;
      color: var(--muted);
    }
    .run-chip {
      background: var(--surface);
      border: 1px solid var(--border);
      padding: 6px 12px;
      border-radius: 8px;
    }
    .run-chip strong { color: var(--text); }
    .container {
      max-width: 1440px;
      margin: 0 auto;
      padding: 22px 28px 40px;
    }
    .dashboard-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
      gap: 14px;
      margin-bottom: 20px;
    }
    .stat-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px 18px;
      position: relative;
      overflow: hidden;
    }
    .stat-card::before {
      content: "";
      position: absolute;
      left: 0; top: 0; bottom: 0;
      width: 4px;
      background: var(--accent);
    }
    .stat-card.pass::before { background: var(--pass); }
    .stat-card.fail::before { background: var(--fail); }
    .stat-card.skip::before { background: var(--skip); }
    .stat-label { font-size: 0.78rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .stat-value { font-size: 1.75rem; font-weight: 700; margin-top: 6px; }
    .stat-card.pass .stat-value { color: var(--pass); }
    .stat-card.fail .stat-value { color: var(--fail); }
    .stat-card.skip .stat-value { color: var(--skip); }
    .chart-panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px 20px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 22px;
    }
    .chart-left { display: flex; align-items: center; gap: 20px; }
    .legend { display: flex; flex-wrap: wrap; gap: 18px; font-size: 0.9rem; }
    .legend-item { display: flex; align-items: center; gap: 8px; }
    .dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
    .dot.pass { background: var(--pass); }
    .dot.fail { background: var(--fail); }
    .dot.skip { background: var(--skip); }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
    }
    .filter-group { display: flex; flex-wrap: wrap; gap: 8px; }
    .filter-btn {
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
      padding: 7px 14px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 0.85rem;
      font-weight: 500;
    }
    .filter-btn.active {
      background: var(--accent);
      color: #0f172a;
      border-color: var(--accent);
      font-weight: 600;
    }
    .search-input {
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 8px 12px;
      min-width: 260px;
      font-size: 0.9rem;
    }
    .workspace {
      display: grid;
      grid-template-columns: 310px 1fr;
      gap: 18px;
      align-items: start;
    }
    @media (max-width: 960px) {
      .workspace { grid-template-columns: 1fr; }
    }
    .sidebar {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 12px;
      max-height: 75vh;
      overflow-y: auto;
      position: sticky;
      top: 16px;
    }
    .sidebar h3 {
      margin: 4px 6px 10px;
      font-size: 0.82rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--muted);
    }
    .nav-item {
      width: 100%;
      text-align: left;
      background: transparent;
      border: 1px solid transparent;
      color: var(--text);
      padding: 9px 10px;
      border-radius: 8px;
      cursor: pointer;
      display: flex;
      align-items: flex-start;
      gap: 10px;
      margin-bottom: 4px;
    }
    .nav-item:hover, .nav-item.active {
      background: var(--surface-2);
      border-color: var(--border);
    }
    .nav-badge {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.75rem;
      font-weight: 700;
      flex-shrink: 0;
      margin-top: 2px;
    }
    .nav-badge.passed { background: var(--pass-bg); color: var(--pass); }
    .nav-badge.failed { background: var(--fail-bg); color: var(--fail); }
    .nav-badge.skipped { background: var(--skip-bg); color: var(--skip); }
    .nav-meta { display: flex; flex-direction: column; min-width: 0; }
    .nav-title { font-size: 0.85rem; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .nav-sub { font-size: 0.75rem; color: var(--muted); }
    .cards-list { display: flex; flex-direction: column; gap: 12px; }
    .test-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
    }
    .test-card.status-failed { border-color: rgba(239, 68, 68, 0.45); }
    .card-header {
      padding: 14px 18px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      cursor: pointer;
    }
    .card-header:hover { background: rgba(255, 255, 255, 0.02); }
    .card-title-wrap { display: flex; align-items: flex-start; gap: 12px; }
    .status-pill {
      font-size: 0.72rem;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 999px;
      letter-spacing: 0.04em;
      flex-shrink: 0;
      margin-top: 2px;
    }
    .status-pill.passed { background: var(--pass-bg); color: var(--pass); }
    .status-pill.failed { background: var(--fail-bg); color: var(--fail); }
    .status-pill.skipped { background: var(--skip-bg); color: var(--skip); }
    .card-title { margin: 0; font-size: 1rem; }
    .card-desc { margin: 2px 0 0; font-size: 0.84rem; color: var(--muted); }
    .card-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
    .browser-pill, .duration-pill {
      font-size: 0.78rem;
      padding: 4px 9px;
      border-radius: 6px;
      background: var(--surface-2);
      color: var(--muted);
    }
    .chevron { color: var(--muted); font-size: 0.8rem; margin-left: 4px; }
    .card-body {
      display: none;
      border-top: 1px solid var(--border);
      padding: 16px 18px;
      background: rgba(15, 23, 42, 0.35);
    }
    .card-body.open { display: block; }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 10px;
      font-size: 0.85rem;
      margin-bottom: 14px;
    }
    .meta-label { color: var(--muted); font-weight: 600; }
    .tags-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
    .tag-pill {
      background: rgba(56, 189, 248, 0.12);
      color: var(--accent);
      font-size: 0.75rem;
      padding: 2px 8px;
      border-radius: 6px;
    }
    .detail-section { margin-top: 14px; }
    .detail-section h4 { margin: 0 0 8px; font-size: 0.88rem; color: var(--muted); }
    .steps-table { border: 1px solid var(--border); border-radius: 8px; overflow: hidden; }
    .step-row {
      display: grid;
      grid-template-columns: 44px 82px 1fr 80px;
      gap: 10px;
      padding: 8px 12px;
      font-size: 0.83rem;
      border-bottom: 1px solid var(--border);
      align-items: center;
    }
    .step-row:last-child { border-bottom: none; }
    .step-idx { color: var(--muted); }
    .step-status { font-weight: 700; font-size: 0.72rem; }
    .step-status.passed { color: var(--pass); }
    .step-status.failed { color: var(--fail); }
    .step-status.skipped { color: var(--skip); }
    .step-time { text-align: right; color: var(--muted); }
    .error-box {
      background: rgba(239, 68, 68, 0.08);
      border: 1px solid rgba(239, 68, 68, 0.35);
      border-radius: 8px;
      padding: 12px 14px;
    }
    .error-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      cursor: pointer;
    }
    .error-header h4 { color: #fca5a5; margin: 0; }
    .toggle-hint { font-size: 0.78rem; color: var(--muted); }
    .error-message {
      margin-top: 10px;
      color: #fecaca;
      font-weight: 600;
      font-size: 0.88rem;
      white-space: pre-wrap;
    }
    .stack-trace {
      margin: 10px 0 0;
      background: #0b1120;
      color: #cbd5e1;
      padding: 12px;
      border-radius: 6px;
      overflow-x: auto;
      font-size: 0.78rem;
      white-space: pre-wrap;
    }
    .screenshot-card img {
      max-width: 100%;
      max-height: 360px;
      border-radius: 8px;
      border: 1px solid var(--border);
      cursor: zoom-in;
      display: block;
    }
    .screenshot-caption { margin-top: 6px; font-size: 0.78rem; color: var(--muted); }
    .lightbox {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(2, 6, 23, 0.9);
      z-index: 9999;
      align-items: center;
      justify-content: center;
      flex-direction: column;
      padding: 24px;
    }
    .lightbox.open { display: flex; }
    .lightbox img { max-width: 94vw; max-height: 84vh; border-radius: 8px; border: 1px solid var(--border); }
    .lightbox-title { margin-top: 12px; color: var(--text); font-size: 0.95rem; }
    .empty-state {
      display: none;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 28px;
      text-align: center;
      color: var(--muted);
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="brand">
      <h1>${escapeHtml(projectName)} <span class="brand-badge">Extent Report</span></h1>
      <p>Suite: <strong>${escapeHtml(suiteName)}</strong></p>
    </div>
    <div class="run-meta">
      <div class="run-chip">Executed: <strong>${escapeHtml(executionDate)}</strong></div>
      <div class="run-chip">Browser: <strong>${escapeHtml(browserText)}</strong></div>
      <div class="run-chip">Duration: <strong>${escapeHtml(formatDuration(effectiveTotalMs))}</strong></div>
    </div>
  </header>

  <main class="container">
    <section class="dashboard-grid">
      <div class="stat-card">
        <div class="stat-label">Total Test Cases</div>
        <div class="stat-value">${summary.total}</div>
      </div>
      <div class="stat-card pass">
        <div class="stat-label">Passed</div>
        <div class="stat-value">${summary.passed}</div>
      </div>
      <div class="stat-card fail">
        <div class="stat-label">Failed</div>
        <div class="stat-value">${summary.failed}</div>
      </div>
      <div class="stat-card skip">
        <div class="stat-label">Skipped</div>
        <div class="stat-value">${summary.skipped}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Pass Percentage</div>
        <div class="stat-value">${summary.passPercentage}%</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Execution Time</div>
        <div class="stat-value">${escapeHtml(formatDuration(effectiveTotalMs))}</div>
      </div>
    </section>

    <section class="chart-panel">
      <div class="chart-left">
        <svg width="120" height="120" viewBox="0 0 120 120" aria-label="Execution summary chart">
          <circle cx="60" cy="60" r="46" fill="none" stroke="#334155" stroke-width="14"></circle>
          <circle cx="60" cy="60" r="46" fill="none" stroke="#10b981" stroke-width="14"
            stroke-dasharray="${passArc.toFixed(2)} ${circumference.toFixed(2)}"
            transform="rotate(-90 60 60)"></circle>
          <circle cx="60" cy="60" r="46" fill="none" stroke="#ef4444" stroke-width="14"
            stroke-dasharray="${failArc.toFixed(2)} ${circumference.toFixed(2)}"
            stroke-dashoffset="${(-passArc).toFixed(2)}"
            transform="rotate(-90 60 60)"></circle>
          <circle cx="60" cy="60" r="46" fill="none" stroke="#f59e0b" stroke-width="14"
            stroke-dasharray="${skipArc.toFixed(2)} ${circumference.toFixed(2)}"
            stroke-dashoffset="${(-(passArc + failArc)).toFixed(2)}"
            transform="rotate(-90 60 60)"></circle>
          <text x="60" y="64" text-anchor="middle" fill="#f1f5f9" font-size="16" font-weight="700">${summary.passPercentage}%</text>
        </svg>
        <div>
          <h2 style="margin:0 0 6px;font-size:1.05rem;">Execution Breakdown</h2>
          <div class="legend">
            <div class="legend-item"><span class="dot pass"></span> Passed: <strong>${summary.passed}</strong></div>
            <div class="legend-item"><span class="dot fail"></span> Failed: <strong>${summary.failed}</strong></div>
            <div class="legend-item"><span class="dot skip"></span> Skipped: <strong>${summary.skipped}</strong></div>
          </div>
        </div>
      </div>
      <div class="filter-group">
        <button type="button" class="filter-btn" onclick="expandAll(true)">Expand All</button>
        <button type="button" class="filter-btn" onclick="expandAll(false)">Collapse All</button>
      </div>
    </section>

    <section class="toolbar">
      <div class="filter-group" id="status-filters">
        <button type="button" class="filter-btn active" onclick="setStatusFilter('all', this)">All (${summary.total})</button>
        <button type="button" class="filter-btn" onclick="setStatusFilter('passed', this)">Passed (${summary.passed})</button>
        <button type="button" class="filter-btn" onclick="setStatusFilter('failed', this)">Failed (${summary.failed})</button>
        <button type="button" class="filter-btn" onclick="setStatusFilter('skipped', this)">Skipped (${summary.skipped})</button>
      </div>
      <div class="filter-group">
        ${uniqueBrowsers.length > 1
          ? `<select class="search-input" style="min-width:150px;" id="browser-filter" onchange="applyFilters()">
              <option value="all">All Browsers</option>
              ${uniqueBrowsers.map((b) => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`).join('')}
            </select>`
          : ''}
        <input type="search" class="search-input" id="search-box" placeholder="Search test case, suite, error..." oninput="applyFilters()" />
      </div>
    </section>

    <section class="workspace">
      <aside class="sidebar">
        <h3>Test Cases (${summary.total})</h3>
        ${navItemsHtml}
      </aside>
      <div class="cards-list" id="cards-list">
        ${testCardsHtml}
        <div class="empty-state" id="empty-state">No matching test cases found for the selected filter.</div>
      </div>
    </section>
  </main>

  <div class="lightbox" id="lightbox" onclick="closeLightbox()">
    <img id="lightbox-img" src="" alt="Screenshot Preview" />
    <div class="lightbox-title" id="lightbox-title"></div>
  </div>

  <script>
    let currentStatus = 'all';

    function toggleCard(idx) {
      const body = document.getElementById('card-body-' + idx);
      const chevron = document.getElementById('chevron-' + idx);
      if (!body) return;
      const isOpen = body.classList.toggle('open');
      if (chevron) chevron.textContent = isOpen ? '▲' : '▼';
    }

    function selectTest(idx) {
      const card = document.getElementById('test-card-' + idx);
      const body = document.getElementById('card-body-' + idx);
      const chevron = document.getElementById('chevron-' + idx);
      document.querySelectorAll('.nav-item').forEach((el) => el.classList.remove('active'));
      const nav = document.querySelector('.nav-item[data-index="' + idx + '"]');
      if (nav) nav.classList.add('active');
      if (body && !body.classList.contains('open')) {
        body.classList.add('open');
        if (chevron) chevron.textContent = '▲';
      }
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function expandAll(open) {
      document.querySelectorAll('.card-body').forEach((body) => {
        body.classList.toggle('open', open);
      });
      document.querySelectorAll('.chevron').forEach((c) => {
        c.textContent = open ? '▲' : '▼';
      });
    }

    function toggleError(idx) {
      const body = document.getElementById('err-body-' + idx);
      const label = document.getElementById('err-toggle-' + idx);
      if (!body) return;
      const hidden = body.style.display === 'none';
      body.style.display = hidden ? 'block' : 'none';
      if (label) label.textContent = hidden ? 'Hide Details ▲' : 'Show Details ▼';
    }

    function setStatusFilter(status, btn) {
      currentStatus = status;
      document.querySelectorAll('#status-filters .filter-btn').forEach((b) => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      applyFilters();
    }

    function applyFilters() {
      const query = (document.getElementById('search-box')?.value || '').trim().toLowerCase();
      const browser = document.getElementById('browser-filter')?.value || 'all';
      let visibleCount = 0;

      document.querySelectorAll('.test-card').forEach((card, idx) => {
        const cardStatus = card.getAttribute('data-status');
        const cardBrowser = card.getAttribute('data-browser');
        const searchBlob = card.getAttribute('data-search') || '';
        const matchesStatus = currentStatus === 'all' || cardStatus === currentStatus;
        const matchesBrowser = browser === 'all' || cardBrowser === browser;
        const matchesSearch = !query || searchBlob.includes(query);
        const visible = matchesStatus && matchesBrowser && matchesSearch;

        card.style.display = visible ? '' : 'none';
        const nav = document.querySelector('.nav-item[data-index="' + idx + '"]');
        if (nav) nav.style.display = visible ? '' : 'none';
        if (visible) visibleCount += 1;
      });

      const empty = document.getElementById('empty-state');
      if (empty) empty.style.display = visibleCount === 0 ? 'block' : 'none';
    }

    function openLightbox(src, title) {
      document.getElementById('lightbox-img').src = src;
      document.getElementById('lightbox-title').textContent = title || '';
      document.getElementById('lightbox').classList.add('open');
    }

    function closeLightbox() {
      document.getElementById('lightbox').classList.remove('open');
    }
  </script>
</body>
</html>`;
}

function writeExtentReport({ projectRoot, reportTag = 'Suite', reportData }) {
  const { reportDir } = ensureExtentDirectories(projectRoot);
  const safeTag = sanitizeFileName(reportTag);
  const fileName = `ExtentReport_${safeTag}_${formatTimestampForFile(new Date())}.html`;
  const outputPath = path.join(reportDir, fileName);
  const html = buildExtentHtml(reportData);
  fs.writeFileSync(outputPath, html, 'utf8');
  return outputPath;
}

module.exports = {
  ensureExtentDirectories,
  saveFailureScreenshot,
  normalizeStatus,
  computeSummary,
  buildExtentHtml,
  writeExtentReport,
  formatDuration,
  formatDisplayDateTime
};
