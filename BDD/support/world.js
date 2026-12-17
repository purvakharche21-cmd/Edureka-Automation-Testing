const { World, setWorldConstructor } = require('@cucumber/cucumber');
const { resolveBrowserName } = require('../utils/browserUtils');

class CustomWorld extends World {
  constructor(options) {
    super(options);
    this.browserName = resolveBrowserName(this.parameters?.browser || process.env.BROWSER || 'chromium');
    this.browser = null;
    this.context = null;
    this.page = null;
    this.videoPath = null;

    // Action classes initialized per scenario in hooks.js
    this.homeActions = null;
    this.footerActions = null;
    this.bannerActions = null;
    this.allCoursesActions = null;
    this.targetActions = null;
  }
}

setWorldConstructor(CustomWorld);

module.exports = CustomWorld;
