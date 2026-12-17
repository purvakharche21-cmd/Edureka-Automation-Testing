
const {
  chromium,
  firefox,
  webkit
} = require('playwright');

const fs = require('fs');
const path = require('path');

const config = require('./config');

class BrowserManager {

  // Launch Browser
  static async launchBrowser() {

    const launchOptions = {
      headless: config.browser.headless,
      slowMo: config.browser.slowMo
    };

    switch (config.browser.name) {

      case 'firefox':
        return firefox.launch(launchOptions);

      case 'webkit':
        return webkit.launch(launchOptions);

      case 'chromium':
        return chromium.launch({
          ...launchOptions,
          args: ['--start-maximized']
        });

      default:
        throw new Error(
          `Unsupported browser: ${config.browser.name}`
        );
    }
  }

  // Create Browser Context with Video Recording
  static async createContext(
    browser,
    storageState = undefined,
    scenarioVideoDir
  ) {

    // Browser-specific scenario video directory
    const videoDir = scenarioVideoDir || path.resolve(
      process.cwd(),
      'reports',
      this.getBrowserName(),
      'videos'
    );

    fs.mkdirSync(videoDir, {
      recursive: true
    });

    const contextOptions = {

      acceptDownloads: true,

      // Fixed viewport for consistent screenshots
      viewport: {
        width: 1920,
        height: 1080
      },

      // Fixed video resolution
      recordVideo: {
        dir: videoDir,
        size: {
          width: 1920,
          height: 1080
        }
      }
    };

    // Restore Authentication State
    if (storageState) {

      contextOptions.storageState = storageState;

    }

    const context = await browser.newContext(
      contextOptions
    );

    return context;
  }

  // Get Browser Name
  static getBrowserName() {

    return config.browser.name || 'chromium';

  }

  // Create Page
  static async createPage(context) {

    const page = await context.newPage();

    page.setDefaultTimeout(
      config.timeouts.defaultTimeout
    );

    page.setDefaultNavigationTimeout(
      config.timeouts.navigationTimeout
    );

    return page;
  }

  // Generate Timestamp
  static getTimestamp() {

    return new Date()
      .toISOString()
      .replace(/:/g, '-')
      .replace(/\./g, '-');

  }

  // Generate Safe File Name
  static getFileName(testName, extension) {

    const safeName = testName
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .substring(0, 80);

    const timestamp = this.getTimestamp();

    return `${safeName}_${timestamp}.${extension}`;
  }

  // Save Video
  static async saveVideo(page, testName, videoDir) {

    const video = page.video();

    if (!video) {
      return null;
    }

    fs.mkdirSync(videoDir, {
      recursive: true
    });

    const videoPath = path.join(
      videoDir,
      this.getFileName(testName, 'webm')
    );

    // Call after context.close()
    await video.saveAs(videoPath);

    return videoPath;
  }

}

module.exports = BrowserManager;
