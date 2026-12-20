const path = require('path');
const { spawn } = require('child_process');
const EvidenceManager = require('./EvidenceManager');
const ExtentReport = require('./ExtentReport');

/**
 * ParallelSuiteRunner.js
 * Runs all team automation suites (MyProfile, Resources, Courses/E2E, HomePage, ContactUs) in parallel,
 * or runs all Playwright TestScript specs in parallel when --tdd is passed.
 *
 * Examples:
 *   node utils/ParallelSuiteRunner.js
 *   node utils/ParallelSuiteRunner.js --dry-run
 *   node utils/ParallelSuiteRunner.js --suites=myprofile,resources --parallel=2
 *   node utils/ParallelSuiteRunner.js --tdd --list
 */
const projectRoot = path.join(__dirname, '..');
const cucumberBin = path.join(projectRoot, 'node_modules', '@cucumber', 'cucumber', 'bin', 'cucumber.js');
const playwrightBin = path.join(projectRoot, 'node_modules', '@playwright', 'test', 'cli.js');

const args = process.argv.slice(2);
const isTddMode = args.includes('--tdd');
const isDryRun = args.includes('--dry-run');
const isListMode = args.includes('--list');

const suitesArg = args.find((a) => a.startsWith('--suites='));
const parallelArg = args.find((a) => a.startsWith('--parallel='));
const browserArg = args.find((a) => a.startsWith('--browser='));

const requestedSuites = suitesArg
  ? suitesArg.replace('--suites=', '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
  : ['myprofile', 'resources', 'courses', 'homepage', 'contactus'];

const workersPerSuite = parallelArg ? parallelArg.replace('--parallel=', '').trim() : '2';
const requestedBrowser = browserArg ? browserArg.replace('--browser=', '').trim().toLowerCase() : '';

const passthroughFlags = args.filter(
  (a) =>
    a !== '--tdd' &&
    a !== '--dry-run' &&
    a !== '--list' &&
    !a.startsWith('--suites=') &&
    !a.startsWith('--parallel=') &&
    !a.startsWith('--browser=')
);

function mapBrowserForSuite(suite, browser) {
  if (!browser) {
    if (suite === 'myprofile' || suite === 'contactus') return 'chrome';
    return 'chromium';
  }
  if (suite === 'myprofile' || suite === 'contactus') {
    if (browser === 'chromium') return 'chrome';
    return browser;
  }
  if (suite === 'homepage') {
    if (browser === 'chrome') return 'chromium';
    return browser;
  }
  if (browser === 'chrome' || browser === 'edge') return 'chromium';
  return browser;
}

function prefixStream(stream, prefix, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (line.trim()) target.write(`[${prefix}] ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer.trim()) target.write(`[${prefix}] ${buffer}\n`);
  });
}

function runTddAll() {
  const pwArgs = [playwrightBin, 'test', ...(isListMode ? ['--list'] : []), ...passthroughFlags];
  console.log('[ParallelRunner] Running all Playwright TestScript specs in parallel (PW_SUITE=all)...');

  const child = spawn(process.execPath, pwArgs, {
    cwd: projectRoot,
    env: {
      ...process.env,
      PW_SUITE: 'all',
    },
    stdio: 'inherit',
  });

  child.on('exit', (code) => {
    process.exit(code ?? 1);
  });
}

function runSuite(suite, sharedRun) {
  return new Promise((resolve) => {
    const suiteBrowser = mapBrowserForSuite(suite, requestedBrowser);
    // MyProfile scenarios mutate one shared Edureka user profile on the server, so keep internal workers at 0 unless --parallel is explicitly passed
    const suiteWorkers = !parallelArg && suite === 'myprofile' ? '0' : workersPerSuite;
    const cmdArgs = [
      cucumberBin,
      '-p',
      suite,
      ...(suiteWorkers && Number(suiteWorkers) > 0 ? ['--parallel', suiteWorkers] : []),
      ...(isDryRun ? ['--dry-run'] : []),
      ...passthroughFlags,
    ];

    console.log(`[ParallelRunner] Starting suite "${suite}" (browser=${suiteBrowser}, parallel=${suiteWorkers}${isDryRun ? ', dry-run' : ''})`);

    const child = spawn(process.execPath, cmdArgs, {
      cwd: projectRoot,
      env: {
        ...process.env,
        BROWSER: suiteBrowser,
        EVIDENCE_RUN_DATE: sharedRun.runDate,
        EVIDENCE_RUN_ID: sharedRun.runId,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    prefixStream(child.stdout, suite, process.stdout);
    prefixStream(child.stderr, suite, process.stderr);

    child.on('exit', (code) => {
      resolve({ suite, code: code ?? 1 });
    });
  });
}

if (isTddMode) {
  runTddAll();
} else {
  const validSuites = ['myprofile', 'resources', 'courses', 'homepage', 'contactus'];
  const invalid = requestedSuites.filter((s) => !validSuites.includes(s));
  if (invalid.length > 0) {
    console.error(`[ParallelRunner] Unknown suite(s): ${invalid.join(', ')}. Valid: ${validSuites.join(', ')}`);
    process.exit(1);
  }

  const sharedRun = EvidenceManager.ensureSharedRunContext(path.join(projectRoot, '.evidence-temp'));
  Promise.all(requestedSuites.map((suite) => runSuite(suite, sharedRun))).then((results) => {
    try {
      const history = new ExtentReport(projectRoot).rebuildAllReports();
      console.log(`\n[ExtentReport] Generated 4 reports per module folder + combined root reports (${history.length} total record(s)).`);
      console.log('  Combined Root Reports:');
      console.log('    - reports/combined-cucumber-report.html');
      console.log('    - reports/combined-cucumber-report.json');
      console.log('    - reports/extent-report.html');
      console.log('    - reports/custom-failed-report.html  (Failed-ONLY)');
      console.log('  Per-Module Folders (4 reports each):');
      console.log('    - reports/ContactUs/, reports/CourseDetails/, reports/HomePage/, reports/MyProfile/, reports/Resources/');
    } catch (err) {
      console.warn(`[ExtentReport] Rebuild warning: ${err.message}`);
    }

    console.log('\n=== Parallel Team Suite Summary ===');
    let anyFailed = false;
    for (const res of results) {
      const status = res.code === 0 ? 'PASSED' : `FAILED (exit ${res.code})`;
      if (res.code !== 0) anyFailed = true;
      console.log(`  - ${res.suite}: ${status}`);
    }
    if (anyFailed) process.exit(1);
  });
}
