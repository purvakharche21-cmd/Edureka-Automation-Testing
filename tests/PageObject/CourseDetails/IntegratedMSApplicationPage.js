/**
 * IntegratedMSApplicationPage holds Playwright locators for navigating to and
 * submitting the Integrated MS in Data Science & AI by Birchwood University
 * application form.
 */
class IntegratedMSApplicationPage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;

    // All Courses -> Project Management and Methodologies
    this.projectManagementCategoryCandidates = [
      this.page.locator('a:has-text("Project Management and Methodologies")'),
      this.page.getByText('Project Management and Methodologies', { exact: false })
    ];

    // Supply Chain Strategy course card & View Course Details
    this.supplyChainCardCandidates = [
      this.page.locator('a:has-text("Advanced Executive Certificate in Supply Chain Strategy")'),
      this.page.getByText('Advanced Executive Certificate in Supply Chain Strategy', { exact: false })
    ];

    this.viewCourseDetailsCandidates = [
      this.page
        .locator('a:has-text("Advanced Executive Certificate in Supply Chain Strategy")')
        .locator('text=View Course Details'),
      this.page.locator('a:has-text("View Course Details")').first()
    ];

    // Integrated MS in Data Science & AI by Birchwood University
    this.onlineDoctorateCategoryCandidates = [
      this.page.locator('a:has-text("Online Doctorate Program")'),
      this.page.getByText('Online Doctorate Program', { exact: false })
    ];

    this.integratedMSCourseCandidates = [
      this.page.locator('a:has-text("Integrated MS in Data Science & AI by Birchwood University")'),
      this.page.getByText('Integrated MS in Data Science & AI by Birchwood University', { exact: false })
    ];

    // Integrated MS Course Page -> Explore Now
    this.exploreNowCandidates = [
      this.page.getByRole('button', { name: /explore now/i }),
      this.page.locator('button:has-text("Explore Now"), a:has-text("Explore Now")')
    ];

    // Application form container (scoped to the form with #apply_form)
    this.applicationForm = this.page.locator('form:has(#apply_form)').first();

    this.nameInputCandidates = [
      this.applicationForm.locator('input[name="name"]'),
      this.page.locator('input[name="name"]:visible')
    ];

    this.emailInputCandidates = [
      this.applicationForm.locator('input[name="email"]'),
      this.page.locator('input[name="email"]:visible')
    ];

    this.mobileInputCandidates = [
      this.applicationForm.locator('input[name="phone_no"]'),
      this.page.locator('input[name="phone_no"]:visible').last()
    ];

    this.qualificationSelectCandidates = [
      this.applicationForm.locator('select[name="degree"]'),
      this.page.locator('select[name="degree"]:visible')
    ];

    this.experienceSelectCandidates = [
      this.applicationForm.locator('select[name="exp"]'),
      this.page.locator('select[name="exp"]:visible')
    ];

    this.applyNowSubmitCandidates = [
      this.applicationForm.locator('#apply_form'),
      this.page.locator('button#apply_form:visible')
    ];

    this.successMessageCandidates = [
      this.page.getByText(/thank you for showing interest!\s*we will get back to you soon/i),
      this.page.locator('text=/Thank you For Showing Interest/i')
    ];

    this.emailErrorCandidates = [
      this.applicationForm.locator('.error, .text-danger, span.err, p.err, [id*="email"][id*="err"]'),
      this.page.getByText(/please enter the valid email/i)
    ];
  }
}

module.exports = IntegratedMSApplicationPage;
