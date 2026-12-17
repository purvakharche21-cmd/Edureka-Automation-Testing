const { chromium, firefox, webkit } = require('playwright');

const BROWSER_ENGINES = {
  chromium,
  chrome: chromium,
  edge: chromium,
  msedge: chromium,
  firefox,
  webkit,
  safari: webkit
};

function resolveBrowserName(browserName = process.env.BROWSER || 'chromium') {
  const raw = String(browserName || 'chromium').trim().toLowerCase();
  if (raw === 'chrome') return 'chromium';
  if (raw === 'edge' || raw === 'msedge') return 'edge';
  if (raw === 'safari') return 'webkit';
  if (raw === 'chromium' || raw === 'firefox' || raw === 'webkit') return raw;
  throw new Error(`Unsupported browser "${browserName}". Use chromium, firefox, webkit, or edge.`);
}

async function launchBrowser(browserName = process.env.BROWSER || 'chromium') {
  const resolved = resolveBrowserName(browserName);
  const engine = BROWSER_ENGINES[resolved];
  if (!engine) {
    throw new Error(`Unsupported browser "${browserName}". Use chromium, firefox, webkit, or edge.`);
  }

  const headless = process.env.HEADLESS === 'true';
  const launchOptions = { headless };
  if (resolved === 'edge') {
    launchOptions.channel = 'msedge';
  }

  return engine.launch(launchOptions);
}

async function createBrowserContext(browser, { videoDir } = {}) {
  const contextOptions = {
    viewport: { width: 1366, height: 768 }
  };

  if (videoDir) {
    contextOptions.recordVideo = {
      dir: videoDir,
      size: { width: 1366, height: 768 }
    };
  }

  return browser.newContext(contextOptions);
}

async function createBrowserSession({ browserName = process.env.BROWSER || 'chromium', videoDir } = {}) {
  const resolvedName = resolveBrowserName(browserName);
  const browser = await launchBrowser(resolvedName);
  const context = await createBrowserContext(browser, { videoDir });
  const page = await context.newPage();

  return {
    browserName: resolvedName,
    browser,
    context,
    page
  };
}

async function closeBrowserSession({ context, browser } = {}) {
  try {
    if (context) {
      await context.close().catch(() => {});
    }
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
}

module.exports = {
  resolveBrowserName,
  launchBrowser,
  createBrowserContext,
  createBrowserSession,
  closeBrowserSession
};
