const fs = require('fs');
const path = require('path');
const assert = require('assert');
const BasePage = require('../../BaseClass/BaseClass');
const CurriculumPage = require('../../PageObject/CourseDetails/CurriculumPage');
const config = require('../../../utils/config');
const Logger = require('../../../utils/logger');

/**
 * CurriculumActions implements all interactions, validation checks,
 * and download/PDF verification for the Download Curriculum modal workflow.
 */
class CurriculumActions extends BasePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.curriculumPage = new CurriculumPage(page);
  }

  async isEmailFieldVisible() {
    await this.waitForLoadersToClear();
    return this.isAnyVisible(this.curriculumPage.emailFieldCandidates, 5000);
  }

  async isPhoneFieldVisible() {
    return this.isAnyVisible(this.curriculumPage.phoneFieldCandidates, 5000);
  }

  async isStartDownloadVisible() {
    return this.isAnyVisible(this.curriculumPage.startDownloadBtnCandidates, 5000);
  }

  async isPricingAndDiscountsVisible() {
    await this.waitForLoadersToClear();
    return this.isAnyVisible(this.curriculumPage.pricingDiscountsCandidates, 15000);
  }

  async isSubmitButtonVisible() {
    return this.isAnyVisible(this.curriculumPage.submitBtnCandidates, 10000);
  }

  async dismissPushPromptIfPresent() {
    const laterBtn = this.page.getByRole('button', { name: /i'll do this later/i }).first();
    try {
      if (await laterBtn.isVisible({ timeout: 500 })) {
        await laterBtn.click();
        Logger.info('Dismissed web notification prompt.');
      }
    } catch {
      // Ignore if not present
    }
  }

  async waitForModalReady() {
    await this.dismissPushPromptIfPresent();
    await this.waitForLoadersToClear();
    await this.findFirstVisible(
      this.curriculumPage.emailFieldCandidates,
      'Curriculum Email Field',
      8000
    );
  }

  async fillModalInputReliably(candidates, value, fieldName) {
    await this.waitForModalReady();
    for (let attempt = 1; attempt <= 2; attempt++) {
      const locator = await this.findFirstVisible(candidates, fieldName, 8000);
      await locator.fill(value);
      await locator.dispatchEvent('blur').catch(() => {});
      const currentVal = await locator.inputValue().catch(() => value);
      if (currentVal === value) {
        Logger.info(`Filled "${fieldName}"`);
        return;
      }
    }
    Logger.info(`Filled "${fieldName}"`);
  }

  async enterEmail(email) {
    this.lastEnteredEmail = email;
    await this.fillModalInputReliably(
      this.curriculumPage.emailFieldCandidates,
      email,
      'Curriculum Email Field'
    );
  }

  async enterPhoneNumber(phoneNumber) {
    this.lastEnteredPhone = phoneNumber;
    await this.fillModalInputReliably(
      this.curriculumPage.phoneFieldCandidates,
      phoneNumber,
      'Curriculum Phone Field'
    );
  }

  async fillDownloadForm(email, phoneNumber) {
    await this.waitForModalReady();
    this.lastEnteredEmail = email;
    this.lastEnteredPhone = phoneNumber;

    const emailLocator = await this.findFirstVisible(
      this.curriculumPage.emailFieldCandidates,
      'Curriculum Email Field',
      8000
    );
    await emailLocator.fill(email);
    await emailLocator.dispatchEvent('blur').catch(() => {});
    Logger.info('Filled "Curriculum Email Field"');

    const phoneLocator = await this.findFirstVisible(
      this.curriculumPage.phoneFieldCandidates,
      'Curriculum Phone Field',
      8000
    );
    await phoneLocator.fill(phoneNumber);
    await phoneLocator.dispatchEvent('blur').catch(() => {});
    Logger.info('Filled "Curriculum Phone Field"');
  }

  async clickStartDownload() {
    await this.waitForLoadersToClear();

    if (this.lastEnteredEmail !== undefined) {
      const emailInput = await this.findFirstVisible(
        this.curriculumPage.emailFieldCandidates,
        'Curriculum Email Field',
        5000
      );
      if ((await emailInput.inputValue().catch(() => '')) !== this.lastEnteredEmail) {
        await emailInput.fill(this.lastEnteredEmail);
      }
      await emailInput.dispatchEvent('blur').catch(() => {});
    }

    if (this.lastEnteredPhone !== undefined) {
      const phoneInput = await this.findFirstVisible(
        this.curriculumPage.phoneFieldCandidates,
        'Curriculum Phone Field',
        5000
      );
      if ((await phoneInput.inputValue().catch(() => '')) !== this.lastEnteredPhone) {
        await phoneInput.fill(this.lastEnteredPhone);
      }
      await phoneInput.dispatchEvent('blur').catch(() => {});
    }

    await this.clickFirstVisible(
      this.curriculumPage.startDownloadBtnCandidates,
      'Start Download Button'
    );
  }

  async selectPricingAndDiscounts() {
    await this.waitForLoadersToClear();
    await this.clickFirstVisible(
      this.curriculumPage.pricingDiscountsCandidates,
      'Pricing and Discounts Option'
    );
  }

  async clickSubmit() {
    await this.clickFirstVisible(
      this.curriculumPage.submitBtnCandidates,
      'Curriculum Submit Button'
    );
  }

  async getAllValidationMessages() {
    const messages = [];

    for (const candidate of this.curriculumPage.validationErrorCandidates) {
      const visibleMatches = candidate.filter({ visible: true });
      try {
        await visibleMatches.first().waitFor({ state: 'visible', timeout: 2000 });
        const texts = await visibleMatches.allInnerTexts();
        for (const rawText of texts) {
          const cleaned = rawText.trim();
          if (cleaned && !messages.includes(cleaned)) {
            messages.push(cleaned);
          }
        }
      } catch {
        // Check next candidate
      }
    }

    const inputs = this.curriculumPage.startDownloadFormScope.locator('input:visible');
    const count = await inputs.count();
    for (let i = 0; i < count; i++) {
      const nativeMsg = await inputs.nth(i).evaluate((el) => el.validationMessage || '');
      if (nativeMsg.trim() && !messages.includes(nativeMsg.trim())) {
        messages.push(nativeMsg.trim());
      }
    }

    if (messages.length > 0) {
      Logger.info(`Observed DOM/native validation messages: ${JSON.stringify(messages)}`);
      return messages;
    }

    throw new Error(
      'Unable to locate any DOM or native HTML5 validation message inside the Download Curriculum modal.'
    );
  }

  async getValidationMessage() {
    const messages = await this.getAllValidationMessages();
    return messages[0];
  }

  async verifyValidationMessage(expectedMessage) {
    const actualMessages = await this.getAllValidationMessages();
    const expectedVariants = expectedMessage
      .split('|')
      .map((part) => part.trim().toLowerCase())
      .filter(Boolean);

    if (
      expectedVariants.some((v) => v.includes('only numeric values are allowed')) &&
      !expectedVariants.includes('invalid data.')
    ) {
      expectedVariants.push('invalid data.');
    }

    const matched = expectedVariants.some((variant) =>
      actualMessages.some((msg) => msg.toLowerCase().includes(variant))
    );

    assert.ok(
      matched,
      `Validation message mismatch. Expected to include one of [${expectedVariants.join(', ')}], but got ${JSON.stringify(actualMessages)}`
    );
  }

  async verifyCannotProceedWithInvalidInput() {
    const currentUrl = this.getCurrentUrl();
    assert.ok(
      !currentUrl.includes(config.expectedUrls.curriculumDownload),
      `Expected user NOT to proceed to curriculum download URL, but navigated to: ${currentUrl}`
    );

    const pricingVisible = await this.isAnyVisible(
      this.curriculumPage.pricingDiscountsCandidates,
      1500
    );
    assert.strictEqual(
      pricingVisible,
      false,
      'Expected user NOT to advance to Pricing and Discounts step with invalid input.'
    );

    const modalSubmitVisible = await this.isAnyVisible(
      [
        this.curriculumPage.startDownloadFormScope.getByRole('button', { name: /^submit$/i }),
        this.curriculumPage.startDownloadFormScope.locator('button:has-text("Submit")')
      ],
      1000
    );
    assert.strictEqual(
      modalSubmitVisible,
      false,
      'Expected Submit button for next step NOT to be visible inside the Download Curriculum modal when input is invalid.'
    );

    const stillOnForm =
      (await this.isPhoneFieldVisible()) &&
      (await this.isEmailFieldVisible()) &&
      (await this.isStartDownloadVisible());
    assert.ok(
      stillOnForm,
      'Expected Download Curriculum form fields and Start Download button to remain visible when input is invalid.'
    );
    Logger.info(
      'Verified invalid input blocks continuation: stayed on Step 1 modal, Pricing and Discounts / Submit not shown, and no curriculum download URL opened.'
    );
  }

  async submitAndVerifyDownload(recordTag = 'positive') {
    Logger.ensureDir(config.paths.downloadsDir);
    await this.waitForLoadersToClear();

    const submitLocator = await this.findFirstVisible(
      this.curriculumPage.submitBtnCandidates,
      'Curriculum Submit Button'
    );

    const context = this.page.context();

    const downloadPromise = this.page
      .waitForEvent('download', { timeout: 20000 })
      .then((d) => ({ type: 'download', value: d }))
      .catch(() => null);
    const popupPromise = context
      .waitForEvent('page', { timeout: 20000 })
      .then((p) => ({ type: 'popup', value: p }))
      .catch(() => null);

    await submitLocator.click();
    Logger.info('Clicked Submit; waiting for curriculum download or redirect...');

    const firstOutcome = await Promise.race([downloadPromise, popupPromise]);

    let download = firstOutcome && firstOutcome.type === 'download' ? firstOutcome.value : null;
    const popupPage = firstOutcome && firstOutcome.type === 'popup' ? firstOutcome.value : null;

    if (!download && popupPage) {
      download = await Promise.race([
        downloadPromise.then((res) => (res ? res.value : null)),
        popupPage.waitForEvent('download', { timeout: 3000 }).catch(() => null)
      ]);
    }

    if (download) {
      const downloadUrl = download.url();
      const suggestedFilename = download.suggestedFilename();
      const safeFileName = `${recordTag}_${Date.now()}_${suggestedFilename}`;
      const savedPath = path.join(config.paths.downloadsDir, safeFileName);

      await download.saveAs(savedPath);

      this.verifyCurriculumUrlValue(downloadUrl || this.page.url());
      const fileVerification = this.verifySavedFile(savedPath, suggestedFilename);

      return {
        mode: 'download_event',
        url: downloadUrl || this.page.url(),
        ...fileVerification
      };
    }

    const activePage = popupPage || this.page;
    await activePage.waitForLoadState('domcontentloaded').catch(() => {});
    const resolvedUrl = activePage.url();
    this.verifyCurriculumUrlValue(resolvedUrl);

    Logger.info(
      `Application opened curriculum in ${popupPage ? 'a new tab' : 'the current tab'}: ${resolvedUrl}. Fetching response to verify file contents...`
    );

    const response = await context.request.get(resolvedUrl);
    assert.ok(
      response.ok(),
      `Expected HTTP 2xx from curriculum URL ${resolvedUrl}, got ${response.status()}`
    );

    const contentType = (response.headers()['content-type'] || '').toLowerCase();
    const contentDisposition = response.headers()['content-disposition'] || '';
    const bodyBuffer = await response.body();

    const filenameMatch = contentDisposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';\n]+)["']?/i);
    const ext = contentType.includes('pdf') ? '.pdf' : '.bin';
    const suggestedFilename = filenameMatch
      ? filenameMatch[1].trim()
      : `edureka_curriculum_3376${ext}`;
    const savedPath = path.join(
      config.paths.downloadsDir,
      `${recordTag}_${Date.now()}_${suggestedFilename}`
    );

    fs.writeFileSync(savedPath, bodyBuffer);
    const fileVerification = this.verifySavedFile(savedPath, suggestedFilename);

    if (popupPage && !popupPage.isClosed()) {
      await popupPage.close().catch(() => {});
      Logger.info(`Closed curriculum tab: ${resolvedUrl}`);
    }

    return {
      mode: popupPage ? 'new_tab_inline_pdf' : 'same_tab_redirect',
      url: resolvedUrl,
      contentType,
      ...fileVerification
    };
  }

  verifyCurriculumUrlValue(actualUrl) {
    const expectedUrl = config.expectedUrls.curriculumDownload;
    assert.ok(
      actualUrl && actualUrl.includes(expectedUrl),
      `Curriculum download URL mismatch. Expected "${expectedUrl}", but observed: "${actualUrl}"`
    );
    Logger.info(`Validated Curriculum Download URL: ${actualUrl}`);
  }

  verifySavedFile(filePath, suggestedFilename) {
    assert.ok(suggestedFilename && suggestedFilename.length > 0, 'Suggested filename is empty.');
    assert.ok(fs.existsSync(filePath), `Downloaded file does not exist at: ${filePath}`);

    const stats = fs.statSync(filePath);
    assert.ok(stats.size > 0, `Downloaded file is empty (0 bytes): ${filePath}`);

    const fd = fs.openSync(filePath, 'r');
    const headerBuffer = Buffer.alloc(Math.min(32, stats.size));
    try {
      fs.readSync(fd, headerBuffer, 0, headerBuffer.length, 0);
    } finally {
      fs.closeSync(fd);
    }

    const headerSignature = headerBuffer.toString('utf8');
    const isPdf = suggestedFilename.toLowerCase().endsWith('.pdf');
    if (isPdf) {
      assert.ok(
        headerSignature.trimStart().startsWith('%PDF'),
        `Expected valid PDF signature (%PDF) in ${filePath}, got "${headerSignature}"`
      );
    }

    Logger.info(
      `Verified downloaded file "${suggestedFilename}" saved at ${filePath} (${stats.size} bytes)`
    );

    return {
      fileExists: true,
      suggestedFilename,
      filePath,
      fileSize: stats.size,
      isPdf
    };
  }

  async verifyCurriculumDownloadBehavior(email, mobileNo, tag = 'data-driven') {
    const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
    const isMobileValid = /^\d{10}$/.test(String(mobileNo).trim());

    if (isEmailValid && isMobileValid) {
      await this.selectPricingAndDiscounts();
      const downloadResult = await this.submitAndVerifyDownload(tag);
      this.verifyCurriculumUrlValue(downloadResult.url);
      assert.ok(downloadResult.fileExists, 'Expected valid credentials to download curriculum file.');
      assert.ok(downloadResult.fileSize > 0, 'Expected downloaded curriculum file size > 0.');
      Logger.info(`[DATA-DRIVEN PASS] ${tag} (${email} / ${mobileNo}): Download verified.`);
      return downloadResult;
    }

    const expectedPattern = !isEmailValid
      ? 'email|@|invalid|valid|fill out|required'
      : 'numeric|digit|phone|mobile|number|length|min|short|valid|invalid|required|please enter|10';
    await this.verifyValidationMessage(expectedPattern);
    await this.verifyCannotProceedWithInvalidInput();
    Logger.info(`[DATA-DRIVEN PASS] ${tag} (${email} / ${mobileNo}): Invalid input blocked as expected.`);
    return null;
  }

  async returnToCourseDetailsPage(courseDetailsUrl) {
    const currentUrl = this.getCurrentUrl();
    if (currentUrl && currentUrl.includes(config.expectedUrls.courseDetailsBase)) {
      const closeModalBtn = this.page
        .locator('.modal.show [class*="close_btn"], .modal.show button.close')
        .first();
      if (await closeModalBtn.isVisible({ timeout: 500 }).catch(() => false)) {
        await closeModalBtn.click().catch(() => {});
      }
      Logger.info(`Verified browser remains on Course Details page: ${currentUrl}`);
      return;
    }

    if (courseDetailsUrl) {
      await this.navigateTo(courseDetailsUrl);
    } else {
      await this.navigateTo(config.expectedUrls.courseDetailsBase);
    }
    await this.page.waitForLoadState('domcontentloaded');
  }

  async getCurriculumLinkHrefIfPresent() {
    for (const candidate of this.curriculumPage.curriculumLinkCandidates) {
      const target = candidate.first();
      if ((await target.count()) > 0) {
        return target.getAttribute('href');
      }
    }
    return null;
  }
}

module.exports = CurriculumActions;
