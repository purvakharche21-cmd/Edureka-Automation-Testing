const { Given, When, Then } = require('@cucumber/cucumber');
const Logger = require('../../../utils/logger');

Given('the user is on the Edureka homepage without logging in', async function () {
  await this.searchCourseActions.openHomePageWithoutLogin();
});

When('the user opens the Search Course option', async function () {
  await this.searchCourseActions.openSearchCourseOption();
});

When('the user enters {string} in the course search field', async function (keyword) {
  await this.searchCourseActions.enterSearchKeyword(keyword);
});

Then('the course search results should display {string}', async function (expectedHeading) {
  const result = await this.searchCourseActions.verifyCourseSearchResultsDisplayed(expectedHeading);
  await this.attach(JSON.stringify(result, null, 2), 'application/json');
});

Then(/^the message "(.+)" should be displayed$/, async function (expectedMessage) {
  await this.searchCourseActions.verifyInvalidSearchMessageDisplayed(expectedMessage);
});

Then('the option {string} should be displayed', async function (expectedOption) {
  await this.searchCourseActions.verifyCounsellorOptionDisplayed(expectedOption);
});

When('the user selects "Or, share it with a course counsellor"', async function () {
  await this.searchCourseActions.selectCounsellorOption('Or, share it with a course counsellor');
});

Then('the "Drop us your query" form should be displayed', async function () {
  await this.searchCourseActions.verifyDropQueryFormDisplayed('Drop us your query');
});

When('the user enters {string} in the query field', async function (queryText) {
  await this.searchCourseActions.enterQuery(queryText);
});

When('the user leaves the query field blank', async function () {
  await this.searchCourseActions.leaveQueryBlank();
});

When('the user enters mobile number {string}', async function (mobileNumber) {
  if (this.page && this.page.url().includes('ms-data-science-pgp-gen-ai-ml-birchwood')) {
    await this.integratedMSApplicationActions.enterMobile(mobileNumber);
    return;
  }
  await this.searchCourseActions.enterMobileNumber(mobileNumber);
});

Then('the mobile validation message {string} should be displayed', async function (expectedMessage) {
  await this.searchCourseActions.verifyMobileValidationMessage(expectedMessage);
});

When('the user enters email {string}', async function (email) {
  if (this.page && this.page.url().includes('ms-data-science-pgp-gen-ai-ml-birchwood')) {
    await this.integratedMSApplicationActions.enterEmail(email);
    return;
  }
  await this.searchCourseActions.enterEmail(email);
});

When('the user clicks the "Send to the Course Counsellor" button', async function () {
  await this.searchCourseActions.clickSendToCourseCounsellor();
});

Then('the query form should handle the invalid mobile number', async function () {
  await this.searchCourseActions.verifyInvalidMobileHandled();
});

Then('the query validation message {string} should be displayed', async function (expectedMessage) {
  await this.searchCourseActions.verifyQueryValidationMessage(expectedMessage);
});

Then('the query should not be submitted successfully', async function () {
  await this.searchCourseActions.verifyQueryNotSubmittedSuccessfully();
});

Then('the query should be submitted successfully', async function () {
  const outcome = await this.searchCourseActions.verifyQuerySubmittedSuccessfully();
  await this.attach(JSON.stringify(outcome, null, 2), 'application/json');
  Logger.info('Scenario 4 valid query submission verified and attached to report.');
});
