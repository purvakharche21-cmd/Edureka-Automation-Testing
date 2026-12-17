const assert = require('assert');
const { expect } = require('@playwright/test');
const BasePage = require('../BaseClass/BasePage');
const SearchCoursePage = require('../PageObject/SearchCoursePage');
const HomePage = require('../PageObject/HomePage');
const config = require('../../utils/config');
const Logger = require('../../utils/logger');

/**
 * Normalize smart/curly quotation marks and collapse whitespace for reliable text comparisons.
 * @param {string} text
 * @returns {string}
 */
function normalizeQuotesAndSpace(text) {
  return String(text ?? '')
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * SearchCourseActions implements browser interactions and assertions for
 * Scenario 4 (Search Course and Drop Your Query) without logging in.
 */
class SearchCourseActions extends BasePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.searchPage = new SearchCoursePage(page);
    this.homePage = new HomePage(page);
    this.lastMobileInputAttempt = '';
    this.lastMobileActualValue = '';
    this.lastQuerySubmitOutcome = null;
  }

  async dismissPushPromptIfPresent() {
    const laterBtn = this.page.getByRole('button', { name: /i'll do this later/i }).first();
    try {
      if (await laterBtn.isVisible({ timeout: 700 })) {
        await laterBtn.click();
        Logger.info('Dismissed web notification prompt.');
      }
    } catch {
      // Optional prompt not displayed
    }
  }

  async openHomePageWithoutLogin() {
    await this.navigateTo(config.baseUrl);
    await this.page.waitForLoadState('domcontentloaded').catch(() => {});
    await this.dismissPushPromptIfPresent();
    this.assertUrlMatches(/edureka\.co/i, 'Edureka Homepage (Guest)');

    const loginVisible = await this.isAnyVisible(this.homePage.loginButtonCandidates, 5000);
    assert.strictEqual(
      loginVisible,
      true,
      'Expected user to be on the Edureka homepage without logging in ("Log in" button visible).'
    );
    Logger.info('Opened Edureka homepage in unauthenticated (guest) state.');
  }

  async openSearchCourseOption() {
    await this.waitForLoadersToClear();
    await this.dismissPushPromptIfPresent();

    const inputAlreadyVisible = await this.isAnyVisible(
      this.searchPage.searchInputCandidates,
      800
    );
    if (!inputAlreadyVisible) {
      await this.clickFirstVisible(
        this.searchPage.searchTriggerCandidates,
        'Search Courses Option'
      );
    }

    await expect(this.searchPage.searchOverlayModal).toBeVisible({ timeout: 10000 });
    await this.findFirstVisible(
      this.searchPage.searchInputCandidates,
      'Course Search Input',
      10000
    );
    Logger.info('Opened Search Course overlay and verified search input is visible.');
  }

  async enterSearchKeyword(keyword) {
    const value = String(keyword ?? '').trim();
    const searchInput = await this.findFirstVisible(
      this.searchPage.searchInputCandidates,
      'Course Search Input',
      10000
    );
    await searchInput.click();
    await searchInput.fill('');
    await searchInput.pressSequentially(value, { delay: 40 });
    Logger.info(`Entered course search keyword: "${value}"`);

    // Wait for either matching course results or the no-results fallback view
    await Promise.race([
      this.findFirstVisible(
        this.searchPage.searchResultsHeadingCandidates,
        'Courses Matching Heading',
        12000
      ).catch(() => null),
      this.findFirstVisible(
        this.searchPage.invalidSearchMessageCandidates,
        'Invalid Search Message',
        12000
      ).catch(() => null)
    ]);
  }

  async verifyCourseSearchResultsDisplayed(expectedHeadingText) {
    const headingEl = await this.findFirstVisible(
      this.searchPage.searchResultsHeadingCandidates,
      'Course Search Results Heading',
      10000
    );
    const actualHeading = normalizeQuotesAndSpace(await headingEl.innerText());
    const normalizedActualNoQuotes = actualHeading.replace(/"/g, '');
    const normalizedExpected = normalizeQuotesAndSpace(expectedHeadingText);

    assert.ok(
      normalizedActualNoQuotes.toLowerCase().includes(normalizedExpected.toLowerCase()) ||
        actualHeading.toLowerCase().includes(normalizedExpected.toLowerCase()),
      `Course search results heading mismatch. Expected "${expectedHeadingText}", but observed "${actualHeading}".`
    );

    const resultsContainer = await this.findFirstVisible(
      this.searchPage.searchResultContainerCandidates,
      'Course Search Results Container',
      10000
    );
    await expect(resultsContainer).toBeVisible();

    const itemCount = await this.searchPage.searchResultItems.filter({ visible: true }).count();
    assert.ok(
      itemCount > 0,
      `Expected matching course result items to be displayed under "${actualHeading}", but found ${itemCount}.`
    );

    Logger.info(
      `Verified search results heading "${actualHeading}" with ${itemCount} visible course result element(s).`
    );
    return { heading: actualHeading, itemCount };
  }

  async verifyInvalidSearchMessageDisplayed(expectedMessage) {
    const msgEl = await this.findFirstVisible(
      this.searchPage.invalidSearchMessageCandidates,
      'Invalid Search Query Message',
      12000
    );
    const actualRaw = await msgEl.innerText();
    const actualNormalized = normalizeQuotesAndSpace(actualRaw);
    const expectedNormalized = normalizeQuotesAndSpace(expectedMessage);

    assert.ok(
      actualNormalized.toLowerCase().includes(expectedNormalized.toLowerCase()),
      `Invalid search message mismatch. Expected "${expectedNormalized}", but observed "${actualNormalized}".`
    );

    Logger.info(`Verified invalid search message: "${actualNormalized}"`);
    return actualNormalized;
  }

  async verifyCounsellorOptionDisplayed(expectedOptionText = 'Or, share it with a course counsellor') {
    const optionEl = await this.findFirstVisible(
      this.searchPage.counsellorOptionCandidates,
      'Course Counsellor Option',
      10000
    );
    const actualText = normalizeQuotesAndSpace(await optionEl.innerText());
    assert.ok(
      actualText.toLowerCase().includes(expectedOptionText.toLowerCase()),
      `Counsellor option mismatch. Expected "${expectedOptionText}", but observed "${actualText}".`
    );
    Logger.info(`Verified option displayed: "${actualText}"`);
    return actualText;
  }

  async selectCounsellorOption(expectedOptionText = 'Or, share it with a course counsellor') {
    const optionEl = await this.findFirstVisible(
      this.searchPage.counsellorOptionCandidates,
      'Course Counsellor Option',
      10000
    );
    const actualText = normalizeQuotesAndSpace(await optionEl.innerText());
    assert.ok(
      actualText.toLowerCase().includes(expectedOptionText.toLowerCase()),
      `Cannot select counsellor option. Expected "${expectedOptionText}", observed "${actualText}".`
    );
    await optionEl.scrollIntoViewIfNeeded().catch(() => {});
    await optionEl.click();
    Logger.info(`Selected "${actualText}".`);
  }

  async verifyDropQueryFormDisplayed(expectedTitle = 'Drop us your query') {
    const headingEl = await this.findFirstVisible(
      this.searchPage.dropQueryHeadingCandidates,
      'Drop us your query Form Heading',
      10000
    );
    const headingText = normalizeQuotesAndSpace(await headingEl.innerText());
    assert.ok(
      headingText.toLowerCase().includes(expectedTitle.toLowerCase()),
      `Query form title mismatch. Expected "${expectedTitle}", observed "${headingText}".`
    );

    await expect(this.searchPage.dropQueryForm).toBeVisible({ timeout: 10000 });
    await this.findFirstVisible(this.searchPage.queryTextareaCandidates, 'Query Field');
    await this.findFirstVisible(this.searchPage.mobileInputCandidates, 'Mobile Number Field');
    await this.findFirstVisible(this.searchPage.emailInputCandidates, 'Email Field');
    await this.findFirstVisible(
      this.searchPage.sendToCounsellorBtnCandidates,
      'Send to Course Counsellor Button'
    );
    Logger.info(`Verified "${headingText}" form and all input fields are displayed.`);
  }

  async enterQuery(queryText) {
    const value = String(queryText ?? '');
    const queryField = await this.findFirstVisible(
      this.searchPage.queryTextareaCandidates,
      'Query Field'
    );
    await queryField.click();
    await queryField.fill(value);
    await queryField.press('Tab').catch(() => {});
    Logger.info(`Entered query text: "${value}"`);
  }

  async leaveQueryBlank() {
    const queryField = await this.findFirstVisible(
      this.searchPage.queryTextareaCandidates,
      'Query Field'
    );
    await queryField.click();
    await queryField.fill('');
    await queryField.press('Tab').catch(() => {});
    const currentValue = await queryField.inputValue().catch(() => '');
    assert.strictEqual(currentValue, '', 'Expected query field to remain blank.');
    Logger.info('Left query field blank.');
  }

  async enterMobileNumber(mobile) {
    const value = String(mobile ?? '');
    this.lastMobileInputAttempt = value;
    const mobileField = await this.findFirstVisible(
      this.searchPage.mobileInputCandidates,
      'Mobile Number Field'
    );
    await mobileField.click();
    await mobileField.fill('');
    await mobileField.pressSequentially(value, { delay: 20 });
    await mobileField.press('Tab').catch(() => {});
    this.lastMobileActualValue = await mobileField.inputValue().catch(() => '');
    Logger.info(
      `Entered mobile number "${value}" (field retained value: "${this.lastMobileActualValue}").`
    );
  }

  async enterEmail(email) {
    const value = String(email ?? '');
    const emailField = await this.findFirstVisible(
      this.searchPage.emailInputCandidates,
      'Email Field'
    );
    await emailField.click();
    await emailField.fill(value);
    await emailField.press('Tab').catch(() => {});
    Logger.info(`Entered email: "${value}"`);
  }

  async clickSendToCourseCounsellor() {
    let apiStatus = null;
    let apiPayload = null;

    const responseListener = async (res) => {
      if (res.url().includes('rapi_noResultsDuq')) {
        apiStatus = res.status();
        try {
          apiPayload = await res.json();
        } catch {
          apiPayload = null;
        }
      }
    };

    this.page.on('response', responseListener);
    try {
      const queryVal = await this.searchPage.dropQueryForm.locator('#duqFormTextarea').inputValue().catch(() => '');
      const mobileVal = await this.searchPage.dropQueryForm.locator('#duqFormPhoneNumber').inputValue().catch(() => '');
      const emailVal = await this.searchPage.dropQueryForm.locator('#duqFormEmail-noSearchDUQ').inputValue().catch(() => '');
      Logger.info(
        `Pre-submit Drop-Query values -> query: "${queryVal}", mobile: "${mobileVal}", email: "${emailVal}"`
      );

      await this.clickFirstVisible(
        this.searchPage.sendToCounsellorBtnCandidates,
        'Send to Course Counsellor Button'
      );

      const start = Date.now();
      while (Date.now() - start < 7000) {
        if (apiStatus !== null) break;
        const observed = await this.getObservedQueryFormValidationMessages();
        if (observed.allMessages.length > 0) break;
        if (this.getCurrentUrl().includes('all-courses-thankyou')) break;
        await this.page.waitForTimeout(200);
      }

      // Allow redirect / post-API DOM update if API returned 200
      if (apiStatus === 200) {
        await this.page
          .waitForURL(/all-courses-thankyou/i, { waitUntil: 'domcontentloaded', timeout: 8000 })
          .catch(() => {});
      }
    } finally {
      this.page.off('response', responseListener);
    }

    this.lastQuerySubmitOutcome = {
      apiStatus,
      apiPayload,
      currentUrl: this.getCurrentUrl()
    };

    if (apiStatus === 403) {
      throw new Error(
        'Edureka/CloudFront returned HTTP 403 on rapi_noResultsDuq (temporary rate-limit block from repeated runs). Wait 5-15 minutes before re-running.'
      );
    }

    Logger.info(
      `Clicked "Send to Course Counsellor" (apiStatus=${apiStatus}, url=${this.getCurrentUrl()}).`
    );
    return this.lastQuerySubmitOutcome;
  }

  async getObservedQueryFormValidationMessages() {
    const domErrors = await this.searchPage.formDomErrorLocator
      .evaluateAll((els) =>
        els
          .filter((el) => el.offsetParent !== null)
          .map((el) => (el.innerText || '').replace(/\s+/g, ' ').trim())
          .filter((msg, idx, arr) => msg && arr.indexOf(msg) === idx)
      )
      .catch(() => []);

    const nativeErrors = await this.searchPage.dropQueryForm
      .locator('input, textarea')
      .evaluateAll((els) =>
        els
          .filter((el) => el.offsetParent !== null && el.validationMessage)
          .map((el) => el.validationMessage.trim())
          .filter((msg, idx, arr) => msg && arr.indexOf(msg) === idx)
      )
      .catch(() => []);

    return {
      domErrors,
      nativeErrors,
      allMessages: [...domErrors, ...nativeErrors]
    };
  }

  async waitForValidationMessages(timeoutMs = 1500) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const observed = await this.getObservedQueryFormValidationMessages();
      if (observed.allMessages.length > 0) {
        return observed;
      }
      await this.page.waitForTimeout(200);
    }
    return this.getObservedQueryFormValidationMessages();
  }

  async verifyMobileValidationMessage(expectedMessage) {
    const mobileField = await this.findFirstVisible(
      this.searchPage.mobileInputCandidates,
      'Mobile Number Field'
    );
    const nativeMsg = await mobileField.evaluate((el) => (el.validationMessage || '').trim()).catch(() => '');
    const { allMessages } = await this.waitForValidationMessages(1500);
    const mobileDomMsg = allMessages.find((msg) => /mobile|phone|number|numeric|digit/i.test(msg)) || allMessages[0] || '';
    const actualMobileMsg = nativeMsg || mobileDomMsg;

    const queryVal = await this.searchPage.dropQueryForm.locator('#duqFormTextarea').inputValue().catch(() => '');
    const mobileVal = await mobileField.inputValue().catch(() => '');
    const emailVal = await this.searchPage.dropQueryForm.locator('#duqFormEmail-noSearchDUQ').inputValue().catch(() => '');

    assert.ok(
      actualMobileMsg.length > 0,
      `Expected mobile validation message "${expectedMessage}", but none appeared. Fields -> query: "${queryVal}", mobile: "${mobileVal}", email: "${emailVal}".`
    );

    const matched = normalizeQuotesAndSpace(actualMobileMsg)
      .toLowerCase()
      .includes(normalizeQuotesAndSpace(expectedMessage).toLowerCase());
    assert.ok(
      matched,
      `Mobile validation message mismatch. Expected "${expectedMessage}", but observed "${actualMobileMsg}" (allMessages=${JSON.stringify(allMessages)}). Fields -> query: "${queryVal}", mobile: "${mobileVal}", email: "${emailVal}".`
    );

    Logger.info(`Verified mobile validation message: "${actualMobileMsg}"`);
    return actualMobileMsg;
  }

  async verifyQueryValidationMessage(expectedMessage) {
    const { allMessages } = await this.waitForValidationMessages(2000);
    assert.ok(
      allMessages.length > 0,
      `Expected query validation message "${expectedMessage}", but no validation message appeared.`
    );

    const matched = allMessages.some((msg) =>
      normalizeQuotesAndSpace(msg)
        .toLowerCase()
        .includes(normalizeQuotesAndSpace(expectedMessage).toLowerCase())
    );
    assert.ok(
      matched,
      `Query validation message mismatch. Expected "${expectedMessage}", but observed ${JSON.stringify(allMessages)}.`
    );

    Logger.info(`Verified query validation message: "${expectedMessage}"`);
    return allMessages[0];
  }

  async verifyInvalidMobileHandled() {
    await this.verifyQueryNotSubmittedSuccessfully();

    const { allMessages } = await this.waitForValidationMessages(1500);
    const hasMobileError = allMessages.some((msg) =>
      /valid mobile|numeric|phone|mobile/i.test(msg)
    );
    assert.ok(
      hasMobileError,
      `Expected query form to display a mobile validation error after submit, but observed ${JSON.stringify(allMessages)}.`
    );
    Logger.info(`Verified invalid mobile number prevented submission: ${JSON.stringify(allMessages)}`);
  }

  async verifyQueryNotSubmittedSuccessfully() {
    const currentUrl = this.getCurrentUrl();
    assert.ok(
      !currentUrl.includes('all-courses-thankyou'),
      `Expected query NOT to be submitted successfully, but navigated to confirmation URL: ${currentUrl}`
    );

    if (this.lastQuerySubmitOutcome && this.lastQuerySubmitOutcome.apiStatus === 200) {
      assert.fail(
        `Expected query submission to be blocked, but rapi_noResultsDuq succeeded with HTTP 200.`
      );
    }

    const formStillVisible = await this.searchPage.dropQueryForm.isVisible().catch(() => false);
    assert.strictEqual(
      formStillVisible,
      true,
      'Expected "Drop us your query" form to remain visible when input is invalid.'
    );
    Logger.info('Verified query was not submitted and form remained visible.');
  }

  async verifyQuerySubmittedSuccessfully() {
    const outcome = this.lastQuerySubmitOutcome || {
      apiStatus: null,
      apiPayload: null,
      currentUrl: this.getCurrentUrl()
    };

    const { allMessages } = await this.getObservedQueryFormValidationMessages();
    assert.strictEqual(
      allMessages.length,
      0,
      `Expected successful query submission with no validation errors, but observed: ${JSON.stringify(allMessages)}`
    );

    const apiSucceeded =
      outcome.apiStatus === 200 &&
      outcome.apiPayload &&
      String(outcome.apiPayload.status) === '200';
    const redirectedToThankYou = this.getCurrentUrl().includes('all-courses-thankyou');

    assert.ok(
      apiSucceeded || redirectedToThankYou,
      `Expected successful query submission confirmation (HTTP 200 from rapi_noResultsDuq or redirect to /all-courses-thankyou), but got apiStatus=${outcome.apiStatus}, payload=${JSON.stringify(outcome.apiPayload)}, url=${this.getCurrentUrl()}.`
    );

    if (redirectedToThankYou) {
      const pageText = await this.page.locator('body').innerText().catch(() => '');
      if (/403 error|generated by cloudfront/i.test(pageText)) {
        Logger.warn(
          'rapi_noResultsDuq returned HTTP 200 with redirect to /all-courses-thankyou, though CloudFront returned 403 on the redirected GET.'
        );
      }
    }

    Logger.info(
      `Verified query submitted successfully (apiStatus=${outcome.apiStatus}, url=${this.getCurrentUrl()}).`
    );
    return outcome;
  }
}

module.exports = SearchCourseActions;
