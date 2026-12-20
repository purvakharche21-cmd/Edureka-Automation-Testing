/**
 * OtherDetailsPageObject.js
 * Stores Chrome-DevTools-compatible ID, CSS, and XPath locators for Edureka Career Services > Other Details page.
 */
class OtherDetailsPageObject {
  constructor(page) {
    this.page = page;

    // 1. ID Locator: Career Interests Edit icon on Career Services page (opens Onboarding wizard)
    this.onboardingEntryIcon = page.locator('#career_interest').first();

    // 2. CSS Class Locator: Other Details tab inside Onboarding wizard
    this.otherDetailsTab = page.locator('li.other-details-tab a').first();

    // 3. XPath & CSS Class Locators: Add Degree, Add Certification, PREVIOUS, and SAVE/FINISH buttons
    this.addDegreeBtn = page
      .locator('//button[contains(translate(normalize-space(),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"add another degree")]')
      .first();
    this.addCertificationBtn = page
      .locator('//button[contains(translate(normalize-space(),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"add another certification")]')
      .first();
    this.previousBtn = page.locator('button.onboarding-primary-button.previous').first();
    this.saveOrFinishBtn = page
      .locator('//button[translate(normalize-space(),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")="save" or translate(normalize-space(),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")="finish"]')
      .first();

    // 4. ID, Class & XPath Locators inside Degree and Certification cards
    this.degreeInputs = page.locator('#degree-name');
    this.instituteInputs = page.locator('#company-name');
    this.degreeInput = this.degreeInputs.first();
    this.instituteInput = this.instituteInputs.first();
    this.dateSelects = page.locator('select:visible');
    this.closeCardButtons = page.locator('button.close-button');

    // Education & Certification section containers (XPath)
    this.educationSection = page
      .locator('//div[.//button[contains(translate(normalize-space(.), "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz"), "add another degree")] and not(.//button[contains(translate(normalize-space(.), "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz"), "add another certification")])]').last();
    this.certificationSection = page
      .locator('//div[.//button[contains(translate(normalize-space(.), "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz"), "add another certification")] and not(.//button[contains(translate(normalize-space(.), "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz"), "add another degree")])]').last();

    // 5. XPath Locator: Highest educational qualification radio labels
    this.highestQualRadioLabels = page.locator(
      '//label[contains(@class,"radio-inline") and contains(normalize-space(),"highest educational qualification")]'
    );
    this.highestQualRadioLabel = this.highestQualRadioLabels.first();
  }

  // Indexed locators for multi-degree verification
  getDegreeInput(index = 0) {
    return this.degreeInputs.nth(index);
  }

  getInstituteInput(index = 0) {
    return this.instituteInputs.nth(index);
  }

  getHighestQualRadioLabel(index = 0) {
    return this.highestQualRadioLabels.nth(index);
  }

  // 6. XPath Text Locator: Dynamic validation message locator
  getErrorMessage(message) {
    return this.page
      .locator(`//*[contains(normalize-space(),"${message}") and not(*[contains(normalize-space(),"${message}")])]`)
      .first();
  }
}

module.exports = OtherDetailsPageObject;
