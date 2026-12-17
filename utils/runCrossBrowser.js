const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { resolveBrowserName } = require('./browserUtils');

const DEFAULT_BROWSERS = ['chromium', 'firefox', 'webkit'];

const profileMap = {
  '2': 'footerNavigation',
  footer: 'footerNavigation',
  '3': 'homepageBanners',
  banner: 'homepageBanners',
  '4': 'homepageNavigation',
  navigation: 'homepageNavigation',
  '5': 'becomeInstructor',
  instructor: 'becomeInstructor',
  '6': 'hireFromEdureka',
  hire: 'hireFromEdureka'
};

function normalizeTestId(value) {
  if (!value) return null;
  const id = value.trim().replace(/^@/, '').toUpperCase();
  if (/^\d+$/.test(id)) return `@TC_${id}`;
  if (/^(TC|TS)_\d+$/.test(id)) return `@${id}`;
  return null;
}

function parseArgs(argv) {
  const options = {
    mode: null,
    browsers: null,
    feature: null,
    tags: null,
    profile: null,
    extraArgs: []
  };

  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--mode' && argv[i + 1]) {
      options.mode = argv[++i].toLowerCase();
    } else if (arg.startsWith('--mode=')) {
      options.mode = arg.split('=')[1].toLowerCase();
    } else if (arg === '--browsers' && argv[i + 1]) {
      options.browsers = argv[++i].split(',').map((b) => resolveBrowserName(b));
    } else if (arg.startsWith('--browsers=')) {
      options.browsers = arg.split('=')[1].split(',').map((b) => resolveBrowserName(b));
    } else if (arg === '--all-browsers') {
      options.browsers = [...DEFAULT_BROWSERS];
      if (!options.mode) options.mode = 'parallel';
    } else if (arg === '--feature' && argv[i + 1]) {
      options.feature = argv[++i];
    } else if (arg.startsWith('--feature=')) {
      options.feature = arg.split('=')[1];
    } else if ((arg === '--tags' || arg === '-t') && argv[i + 1]) {
      options.tags = argv[++i];
    } else if (arg.startsWith('--tags=')) {
      options.tags = arg.split('=')[1];
    } else if ((arg === '--profile' || arg === '-p') && argv[i + 1]) {
      options.profile = argv[++i];
    } else if (arg.startsWith('--profile=')) {
      options.profile = arg.split('=')[1];
    } else if (arg.startsWith('-')) {
      options.extraArgs.push(arg);
    } else {
      positional.push(arg);
    }
  }

  const first = (positional[0] || '').toLowerCase();
  if (!options.profile && profileMap[first]) {
    options.profile = profileMap[first];
  } else if (first && first !== 'tc' && !normalizeTestId(first)) {
    throw new Error(`Unknown feature/profile "${positional[0]}". Use footer, banner, navigation, or --feature.`);
  }

  if (!options.tags) {
    const tcTag = positional.map(normalizeTestId).find(Boolean);
    if (tcTag) options.tags = tcTag;
  }

  if (!options.browsers) {
    options.browsers = options.mode
      ? [...DEFAULT_BROWSERS]
      : [resolveBrowserName(process.env.BROWSER || 'chromium')];
  }

  if (!options.mode) {
    options.mode = 'serial';
  }

  if (options.mode !== 'parallel' && options.mode !== 'serial') {
    throw new Error(`Invalid --mode "${options.mode}". Use parallel or serial.`);
  }

  return options;
}

function buildCucumberArgs(options) {
  const args = [];
  if (options.profile) {
    args.push('--profile', options.profile);
  } else if (!options.feature) {
    args.push('--profile', 'homepage');
  }
  if (options.tags) {
    args.push('--tags', options.tags);
  }
  if (options.feature) {
    args.push(options.feature);
  }
  args.push(...options.extraArgs);
  return args;
}

function ensureBrowserDirs(projectRoot, browser) {
  fs.mkdirSync(path.join(projectRoot, 'reports', 'cucumber-report', browser), { recursive: true });
}

function runBrowser(browser, cucumberCli, cucumberArgs, projectRoot) {
  ensureBrowserDirs(projectRoot, browser);

  return new Promise((resolve) => {
    console.log(`\n[CrossBrowser] Starting ${browser} (${cucumberArgs.join(' ') || 'default profile'})`);
    const env = {
      ...process.env,
      BROWSER: browser
    };

    const child = spawn(process.execPath, [cucumberCli, ...cucumberArgs], {
      cwd: projectRoot,
      env,
      stdio: 'inherit',
      shell: false
    });

    child.on('error', (error) => {
      console.error(`[CrossBrowser] Failed to start ${browser}: ${error.message}`);
      resolve({ browser, code: 1 });
    });

    child.on('close', (code) => {
      const exitCode = code === 0 ? 0 : 1;
      console.log(`[CrossBrowser] Finished ${browser} with exit code ${exitCode}`);
      resolve({ browser, code: exitCode });
    });
  });
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const projectRoot = path.resolve(__dirname, '..');
  const cucumberCli = path.resolve(projectRoot, 'node_modules/@cucumber/cucumber/bin/cucumber-js');
  const cucumberArgs = buildCucumberArgs(options);

  let results = [];
  if (options.mode === 'parallel') {
    results = await Promise.all(
      options.browsers.map((browser) => runBrowser(browser, cucumberCli, cucumberArgs, projectRoot))
    );
  } else {
    for (const browser of options.browsers) {
      // eslint-disable-next-line no-await-in-loop
      const result = await runBrowser(browser, cucumberCli, cucumberArgs, projectRoot);
      results.push(result);
    }
  }

  const allPassed = results.every((r) => r.code === 0);
  process.exit(allPassed ? 0 : 1);
}

main().catch((error) => {
  console.error(`[CrossBrowser] Error: ${error.message}`);
  process.exit(1);
});
