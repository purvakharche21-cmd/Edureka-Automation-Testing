/**
 * StudyPlanPageObject.js
 * Stores Chrome-DevTools-compatible CSS, ID, and XPath locators for Edureka My Profile > Personalize > Step 3: Study Plan page.
 */
class StudyPlanPageObject {
  constructor(page) {
    this.page = page;

    // 1. My Profile & Personalize Locators (XPath)
    this.personalizeMenuLink = page.locator('//a[contains(normalize-space(),"Personalize")]').first();
    this.studyPlanHeading = page.locator('//h4[contains(normalize-space(),"Study Plan")]').first();
    this.studyPlanSummaryCard = page.locator('//h4[contains(normalize-space(),"Study Plan")]/../..').first();
    this.studyPlanEditIcon = page
      .locator('//h4[contains(normalize-space(),"Study Plan")]/..//a[contains(@class,"profile-edit-icon")]')
      .first();

    // 2. Stepper / Progress Indicator Locators (CSS / XPath)
    this.stepTabs = page.locator('.mat-tab-label');
    this.activeStepTab = page.locator('.mat-tab-label.mat-tab-label-active').first();
    this.step4ActiveTab = page
      .locator('//div[contains(@class,"mat-tab-label") and contains(@class,"mat-tab-label-active") and contains(translate(normalize-space(),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"topics of interest")]')
      .first();
    this.learningGoalsHeading = page
      .locator('//*[contains(normalize-space(),"Set your learning goals") and not(*[contains(normalize-space(),"Set your learning goals")])]')
      .first();
    this.topicsOfInterestStepHeading = page
      .locator('//*[(self::h1 or self::h2 or self::h3 or self::h4 or contains(@class,"mat-tab-body-active")) and contains(translate(normalize-space(),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"topics of interest")]')
      .first();

    // 3. Step 3 Study Plan Heading & Row Locators (XPath / CSS)
    this.createStudyPlanHeading = page
      .locator('//*[contains(normalize-space(),"Create a study plan") and not(*[contains(normalize-space(),"Create a study plan")])]')
      .first();
    this.studyDayRows = page.locator('.add-prefered-time-block .time-selection');
    this.studyDayLabels = page.locator('//*[contains(@class,"add-prefered-time-block")]//*[contains(normalize-space(),"I will study on") and not(*)]');
    this.dropdownButtons = page.locator('.add-prefered-time-block button.ngx-dropdown-button');
    this.dropdownOptions = page.locator('.ngx-dropdown-list-container li:visible');
    this.deleteIcons = page.locator('.add-prefered-time-block i.delete_btn:visible');

    // 4. Action Buttons (CSS Class / XPath)
    this.addAnotherDayBtn = page.locator('button.add-day').first();
    this.backBtn = page
      .locator('//button[contains(translate(normalize-space(),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"back")]')
      .first();
    this.saveAndContinueBtn = page
      .locator('//button[contains(translate(normalize-space(),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"save and continue")]')
      .first();
  }

  getStudyDayRow(rowIndex) {
    return this.studyDayRows.nth(rowIndex);
  }

  getRowDayDropdown(rowIndex) {
    return this.getStudyDayRow(rowIndex).locator('button.ngx-dropdown-button').nth(0);
  }

  getRowFromDropdown(rowIndex) {
    return this.getStudyDayRow(rowIndex).locator('button.ngx-dropdown-button').nth(1);
  }

  getRowToDropdown(rowIndex) {
    return this.getStudyDayRow(rowIndex).locator('button.ngx-dropdown-button').nth(2);
  }

  getRowDeleteIcon(rowIndex) {
    return this.getStudyDayRow(rowIndex).locator('i.delete_btn');
  }

  getStepTab(stepText) {
    return this.page
      .locator(`//*[contains(@class,"mat-tab-label") and contains(normalize-space(),"${stepText}")]`)
      .first();
  }

  // Returns dynamic interval validation error locator for any day name (XPath)
  getIntervalError(expectedMessage) {
    return this.page
      .locator(`//*[contains(normalize-space(),"${expectedMessage}") and not(*[contains(normalize-space(),"${expectedMessage}")])]`)
      .first();
  }
}

module.exports = StudyPlanPageObject;
