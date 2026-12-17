const assert = require('assert');
const BasePage = require('../../BaseClass/BaseClass');
const HomePage = require('../../PageObject/CourseDetails/HomePage');
const config = require('../../../utils/config');
const Logger = require('../../../utils/logger');

/**
 * HomeActions implements verification and header navigation on the Edureka Home Page.
 */
class HomeActions extends BasePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.homePage = new HomePage(page);
  }

  async ensureOnHomePage() {
    if (!this.getCurrentUrl().includes('edureka.co')) {
      await this.navigateTo(config.baseUrl);
    }
  }

  async verifyHomePage() {
    await this.ensureOnHomePage();
    this.assertUrlMatches(/edureka\.co/i, 'Edureka Home Page');
    const allCoursesVisible = await this.isAllCoursesTabVisible();
    assert.ok(allCoursesVisible, 'Expected "All Courses" tab to be visible on the Home Page.');
    Logger.info('Home page verified successfully.');
  }

  async isUserLoggedIn() {
    await this.ensureOnHomePage();
    await this.page.waitForLoadState('networkidle').catch(() => {});

    const headerReady = await this.isAllCoursesTabVisible();
    if (!headerReady) {
      return false;
    }

    // Wait briefly if SSR initially rendered "Log In" before client hydration replaces it
    const loginTrigger = this.homePage.loginButtonCandidates[0].filter({ visible: true }).first();
    await loginTrigger.waitFor({ state: 'hidden', timeout: 4000 }).catch(() => {});

    const loginButtonVisible = await this.isAnyVisible(
      this.homePage.loginButtonCandidates,
      1500
    );

    if (!loginButtonVisible) {
      return true;
    }

    return this.isAnyVisible(this.homePage.loggedInIndicatorCandidates, 1500);
  }

  async isAllCoursesTabVisible() {
    await this.ensureOnHomePage();
    return this.isAnyVisible(this.homePage.allCoursesTabCandidates, 6000);
  }

  async clickAllCoursesTab() {
    await this.ensureOnHomePage();
    await this.clickFirstVisible(this.homePage.allCoursesTabCandidates, 'All Courses Tab');
    await this.page.waitForLoadState('domcontentloaded');
  }
}

module.exports = HomeActions;
