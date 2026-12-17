/**
 * DoctorateApplicationPage holds Playwright locators for the
 * European Global MS in Data Science and AI page and its #applyScholarshipForm modal.
 */
class DoctorateApplicationPage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;

    this.courseTitleCandidates = [
      this.page.getByRole('heading', {
        level: 1,
        name: /european global ms in data science and ai/i
      }),
      this.page.locator('h1')
    ];

    this.applyNowTriggerCandidates = [
      this.page.getByRole('button', { name: /^apply now$/i }),
      this.page.locator('button.rm_cta:has-text("Apply Now"), a:has-text("Apply Now")')
    ];

    this.applicationModal = this.page.locator('#applyScholarshipForm');
    this.applicationForm = this.applicationModal.locator('form.pgp_lead_form');
    this.formHeader = this.applicationModal.locator('.form_header');

    this.nameInputCandidates = [
      this.applicationModal.getByPlaceholder(/enter your name/i),
      this.applicationModal.locator('input[name="name"]')
    ];

    this.emailInputCandidates = [
      this.applicationModal.getByPlaceholder(/enter your email id|sara@gmail\.com/i),
      this.applicationModal.locator('input[name="email"]')
    ];

    this.mobileInputCandidates = [
      this.applicationModal.getByPlaceholder(/enter phone number/i),
      this.applicationModal.locator('input[name="phone_no"]')
    ];

    this.qualificationSelectCandidates = [
      this.applicationModal.locator('select[name="degree"]')
    ];

    this.experienceSelectCandidates = [
      this.applicationModal.locator('select[name="exp"]')
    ];

    this.submitButtonCandidates = [
      this.applicationModal.locator('#apply_form'),
      this.applicationModal.getByRole('button', { name: /apply now/i })
    ];

    this.closeButtonCandidates = [
      this.applicationModal.locator('i.icon-cross.guest_video_close'),
      this.applicationModal.locator('[data-dismiss="modal"]')
    ];

    this.successContainer = this.applicationModal.locator('.thk_you');
    this.successText = this.applicationModal.locator('.thk_you p.text span').first();

    this.nameError = this.applicationModal.locator('.error_name');
    this.emailError = this.applicationModal.locator('.error_email');
    this.phoneError = this.applicationModal.locator('.error_phone_no');
    this.educationError = this.applicationModal.locator('.error_education');
    this.experienceError = this.applicationModal.locator('.error_experience');
    this.generalError = this.applicationModal.locator('.duq_error .errormsg');

    this.allFieldErrorLocators = [
      this.nameError,
      this.emailError,
      this.phoneError,
      this.educationError,
      this.experienceError,
      this.generalError
    ];
  }
}

module.exports = DoctorateApplicationPage;
