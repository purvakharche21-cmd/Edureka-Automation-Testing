const BasePage = require('../../BaseClass/BaseClass');
const ContactUsPageObject = require('../../PageObject/ContactUs/ContactUsPageObject');

/**
 * Page Actions for the Edureka Contact Us Page.
 * Extends BasePage and operates on ContactUsPageObject locators.
 */
class ContactUsPageActions extends BasePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.elements = new ContactUsPageObject(page);
  }

  /**
   * Navigates to the Contact Us page and waits for the form to be ready.
   * @param {string} url
   */
  async open(url) {
    await this.navigateTo(url);
    await this.elements.firstNameInput.waitFor({ state: 'visible' });
    await this.elements.submitButton.waitFor({ state: 'visible' });
    await this.page.waitForFunction(() => document.readyState === 'interactive' || document.readyState === 'complete');
  }

  /**
   * Attempts navigation while offline and returns whether navigation failed.
   * @param {string} url
   * @returns {Promise<{ failed: boolean, errorMessage: string }>}
   */
  async openWhileOffline(url) {
    await this.page.context().setOffline(true);
    try {
      await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 10000 });
      return { failed: false, errorMessage: '' };
    } catch (err) {
      return { failed: true, errorMessage: err.message };
    } finally {
      await this.page.context().setOffline(false);
    }
  }

  /**
   * Returns Contact Us page title, main heading, URL, and visible text length.
   * @returns {Promise<{ title: string, heading: string, url: string, bodyLength: number }>}
   */
  async getPageOverview() {
    await this.elements.pageHeading.waitFor({ state: 'visible' });
    const [title, heading, bodyLength] = await Promise.all([
      this.page.title(),
      this.getElementText(this.elements.pageHeading),
      this.page.evaluate(() => document.body.innerText.trim().length)
    ]);
    return { title, heading, url: this.page.url(), bodyLength };
  }

  /**
   * Checks that key layout sections are visible and non-overlapping vertically.
   * @returns {Promise<boolean>}
   */
  async isLayoutAligned() {
    const [headerVisible, detailsVisible, boxes] = await Promise.all([
      this.isElementVisible(this.elements.contactMainSection),
      this.isElementVisible(this.elements.contactDetailsSection),
      Promise.all([
        this.elements.contactMainSection.boundingBox(),
        this.elements.contactDetailsSection.boundingBox()
      ])
    ]);

    const [mainBox, detailsBox] = boxes;
    if (!headerVisible || !detailsVisible || !mainBox || !detailsBox) {
      return false;
    }

    return mainBox.width > 0 && detailsBox.width > 0 && detailsBox.y >= mainBox.y;
  }

  /**
   * Returns visible contact details (company name, office address, and body text) for TS_17.
   * @returns {Promise<{ companyVisible: boolean, addressText: string, sectionText: string }>}
   */
  async getContactInfoSummary() {
    await this.elements.contactDetailsSection.scrollIntoViewIfNeeded();
    const [companyVisible, addressText, sectionText] = await Promise.all([
      this.isElementVisible(this.elements.companyNameText),
      this.getElementText(this.elements.officeAddressText),
      this.getElementText(this.elements.contactDetailsSection)
    ]);
    return { companyVisible, addressText, sectionText };
  }

  /**
   * Returns all visible mailto email addresses displayed on the Contact Us page.
   * @returns {Promise<Array<{ text: string, href: string }>>}
   */
  async getAllDisplayedEmails() {
    return this.elements.emailLinks.evaluateAll((els) =>
      els
        .filter((el) => el.offsetParent !== null)
        .map((el) => ({ text: el.textContent.trim(), href: el.getAttribute('href') || '' }))
    );
  }

  /**
   * Returns all visible tel phone numbers displayed on the Contact Us page.
   * @returns {Promise<Array<{ text: string, href: string }>>}
   */
  async getAllDisplayedPhones() {
    return this.elements.phoneLinks.evaluateAll((els) =>
      els
        .filter((el) => el.offsetParent !== null)
        .map((el) => ({ text: el.textContent.trim(), href: el.getAttribute('href') || '' }))
    );
  }

  /**
   * Returns Google Maps link visibility and attributes.
   * @returns {Promise<{ visible: boolean, href: string, target: string }>}
   */
  async getGoogleMapsLinkDetails() {
    await this.elements.googleMapsLink.scrollIntoViewIfNeeded();
    const [visible, href, target] = await Promise.all([
      this.isElementVisible(this.elements.googleMapsLink),
      this.elements.googleMapsLink.getAttribute('href'),
      this.elements.googleMapsLink.getAttribute('target')
    ]);
    return { visible, href: href || '', target: target || '' };
  }

  /**
   * Checks readability (visibility and font size >= 12px) of contact info text.
   * @returns {Promise<boolean>}
   */
  async isContactInfoReadable() {
    return this.elements.contactDetailsSection.evaluate((section) => {
      const style = window.getComputedStyle(section);
      const fontSize = parseFloat(style.fontSize);
      return section.offsetParent !== null && !Number.isNaN(fontSize) && fontSize >= 12;
    });
  }

  /**
   * Checks whether all Contact Us form fields and the Submit button are visible.
   * @returns {Promise<boolean>}
   */
  async isFormDisplayed() {
    await this.elements.firstNameInput.waitFor({ state: 'visible', timeout: 30000 });
    await this.elements.formHeading.scrollIntoViewIfNeeded({ timeout: 30000 }).catch(() => {});
    const checks = await Promise.all([
      this.isElementVisible(this.elements.formHeading),
      this.isElementVisible(this.elements.firstNameInput),
      this.isElementVisible(this.elements.mobileInput),
      this.isElementVisible(this.elements.emailInput),
      this.isElementVisible(this.elements.queryInput),
      this.isElementVisible(this.elements.submitButton)
    ]);
    return checks.every(Boolean);
  }

  /**
   * Fills the Contact Us enquiry form fields.
   * @param {{ name?: string, email?: string, mobile?: string, subject?: string, message?: string }} data
   */
  async fillForm({ name = '', email = '', mobile = '', subject = '', message = '' }) {
    await this.fillInput(this.elements.firstNameInput, name);
    await this.fillInput(this.elements.mobileInput, mobile);
    await this.fillInput(this.elements.emailInput, email);

    // TC_175: Fill Subject only if Edureka exposes a Subject field on this form
    if (subject && (await this.elements.subjectInput.count()) > 0) {
      await this.fillInput(this.elements.subjectInput, subject);
    }

    await this.fillInput(this.elements.queryInput, message);
  }

  /**
   * Clicks the "Send Message" submit button.
   */
  async submitForm() {
    await this.clickElement(this.elements.submitButton);
  }

  /**
   * Submits the form while network is offline and returns the displayed error banner text.
   * @returns {Promise<string>}
   */
  async submitWhileOffline() {
    await this.elements.submitButton.scrollIntoViewIfNeeded();
    await this.page.context().setOffline(true);
    try {
      await this.elements.submitButton.click();
      await this.elements.thankYouMessage.waitFor({ state: 'visible', timeout: 10000 });
      return this.getElementText(this.elements.thankYouMessage);
    } finally {
      await this.page.context().setOffline(false);
    }
  }

  /**
   * Double-clicks the Submit button rapidly and counts how many POST feedback requests are triggered.
   * @returns {Promise<number>}
   */
  async doubleClickSubmitAndCountPosts() {
    let postCount = 0;
    const onRequest = (req) => {
      if (req.url().includes('/pages/feedback') && req.method() === 'POST') {
        postCount += 1;
      }
    };

    this.page.on('request', onRequest);
    try {
      await this.elements.submitButton.scrollIntoViewIfNeeded();
      await this.elements.submitButton.dblclick();
      await this.page.waitForTimeout(2500);
      return postCount;
    } finally {
      this.page.off('request', onRequest);
    }
  }

  /**
   * Returns current values inside the enquiry form fields (used to verify field reset).
   * @returns {Promise<{ name: string, mobile: string, email: string, query: string }>}
   */
  async getFormFieldValues() {
    const [name, mobile, email, query] = await Promise.all([
      this.elements.firstNameInput.inputValue(),
      this.elements.mobileInput.inputValue(),
      this.elements.emailInput.inputValue(),
      this.elements.queryInput.inputValue()
    ]);
    return { name, mobile, email, query };
  }

  /**
   * Returns the visible validation error message for a specific field ('name', 'email', 'mobile', 'query').
   * @param {string} field
   * @returns {Promise<string>}
   */
  async getFieldError(field) {
    const errorMap = {
      name: this.elements.nameError,
      email: this.elements.emailError,
      mobile: this.elements.mobileError,
      query: this.elements.queryError
    };

    const errorLocator = errorMap[field.toLowerCase()];
    if (!errorLocator) {
      throw new Error(`Unknown field "${field}" for validation error lookup.`);
    }

    await errorLocator.waitFor({ state: 'visible', timeout: 4000 }).catch(() => {});
    const visible = await this.isElementVisible(errorLocator);
    return visible ? this.getElementText(errorLocator) : '';
  }

  /**
   * Waits for the backend submission response: either the thank-you confirmation
   * or Edureka's server-side rate-limit/token notice on repeated automated runs.
   * @returns {Promise<{ status: 'submitted' | 'rate_limited', message: string }>}
   */
  async getSubmissionOutcome() {
    await Promise.race([
      this.elements.thankYouMessage.waitFor({ state: 'visible', timeout: 12000 }),
      this.elements.tokenError.waitFor({ state: 'visible', timeout: 12000 })
    ]);

    if (await this.isElementVisible(this.elements.thankYouMessage)) {
      return {
        status: 'submitted',
        message: await this.getElementText(this.elements.thankYouMessage)
      };
    }

    return {
      status: 'rate_limited',
      message: await this.getElementText(this.elements.tokenError)
    };
  }

  /**
   * Returns placeholder labels of all mandatory fields on the Contact Us form.
   * @returns {Promise<{ name: string | null, mobile: string | null, email: string | null, query: string | null }>}
   */
  async getFieldPlaceholders() {
    const [name, mobile, email, query] = await Promise.all([
      this.elements.firstNameInput.getAttribute('placeholder'),
      this.elements.mobileInput.getAttribute('placeholder'),
      this.elements.emailInput.getAttribute('placeholder'),
      this.elements.queryInput.getAttribute('placeholder')
    ]);
    return { name, mobile, email, query };
  }

  /**
   * Waits for all mandatory field validation errors to become visible and returns their texts.
   * @returns {Promise<{ name: string, mobile: string, email: string, query: string }>}
   */
  async getAllMandatoryErrors() {
    const fields = ['name', 'mobile', 'email', 'query'];
    const entries = await Promise.all(fields.map(async (field) => [field, await this.getFieldError(field)]));
    return Object.fromEntries(entries);
  }

  /**
   * Waits for all inline validation error messages to hide after valid submission.
   */
  async waitForErrorsToDisappear() {
    await Promise.all([
      this.elements.nameError.waitFor({ state: 'hidden', timeout: 5000 }),
      this.elements.emailError.waitFor({ state: 'hidden', timeout: 5000 }),
      this.elements.mobileError.waitFor({ state: 'hidden', timeout: 5000 }),
      this.elements.queryError.waitFor({ state: 'hidden', timeout: 5000 })
    ]);
  }

  /**
   * Checks whether any field validation error is currently visible.
   * @returns {Promise<boolean>}
   */
  async hasAnyValidationError() {
    const errors = await Promise.all([
      this.isElementVisible(this.elements.nameError),
      this.isElementVisible(this.elements.emailError),
      this.isElementVisible(this.elements.mobileError),
      this.isElementVisible(this.elements.queryError)
    ]);
    return errors.some(Boolean);
  }

  /**
   * Checks whether the Send Message button is visible and enabled.
   * @returns {Promise<{ visible: boolean, enabled: boolean }>}
   */
  async getSubmitButtonState() {
    const [visible, enabled] = await Promise.all([
      this.elements.submitButton.isVisible(),
      this.elements.submitButton.isEnabled()
    ]);
    return { visible, enabled };
  }

  /**
   * Checks whether the enquiry confirmation message is currently visible.
   * @returns {Promise<boolean>}
   */
  async isConfirmationVisible() {
    return this.isElementVisible(this.elements.thankYouMessage);
  }
}

module.exports = ContactUsPageActions;
