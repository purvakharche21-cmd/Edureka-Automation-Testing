const BasePage = require('../../BaseClass/BaseClass');
const HomePageObject = require('../../PageObject/ContactUs/HomePageObject');

/**
 * Page Actions for the Edureka Homepage.
 * Extends BasePage and performs actions using HomePageObject locators.
 */
class HomePageActions extends BasePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.elements = new HomePageObject(page);
  }

  /**
   * Opens the Edureka homepage.
   * @param {string} url
   */
  async open(url) {
    await this.navigateTo(url);
  }

  /**
   * Checks whether the Contact Us link is visible and enabled on the homepage.
   * @returns {Promise<{ visible: boolean, enabled: boolean }>}
   */
  async getContactUsLinkState() {
    await this.elements.contactUsLink.scrollIntoViewIfNeeded();
    const [visible, enabled] = await Promise.all([
      this.isElementVisible(this.elements.contactUsLink),
      this.elements.contactUsLink.isEnabled()
    ]);
    return { visible, enabled };
  }

  /**
   * Clicks the Contact Us link to navigate to the Contact Us page.
   * @returns {Promise<{ url: string }>}
   */
  async goToContactUs() {
    await this.page.waitForLoadState('load').catch(() => {});
    await this.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await this.elements.contactUsLink.waitFor({ state: 'visible', timeout: 30000 });
    await this.elements.contactUsLink.click({ noWaitAfter: true });
    await this.page.waitForURL(/contact-us/i, { waitUntil: 'domcontentloaded', timeout: 30000 });
    return {
      url: this.page.url()
    };
  }

  /**
   * Scrolls to the footer and clicks the footer Contact Us link.
   */
  async openContactUsFromFooter() {
    await this.page.waitForLoadState('load').catch(() => {});
    await this.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await this.elements.footerContactUsLink.waitFor({ state: 'visible', timeout: 30000 });
    await this.elements.footerContactUsLink.click({ noWaitAfter: true });
    await this.page.waitForURL(/contact-us/i, { waitUntil: 'domcontentloaded', timeout: 30000 });
  }
}

module.exports = HomePageActions;
