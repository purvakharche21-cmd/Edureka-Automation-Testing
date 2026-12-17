/**
 * LearningGoalsPageObject.js
 * Stores Playwright locators for Edureka My Profile > Personalize > Learning Goals page.
 * Demonstrates multiple Playwright locator strategies (XPath, ID, Name, Placeholder, Role, Text, CSS).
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

    // 4. Placeholder Locator: Buddy Email input using placeholder text
    this.buddyEmailByPlaceholder = page.getByPlaceholder('Email Id', { exact: true });

    // 5. Role Locators: Save and Continue button & Back button
    this.saveAndContinueBtn = page.getByRole('button', { name: /save and continue/i });
    this.backBtn = page.getByRole('button', { name: /back/i });

    // 6. CSS Class Locator: Currently selected career goal card
    this.selectedCareerGoalItem = page.locator('.achieve-item.selected').first();
  }

  // 7. Text Locator: Returns locator for any Career Goal option pill by exact text
  getCareerGoalLabel(goalName) {
    return this.page.getByText(goalName, { exact: true }).first();
  }

  // Returns inline validation error message locator by exact/partial message text
  getValidationMessage(message) {
    return this.page.getByText(message).first();
  }
}

module.exports = LearningGoalsPageObject;
