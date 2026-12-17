const path = require('path');
const assert = require('assert');
const { expect } = require('@playwright/test');
const BasePage = require('../../BaseClass/BaseClass');
const CourseEnrollmentPage = require('../../PageObject/CourseDetails/CourseEnrollmentPage');
const BrowserManager = require('../../../utils/browser');
const config = require('../../../utils/config');
const Logger = require('../../../utils/logger');

/**
 * CourseEnrollmentActions implements reusable course enrollment,
 * Excel-driven details validation & submission, payment navigation,
 * JSON-driven coupon validation, and screenshot capture for Scenario 3.
 */
class CourseEnrollmentActions extends BasePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.enrollmentPage = new CourseEnrollmentPage(page);
  }

  async verifyCoursePageDisplayed() {
    await this.page.waitForLoadState('domcontentloaded').catch(() => {});
    this.assertUrlMatches(
      config.expectedUrls.agenticAiCourseSlug,
      'Advanced Certification in Agentic AI Engineering'
    );
    const heading = await this.findFirstVisible(
      this.enrollmentPage.courseTitleCandidates,
      'Agentic AI Engineering Course Title',
      10000
    );
    const titleText = (await heading.innerText()).trim();
    assert.ok(
      /advanced certification in agentic ai engineering/i.test(titleText),
      `Unexpected course heading: "${titleText}"`
    );
    Logger.info(`Verified course page heading: "${titleText}"`);
  }

  async dismissPushPromptIfPresent() {
    const laterBtn = this.page.getByRole('button', { name: /i'll do this later/i }).first();
    try {
      if (await laterBtn.isVisible({ timeout: 500 })) {
        await laterBtn.click();
        Logger.info('Dismissed web notification prompt.');
      }
    } catch {
      // Optional prompt not displayed
    }
  }

  async clickEnrollNow() {
    await this.waitForLoadersToClear();
    await this.dismissPushPromptIfPresent();
    await this.clickFirstVisible(
      this.enrollmentPage.enrollNowBtnCandidates,
      'Enroll Now Button'
    );
  }

  /**
   * Edureka displays "Please confirm your details" (#firstENForm) only for guest/unauthenticated
   * sessions (logged-in accounts with saved profile skip directly to /payment).
   * Switching the active World context to a clean guest context allows testing #firstENForm directly
   * while letting Cucumber's After hook close the active context/page cleanly.
   *
   * @param {Object} world
   */
  async openCourseInGuestSessionAndClickEnrollNow(world) {
    const courseUrl = this.getCurrentUrl().includes(config.expectedUrls.agenticAiCourseSlug)
      ? this.getCurrentUrl()
      : config.expectedUrls.agenticAiCourseBase;

    const browser = world.browser || this.page.context().browser();
    const previousContext = world.context;
    const guestContext = await BrowserManager.createContext(browser);
    const guestPage = await BrowserManager.createPage(guestContext);

    world.context = guestContext;
    world.switchToPage(guestPage);

    if (previousContext && previousContext !== guestContext) {
      await previousContext.close().catch(() => {});
    }

    const activeActions = world.courseEnrollmentActions;
    await activeActions.navigateTo(courseUrl);
    await activeActions.verifyCoursePageDisplayed();
    await activeActions.clickEnrollNow();
    return activeActions;
  }

  async isConfirmDetailsFormVisible(timeout = 4000) {
    return this.isAnyVisible(
      [
        this.enrollmentPage.confirmDetailsModal,
        this.enrollmentPage.confirmDetailsForm
      ],
      timeout
    );
  }

  async verifyConfirmDetailsFormDisplayed() {
    await expect(this.enrollmentPage.confirmDetailsModal).toBeVisible({ timeout: 15000 });
    await expect(this.enrollmentPage.confirmDetailsForm).toBeVisible({ timeout: 15000 });
    await this.findFirstVisible(
      this.enrollmentPage.confirmDetailsHeadingCandidates,
      'Please confirm your details Heading'
    );
    await this.findFirstVisible(
      this.enrollmentPage.confirmEmailInputCandidates,
      'Enrollment Email Input'
    );
    await this.findFirstVisible(
      this.enrollmentPage.confirmPhoneInputCandidates,
      'Enrollment Phone Input'
    );
    Logger.info('Verified "Please confirm your details" modal form is displayed.');
  }

  /**
   * Type into React-controlled #firstENForm inputs and blur so React state updates reliably.
   * @param {import('playwright').Locator} locator
   * @param {string} value
   * @param {string} fieldName
   */
  async typeIntoReactFieldReliably(locator, value, fieldName) {
    const expected = String(value ?? '').trim();
    for (let attempt = 1; attempt <= 3; attempt++) {
      await locator.click();
      await locator.fill('');
      await locator.pressSequentially(expected, { delay: 25 });
      await locator.press('Tab').catch(() => {});
      const actual = await locator.inputValue().catch(() => '');
      if (actual === expected) {
        Logger.info(`Entered "${fieldName}": ${expected}`);
        return;
      }
    }
    throw new Error(`Failed to retain value "${expected}" in "${fieldName}".`);
  }

  async fillConfirmDetailsForm(email, mobile) {
    await this.verifyConfirmDetailsFormDisplayed();
    const emailInput = await this.findFirstVisible(
      this.enrollmentPage.confirmEmailInputCandidates,
      'Enrollment Email Input'
    );
    const phoneInput = await this.findFirstVisible(
      this.enrollmentPage.confirmPhoneInputCandidates,
      'Enrollment Phone Input'
    );

    await this.typeIntoReactFieldReliably(emailInput, email, 'Enrollment Email');
    await this.typeIntoReactFieldReliably(phoneInput, mobile, 'Enrollment Mobile');
  }

  async submitEnrollmentDetails(record) {
    await this.fillConfirmDetailsForm(record.email, record.mobile);

    const isPositive = String(record.testType || '').toLowerCase() === 'positive';
    const checkoutResponsePromise = isPositive
      ? this.page
          .waitForResponse((res) => res.url().includes('rapi_saveCheckoutUser'), {
            timeout: 15000
          })
          .catch(() => null)
      : Promise.resolve(null);

    await this.clickFirstVisible(
      this.enrollmentPage.confirmSubmitBtnCandidates,
      'Confirm Details Submit (ENROLL NOW) Button'
    );

    if (isPositive) {
      const checkoutRes = await checkoutResponsePromise;
      const checkoutStatus = checkoutRes ? checkoutRes.status() : null;
      Logger.info(`rapi_saveCheckoutUser HTTP status: ${checkoutStatus}`);
      if (checkoutStatus === 403) {
        throw new Error(
          'Edureka/CloudFront returned HTTP 403 on rapi_saveCheckoutUser (temporary rate-limit block from repeated runs). Wait 5-15 minutes before re-running.'
        );
      }
      await this.page
        .waitForURL(/\/payment/i, { waitUntil: 'commit', timeout: 25000 })
        .catch(() => {});
      return {
        testCaseId: record.testCaseId,
        checkoutStatus,
        currentUrl: this.getCurrentUrl()
      };
    }

    await this.waitForEnrollmentValidation();
    return {
      testCaseId: record.testCaseId,
      checkoutStatus: null,
      currentUrl: this.getCurrentUrl()
    };
  }

  async waitForEnrollmentValidation(timeoutMs = 5000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const { allMessages } = await this.getObservedEnrollmentValidationMessages();
      if (allMessages.length > 0) return allMessages;
      await this.page.waitForTimeout(200);
    }
    return [];
  }

  async getObservedEnrollmentValidationMessages() {
    const domErrors = await this.enrollmentPage.confirmDetailsForm
      .locator('.enrollbatchpopup_error_msg__3DDYv, [class*="error" i]')
      .evaluateAll((els) =>
        els
          .filter((el) => el.offsetParent !== null)
          .map((el) => (el.innerText || '').trim())
          .filter((msg, idx, arr) => msg && arr.indexOf(msg) === idx)
      )
      .catch(() => []);

    const nativeErrors = await this.enrollmentPage.confirmDetailsForm
      .locator('input')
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

  async verifyEnrollmentAccepted(submitResult) {
    if (submitResult && submitResult.checkoutStatus !== null) {
      assert.strictEqual(
        submitResult.checkoutStatus,
        200,
        `Expected HTTP 200 from rapi_saveCheckoutUser, got ${submitResult.checkoutStatus}`
      );
    }
    await this.verifyPaymentPageLoaded();
    Logger.info(
      `Verified enrollment details accepted and navigated to ${this.getCurrentUrl()}`
    );
  }

  async verifyEnrollmentValidationMessage(expectedMessage) {
    const { allMessages } = await this.getObservedEnrollmentValidationMessages();
    assert.ok(
      allMessages.length > 0,
      `Expected enrollment validation message "${expectedMessage}", but none appeared.`
    );
    const matched = allMessages.some((msg) =>
      msg.toLowerCase().includes(String(expectedMessage).trim().toLowerCase())
    );
    assert.ok(
      matched,
      `Enrollment validation mismatch. Expected "${expectedMessage}", observed ${JSON.stringify(allMessages)}`
    );
    Logger.info(
      `Verified enrollment validation message "${expectedMessage}" in ${JSON.stringify(allMessages)}`
    );
    return allMessages[0];
  }

  async verifyRemainsOnEnrollmentDetailsForm() {
    const visible = await this.isConfirmDetailsFormVisible(4000);
    assert.strictEqual(
      visible,
      true,
      'Expected user to remain on "Please confirm your details" form after invalid input.'
    );
    Logger.info('Verified user remained on the enrollment details form.');
  }

  async verifyNotOnPaymentPage() {
    const currentUrl = this.getCurrentUrl();
    assert.ok(
      !currentUrl.includes(config.expectedUrls.paymentUrl),
      `Expected user NOT to proceed to payment page, but navigated to: ${currentUrl}`
    );
    Logger.info(`Verified user did not proceed to payment page (URL: ${currentUrl}).`);
  }

  async verifyPaymentPageLoaded() {
    await this.page.waitForURL(/\/payment/i, { waitUntil: 'commit', timeout: 25000 }).catch(() => {});
    await this.page.waitForLoadState('load').catch(() => {});
    await this.page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
    this.assertUrlMatches(config.expectedUrls.paymentUrl, 'Edureka Payment Page');
    await this.findFirstVisible(
      this.enrollmentPage.paymentWelcomeCandidates,
      'Payment Page Welcome / Batch Section',
      15000
    );
    Logger.info(`Verified payment page loaded: ${this.getCurrentUrl()}`);
  }

  async verifyBatchSelectionSectionDisplayed() {
    await expect(this.page.locator('body')).toContainText(/2\.\s*Batch Selection & Offers/i, {
      timeout: 15000
    });
    await this.findFirstVisible(
      this.enrollmentPage.batchSelectionSectionCandidates,
      'Batch Selection & Offers Section',
      10000
    );
    Logger.info('Verified "2. Batch Selection & Offers" section is displayed.');
  }

  async expandCouponSection() {
    const alreadyOpen = await this.isAnyVisible(
      this.enrollmentPage.couponInputCandidates,
      1000
    );
    if (!alreadyOpen) {
      await this.clickFirstVisible(
        this.enrollmentPage.couponToggleCandidates,
        'Have a Coupon Code? Toggle'
      );
    }
    const input = await this.findFirstVisible(
      this.enrollmentPage.couponInputCandidates,
      'Coupon Code Input Field',
      8000
    );
    await expect(input).toBeVisible();
    Logger.info('Coupon code input field is visible.');
    return input;
  }

  async applyCouponCode(couponCode) {
    const code = String(couponCode ?? '').trim();
    const input = await this.expandCouponSection();
    await input.fill(code);
    Logger.info(`Entered coupon code: ${code}`);

    const couponResponsePromise = this.page
      .waitForResponse(
        (res) =>
          res.url().includes('couponCode=') ||
          res.url().toLowerCase().includes(encodeURIComponent(code).toLowerCase()),
        { timeout: 15000 }
      )
      .catch(() => null);

    await this.clickFirstVisible(
      this.enrollmentPage.couponApplyBtnCandidates,
      'Coupon Apply Button'
    );

    await couponResponsePromise;
    await this.waitForLoadersToClear();
  }

  async verifyCouponValidationMessage(expectedMessage) {
    const errorEl = await this.findFirstVisible(
      this.enrollmentPage.couponErrorCandidates,
      'Coupon Validation Error Message',
      10000
    );
    const actualText = (await errorEl.innerText()).trim();
    assert.strictEqual(
      actualText,
      String(expectedMessage).trim(),
      `Coupon validation message mismatch. Expected "${expectedMessage}", got "${actualText}"`
    );
    Logger.info(`Verified exact coupon validation message: "${actualText}"`);
    return actualText;
  }

  async verifyNoCouponDiscountApplied() {
    await expect(this.enrollmentPage.couponDiscountRow).toBeHidden({ timeout: 5000 });
    await expect(this.enrollmentPage.couponAppliedBanner).toBeHidden({ timeout: 5000 });
    Logger.info('Verified no coupon discount was applied.');
  }

  async captureCouponScreenshot(fileName = 'Scenario3_Invalid_Coupon_Validation.png') {
    const screenshotsDir = config.paths.screenshotsDir;
    Logger.ensureDir(screenshotsDir);
    const screenshotPath = path.join(screenshotsDir, fileName);
    const buffer = await this.page.screenshot({ path: screenshotPath, fullPage: true });
    Logger.info(`Captured coupon validation screenshot at: ${screenshotPath}`);
    return { screenshotPath, buffer };
  }
}

module.exports = CourseEnrollmentActions;
