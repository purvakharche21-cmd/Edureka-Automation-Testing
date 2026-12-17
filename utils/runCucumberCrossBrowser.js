
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const Logger = require('./logger');
const ReportGenerator = require('./mainReportGenerator');

const PROJECT_ROOT = process.cwd();

const BROWSERS = ['chromium', 'firefox', 'webkit'];

function getArguments() {
  const args = process.argv.slice(2);
  const options = {};

  for (const arg of args) {
    const [key, ...valueParts] = arg.replace(/^--/, '').split('=');
    options[key] = valueParts.join('=') || true;
  }

  return options;
}

function prepareBrowserFolders(browser) {
  const browserDir = path.join(PROJECT_ROOT, 'reports', 'cucumber-report', browser);

  const folders = {
    root: browserDir,
    html: path.join(browserDir, 'html-report'),
    json: path.join(browserDir, 'cucumber-report.json')
  };

  Object.values(folders).forEach(folder => {
    if (folder !== folders.json) {
      fs.mkdirSync(folder, { recursive: true });
    }
  });

  return folders;
}

function runBrowser(browser, options = {}) {
  const folders = prepareBrowserFolders(browser);

  const cucumberPath = path.join(
    PROJECT_ROOT,
    'node_modules',
    '@cucumber',
    'cucumber',
    'bin',
    'cucumber.js'
  );

  if (!fs.existsSync(cucumberPath)) {
    throw new Error(
      'Cucumber executable not found. Install @cucumber/cucumber first.'
    );
  }

  const args = [
    cucumberPath,
    '-p',
    'courses',
    '--format',
    `json:${folders.json}`
  ];

  if (options.tags) {
    args.push('--tags', options.tags);
  }

  if (options.feature) {
    args.push(options.feature);
  }

  Logger.info(`Starting ${browser} execution`);

  const isParallel = Boolean(options.parallel);

  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      args,
      {
        cwd: PROJECT_ROOT,
        stdio: isParallel ? ['ignore', 'pipe', 'pipe'] : 'inherit',
        env: {
          ...process.env,
          BROWSER: browser,
          REPORTS_DIR: folders.root,
          CUCUMBER_JSON_REPORT: folders.json
        }
      }
    );

    if (isParallel) {
      child.stdout.on('data', (chunk) => {
        for (const line of chunk.toString().split(/\r?\n/)) {
          if (line) console.log(`[${browser}] ${line}`);
        }
      });
      child.stderr.on('data', (chunk) => {
        for (const line of chunk.toString().split(/\r?\n/)) {
          if (line) console.error(`[${browser}] ${line}`);
        }
      });
    }

    child.once('error', (error) => {
      Logger.error(`Could not start Cucumber for ${browser}: ${error.message}`);
      resolve({
        browser,
        exitCode: 1,
        report: folders.html,
        json: folders.json
      });
    });

    child.once('close', (code) => {
      const exitCode = code === null ? 1 : code;

      // Generate the report even when test execution fails.
      if (fs.existsSync(folders.json)) {
        ReportGenerator.generateReport(
          folders.json,
          folders.html
        );
      } else {
        Logger.warn(`${browser}: No JSON report was created.`);
      }

      Logger.info(
        `${browser} execution completed with exit code ${exitCode}`
      );

      resolve({
        browser,
        exitCode,
        report: folders.html,
        json: folders.json
      });
    });
  });
}

async function run() {
  const options = getArguments();

  const browserOption = String(
    options.browser || 'chromium'
  ).toLowerCase();

  const selectedBrowsers =
    browserOption === 'all'
      ? BROWSERS
      : [browserOption];

  const invalidBrowsers = selectedBrowsers.filter(
    browser => !BROWSERS.includes(browser)
  );

  if (invalidBrowsers.length) {
    throw new Error(
      `Unsupported browser: ${invalidBrowsers.join(', ')}. ` +
      `Use chromium, firefox, webkit, or all.`
    );
  }

  const runOptions = {
    tags: options.tags || null,
    feature: options.feature || null
  };

  let results;

  if (options.parallel && selectedBrowsers.length > 1) {
    Logger.info('Starting parallel cross-browser execution');

    results = await Promise.all(
      selectedBrowsers.map(browser =>
        runBrowser(browser, runOptions)
      )
    );
  } else {
    Logger.info('Starting sequential browser execution');

    results = [];

    for (const browser of selectedBrowsers) {
      results.push(await runBrowser(browser, runOptions));
    }
  }

  console.log('\n========== CROSS BROWSER SUMMARY ==========');

  results.forEach(result => {
    console.log(
      `${result.browser.toUpperCase()} : ` +
      `${result.exitCode === 0 ? 'PASSED' : 'FAILED'}`
    );

    console.log(`HTML Report: ${result.report}`);
  });

  const hasFailures = results.some(
    result => result.exitCode !== 0
  );

  if (hasFailures) {
    process.exitCode = 1;
  }

  return results;
}

if (require.main === module) {
  run().catch(error => {
    Logger.error(error.stack || error.message);
    process.exitCode = 1;
  });
}

module.exports = {
  run,
  runBrowser,
  prepareBrowserFolders
};
