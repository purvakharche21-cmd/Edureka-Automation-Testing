const fs = require('fs');
const path = require('path');
const { chromium, firefox, webkit } = require('playwright');
const DateTimeUtils = require('./DateTimeUtils');

/**
 * BrowserUtility.js
 * Cross-browser launcher (Chromium/Chrome, Edge, Firefox, WebKit) and date/time utility bridge.
 */
class BrowserUtility {
  /**
   * Formats a Date as "DD MMM YYYY" in IST (e.g., "16 Dec 2026").
   */
  static getDateFolderName(date = new Date()) {
    return DateTimeUtils.formatIstDateFolder(date);
  }

  /**
   * Formats local IST time as Windows-safe "HH-mm-ss".
   */
  static getTimestamp(date = new Date()) {
    return DateTimeUtils.formatIstTime(date);
  }

  /**
   * Ensures <baseDir>/<DD MMM YYYY>/<positive|negative>[/<subFolder>] exists and returns its path.
   */
  static ensureDatedDir(baseDir, category = 'positive', subFolder = '', date = new Date()) {
    const safeCategory = String(category).toLowerCase() === 'negative' ? 'Negative' : 'Positive';
    const parts = [baseDir, DateTimeUtils.formatIstDateFolder(date), safeCategory];
    if (subFolder) parts.push(subFolder);
    const targetDir = path.join(...parts);
    fs.mkdirSync(targetDir, { recursive: true });
    return targetDir;
  }

  /**
   * Launches the requested browser ('chrome', 'chromium', 'edge', 'firefox', or 'webkit').
   */
  static async launchBrowser(browserName = 'chrome', headless = false) {
    const name = String(browserName).toLowerCase().trim();
    const slowMo = Number(process.env.SLOW_MO ?? (headless ? 0 : 300));

    if (name === 'edge' || name === 'msedge') {
      return await chromium.launch({
        channel: 'msedge',
        headless,
        slowMo,
      });
    }

    if (name === 'firefox') {
      return await firefox.launch({
        headless,
        slowMo,
      });
    }

    if (name === 'webkit' || name === 'safari') {
      return await webkit.launch({
        headless,
        slowMo,
      });
    }

    if (name === 'chromium') {
      return await chromium.launch({
        headless,
        slowMo,
      });
    }

    // Default: Google Chrome (Chromium engine)
    return await chromium.launch({
      channel: 'chrome',
      headless,
      slowMo,
    });
  }
}

module.exports = BrowserUtility;
