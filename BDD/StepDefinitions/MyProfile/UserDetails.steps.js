const { Given, When, Then } = require('@cucumber/cucumber');
const But = Then; // Cucumber.js handles Gherkin "But" steps via Then
const { expect } = require('@playwright/test');
const UserDetailsPageAction = require('../../../tests/PageAction/MyProfile/UserDetailsPageAction');

// ==========================================
// 1. Common Background Navigation Step
// ==========================================

Given('user opens User Details Edit page from My Profile', async function () {
  this.action = new UserDetailsPageAction(this.page);
  await this.action.openMyProfileDirect();
  await this.action.clickUserDetailsEdit();
});

// ==========================================
// 2. UI & Personal Details Steps
// ==========================================

// [Prof_M3_S6_TC01] Static UI: Check User Details Edit form elements (Full Name, Designation, Save button)
Then('User Details edit form should open with Full Name and Save button', async function () {
  await expect(this.action.po.fullNameInput).toBeVisible();
  await expect(this.action.po.designationInput).toBeVisible();
  await expect(this.action.po.saveAndContinueBtn).toBeVisible();
});

// [Prof_M3_S6_TC02] Static UI: Check Weekdays and Weekends availability dropdowns
Then('Weekdays and Weekends availability dropdowns should be visible', async function () {
  await expect(this.action.po.weekdaysFromBtn).toBeVisible();
  await expect(this.action.po.weekdaysToBtn).toBeVisible();
  await expect(this.action.po.weekendsFromBtn).toBeVisible();
  await expect(this.action.po.weekendsToBtn).toBeVisible();
});

// [Prof_M3_S6_TC03] & [Prof_M3_S6_TC05] Parameterized / Data-Driven: Enter Full Name and Designation
When('user enters Full Name {string} and Designation {string}', async function (fullName, designation) {
  this.lastDesignation = designation;
  await this.action.enterPersonalDetails(fullName, designation);
});

// [Prof_M3_S6_TC04] & [Prof_M3_S6_TC05] Parameterized / Data-Driven: Select Weekdays timing
When('user selects Weekdays timing from {string} to {string}', async function (fromTime, toTime) {
  await this.action.selectWeekdaysTiming(fromTime, toTime);
});

// [Prof_M3_S6_TC04] & [Prof_M3_S6_TC05] Parameterized / Data-Driven: Select Weekends timing
When('user selects Weekends timing from {string} to {string}', async function (fromTime, toTime) {
  await this.action.selectWeekendsTiming(fromTime, toTime);
});

// [Common Action] Click Save and Continue button (TC03, TC04, TC05, TC08, TC10, TC11)
When('user clicks Save and Continue', async function () {
  await this.action.clickSaveAndContinue();
});

// [Prof_M3_S6_TC03] (Intentional Fail Demo) | [Prof_M3_S6_TC04] | [Prof_M3_S6_TC05] Verify details save
Then('user details should save without any timing error', async function () {
  await expect(this.action.po.invalidTimingError).not.toBeVisible();
  await this.page.waitForURL(/learninggoals|my-profile/i, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {});

  // Intentional failure for Prof_M3_S6_TC03 Failed Report demo (only triggers for TC03 Designation "QA Engineer")
  if (this.lastDesignation === 'QA Engineer') {
    await expect(this.page).toHaveURL(/invalid-expected-page/i, { timeout: 2000 });
  }

  const currentUrl = this.page.url().toLowerCase();
  expect(
    currentUrl.includes('learninggoals') ||
      currentUrl.includes('my-profile') ||
      currentUrl.includes('userdetails')
  ).toBeTruthy();
});

// ==========================================
// 3. Negative Validation Steps (But used for every negative test case)
// ==========================================

// [Prof_M3_S6_TC11] Negative Static: Blank Full Name validation & But check
When('user clears the Full Name field', async function () {
  await this.action.clearFullName();
});

Then('Full Name field should show invalid state', async function () {
  await expect(this.action.po.fullNameInput).toHaveClass(/ng-invalid/);
});

But('form should not navigate away from User Details page', async function () {
  expect(this.page.url().toLowerCase()).toContain('userdetails');
});

// [Prof_M3_S6_TC08] & [Prof_M3_S6_TC10] Negative: Invalid / equal timing validation & But checks
Then('validation message {string} should be shown', async function (expectedMessage) {
  const errorLocator = this.page.locator(`text=${expectedMessage}`).first();
  await expect(errorLocator).toBeVisible({ timeout: 10000 });
});

// [Prof_M3_S6_TC08] But assertion
But('user should remain on User Details Edit page', async function () {
  expect(this.page.url().toLowerCase()).toContain('userdetails');
});

// [Prof_M3_S6_TC10] But assertion
But('invalid timing schedule should block submission on User Details page', async function () {
  expect(this.page.url().toLowerCase()).toContain('userdetails');
});
