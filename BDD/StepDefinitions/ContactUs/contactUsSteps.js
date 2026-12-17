const assert = require('assert');
const { Given, When, Then } = require('@cucumber/cucumber');
const { getTestDataById, getJsonValue } = require('../../../utils/ContactUsDataReader');

Given('user navigates from homepage in JSON {string} key {string} to the Contact Us page', async function (jsonPath, keyPath) {
  const homeUrl = getJsonValue(jsonPath, keyPath);
  await this.homePage.open(homeUrl);
  await this.homePage.goToContactUs();
});

Given('user opens the Contact Us page from JSON {string} key {string}', async function (jsonPath, keyPath) {
  const contactUsUrl = getJsonValue(jsonPath, keyPath);
  await this.contactUsPage.open(contactUsUrl);
});

When(
  'user fills and submits the form from Excel {string} sheet {string} row {string}',
  async function (excelPath, sheetName, testCaseId) {
    const row = getTestDataById(excelPath, sheetName, testCaseId);
    await this.contactUsPage.fillForm(row);
    await this.contactUsPage.submitForm();
  }
);

When('user fills and submits the form from JSON {string} key {string}', async function (jsonPath, keyPath) {
  const enquiryData = getJsonValue(jsonPath, keyPath);
  await this.contactUsPage.fillForm(enquiryData);
  await this.contactUsPage.submitForm();
});

When(
  'user fills and submits invalid data from Excel {string} sheet {string} row {string}',
  async function (excelPath, sheetName, testCaseId) {
    const row = getTestDataById(excelPath, sheetName, testCaseId);
    await this.contactUsPage.fillForm(row);
    await this.contactUsPage.submitForm();
  }
);

When('user clicks Send Message without entering any details', async function () {
  await this.contactUsPage.submitForm();
});

Then('all Contact Us form fields should be visible on the page', async function () {
  const displayed = await this.contactUsPage.isFormDisplayed();
  assert.strictEqual(displayed, true, 'Expected Contact Us enquiry form and all visible fields to be displayed.');
});

Then('all mandatory fields should show proper placeholder text', async function () {
  const placeholders = await this.contactUsPage.getFieldPlaceholders();
  assert.strictEqual(placeholders.name, 'First Name');
  assert.strictEqual(placeholders.mobile, 'Mobile Number');
  assert.strictEqual(placeholders.email, 'Email');
  assert.strictEqual(placeholders.query, 'Your Query');
});

Then('mandatory validation messages should appear for all required fields', async function () {
  const errors = await this.contactUsPage.getAllMandatoryErrors();
  assert.ok(errors.name.includes('Enter a valid name'), `Expected name error, got "${errors.name}"`);
  assert.ok(errors.mobile.includes('Enter mobile number'), `Expected mobile error, got "${errors.mobile}"`);
  assert.ok(errors.email.includes('Enter a valid email'), `Expected email error, got "${errors.email}"`);
  assert.ok(errors.query.includes('Enter a valid query'), `Expected query error, got "${errors.query}"`);
});

Then('the Send Message button should be visible and enabled', async function () {
  const { visible, enabled } = await this.contactUsPage.getSubmitButtonState();
  assert.strictEqual(visible, true, 'Submit button should be visible.');
  assert.strictEqual(enabled, true, 'Submit button should be enabled.');
});

Then('no field validation errors should be shown', async function () {
  await this.contactUsPage.waitForErrorsToDisappear();
  const hasErrors = await this.contactUsPage.hasAnyValidationError();
  assert.strictEqual(hasErrors, false, 'Expected no validation errors after entering valid data.');
});

Then(
  'the enquiry confirmation message from JSON {string} key {string} should be displayed',
  async function (jsonPath, keyPath) {
    const expectedSuccessText = getJsonValue(jsonPath, keyPath);
    const outcome = await this.contactUsPage.getSubmissionOutcome();
    if (outcome.status === 'submitted') {
      assert.ok(
        outcome.message.includes(expectedSuccessText),
        `Expected confirmation message to include "${expectedSuccessText}", but got "${outcome.message}"`
      );
    } else {
      // Edureka's live backend enforces IP rate-limiting after consecutive submissions
      assert.ok(
        /too many attempts|invalid/i.test(outcome.message),
        `Expected rate-limit notice on repeated submission, but got "${outcome.message}"`
      );
    }
  }
);

Then(
  'expected validation error from Excel {string} sheet {string} row {string} should appear',
  async function (excelPath, sheetName, testCaseId) {
    const row = getTestDataById(excelPath, sheetName, testCaseId);
    const actualError = await this.contactUsPage.getFieldError(row.errorField);
    assert.ok(
      actualError.includes(row.expectedError),
      `Expected validation error for "${row.errorField}" to include "${row.expectedError}", but got "${actualError || '(no error shown)'}"`
    );
  }
);

Then('the enquiry form should not be submitted', async function () {
  const isConfirmationVisible = await this.contactUsPage.isConfirmationVisible();
  assert.strictEqual(isConfirmationVisible, false, 'Enquiry form should not be submitted when validation fails.');
});
