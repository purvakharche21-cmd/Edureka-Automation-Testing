/**
 * Page Object for the Edureka Contact Us Page (#contactform and contact details).
 * Holds all element locators using multiple Playwright locator strategies:
 *  - getByText
 *  - getByRole
 *  - getByPlaceholder
 *  - CSS ID selector (#id)
 *  - CSS attribute selector ([name="..."], [href^="..."])
 *  - CSS class selector (.class)
 *  - XPath selector (//...)
 */
class ContactUsPageObject {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;

    // Page header & contact info section locators (TS_16 & TS_17)
    this.pageHeading = page.locator('.contact_us_main .title');
    this.contactMainSection = page.locator('section.contact_us_main');
    this.contactDetailsSection = page.locator('section.address_contact');
    this.companyNameText = page.locator('section.address_contact').getByText('EDUREKA', { exact: false }).first();
    this.officeAddressText = page.locator('.address-text').first();
    this.emailLinks = page.locator('a[href^="mailto:"]');
    this.phoneLinks = page.locator('a[href^="tel:"]');
    this.googleMapsLink = page.locator('a[href*="goo.gl/maps"]').first();

    // 1. Text locator: form heading
    this.formHeading = page.getByText('Send us a message', { exact: true });

    // 2. CSS ID selector: First Name field
    this.firstNameInput = page.locator('#first_name');

    // 3. Placeholder locator (scoped to #contactform): Mobile Number field
    this.mobileInput = page.locator('#contactform').getByPlaceholder('Mobile Number', { exact: true });

    // 4. CSS Attribute selector: Email field
    this.emailInput = page.locator('input[name="data[Feedback][email]"]');

    // 5. XPath selector: Your Query (Message) textarea
    this.queryInput = page.locator('//textarea[@id="query"]');

    // Optional Subject field (XPath) - handled per TC_175 ("wherever available")
    this.subjectInput = page.locator('//form[@id="contactform"]//input[contains(@name,"subject")]');

    // 6. Role locator: Send Message submit button
    this.submitButton = page.locator('#contactform').getByRole('button', { name: 'Send Message' });

    // 7. CSS Class selectors: inline validation errors and confirmation banner
    this.nameError = page.locator('#contactform .name_error');
    this.mobileError = page.locator('#contactform .mobile_error');
    this.emailError = page.locator('#contactform .email_error');
    this.queryError = page.locator('#contactform .query_error');
    this.tokenError = page.locator('#contactform .token_error');
    this.thankYouMessage = page.locator('.thnkyoubox .message');
  }
}

module.exports = ContactUsPageObject;
