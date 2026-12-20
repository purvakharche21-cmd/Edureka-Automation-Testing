/**
 * ProfessionalDetailsPageObject.js
 * Stores Chrome-DevTools-compatible ID, CSS, Name, Placeholder, and XPath locators for Edureka Career Services > Professional Details page.
 */
class ProfessionalDetailsPageObject {
  constructor(page) {
    this.page = page;

    // 1. ID Locator: Professional Details Edit icon on Career Services page & Resume file input
    this.professionalDetailsEditIcon = page.locator('#professional_details').first();
    this.resumeFileInput = page.locator('#resume');

    // 2. CSS Class Locator: Professional Details navigation tab inside Onboarding wizard
    this.professionalDetailsTab = page.locator('li.professional-details-tab a').first();

    // 3. CSS Attribute Locators: Company Name, LinkedIn Profile, and Skills inputs
    this.companyNameInput = page.locator('input[placeholder="Enter Company Name"]');
    this.linkedinInput = page.locator('input[placeholder="https://linkedin.com/"]');
    this.skillsInput = page.locator('input[name="userSkill"]');

    // 4. Name / Attribute CSS Locators: Job Level and Industry dropdowns
    this.jobLevelSelect = page.locator('select[name="currentjob"]');
    this.industrySelect = page.locator('select[name="currentIndustry"]');

    // 5. CSS Class & XPath Locators: Choose File and NEXT buttons
    this.chooseFileBtn = page.locator('button.choose-file');
    this.nextBtn = page
      .locator('//button[translate(normalize-space(),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")="next"]')
      .first();
  }

  // 6. XPath Text Locator: Dynamic validation message locator
  getErrorMessage(message) {
    return this.page
      .locator(`//*[contains(normalize-space(),"${message}") and not(*[contains(normalize-space(),"${message}")])]`)
      .first();
  }
}

module.exports = ProfessionalDetailsPageObject;
