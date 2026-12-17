const path = require('path');
const { spawnSync } = require('child_process');

const browsers = process.env.BROWSER
    ? [process.env.BROWSER.trim().toLowerCase()]
    : ['chromium', 'firefox', 'webkit'];
const packageJsonPath = require.resolve('@cucumber/cucumber/package.json');
const cucumberCliPath = path.join(path.dirname(packageJsonPath), 'bin', 'cucumber.js');
let hasFailures = false;

for (const browser of browsers) {
    console.log(`\nRunning Cucumber scenarios in ${browser}`);

    const result = spawnSync(
        process.execPath,
        [cucumberCliPath, ...process.argv.slice(2)],
        {
            stdio: 'inherit',
            env: {
                ...process.env,
                BROWSER: browser,
                CUCUMBER_REPORT: `reports/cucumber-report-${browser}.html`
            }
        }
    );

    if (result.error) {
        console.error(`Unable to start Cucumber for ${browser}: ${result.error.message}`);
        hasFailures = true;
    } else if (result.status !== 0) {
        hasFailures = true;
    }
}

if (hasFailures) {
    process.exitCode = 1;
}
