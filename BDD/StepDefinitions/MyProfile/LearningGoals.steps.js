const { Given, When, Then } = require('@cucumber/cucumber');
const But = Then; // Cucumber.js handles Gherkin "But" steps via Then
const { expect } = require('@playwright/test');
const LearningGoalsPageAction = require('../../../tests/PageAction/MyProfile/LearningGoalsPageAction');
const DataReader = require('../../../utils/DataReader');

// ==========================================
// 1. Navigation Steps
// ==========================================

Given('user opens Learning Goals page from My Profile', async function () {
  this.lgAction = new LearningGoalsPageAction(this.page);
  await this.lgAction.openMyProfile();
  await this.lgAction.clickLearningGoalsEdit();
});

// ==========================================
// 2. Career Goal & Buddy Nomination Steps
// ==========================================

// [Prof_M3_S7_TC01] Static UI: Check all four career goal options are visible and clickable
Then('all four career goal options should be visible', async function () {
  await expect(this.lgAction.po.getCareerGoalLabel('Higher Salary')).toBeVisible();
  await expect(this.lgAction.po.getCareerGoalLabel('Role Change')).toBeVisible();
  await expect(this.lgAction.po.getCareerGoalLabel('Improve in my job')).toBeVisible();
  await expect(this.lgAction.po.getCareerGoalLabel('Stay up to date')).toBeVisible();
});

When('user clicks on {string} goal', async function (goalName) {
  await this.lgAction.selectCareerGoal(goalName);
});

Then('{string} goal should be selected', async function (goalName) {
  await expect(this.lgAction.po.selectedCareerGoalItem).toContainText(goalName);
});

// [Prof_M3_S7_TC02] Parameterized: Enter reason for selected career goal
When('user enters reason {string}', async function (reasonText) {
  await this.lgAction.enterReason(reasonText);
});

// [Prof_M3_S7_TC03], [Prof_M3_S7_TC07], [Prof_M3_S7_TC10] Parameterized / Negative: Enter Buddy details
When('user enters buddy details {string}, {string}, and {string}', async function (name, email, mobile) {
  await this.lgAction.enterBuddyDetails(name, email, mobile);
});

When('user clicks Save and Continue on Learning Goals', async function () {
  await this.lgAction.clickSaveAndContinue();
});

// ==========================================
// 3. Dynamic Data-Driven Steps (JSON & Excel)
// ==========================================

// [Prof_M3_S7_TC04] Data-Driven (JSON): Save multiple learning goals from JSON file
When('user fills and saves learning goals from JSON file {string}', async function (fileName) {
  const testRows = DataReader.readJsonData(fileName);
  this.jsonSaveUrls = [];

  for (let i = 0; i < testRows.length; i++) {
    const row = testRows[i];

    // Reopen Learning Goals Edit page for subsequent JSON rows after redirect
    if (!this.page.url().toLowerCase().includes('learninggoals')) {
      await this.lgAction.clickLearningGoalsEdit();
    }

    await this.lgAction.selectCareerGoal(row.careerGoal);
    await this.lgAction.enterReason(row.reason);
    await this.lgAction.enterBuddyDetails(row.buddyName, row.buddyEmail, row.buddyPhone);
    await this.lgAction.clickSaveAndContinue();

    await this.page.waitForURL(/my-profile/i, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await this.captureStepEvidence?.('Row', i + 1);
    this.jsonSaveUrls.push(this.page.url().toLowerCase());
  }
});

Then('all JSON records should save and redirect properly', async function () {
  expect(this.jsonSaveUrls.length).toBeGreaterThan(0);
  for (const url of this.jsonSaveUrls) {
    expect(url).toContain('my-profile');
  }
});

// [Prof_M3_S7_TC08] Negative Data-Driven (Excel): Test invalid buddy emails from Excel sheet
When(
  'user tests invalid buddy emails from Excel file {string} and sheet {string}',
  async function (filePath, sheetName) {
    const excelRows = DataReader.readExcelData(filePath, sheetName);
  this.excelTotalRows = excelRows.length;
  this.excelErrorMessages = [];

  for (let i = 0; i < excelRows.length; i++) {
    const row = excelRows[i];
    await this.lgAction.selectCareerGoal(row.careerGoal);
    await this.lgAction.enterBuddyDetails(row.buddyName, row.invalidEmail, String(row.buddyPhone));
    await this.lgAction.clickSaveAndContinue();

    const errLocator = this.lgAction.po.getValidationMessage('Please Enter a valid Email Address.');
    await expect(errLocator).toBeVisible({ timeout: 10000 });
    await this.captureStepEvidence?.('Validation', i + 1);
    this.excelErrorMessages.push((await errLocator.innerText()).trim());
  }
});

Then('error message {string} should appear for every Excel row', async function (expectedMessage) {
  expect(this.excelErrorMessages.length).toBe(this.excelTotalRows);
  for (const msg of this.excelErrorMessages) {
    expect(msg).toContain(expectedMessage);
  }
});

// ==========================================
// 4. Redirect & Negative Assertions (But used for every negative test case)
// ==========================================

// [Prof_M3_S7_TC02] & [Prof_M3_S7_TC03] Positive Redirect Check
Then('user should be redirected to My Profile page', async function () {
  await this.page.waitForURL(/my-profile/i, { waitUntil: 'domcontentloaded', timeout: 30000 });
  expect(this.page.url().toLowerCase()).toContain('my-profile');
});

// [Prof_M3_S7_TC07] & [Prof_M3_S7_TC10] Negative Error Message Check
Then('error message {string} should appear', async function (expectedMessage) {
  const errLocator = this.lgAction.po.getValidationMessage(expectedMessage);
  await expect(errLocator).toBeVisible({ timeout: 10000 });
});

// [Prof_M3_S7_TC09] Negative Known Defect (DEF_Prof_M3_02): Numeric-only reason validation
Then('numeric-only reason should be rejected with a validation message', async function () {
  // Known Defect (DEF_Prof_M3_02): Edureka should stay on Learning Goals with a validation error instead of saving "1234567"
  await expect(this.page).toHaveURL(/learninggoals/i, { timeout: 5000 });
  const errVisible = await this.lgAction.po.getValidationMessage('Please').isVisible().catch(() => false);
  expect(errVisible).toBe(true);
});

But('user should stay on Learning Goals page', async function () {
  expect(this.page.url().toLowerCase()).toContain('learninggoals');
});

But('invalid email should block saving on Learning Goals page', async function () {
  expect(this.page.url().toLowerCase()).toContain('learninggoals');
});

But('invalid Excel emails should not navigate away from Learning Goals', async function () {
  expect(this.page.url().toLowerCase()).toContain('learninggoals');
});
