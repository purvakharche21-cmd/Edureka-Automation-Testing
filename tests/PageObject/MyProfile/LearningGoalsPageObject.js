/**
 * LearningGoalsPageObject.js
 * Stores Chrome-DevTools-compatible CSS, ID, Name, and XPath locators for Edureka My Profile > Personalize > Learning Goals page.
 */
class LearningGoalsPageObject {
  constructor(page) {
    this.page = page;

    // 1. XPath Locator: Learning Goals section heading and its Edit icon on My Profile
    this.learningGoalsHeading = page.locator('//h4[contains(normalize-space(),"Learning Goals")]').first();
    this.learningGoalsEditIcon = page
      .locator('//h4[contains(normalize-space(),"Learning Goals")]/..//a[contains(@class,"profile-edit-icon")]')
      .first();

    // 2. ID Locators: Reason textarea and Buddy Name input
    this.reasonTextarea = page.locator('#goal');
    this.buddyNameInput = page.locator('#partnerName');

    // 3. Name / Attribute CSS Locators: Buddy Email and Buddy Phone Number
    this.buddyEmailInput = page.locator('input[name="partnerEmail"]');
    this.buddyMobileInput = page.locator('input[name="partnerMobile"]');
    this.buddyEmailByPlaceholder = page.locator('input[placeholder="Email Id"]');

    // 4. XPath Locators: Save and Continue button & Back button
    this.saveAndContinueBtn = page
      .locator('//button[contains(translate(normalize-space(),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"save and continue")]')
      .first();
    this.backBtn = page
      .locator('//button[contains(translate(normalize-space(),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"back")]')
      .first();

    // 5. CSS Class Locator: Currently selected career goal card
    this.selectedCareerGoalItem = page.locator('.achieve-item.selected').first();
  }

  // 6. XPath Text Locator: Career Goal option pill by exact text
  getCareerGoalLabel(goalName) {
    return this.page.locator(`//*[normalize-space()="${goalName}" and not(*)]`).first();
  }

  // Inline validation error message locator by text (XPath)
  getValidationMessage(message) {
    return this.page
      .locator(`//*[contains(normalize-space(),"${message}") and not(*[contains(normalize-space(),"${message}")])]`)
      .first();
  }
}

module.exports = LearningGoalsPageObject;
