/**
 * CurriculumPage holds only the Playwright locators for the Download Curriculum modal workflow.
 */
class CurriculumPage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;

    // Scope form fields to the Download Curriculum modal/form containing "Start Download"
    this.startDownloadFormScope = this.page
      .locator('form:has(button:has-text("Start Download")), [role="dialog"]:has-text("Download Curriculum"), .modal:has-text("Download Curriculum")')
      .filter({ visible: true })
      .last();

    this.emailFieldCandidates = [
      this.startDownloadFormScope.getByPlaceholder(/email/i),
      this.startDownloadFormScope.locator('input[type="email"], input[name*="email" i]'),
      this.page.getByPlaceholder(/email/i),
      this.page.getByLabel(/email/i)
    ];

    this.phoneFieldCandidates = [
      this.startDownloadFormScope.getByPlaceholder(/phone|mobile/i),
      this.startDownloadFormScope.locator('input[type="tel"], input[name*="phone" i], input[name*="mobile" i], input[placeholder*="phone" i]'),
      this.page.getByPlaceholder(/enter phone number/i),
      this.page.getByLabel(/phone/i)
    ];

    this.startDownloadBtnCandidates = [
      this.page.getByRole('button', { name: /start download/i }),
      this.page.locator('button:has-text("Start Download"), input[value*="Start Download" i]')
    ];

    this.pricingDiscountsCandidates = [
      this.page.getByText('Pricing and Discounts', { exact: true }),
      this.page.locator("//div[text()='Pricing and Discounts']"),
      this.page.getByLabel(/pricing and discounts/i),
      this.page.getByRole('radio', { name: /pricing and discounts/i }),
      this.page.getByRole('checkbox', { name: /pricing and discounts/i }),
      this.page.getByText(/pricing and discounts/i)
    ];

    this.submitBtnCandidates = [
      this.page.getByRole('button', { name: /^submit$/i }),
      this.page.locator('button[type="submit"]:visible, button:has-text("Submit"):visible')
    ];

    this.validationErrorCandidates = [
      this.startDownloadFormScope
        .locator('p[class*="error_msg" i], [class*="error_msg" i]')
        .filter({ hasText: /\S/ }),
      this.startDownloadFormScope
        .locator('[class*="error" i]:not(label), .invalid-feedback, [role="alert"], .help-block, span.text-danger')
        .filter({ hasText: /\S/ }),
      this.startDownloadFormScope.getByText(
        /only numeric values are allowed|mandatory email address|mandatory phone number|please enter a valid email address|please enter a valid mobile number|valid email|valid phone|valid mobile/i
      ),
      this.page.getByText(/only numeric values are allowed/i)
    ];

    this.curriculumLinkCandidates = [
      this.page.locator('a[href*="lms_courses/download_curriculum/3376"]'),
      this.page.getByRole('link', { name: /download curriculum/i })
    ];
  }
}

module.exports = CurriculumPage;
