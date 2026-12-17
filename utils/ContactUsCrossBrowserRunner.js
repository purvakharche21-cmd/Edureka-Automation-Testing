const { spawn } = require('child_process');
const path = require('path');

const BROWSERS = ['chrome', 'firefox', 'edge'];

// Extract runner flags and forward remaining Cucumber arguments (e.g. --tags, --name)
const rawArgs = process.argv.slice(2);
const isHeaded = rawArgs.includes('--headed');
const isSequential = rawArgs.includes('--sequential');
const cucumberArgs = rawArgs.filter((arg) => arg !== '--headed' && arg !== '--sequential');
const hasProfile = cucumberArgs.some((arg) => arg === '-p' || arg === '--profile' || arg.startsWith('--profile='));
if (!hasProfile) {
  cucumberArgs.unshift('-p', 'contactus');
}
const cucumberBin = path.join(__dirname, '..', 'node_modules', '@cucumber', 'cucumber', 'bin', 'cucumber.js');

/**
 * Runs the Cucumber suite on a single browser as an async child process.
 * @param {string} browser
 * @returns {Promise<{ browser: string, passed: boolean, durationSec: string }>}
 */
function runBrowser(browser) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    const label = browser.toUpperCase();
    console.log(`[${label}] Started (${isHeaded ? 'headed' : 'headless'})...`);

    const env = {
      ...process.env,
      BROWSER: browser,
      HEADLESS: isHeaded ? 'false' : 'true',
      SLOW_MO: isHeaded ? process.env.SLOW_MO || '400' : '0'
    };

    const child = spawn(process.execPath, [cucumberBin, ...cucumberArgs], {
      env,
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let output = '';
    child.stdout.on('data', (chunk) => {
      output += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      output += chunk.toString();
    });

    child.on('close', (code) => {
      const durationSec = ((Date.now() - startTime) / 1000).toFixed(1);
      const passed = code === 0;
      console.log(`\n==================== ${label} (${passed ? 'PASSED' : 'FAILED'} in ${durationSec}s) ====================`);
      process.stdout.write(output);
      resolve({ browser, passed, durationSec });
    });
  });
}

(async () => {
  const modeLabel = isSequential ? 'sequentially' : 'in parallel';
  console.log(`\nRunning tests across Chrome, Firefox, and Edge ${modeLabel}...`);

  const results = [];
  if (isSequential) {
    for (const browser of BROWSERS) {
      results.push(await runBrowser(browser));
    }
  } else {
    const parallelRuns = await Promise.all(BROWSERS.map((browser) => runBrowser(browser)));
    results.push(...parallelRuns);
  }

  console.log(`\n==================== SUMMARY =====================`);
  for (const { browser, passed, durationSec } of results) {
    console.log(`${browser.toUpperCase().padEnd(10)} : ${passed ? 'PASSED' : 'FAILED'} (${durationSec}s)`);
  }
  console.log(`==================================================\n`);

  const anyFailed = results.some((r) => !r.passed);
  process.exit(anyFailed ? 1 : 0);
})();
