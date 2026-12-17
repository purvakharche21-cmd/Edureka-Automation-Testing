/**
 * Page Object for the Edureka Homepage.
 * Holds only locators for homepage elements.
 */
class HomePageObject {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;

    // Role locator: locates the visible "Contact Us" link on the homepage
    this.contactUsLink = page.getByRole('link', { name: 'Contact Us' }).first();

    // Scoped footer locator: locates the Contact Us link inside the footer section
    this.footerContactUsLink = page.locator('[class*="footer"], footer').getByRole('link', { name: 'Contact Us' }).first();
  }
}

module.exports = HomePageObject;
