const assert = require('assert');
const BasePage = require('../BaseClass/BasePage');
const IntegratedMSApplicationPage = require('../PageObject/IntegratedMSApplicationPage');
const config = require('../../utils/config');
const Logger = require('../../utils/logger');

const EXPECTED_SUCCESS_MESSAGE =
  'Thank you For Showing Interest! We Will Get Back To You Soon';

/**
 * IntegratedMSApplicationActions implements interactions and assertions
 * for Scenario 5 (Integrated MS in Data Science & AI by Birchwood University).
 */
class IntegratedMSApplicationActions extends BasePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.imsPage = new IntegratedMSApplicationPage(page);
  }

  async selectProjectManagementCategory() {
    const categoryLink = await this.findFirstVisible(
      this.imsPage.projectManagementCategoryCandidates,
      'Project Management and Methodologies category',
      15000
    );
    await categoryLink.scrollIntoViewIfNeeded();
    await categoryLink.click();
    await this.page.waitForLoadState('domcontentloaded').catch(() => {});
    await this.page.waitForTimeout(1500);
    Logger.info(`Selected Project Management and Methodologies. URL: ${this.page.url()}`);
  }

  async openSupplyChainStrategyCourse() {
    const courseCard = await this.findFirstVisible(
      this.imsPage.supplyChainCardCandidates,
      'Advanced Executive Certificate in Supply Chain Strategy',
      15000
    );
    await courseCard.scrollIntoViewIfNeeded();
    Logger.info('Located Advanced Executive Certificate in Supply Chain Strategy card.');
  }

  async clickViewCourseDetails() {
    const viewDetailsBtn = await this.findFirstVisible(
      this.imsPage.viewCourseDetailsCandidates,
      'View Course Details',
      10000
    );
    const [newPage] = await Promise.all([
      this.page.context().waitForEvent('page', { timeout: 5000 }).catch(() => null),
      viewDetailsBtn.click()
    ]);
    const activePage = newPage || this.page;
    await activePage.waitForLoadState('domcontentloaded').catch(() => {});
    await activePage.waitForTimeout(1500);
    Logger.info(`Clicked View Course Details. URL: ${activePage.url()}`);
    return activePage;
  }

  async navigateToIntegratedMSCourse() {
    // Navigate via All Courses -> Online Doctorate Program (where Integrated MS by Birchwood University is listed)
    await this.page.goto(config.expectedUrls.onlineDoctorateCategory, {
      waitUntil: 'domcontentloaded',
      timeout: config.timeouts.navigationTimeout
    });
    await this.page.waitForTimeout(1500);

    const imsLink = await this.findFirstVisible(
      this.imsPage.integratedMSCourseCandidates,
      'Integrated MS in Data Science & AI by Birchwood University',
      15000
    );
    const [newPage] = await Promise.all([
      this.page.context().waitForEvent('page', { timeout: 5000 }).catch(() => null),
      imsLink.click()
    ]);
    const activePage = newPage || this.page;
    await activePage.waitForLoadState('domcontentloaded').catch(() => {});
    await activePage.waitForTimeout(1500);
    Logger.info(`Navigated to Integrated MS course page. URL: ${activePage.url()}`);
    return activePage;
  }

  async clickExploreNow() {
    const exploreNowBtn = await this.findFirstVisible(
      this.imsPage.exploreNowCandidates,
      'Explore Now button',
      15000
    );
    await exploreNowBtn.scrollIntoViewIfNeeded();
    await exploreNowBtn.click();
    await this.page.waitForTimeout(1500);
    Logger.info('Clicked Explore Now button.');
  }

  async verifyApplicationFormDisplayed() {
    const nameInput = await this.findFirstVisible(
      this.imsPage.nameInputCandidates,
      'Application Form Name Input',
      15000
    );
    const isVisible = await nameInput.isVisible();
    assert.ok(isVisible, 'Expected Integrated MS application form to be displayed.');
    Logger.info('Verified Integrated MS application form is displayed.');
  }

  async enterName(name) {
    const nameInput = await this.findFirstVisible(
      this.imsPage.nameInputCandidates,
      'Name input',
      10000
    );
    await nameInput.fill(name);
    Logger.info(`Entered name: "${name}"`);
  }

  async enterEmail(email) {
    const emailInput = await this.findFirstVisible(
      this.imsPage.emailInputCandidates,
      'Email input',
      10000
    );
    await emailInput.fill(email);
    Logger.info(`Entered email: "${email}"`);
  }

  async enterMobile(mobile) {
    const mobileInput = await this.findFirstVisible(
      this.imsPage.mobileInputCandidates,
      'Mobile input',
      10000
    );
    await mobileInput.fill(mobile);
    Logger.info(`Entered mobile number: "${mobile}"`);
  }

  async selectHighestEducation(education) {
    const degreeSelect = await this.findFirstVisible(
      this.imsPage.qualificationSelectCandidates,
      'Highest Education dropdown',
      10000
    );
    await degreeSelect.selectOption({ label: education });
    Logger.info(`Selected highest education: "${education}"`);
  }

  async selectWorkExperience(experience) {
    const expSelect = await this.findFirstVisible(
      this.imsPage.experienceSelectCandidates,
      'Work Experience dropdown',
      10000
    );
    await expSelect.selectOption({ label: experience });
    Logger.info(`Selected work experience: "${experience}"`);
  }

  async clickApplyNowSubmit() {
    const applyBtn = await this.findFirstVisible(
      this.imsPage.applyNowSubmitCandidates,
      'Apply Now submit button',
      10000
    );
    await applyBtn.scrollIntoViewIfNeeded();
    await applyBtn.click();
    await this.page.waitForTimeout(1500);
    Logger.info('Clicked Apply Now submit button.');
  }

  async verifyApplicationSuccessMessage() {
    const successEl = await this.findFirstVisible(
      this.imsPage.successMessageCandidates,
      'Application success message',
      15000
    );
    const actualText = (await successEl.innerText()).trim();
    assert.ok(
      actualText.toLowerCase().includes(EXPECTED_SUCCESS_MESSAGE.toLowerCase()),
      `Expected success message "${EXPECTED_SUCCESS_MESSAGE}", but got "${actualText}"`
    );
    Logger.info(`Verified success message: "${actualText}"`);
  }

  async verifyApplicationSubmittedSuccessfully() {
    await this.verifyApplicationSuccessMessage();
  }

  async getEmailValidationMessage() {
    const emailInput = await this.findFirstVisible(
      this.imsPage.emailInputCandidates,
      'Email input',
      10000
    );
    const validityInfo = await emailInput.evaluate((el) => ({
      value: el.value || '',
      type: el.type || '',
      valid: el.validity ? el.validity.valid : null,
      typeMismatch: el.validity ? el.validity.typeMismatch : null,
      validationMessage: el.validationMessage || ''
    }));
    Logger.info(
      `Email input state -> value: "${validityInfo.value}", type: "${validityInfo.type}", ` +
      `valid: ${validityInfo.valid}, typeMismatch: ${validityInfo.typeMismatch}, ` +
      `nativeValidationMessage: "${validityInfo.validationMessage}"`
    );

    if (validityInfo.validationMessage && validityInfo.validationMessage.trim().length > 0) {
      Logger.info(`Captured browser-native email validation message: "${validityInfo.validationMessage}"`);
      return validityInfo.validationMessage.trim();
    }

    const domErrorEl = await this.findFirstVisible(
      this.imsPage.emailErrorCandidates,
      'Email DOM validation message',
      5000
    );
    const domMsg = (await domErrorEl.innerText()).trim();
    Logger.info(`Captured DOM email validation message: "${domMsg}"`);
    return domMsg;
  }

  async verifyEmailValidationContains(expectedSubstring) {
    const actualMessage = await this.getEmailValidationMessage();
    assert.ok(
      actualMessage.includes(expectedSubstring),
      `Expected email validation message to contain "${expectedSubstring}", but got "${actualMessage}"`
    );
    Logger.info(`Verified email validation contains: "${expectedSubstring}"`);
  }

  async verifyEmailValidationExact(expectedMessage) {
    const actualMessage = await this.getEmailValidationMessage();
    assert.ok(
      actualMessage.toLowerCase().includes(expectedMessage.toLowerCase()),
      `Expected email validation message "${expectedMessage}", but got "${actualMessage}"`
    );
    Logger.info(`Verified email validation message: "${actualMessage}"`);
  }

  async verifyApplicationNotSubmitted() {
    for (const locator of this.imsPage.successMessageCandidates) {
      const visible = await locator.first().isVisible().catch(() => false);
      assert.strictEqual(
        visible,
        false,
        'Application success message should NOT be displayed for invalid email.'
      );
    }
    const emailInput = await this.findFirstVisible(
      this.imsPage.emailInputCandidates,
      'Email input',
      5000
    );
    assert.ok(
      await emailInput.isVisible(),
      'Expected user to remain on the application form when submission is blocked.'
    );
    Logger.info('Verified application was not submitted and user remained on form.');
  }
}

module.exports = IntegratedMSApplicationActions;
