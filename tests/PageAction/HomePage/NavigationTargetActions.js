// Page Actions for verifying destination pages after header navigation
const NavigationTargetPage = require('../../PageObject/HomePage/NavigationTargetPage');

class NavigationTargetActions {
  constructor(page) {
    this.page = page;
    this.targetPage = new NavigationTargetPage(page);
  }

  // Verify current page URL contains expected path slug
  async verifyUrlContains(expectedSlug) {
    if (!this.page.url().includes(expectedSlug)) {
      await this.page.waitForURL((url) => url.href.includes(expectedSlug), {
        timeout: 20000,
        waitUntil: 'domcontentloaded'
      });
    }
    return this.page.url();
  }

  // Check that destination page loaded properly without 404 or error page
  async verifyPageLoadedWithoutError() {
    await this.targetPage.pageBody.waitFor({ state: 'visible', timeout: 15000 });
    const title = await this.page.title();
    const currentUrl = this.page.url();
    const has404 = title.toLowerCase().includes('404') || title.toLowerCase().includes('page not found');
    return {
      url: currentUrl,
      title,
      isValid: Boolean(title) && !has404
    };
  }
}

module.exports = NavigationTargetActions;
