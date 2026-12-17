/**
 * ProfessionalDetailsPageObject.js
 * Stores Playwright locators for Edureka Career Services > Professional Details page.
 * Uses multiple Playwright locator strategies (ID, CSS class, Name attribute, Placeholder, Role, Text).
 */
class ProfessionalDetailsPageObject {
  constructor(page) {
    this.page = page;

    // 1. ID Locator: Professional Details Edit icon on Career Services page & Resume file input
    this.professionalDetailsEditIcon = page.locator('#professional_details').first();
    this.resumeFileInput = page.locator('#resume');

    // 2. CSS Class Locator: Professional Details navigation tab inside Onboarding wizard
    this.professionalDetailsTab = page.locator('li.professional-details-tab a').first();

    // 3. Placeholder & Name Locators: Company Name, LinkedIn Profile, and Skills inputs
    this.companyNameInput = page.getByPlaceholder('Enter Company Name', { exact: true });
    this.linkedinInput = page.getByPlaceholder('https://linkedin.com/', { exact: true });
    this.skillsInput = page.locator('input[name="userSkill"]');

    // 4. Name / Attribute CSS Locators: Job Level and Industry dropdowns
    this.jobLevelSelect = page.locator('select[name="currentjob"]');
    this.industrySelect = page.locator('select[name="currentIndustry"]');

    // 5. CSS Class & Role Locators: Choose File and NEXT buttons
    this.chooseFileBtn = page.locator('button.choose-file');
    this.nextBtn = page.getByRole('button', { name: /^next$/i });
  }

  // 6. Text Locator: Dynamic validation message locator
  getErrorMessage(message) {
    return this.page.getByText(message).first();
  }
}

module.exports = ProfessionalDetailsPageObject;
