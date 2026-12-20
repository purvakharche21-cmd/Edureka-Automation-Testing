const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const EvidenceManager = require('./EvidenceManager');
const ReportGenerator = require('./ReportGenerator');
const ExtentReport = require('./ExtentReport');

/**
 * CrossBrowserRunner.js
 * Runs Cucumber profiles (or any passed @tag) in parallel across Chrome, Edge, and WebKit at the same time.
 * Generates ONE shared Run ID in the parent process so all parallel browsers share the same TestEvidence/<Date>/<RunID> folder.
 * Usage:
 *   node utils/CrossBrowserRunner.js
 *   node utils/CrossBrowserRunner.js "@Prof_M3_S8_TC08"
 */
const projectRoot = path.join(__dirname, '..');
const cucumberBin = path.join(projectRoot, 'node_modules/@cucumber/cucumber/bin/cucumber.js');
const extraArgs = process.argv.slice(2);
const tagArg = extraArgs.find((arg) => !arg.startsWith('-'));
const extraFlags = extraArgs.filter((arg) => arg !== tagArg);

// Initialize one shared Run Date + Run ID before spawning child browser processes
const sharedRun = EvidenceManager.ensureSharedRunContext(path.join(projectRoot, '.evidence-temp'));
const browsers = ['chrome', 'edge', 'webkit'];

function runForBrowser(browser, workerIndex) {
  return new Promise((resolve, reject) => {
    const args = tagArg
      ? [cucumberBin, '-p', 'all', '--tags', tagArg, ...extraFlags]
      : [cucumberBin, '-p', `studyplan_${browser}`, ...extraFlags];

    console.log(
      `[CrossBrowser] Starting ${browser} (W${String(workerIndex).padStart(2, '0')}, ${sharedRun.runId})${
        tagArg ? ` with tag ${tagArg}` : ''
      }...`
    );

    const child = spawn(process.execPath, args, {
      cwd: projectRoot,
      env: {
        ...process.env,
        BROWSER: browser,
        BROWSER_REPORT_SUFFIX: `-${browser}`,
        EVIDENCE_RUN_DATE: sharedRun.runDate,
        EVIDENCE_RUN_ID: sharedRun.runId,
        PARALLEL_WORKER_ID: String(workerIndex),
        CROSS_BROWSER_PARALLEL: '1',
      },
      stdio: 'inherit',
    });

    child.on('exit', (code) => {
      if (code === 0) {
        console.log(`[CrossBrowser] Passed on ${browser}`);
        resolve();
      } else {
        reject(new Error(`Browser "${browser}" exited with code ${code}`));
      }
    });
  });
}

// Run all 3 browsers simultaneously under the same shared Run ID
Promise.allSettled(browsers.map((browser, idx) => runForBrowser(browser, idx))).then((results) => {
  try {
    const mergedRecords = ReportGenerator.collectRunRecords(projectRoot, sharedRun.runId);
    ReportGenerator.generateAllReports({
      projectRoot,
      runId: sharedRun.runId,
      runDate: sharedRun.runDate,
      scenarios: mergedRecords,
      silent: false,
    });
    new ExtentReport(projectRoot).rebuildAllReports();
    fs.rmSync(path.join(projectRoot, '.evidence-temp', sharedRun.runId), { recursive: true, force: true });
  } catch (err) {
    console.warn(`[CrossBrowser] Report merge warning: ${err.message}`);
  }

  const failed = results.filter((res) => res.status === 'rejected');
  if (failed.length > 0) {
    failed.forEach((item) => console.error('[CrossBrowser] Error:', item.reason.message));
    process.exit(1);
  }
  console.log(
    `[CrossBrowser] All 3 browsers passed in parallel! Screenshots: screenshots/${sharedRun.runDate} | Recordings: recordings/${sharedRun.runDate}`
  );
});
