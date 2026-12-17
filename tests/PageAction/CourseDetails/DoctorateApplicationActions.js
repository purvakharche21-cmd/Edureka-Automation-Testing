const assert = require('assert');
const { expect } = require('@playwright/test');
const BasePage = require('../../BaseClass/BaseClass');
const DoctorateApplicationPage = require('../../PageObject/CourseDetails/DoctorateApplicationPage');
const config = require('../../../utils/config');
const Logger = require('../../../utils/logger');

const EXPECTED_SUCCESS_MESSAGE =
  'Thank you For Showing Interest! We Will Get Back To You Soon';

/**
 * DoctorateApplicationActions implements reusable interactions and assertions
 * for the European Global MS in Data Science and AI application form (#applyScholarshipForm).
 */
class DoctorateApplicationActions extends BasePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.doctoratePage = new DoctorateApplicationPage(page);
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

  async verifyDoctorateCoursePage() {
    await this.page.waitForLoadState('load').catch(() => {});
    await Promise.race([
      this.page
        .waitForResponse((res) => res.url().includes('/elements'), { timeout: 4000 })
        .catch(() => null),
      this.page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => null)
    ]);
    await this.page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
    this.assertUrlMatches(
      config.expectedUrls.doctorateProgramSlug,
      'European Global MS in Data Science and AI'
    );
    const heading = await this.findFirstVisible(
      this.doctoratePage.courseTitleCandidates,
      'European Global MS Course Title',
      10000
    );
    const titleText = (await heading.innerText()).trim();
    assert.ok(
      /european global ms in data science and ai/i.test(titleText),
      `Unexpected Doctorate course title: "${titleText}"`
    );
    Logger.info(`Verified Doctorate course page heading: "${titleText}"`);
  }

  async clickApplyNow() {
    await this.page.waitForLoadState('load').catch(() => {});
    await this.waitForLoadersToClear();
    await this.dismissPushPromptIfPresent();
    const elementsAfterClick = this.page
      .waitForResponse((res) => res.url().includes('/elements'), { timeout: 3500 })
      .catch(() => null);
    await this.clickFirstVisible(
      this.doctoratePage.applyNowTriggerCandidates,
      'Course Apply Now Button'
    );
    await expect(this.doctoratePage.applicationModal).toBeVisible({ timeout: 10000 });
    await expect(this.doctoratePage.applicationForm).toBeVisible({ timeout: 10000 });
    await elementsAfterClick;
    await this.page.waitForLoadState('networkidle', { timeout: 3500 }).catch(() => {});
  }

  async isApplicationFormVisible() {
    const modalVisible = await this.doctoratePage.applicationModal
      .isVisible()
      .catch(() => false);
    const formVisible = await this.doctoratePage.applicationForm
      .isVisible()
      .catch(() => false);
    return modalVisible && formVisible;
  }

  async verifyApplicationFormDisplayed() {
    await expect(this.doctoratePage.applicationModal).toBeVisible({ timeout: 10000 });
    await expect(this.doctoratePage.applicationForm).toBeVisible({ timeout: 10000 });
    await this.findFirstVisible(this.doctoratePage.nameInputCandidates, 'Applicant Name Input');
    await this.findFirstVisible(this.doctoratePage.emailInputCandidates, 'Applicant Email Input');
    await this.findFirstVisible(this.doctoratePage.mobileInputCandidates, 'Applicant Mobile Input');
    await this.findFirstVisible(
      this.doctoratePage.qualificationSelectCandidates,
      'Highest Qualification Dropdown'
    );
    await this.findFirstVisible(
      this.doctoratePage.experienceSelectCandidates,
      'Work Experience Dropdown'
    );
    await this.findFirstVisible(
      this.doctoratePage.submitButtonCandidates,
      'Application Submit Button'
    );
    Logger.info('Verified Doctorate application form and all input fields are displayed.');
  }

  async enterName(name) {
    await this.fillFirstVisible(
      this.doctoratePage.nameInputCandidates,
      String(name ?? ''),
      'Applicant Name Input'
    );
  }

  async enterEmail(email) {
    await this.fillFirstVisible(
      this.doctoratePage.emailInputCandidates,
      String(email ?? ''),
      'Applicant Email Input'
    );
  }

  async enterMobile(mobile) {
    await this.fillFirstVisible(
      this.doctoratePage.mobileInputCandidates,
      String(mobile ?? ''),
      'Applicant Mobile Input'
    );
  }

  async selectQualification(qualification) {
    const value = String(qualification ?? '').trim();
    const select = await this.findFirstVisible(
      this.doctoratePage.qualificationSelectCandidates,
      'Highest Qualification Dropdown'
    );
    if (!value || value.toLowerCase() === 'empty') {
      await select.selectOption('');
      Logger.info('Left Highest Qualification unselected (Empty).');
      return;
    }
    await select.selectOption({ label: value });
    Logger.info(`Selected Highest Qualification: "${value}"`);
  }

  async selectExperience(experience) {
    const value = String(experience ?? '').trim();
    const select = await this.findFirstVisible(
      this.doctoratePage.experienceSelectCandidates,
      'Work Experience Dropdown'
    );
    if (!value || value.toLowerCase() === 'empty') {
      await select.selectOption('');
      Logger.info('Left Work Experience unselected (Empty).');
      return;
    }
    await select.selectOption({ label: value });
    Logger.info(`Selected Work Experience: "${value}"`);
  }

  /**
   * Normalize both PascalCase (JSON/Excel/DataTable) and camelCase records
   * and populate the Doctorate application form uniformly.
   * @param {Object} data
   */
  async fillApplicationForm(data) {
    const record = {
      name: data.name ?? data.Name ?? '',
      email: data.email ?? data.Email ?? '',
      mobile: data.mobile ?? data.Mobile ?? '',
      qualification: data.qualification ?? data.Qualification ?? '',
      experience: data.experience ?? data.Experience ?? ''
    };

    await this.enterName(record.name);
    await this.enterEmail(record.email);
    await this.enterMobile(record.mobile);
    await this.selectQualification(record.qualification);
    await this.selectExperience(record.experience);
  }

  async clickSubmit() {
    this.lastSubmitStatus = null;
    const responseListener = (res) => {
      if (res.url().includes('add-scholarship-applicant-dba')) {
        this.lastSubmitStatus = res.status();
      }
    };
    this.page.on('response', responseListener);
    try {
      await this.clickFirstVisible(
        this.doctoratePage.submitButtonCandidates,
        'Doctorate Application Submit (Apply Now) Button'
      );
      await this.waitForSubmissionOutcome();
    } finally {
      this.page.off('response', responseListener);
    }

    if (this.lastSubmitStatus === 403) {
      throw new Error(
        'Edureka/CloudFront returned HTTP 403 on application submit (temporary rate-limit block from repeated runs). Wait 5-15 minutes before re-running.'
      );
    }
  }

  async waitForSubmissionOutcome(timeoutMs = 8000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (this.lastSubmitStatus === 403) return 'rate_limited';

      const successVisible = await this.doctoratePage.successContainer
        .isVisible()
        .catch(() => false);
      if (successVisible) return 'success';

      const { allMessages } = await this.getObservedValidationMessages();
      if (allMessages.length > 0) return 'validation';

      await this.page.waitForTimeout(200);
    }
    return 'none';
  }

  async getSuccessMessage() {
    await expect(this.doctoratePage.successContainer).toBeVisible({ timeout: 10000 });
    const rawText = await this.doctoratePage.successText.innerText();
    return rawText.replace(/\s+/g, ' ').trim();
  }

  async verifySuccessMessage(expectedText = EXPECTED_SUCCESS_MESSAGE) {
    const actualText = await this.getSuccessMessage();
    assert.ok(
      actualText.toLowerCase().includes(expectedText.toLowerCase()),
      `Success message mismatch. Expected "${expectedText}", but got "${actualText}"`
    );
    Logger.info(`Verified Doctorate application success message: "${actualText}"`);
    return actualText;
  }

  async verifySuccessMessageNotDisplayed() {
    const visible = await this.doctoratePage.successContainer
      .isVisible()
      .catch(() => false);
    assert.strictEqual(
      visible,
      false,
      'Expected Doctorate application success message NOT to be displayed.'
    );
    Logger.info('Verified Doctorate application success message is not displayed.');
  }

  async getObservedValidationMessages() {
    const domErrors = [];
    for (const locator of this.doctoratePage.allFieldErrorLocators) {
      if (await locator.isVisible().catch(() => false)) {
        const text = (await locator.innerText().catch(() => '')).trim();
        if (text && !domErrors.includes(text)) {
          domErrors.push(text);
        }
      }
    }

    const nativeErrors = await this.doctoratePage.applicationForm
      .locator('input, select')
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

  async verifyValidationMessage(expectedMessage, timeoutMs = 5000) {
    const deadline = Date.now() + timeoutMs;
    let allMessages = [];

    while (Date.now() < deadline) {
      ({ allMessages } = await this.getObservedValidationMessages());
      if (allMessages.length > 0) {
        break;
      }
      await this.page.waitForTimeout(250);
    }

    assert.ok(
      allMessages.length > 0,
      `Expected validation message "${expectedMessage}", but no DOM or browser validation message appeared.`
    );
    const matched = allMessages.some((msg) =>
      msg.toLowerCase().includes(String(expectedMessage).trim().toLowerCase())
    );
    assert.ok(
      matched,
      `Validation message mismatch. Expected "${expectedMessage}", but observed ${JSON.stringify(allMessages)}`
    );
    Logger.info(`Verified validation message "${expectedMessage}" in ${JSON.stringify(allMessages)}`);
    return allMessages[0];
  }

  /**
   * Verify positive or negative expected behavior for a Doctorate test record.
   * Preserves supplied test data without silent edits (e.g., flags TC03 inconsistency honestly).
   * @param {Object} rawRecord
   */
  async verifyExpectedOutcome(rawRecord) {
    const testCaseId = rawRecord.testCaseId || rawRecord.TestCaseID || 'TC';
    const email = rawRecord.email ?? rawRecord.Email ?? '';
    const expectedResult = String(
      rawRecord.expectedResult ?? rawRecord.ExpectedResult ?? ''
    ).trim();

    if (/success message/i.test(expectedResult)) {
      const actualSuccess = await this.verifySuccessMessage(EXPECTED_SUCCESS_MESSAGE);
      return { testCaseId, status: 'PASSED', actualResult: actualSuccess };
    }

    if (/browser email validation/i.test(expectedResult)) {
      const { domErrors, nativeErrors, allMessages } = await this.getObservedValidationMessages();
      const hasEmailValidation =
        nativeErrors.length > 0 ||
        domErrors.some((msg) => /email|@|valid/i.test(msg));

      if (!hasEmailValidation) {
        const successVisible = await this.doctoratePage.successContainer
          .isVisible()
          .catch(() => false);
        const actualOutcome = successVisible
          ? `Form submitted with success message: "${await this.getSuccessMessage()}"`
          : `Observed messages: ${JSON.stringify(allMessages)}`;

        throw new Error(
          `[${testCaseId}] Expected "Browser email validation", but supplied email "${email}" is valid-looking and did not trigger email validation. Actual outcome: ${actualOutcome}`
        );
      }

      Logger.info(`[${testCaseId}] Verified browser/email validation: ${JSON.stringify(allMessages)}`);
      return { testCaseId, status: 'PASSED', actualResult: allMessages.join('; ') };
    }

    const observed = await this.verifyValidationMessage(expectedResult);
    return { testCaseId, status: 'PASSED', actualResult: observed };
  }

  async closeApplicationForm() {
    await this.clickFirstVisible(
      this.doctoratePage.closeButtonCandidates,
      'Doctorate Application Form Close (X) Button'
    );
    await expect(this.doctoratePage.applicationModal).toBeHidden({ timeout: 5000 });
    Logger.info('Clicked X button and closed Doctorate application form.');
  }

  async verifyApplicationFormClosed() {
    await expect(this.doctoratePage.applicationModal).toBeHidden({ timeout: 5000 });
    const visible = await this.isApplicationFormVisible();
    assert.strictEqual(visible, false, 'Expected Doctorate application form modal to be closed.');
    Logger.info('Verified Doctorate application form modal is closed.');
  }

  async reopenApplicationFormIfNeeded() {
    const wasSubmitted = await this.doctoratePage.successContainer
      .isVisible()
      .catch(() => false);

    if (await this.isApplicationFormVisible()) {
      await this.closeApplicationForm();
    }

    if (wasSubmitted) {
      await this.navigateTo(this.page.url());
      await this.verifyDoctorateCoursePage();
    }

    await this.clickApplyNow();
  }

  /**
   * Reusable end-to-end form execution helper for JSON, Excel, Scenario Outline, and DataTable.
   * @param {Object} record
   */
  async executeApplicationWorkflow(record) {
    await this.verifyApplicationFormDisplayed();
    await this.fillApplicationForm(record);
    await this.clickSubmit();
    return this.verifyExpectedOutcome(record);
  }
}

DoctorateApplicationActions.EXPECTED_SUCCESS_MESSAGE = EXPECTED_SUCCESS_MESSAGE;

module.exports = DoctorateApplicationActions;
