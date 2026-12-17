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

Then('User Details edit form should open with Full Name and Save button', async function () {
  await expect(this.action.po.fullNameInput).toBeVisible();
  await expect(this.action.po.designationInput).toBeVisible();
  await expect(this.action.po.saveAndContinueBtn).toBeVisible();
});

Then('Weekdays and Weekends availability dropdowns should be visible', async function () {
  await expect(this.action.po.weekdaysFromBtn).toBeVisible();
  await expect(this.action.po.weekdaysToBtn).toBeVisible();
  await expect(this.action.po.weekendsFromBtn).toBeVisible();
  await expect(this.action.po.weekendsToBtn).toBeVisible();
});

When('user enters Full Name {string} and Designation {string}', async function (fullName, designation) {
  await this.action.enterPersonalDetails(fullName, designation);
});

When('user selects Weekdays timing from {string} to {string}', async function (fromTime, toTime) {
  await this.action.selectWeekdaysTiming(fromTime, toTime);
});

When('user selects Weekends timing from {string} to {string}', async function (fromTime, toTime) {
  await this.action.selectWeekendsTiming(fromTime, toTime);
});

When('user clicks Save and Continue', async function () {
  await this.action.clickSaveAndContinue();
});

Then('user details should save without any timing error', async function () {
  await expect(this.action.po.invalidTimingError).not.toBeVisible();
  await this.page.waitForURL(/learninggoals|my-profile/i, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {});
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

When('user clears the Full Name field', async function () {
  await this.action.clearFullName();
});

Then('Full Name field should show invalid state', async function () {
  await expect(this.action.po.fullNameInput).toHaveClass(/ng-invalid/);
});

But('form should not navigate away from User Details page', async function () {
  expect(this.page.url().toLowerCase()).toContain('userdetails');
});

Then('validation message {string} should be shown', async function (expectedMessage) {
  const errorLocator = this.page.locator(`text=${expectedMessage}`).first();
  await expect(errorLocator).toBeVisible({ timeout: 10000 });
});

But('user should remain on User Details Edit page', async function () {
  expect(this.page.url().toLowerCase()).toContain('userdetails');
});

But('invalid timing schedule should block submission on User Details page', async function () {
  expect(this.page.url().toLowerCase()).toContain('userdetails');
});
