/**
 * CareerInterestsPageObject.js
 * Stores Chrome-DevTools-compatible ID, CSS, Name, and XPath locators for Edureka Career Services > Career Interests page.
 */
class CareerInterestsPageObject {
  constructor(page) {
    this.page = page;

    // 1. ID Locator: Career Interests Edit icon on Career Services page
    this.careerInterestsEditIcon = page.locator('#career_interest').first();

    // 2. CSS Class Locator: Career Interests top navigation tab inside Onboarding wizard
    this.careerInterestsTab = page.locator('li.career-interest-tab a').first();

    // 3. Name / Attribute CSS Locators: Dropdowns for Job Type, Employment Type, and CTC
    this.interestedJobSelect = page.locator('select[name="interestedJob"]');
    this.employmentTypeSelect = page.locator('select[name="elementType"]');
    this.ctcRangeSelect = page.locator('select[name="lastDrawnSalary"]');

    // 4. CSS Name Locators: Current City and conditional Preferred City text boxes
    this.cityInput = page.locator('input[name="currentCity"]');
    this.preferredCityInput = page.locator('input[name="preferredCity"]');

    // 5. XPath Locator: Willing to relocate Yes / No radio labels
    this.relocateYesLabel = page.locator('//label[contains(@class,"radio-inline") and normalize-space()="Yes"]').first();
    this.relocateNoLabel = page.locator('//label[contains(@class,"radio-inline") and normalize-space()="No"]').first();

    // 6. XPath Locators: Previous and NEXT navigation buttons
    this.previousBtn = page
      .locator('//button[translate(normalize-space(),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")="previous"]')
      .first();
    this.nextBtn = page
      .locator('//button[translate(normalize-space(),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")="next"]')
      .first();
  }

  // 7. XPath Text Locator: Dynamic validation message locator
  getErrorMessage(message) {
    return this.page
      .locator(`//*[contains(normalize-space(),"${message}") and not(*[contains(normalize-space(),"${message}")])]`)
      .first();
  }
}

module.exports = CareerInterestsPageObject;
