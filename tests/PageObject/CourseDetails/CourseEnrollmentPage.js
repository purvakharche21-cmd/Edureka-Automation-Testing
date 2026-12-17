/**
 * CourseEnrollmentPage holds Playwright locators for the
 * Advanced Certification in Agentic AI Engineering enrollment modal (#firstENForm)
 * and the Edureka payment / coupon section (/payment).
 */
class CourseEnrollmentPage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;

    this.courseTitleCandidates = [
      this.page.getByRole('heading', {
        level: 1,
        name: /advanced certification in agentic ai engineering/i
      }),
      this.page.locator('h1')
    ];

    this.enrollNowBtnCandidates = [
      this.page.locator('button.videoinfo_btn_enr_stle__G_pv9:has-text("Enroll Now")'),
      this.page.locator('button.courseprice_buttonenr__3EQhw'),
      this.page.getByRole('button', { name: /^enroll now$/i })
    ];

    // Guest / unverified enrollment confirmation modal ("Please confirm your details")
    this.confirmDetailsModal = this.page.locator(
      '.modal.show:has-text("Please confirm your details")'
    );
    this.confirmDetailsForm = this.page.locator('#firstENForm');
    this.confirmDetailsHeadingCandidates = [
      this.confirmDetailsModal.locator('.enrollbatchpopup_heading__3A252'),
      this.confirmDetailsModal.getByText(/please confirm your details/i)
    ];

    this.confirmEmailInputCandidates = [
      this.confirmDetailsForm.locator('input[name="email"]'),
      this.confirmDetailsForm.getByPlaceholder(/enter your email/i)
    ];

    this.confirmPhoneInputCandidates = [
      this.confirmDetailsForm.locator('input[name="phone"]'),
      this.confirmDetailsForm.getByPlaceholder(/enter phone number/i)
    ];

    this.confirmSubmitBtnCandidates = [
      this.confirmDetailsForm.locator('button[type="submit"]'),
      this.confirmDetailsForm.getByRole('button', { name: /enroll now/i })
    ];

    this.confirmErrorMessages = this.confirmDetailsForm.locator(
      '.enrollbatchpopup_error_msg__3DDYv'
    );

    // Payment page locators (https://www.edureka.co/payment)
    this.paymentWelcomeCandidates = [
      this.page.getByText(/welcome learner/i),
      this.page.locator('#bth_select')
    ];

    this.batchSelectionSectionCandidates = [
      this.page.locator('#bth_select'),
      this.page.getByText(/batch selection & offers/i)
    ];

    this.batchProceedBtnCandidates = [
      this.page.locator('button.pymt_btn_batch'),
      this.page.getByRole('button', { name: /proceed to payment/i })
    ];

    this.paySecurelyBtnCandidates = [
      this.page.locator('button.paybtn'),
      this.page.getByRole('button', { name: /pay securely/i })
    ];

    this.couponToggleCandidates = [
      this.page.locator('#cup_txt_clk'),
      this.page.getByText(/have a coupon code\?/i)
    ];

    this.couponInputCandidates = [
      this.page.locator('#user-coupon'),
      this.page.getByPlaceholder(/enter coupon code/i)
    ];

    this.couponApplyBtnCandidates = [
      this.page.locator('#cpn_sub_clik'),
      this.page.locator('.coup_bx button:has-text("Apply")')
    ];

    this.couponErrorCandidates = [
      this.page.locator('.coup_bx .error_cpn'),
      this.page.locator('.error_cpn'),
      this.page.getByText(/the coupon code is invalid or has expired/i)
    ];

    this.couponDiscountRow = this.page.locator('.ord_disc');
    this.couponAppliedBanner = this.page.locator('#cup_inf_clk');
  }
}

module.exports = CourseEnrollmentPage;
