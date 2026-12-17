
const crossBrowserRunner = require('./runCucumberCrossBrowser');
const Logger = require('./logger');

async function runAllTests() {
  try {
    Logger.info('Starting complete automation test execution');

    await crossBrowserRunner.run();

    Logger.info('Complete automation execution finished');
  } catch (error) {
    Logger.error(`Test execution failed: ${error.message}`);
    process.exitCode = 1;
  }
}

if (require.main === module) {
  runAllTests();
}

module.exports = runAllTests;
