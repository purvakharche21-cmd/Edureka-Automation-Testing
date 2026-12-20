const { Given, When, Then } = require('@cucumber/cucumber');
const But = Then; // Cucumber.js handles Gherkin "But" steps via Then
const { expect } = require('@playwright/test');
const OtherDetailsPageAction = require('../../../tests/PageAction/MyProfile/OtherDetailsPageAction');
const ProfessionalDetailsPageAction = require('../../../tests/PageAction/MyProfile/ProfessionalDetailsPageAction');
const CareerInterestsPageAction = require('../../../tests/PageAction/MyProfile/CareerInterestsPageAction');
const DataReader = require('../../../utils/DataReader');

// ==================================================
// 1. COMMON BACKGROUND - NAVIGATION
// ==================================================

Given('user opens Other Details form from Career Services page', async function () {
  this.odAction = new OtherDetailsPageAction(this.page);
  await this.odAction.openOtherDetailsEdit();
});

// ==================================================
// 2. STATIC UI, CARD CLOSE & NAVIGATION TESTING
// ==================================================

// [Prof_M3_S10C_TC01] Static UI: Other Details action buttons visibility
Then('Other Details buttons should be visible', async function () {
  await expect(this.odAction.po.addDegreeBtn).toBeVisible();
  await expect(this.odAction.po.addCertificationBtn).toBeVisible();
  await expect(this.odAction.po.previousBtn).toBeVisible();
  await expect(this.odAction.po.saveOrFinishBtn).toBeVisible();
});

// [Prof_M3_S10C_TC10] Static: Add a degree card and remove it using close (X) button
When('user adds a degree card and removes it using close button', async function () {
  await this.odAction.clearExistingCards();
  await this.odAction.clickAddAnotherDegree();
  this.cardsAfterAdd = await this.odAction.po.closeCardButtons.count();
  await this.odAction.closeLastCard();
});

Then('degree card should be removed cleanly', async function () {
  expect(this.cardsAfterAdd).toBe(1);
  expect(await this.odAction.po.closeCardButtons.count()).toBe(0);
});

// [Prof_M3_S10C_TC07] Static: PREVIOUS button returns to Career Interests
When('user clicks PREVIOUS button on Other Details page', async function () {
  await this.odAction.clickPrevious();
});

Then('user should go back to Career Interests from Other Details', async function () {
  await expect(this.page).toHaveURL(/careerinterests/i, { timeout: 25000 });
});

// ==================================================
// 3. PARAMETERIZED POSITIVE TESTING + REFRESH PERSISTENCE
// ==================================================

// [Prof_M3_S10C_TC03] & [Prof_M3_S10C_TC09] Parameterized / Negative: Enter Degree, Institute & Time Period
When(
  'user enters degree {string}, institute {string}, from {string} {string} to {string} {string}',
  async function (degree, institute, fromMonth, fromYear, toMonth, toYear) {
    await this.odAction.fillDegreeDetails(degree, institute, fromMonth, fromYear, toMonth, toYear);
  }
);

When('user clicks SAVE or FINISH button on Other Details page', async function () {
  await this.odAction.clickSaveOrFinish();
});

Then('Other Details should save and redirect to courses page', async function () {
  await expect(this.page).toHaveURL(/mycourses|my-profile/i, { timeout: 30000 });
});

Then('saved Other Details degree {string} should persist after page reload', async function (expectedDegree) {
  await this.odAction.verifyCareerServicesSummaryPersisted([expectedDegree]);
});

// ==================================================
// 4. DATA-DRIVEN #1 - EXCEL (.xlsx): Multiple Degrees Added Simultaneously
// ==================================================

// [Prof_M3_S10C_TC05] Data-Driven (Excel): Add and verify multiple degrees simultaneously
When(
  'user adds multiple degrees simultaneously from Excel file {string} and sheet {string}',
  async function (filePath, sheetName) {
    this.odExcelRows = DataReader.readExcelData(filePath, sheetName);
    await this.odAction.fillMultipleDegrees(this.odExcelRows);
  }
);

Then(
  'all Excel degrees from {string} and sheet {string} should persist without overwrite after reload',
  async function (filePath, sheetName) {
    await expect(this.page).toHaveURL(/mycourses|my-profile/i, { timeout: 30000 });
    const rows = this.odExcelRows || DataReader.readExcelData(filePath, sheetName);
    await this.odAction.verifyMultipleDegreesPersisted(rows);
  }
);

// ==================================================
// 5. DATA-DRIVEN #2 - JSON (.json): Multiple Certifications Added Without Overwrite
// ==================================================

// [Prof_M3_S10C_TC06] Data-Driven (JSON): Add and verify multiple certifications without overwrite
When('user adds multiple certifications from JSON file {string}', async function (fileName) {
  this.odCertRows = DataReader.readJsonData(fileName);
  await this.odAction.fillMultipleCertifications(this.odCertRows);
});

Then('all JSON certifications from {string} should persist without overwrite after reload', async function (fileName) {
  await expect(this.page).toHaveURL(/mycourses|my-profile/i, { timeout: 30000 });
  const rows = this.odCertRows || DataReader.readJsonData(fileName);
  await this.odAction.verifyCertificationsPersisted(rows);
});

// ==================================================
// 6. DATA-DRIVEN #3 - CUCUMBER DATATABLE: Highest Qualification Radio Toggle
// ==================================================

// [Prof_M3_S10C_TC04] Data-Driven (DataTable): Highest Qualification radio toggle
When('user saves multiple degrees and marks highest qualification using table data', async function (dataTable) {
  this.odTableRows = dataTable.hashes();
  await this.odAction.fillMultipleDegrees(this.odTableRows);
});

Then('all DataTable degrees and the selected highest qualification should persist after reload', async function () {
  await expect(this.page).toHaveURL(/mycourses|my-profile/i, { timeout: 30000 });
  await this.odAction.verifyMultipleDegreesPersisted(this.odTableRows);
});

// ==================================================
// 7. NEGATIVE VALIDATION & BUT STEPS
// ==================================================

// [Prof_M3_S10C_TC09] Negative Parameterized: End Date earlier than Start Date error
Then('date validation error {string} should appear', async function (expectedMessage) {
  const errLocator = this.odAction.po.getErrorMessage(expectedMessage);
  await expect(errLocator).toBeVisible({ timeout: 10000 });
});

// [Prof_M3_S10C_TC08] Negative Known Defect (DEF_Prof_M3_01): Invalid degree/institute/duration validation
Then(
  'Other Details should reject invalid whitespace, special characters, and 56-year duration with validation error',
  async function () {
    // Known Defect (DEF_Prof_M3_01): Edureka should reject blank Degree / special-char Institute / 1970-2026 range and stay on Other Details
    await expect(this.page).toHaveURL(/otherdetails/i, { timeout: 5000 });
  }
);

But('user should stay on Other Details page', async function () {
  expect(this.page.url().toLowerCase()).toContain('otherdetails');
});

// ==================================================
// 8. END-TO-END CAREER SERVICES PERSISTENCE WORKFLOW
// ==================================================

// [Prof_M3_E2E] Career Services End-to-End Persistence Workflow
When(
  'user completes full Career Services E2E flow from Professional Details through Career Interests to Other Details',
  async function () {
    const pdAction = new ProfessionalDetailsPageAction(this.page);
    const ciAction = new CareerInterestsPageAction(this.page);

    this.e2eExpected = {
      company: 'Edureka',
      skills: 'Playwright, JavaScript, BDD',
      city: 'Pune',
      degree: 'B.E. Electronics & Telecommunication'
    };

    await pdAction.openProfessionalDetailsEdit();
    await pdAction.fillProfessionalDetails(
      this.e2eExpected.company,
      'Entry Level',
      'IT-Software / Software Services',
      this.e2eExpected.skills,
      'https://www.linkedin.com/in/purva-kharche'
    );
    await pdAction.clickNext();
    await expect(this.page).toHaveURL(/careerinterests/i, { timeout: 25000 });
    await this.captureStepEvidence?.('Step01');

    await ciAction.fillCareerInterests('Software Testing', 'Permanent', this.e2eExpected.city, '3-5 LPA', 'No');
    await ciAction.clickNext();
    await expect(this.page).toHaveURL(/otherdetails/i, { timeout: 25000 });
    await this.captureStepEvidence?.('Step02');

    await this.odAction.fillDegreeDetails(
      this.e2eExpected.degree,
      'BVCOEW Pune',
      'August',
      '2022',
      'June',
      '2026',
      true
    );
    await this.odAction.clickSaveOrFinish();
    await expect(this.page).toHaveURL(/mycourses|my-profile/i, { timeout: 30000 });
  }
);

Then(
  'Career Services summary page should retain all saved Professional Details, Career Interests, and Other Details after refresh',
  async function () {
    await this.odAction.verifyCareerServicesSummaryPersisted([
      this.e2eExpected.company,
      'Playwright',
      this.e2eExpected.city,
      this.e2eExpected.degree
    ]);
  }
);
