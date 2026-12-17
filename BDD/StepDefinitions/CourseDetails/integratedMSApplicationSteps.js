const { When, Then } = require('@cucumber/cucumber');

When('the user selects "Project Management and Methodologies"', async function () {
  await this.integratedMSApplicationActions.selectProjectManagementCategory();
});

When('the user opens "Advanced Executive Certificate in Supply Chain Strategy"', async function () {
  await this.integratedMSApplicationActions.openSupplyChainStrategyCourse();
});


When(
  'the user navigates to "Integrated MS in Data Science & AI by Birchwood University"',
  async function () {
    const activePage =
      await this.integratedMSApplicationActions.navigateToIntegratedMSCourse();
    this.switchToPage(activePage);
  }
);

When('the user clicks on "Explore Now"', async function () {
  await this.integratedMSApplicationActions.clickExploreNow();
});

Then('the application form should be displayed', async function () {
  await this.integratedMSApplicationActions.verifyApplicationFormDisplayed();
});

When('the user enters name {string}', async function (name) {
  await this.integratedMSApplicationActions.enterName(name);
});


When('the user selects highest education {string}', async function (education) {
  await this.integratedMSApplicationActions.selectHighestEducation(education);
});

When('the user selects work experience {string}', async function (experience) {
  await this.integratedMSApplicationActions.selectWorkExperience(experience);
});

Then('the application success message should be displayed', async function () {
  await this.integratedMSApplicationActions.verifyApplicationSuccessMessage();
});

Then('the application should be submitted successfully', async function () {
  await this.integratedMSApplicationActions.verifyApplicationSubmittedSuccessfully();
});

Then(
  'the email validation message should contain {string}',
  async function (expectedSubstring) {
    await this.integratedMSApplicationActions.verifyEmailValidationContains(expectedSubstring);
  }
);

Then(
  'the email validation message {string} should be displayed',
  async function (expectedMessage) {
    await this.integratedMSApplicationActions.verifyEmailValidationExact(expectedMessage);
  }
);

Then('the application should not be submitted successfully', async function () {
  await this.integratedMSApplicationActions.verifyApplicationNotSubmitted();
});
