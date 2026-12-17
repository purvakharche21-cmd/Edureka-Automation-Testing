/**
 * StudyPlanPageObject.js
 * Stores Playwright locators for Edureka My Profile > Personalize > Step 3: Study Plan page.
 * Uses multiple Playwright locator strategies (XPath, CSS class, Role, Text).
 */
class StudyPlanPageObject {
  constructor(page) {
    this.page = page;

    // 1. My Profile & Personalize Locators
    this.personalizeMenuLink = page.locator('a:has-text("Personalize")').first();
    this.studyPlanHeading = page.locator('//h4[contains(normalize-space(),"Study Plan")]').first();
    this.studyPlanSummaryCard = page.locator('//h4[contains(normalize-space(),"Study Plan")]/../..').first();
    this.studyPlanEditIcon = page
      .locator('//h4[contains(normalize-space(),"Study Plan")]/..//a[contains(@class,"profile-edit-icon")]')
      .first();

    // 2. Stepper / Progress Indicator Locators
    this.stepTabs = page.locator('.mat-tab-label');
    this.activeStepTab = page.locator('.mat-tab-label.mat-tab-label-active').first();
    this.step4ActiveTab = page
      .locator('.mat-tab-label.mat-tab-label-active')
      .filter({ hasText: /topics of interest/i })
      .first();
    this.learningGoalsHeading = page.getByText('Set your learning goals', { exact: false }).first();
    this.topicsOfInterestStepHeading = page
      .locator('mat-tab-body.mat-tab-body-active, h1, h2, h3, h4')
      .filter({ hasText: /topics of interest/i })
      .first();

    // 3. Step 3 Study Plan Heading & Row Locators
    this.createStudyPlanHeading = page.getByText('Create a study plan', { exact: false }).first();
    this.studyDayRows = page.locator('.add-prefered-time-block .time-selection');
    this.studyDayLabels = page.locator('.add-prefered-time-block :text("I will study on")');
    this.dropdownButtons = page.locator('.add-prefered-time-block button.ngx-dropdown-button');
    this.dropdownOptions = page.locator('.ngx-dropdown-list-container li:visible');
    this.deleteIcons = page.locator('.add-prefered-time-block i.delete_btn:visible');

    // 4. Action Buttons
    this.addAnotherDayBtn = page.locator('button.add-day').first();
    this.backBtn = page.getByRole('button', { name: /back/i });
    this.saveAndContinueBtn = page.getByRole('button', { name: /save and continue/i });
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
    return this.stepTabs.filter({ hasText: stepText }).first();
  }

  // Returns dynamic interval validation error locator for any day name
  getIntervalError(expectedMessage) {
    return this.page.getByText(expectedMessage).first();
  }
}

module.exports = StudyPlanPageObject;
