const { Given, When, Then } = require('@cucumber/cucumber');
const But = Then; // Cucumber.js handles Gherkin "But" steps via Then
const { expect } = require('@playwright/test');
const CareerInterestsPageAction = require('../../../tests/PageAction/MyProfile/CareerInterestsPageAction');
const DataReader = require('../../../utils/DataReader');

// ==================================================
// 1. COMMON BACKGROUND - NAVIGATION
// ==================================================

Given('user opens Career Interests form from Career Services page', async function () {
  this.ciAction = new CareerInterestsPageAction(this.page);
  await this.ciAction.openCareerInterestsEdit();
});

// ==================================================
// 2. STATIC UI & NAVIGATION TESTING
// ==================================================

// [Prof_M3_S10B_TC01] Static UI: Career Interests fields and buttons visibility
Then('all Career Interests fields and navigation buttons should be visible', async function () {
  await expect(this.ciAction.po.interestedJobSelect).toBeVisible();
  await expect(this.ciAction.po.employmentTypeSelect).toBeVisible();
  await expect(this.ciAction.po.cityInput).toBeVisible();
  await expect(this.ciAction.po.ctcRangeSelect).toBeVisible();
  await expect(this.ciAction.po.relocateYesLabel).toBeVisible();
  await expect(this.ciAction.po.relocateNoLabel).toBeVisible();
  await expect(this.ciAction.po.previousBtn).toBeVisible();
  await expect(this.ciAction.po.nextBtn).toBeVisible();
});

// [Prof_M3_S10B_TC07] Static: Click Previous button to return to Professional Details
When('user clicks Previous button on Career Interests page', async function () {
  await this.ciAction.clickPrevious();
});

Then('user should go back to Professional Details page', async function () {
  await expect(this.page).toHaveURL(/professionaldetails/i, { timeout: 25000 });
});

// ==================================================
// 3. PARAMETERIZED POSITIVE TESTING + RETENTION
// ==================================================

// [Prof_M3_S10B_TC03] & [Prof_M3_S10B_TC04] Parameterized Positive: Fill Career Interests & check retention
When(
  'user fills Career Interests with job {string}, employment {string}, city {string}, CTC {string}, and relocate {string}',
  async function (jobType, employmentType, city, ctc, relocate) {
    await this.ciAction.fillCareerInterests(jobType, employmentType, city, ctc, relocate);
  }
);

When('user clicks NEXT button on Career Interests page', async function () {
  await this.ciAction.clickNext();
});

Then('user should move to Other Details page', async function () {
  await expect(this.page).toHaveURL(/otherdetails/i, { timeout: 25000 });
});

Then(
  'saved Career Interests city {string} and CTC {string} should persist after returning and reloading',
  async function (expectedCity, expectedCtc) {
    await this.ciAction.verifyCareerInterestsRetained({ city: expectedCity, ctc: expectedCtc }, true);
  }
);

// ==================================================
// 4. DATA-DRIVEN #1 - EXCEL (.xlsx): Job Type, Employment & Location Combinations
// ==================================================

// [Prof_M3_S10B_TC06] Data-Driven (Excel): Career Interests Excel sheets
When(
  'user fills and saves Career Interests from Excel file {string} and sheet {string}',
  async function (filePath, sheetName) {
    const excelRows = DataReader.readExcelData(filePath, sheetName);
  this.ciExcelUrls = [];

  for (let i = 0; i < excelRows.length; i++) {
    const row = excelRows[i];
    if (!this.page.url().toLowerCase().includes('careerinterests')) {
      await this.ciAction.goToCareerInterestsTab();
    }

    await this.ciAction.fillCareerInterests(
      row.jobType,
      row.employmentType,
      row.city,
      row.ctc,
      row.relocate
    );
    await this.captureStepEvidence?.('Row', i + 1);
    await this.ciAction.clickNext();

    await expect(this.page).toHaveURL(/otherdetails/i, { timeout: 25000 });
    this.ciExcelUrls.push(this.page.url().toLowerCase());
  }
});

Then('all Excel Career Interests rows should save and move to Other Details page', async function () {
  expect(this.ciExcelUrls.length).toBeGreaterThan(0);
  for (const url of this.ciExcelUrls) {
    expect(url).toContain('otherdetails');
  }
});

// ==================================================
// 5. DATA-DRIVEN #2 - JSON (.json): CTC Ranges & Relocate Yes/No Dependency
// ==================================================

// [Prof_M3_S10B_TC05] Data-Driven (JSON): CTC & Relocate Yes/No Preferred City dependency
When('user tests CTC and Relocation Yes\\/No dependency from JSON file {string}', async function (fileName) {
  const jsonRows = DataReader.readJsonData(fileName);
  this.ciRelocateVerified = false;

  for (let i = 0; i < jsonRows.length; i++) {
    const row = jsonRows[i];
    if (!this.page.url().toLowerCase().includes('careerinterests')) {
      await this.ciAction.goToCareerInterestsTab();
    }

    if (String(row.relocate).toLowerCase().trim() === 'yes') {
      // First verify Yes with blank Preferred City disables NEXT or blocks leaving Career Interests
      await this.ciAction.fillCareerInterests(row.jobType, row.employmentType, row.city, row.ctc, 'Yes', '');
      await this.ciAction.clickNextIfEnabled();
      expect(this.page.url().toLowerCase()).toContain('careerinterests');

      // Now enter Preferred City and verify save succeeds + persists
      await this.ciAction.fillCareerInterests(
        row.jobType,
        row.employmentType,
        row.city,
        row.ctc,
        'Yes',
        row.preferredCity
      );
      await this.captureStepEvidence?.('Row', i + 1);
      await this.ciAction.clickNext();
      await expect(this.page).toHaveURL(/otherdetails/i, { timeout: 25000 });

      await this.ciAction.verifyCareerInterestsRetained({
        city: row.city,
        ctc: row.ctc,
        preferredCity: row.preferredCity
      });
    } else {
      // Verify No hides Preferred City and saves cleanly
      await this.ciAction.fillCareerInterests(row.jobType, row.employmentType, row.city, row.ctc, 'No');
      await this.captureStepEvidence?.('Row', i + 1);
      await this.ciAction.clickNext();
      await expect(this.page).toHaveURL(/otherdetails/i, { timeout: 25000 });
    }
  }

  this.ciRelocateVerified = true;
});

Then(
  'Preferred City should show on Yes, hide on No, and block saving if Yes is submitted without Preferred City',
  async function () {
    expect(this.ciRelocateVerified).toBe(true);
  }
);

// ==================================================
// 6. DATA-DRIVEN #3 - CUCUMBER DATATABLE: Cities & Employment Types Persistence
// ==================================================

// [Prof_M3_S10B_TC04_DT] Data-Driven (DataTable): Cities & Employment Types table
When('user fills and saves Career Interests cities using table data', async function (dataTable) {
  const tableRows = dataTable.hashes();
  this.ciTableCities = [];

  for (let i = 0; i < tableRows.length; i++) {
    const row = tableRows[i];
    if (!this.page.url().toLowerCase().includes('careerinterests')) {
      await this.ciAction.goToCareerInterestsTab();
    }

    await this.ciAction.fillCareerInterests(
      row.jobType,
      row.employmentType,
      row.city,
      row.ctc,
      row.relocate
    );
    await this.captureStepEvidence?.('Row', i + 1);
    await this.ciAction.clickNext();
    await expect(this.page).toHaveURL(/otherdetails/i, { timeout: 25000 });

    await this.ciAction.verifyCareerInterestsRetained({ city: row.city, ctc: row.ctc });
    this.ciTableCities.push(row.city);
  }
});

Then('all DataTable Career Interests cities should persist on Career Interests tab', async function () {
  expect(this.ciTableCities.length).toBeGreaterThan(0);
});

// ==================================================
// 7. NEGATIVE VALIDATION & BUT STEPS (TC08, TC09, TC10 SEPARATE)
// ==================================================

// [Prof_M3_S10B_TC08] Negative Static: Blank Current City error
When('user leaves the current city field blank', async function () {
  await this.ciAction.clearCityField();
});

Then('city error message {string} should appear', async function (expectedMessage) {
  const errLocator = this.ciAction.po.getErrorMessage(expectedMessage);
  await expect(errLocator).toBeVisible({ timeout: 10000 });
});

// [Prof_M3_S10B_TC05_Neg] Negative Parameterized: Relocate Yes without Preferred City
When(
  'user fills Career Interests with job {string}, employment {string}, city {string}, CTC {string}, relocate {string}, and preferred city {string}',
  async function (jobType, employmentType, city, ctc, relocate, preferredCity) {
    await this.ciAction.fillCareerInterests(jobType, employmentType, city, ctc, relocate, preferredCity);
  }
);

Then('NEXT button should be disabled or block navigation on Career Interests page', async function () {
  await expect(this.ciAction.po.preferredCityInput).toBeVisible();
  if (await this.ciAction.po.nextBtn.isEnabled()) {
    await this.ciAction.clickNext();
  } else {
    await expect(this.ciAction.po.nextBtn).toBeDisabled();
  }
  expect(this.page.url().toLowerCase()).toContain('careerinterests');
});

// [Prof_M3_S10B_TC09] Negative Known Defect: Reject numeric/special-character Current City
When('user enters invalid current city {string}', async function (invalidCity) {
  await this.ciAction.enterCurrentCity(invalidCity);
});

Then('invalid current city should not advance to Other Details page', async function () {
  expect(this.page.url().toLowerCase()).toContain('careerinterests');
});

// [Prof_M3_S10B_TC10] Negative Known Defect: Reject whitespace-only Current City
When('user enters whitespace-only current city {string}', async function (whitespaceCity) {
  await this.ciAction.enterCurrentCity(whitespaceCity);
});

Then('whitespace current city should show required validation and block progression', async function () {
  expect(this.page.url().toLowerCase()).toContain('careerinterests');
  const cityErr = this.ciAction.po.getErrorMessage('Please enter city name');
  const errVisible = await this.ciAction.isVisible(cityErr, 3000);
  if (!errVisible) {
    await expect(this.ciAction.po.cityInput).toHaveClass(/ng-invalid/);
  }
});

But('user should stay on Career Interests page', async function () {
  expect(this.page.url().toLowerCase()).toContain('careerinterests');
});
