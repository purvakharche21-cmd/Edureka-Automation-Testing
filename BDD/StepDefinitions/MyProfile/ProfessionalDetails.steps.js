const { Given, When, Then } = require('@cucumber/cucumber');
const But = Then; // Cucumber.js handles Gherkin "But" steps via Then
const { expect } = require('@playwright/test');
const ProfessionalDetailsPageAction = require('../../../tests/PageAction/MyProfile/ProfessionalDetailsPageAction');
const DataReader = require('../../../utils/DataReader');

// ==================================================
// 1. COMMON BACKGROUND - NAVIGATION
// ==================================================

Given('user opens Professional Details form from Career Services page', async function () {
  this.pdAction = new ProfessionalDetailsPageAction(this.page);
  await this.pdAction.openProfessionalDetailsEdit();
});

// ==================================================
// 2. STATIC UI TESTING
// ==================================================

// [Prof_M3_S10A_TC01] Static UI: Professional Details fields & Next button visibility
Then('all Professional Details fields and Next button should be visible', async function () {
  await expect(this.pdAction.po.companyNameInput).toBeVisible();
  await expect(this.pdAction.po.jobLevelSelect).toBeVisible();
  await expect(this.pdAction.po.industrySelect).toBeVisible();
  await expect(this.pdAction.po.linkedinInput).toBeVisible();
  await expect(this.pdAction.po.skillsInput).toBeVisible();
  await expect(this.pdAction.po.chooseFileBtn).toBeVisible();
  await expect(this.pdAction.po.nextBtn).toBeVisible();
});

// ==================================================
// 3. PARAMETERIZED POSITIVE TESTING + RETENTION
// ==================================================

// [Prof_M3_S10A_TC04] Parameterized Positive: Valid Company, Job Level, Industry & Skills retention
When(
  'user fills Professional Details with company {string}, job level {string}, industry {string}, and skills {string}',
  async function (company, jobLevel, industry, skills) {
    await this.pdAction.fillProfessionalDetails(company, jobLevel, industry, skills);
  }
);

When('user clicks NEXT button on Professional Details page', async function () {
  await this.pdAction.clickNext();
});

Then('user should move to Career Interests page', async function () {
  await expect(this.page).toHaveURL(/careerinterests/i, { timeout: 25000 });
});

Then(
  'saved Professional Details skills {string} should persist after returning and reloading',
  async function (expectedSkills) {
    await this.pdAction.verifyProfessionalDetailsRetained({ skills: expectedSkills }, true);
  }
);

// ==================================================
// 4. DATA-DRIVEN #1 - EXCEL (.xlsx): Company, Job Level & Industry
// ==================================================

// [Prof_M3_S10A_TC03] Data-Driven (Excel): Company, Job Level & Industry combinations
When(
  'user fills and saves Professional Details from Excel file {string} and sheet {string}',
  async function (filePath, sheetName) {
    const excelRows = DataReader.readExcelData(filePath, sheetName);
  this.pdExcelResults = [];

  for (let i = 0; i < excelRows.length; i++) {
    const row = excelRows[i];
    if (!this.page.url().toLowerCase().includes('professionaldetails')) {
      await this.pdAction.goToProfessionalDetailsTab();
    }

    await this.pdAction.fillProfessionalDetails(row.company, row.jobLevel, row.industry, row.skills);
    await this.pdAction.clickNext();
    await expect(this.page).toHaveURL(/careerinterests/i, { timeout: 25000 });

    await this.pdAction.verifyProfessionalDetailsRetained({
      company: row.company,
      skills: row.skills
    });
    await this.captureStepEvidence?.('Row', i + 1);
    this.pdExcelResults.push(row.company);
  }
});

Then('all Excel Professional Details rows should save and persist on Professional Details tab', async function () {
  expect(this.pdExcelResults.length).toBeGreaterThan(0);
});

// ==================================================
// 5. DATA-DRIVEN #2 - JSON (.json): Valid LinkedIn Profile URLs
// ==================================================

// [Prof_M3_S10A_TC05] Data-Driven (JSON): Valid LinkedIn Profile URLs
When('user saves valid LinkedIn Profile URLs from JSON file {string}', async function (fileName) {
  const jsonRows = DataReader.readJsonData(fileName);
  this.pdLinkedinResults = [];

  for (let i = 0; i < jsonRows.length; i++) {
    const row = jsonRows[i];
    if (!this.page.url().toLowerCase().includes('professionaldetails')) {
      await this.pdAction.goToProfessionalDetailsTab();
    }

    await this.pdAction.fillProfessionalDetails(
      row.company,
      row.jobLevel,
      row.industry,
      row.skills,
      row.linkedinUrl
    );
    await this.pdAction.clickNext();
    await expect(this.page).toHaveURL(/careerinterests/i, { timeout: 25000 });

    await this.pdAction.verifyProfessionalDetailsRetained({ linkedinUrl: row.linkedinUrl });
    await this.captureStepEvidence?.('Row', i + 1);
    this.pdLinkedinResults.push(row.linkedinUrl);
  }
});

Then('all JSON LinkedIn Profile URLs should save and persist on Professional Details tab', async function () {
  expect(this.pdLinkedinResults.length).toBeGreaterThan(0);
});

// ==================================================
// 6. DATA-DRIVEN #3 - CUCUMBER DATATABLE: Valid Resume Formats
// ==================================================

// [Prof_M3_S10A_TC06] Data-Driven (DataTable): Upload valid Resume formats (PDF, DOC, DOCX)
When('user uploads valid Resume formats and saves Professional Details using table data', async function (dataTable) {
  const tableRows = dataTable.hashes();
  this.pdResumeUrls = [];

  for (let i = 0; i < tableRows.length; i++) {
    const row = tableRows[i];
    if (!this.page.url().toLowerCase().includes('professionaldetails')) {
      await this.pdAction.goToProfessionalDetailsTab();
    }

    await this.pdAction.fillProfessionalDetails(
      'Edureka',
      'Entry Level',
      'IT-Software / Software Services',
      'Playwright, JavaScript'
    );
    await this.pdAction.uploadResumeFile(row.resumeFile);

    const formatErr = this.pdAction.po.getErrorMessage('This file format is not supported');
    await expect(formatErr).toBeHidden({ timeout: 3000 });
    await this.captureStepEvidence?.('Row', i + 1);

    await this.pdAction.clickNext();
    await expect(this.page).toHaveURL(/careerinterests/i, { timeout: 25000 });
    this.pdResumeUrls.push(this.page.url().toLowerCase());
  }
});

Then('all valid Resume formats should upload without format error and move to Career Interests page', async function () {
  expect(this.pdResumeUrls.length).toBe(3);
  for (const url of this.pdResumeUrls) {
    expect(url).toContain('careerinterests');
  }
});

// ==================================================
// 7. NEGATIVE VALIDATION & BUT STEPS
// ==================================================

// [Prof_M3_S10A_TC10] Negative Static: Mandatory Skills blank error
When('user leaves the mandatory Skills field blank', async function () {
  await this.pdAction.clearSkillsField();
});

// [Prof_M3_S10A_TC07] Negative Known Defect (DEF_Prof_M3_01): Whitespace in Skills field
When('user enters whitespace {string} in mandatory Skills field', async function (blankSpaces) {
  // Known Defect (DEF_Prof_M3_01): Edureka should trim whitespace and show validation instead of accepting blank spaces
  await this.pdAction.fillText(this.pdAction.po.skillsInput, blankSpaces);
  await this.pdAction.po.skillsInput.blur();
});

Then('skills error message {string} should appear', async function (expectedMessage) {
  const errLocator = this.pdAction.po.getErrorMessage(expectedMessage);
  await expect(errLocator).toBeVisible({ timeout: 10000 });
});

But('user should stay on Professional Details page', async function () {
  expect(this.page.url().toLowerCase()).toContain('professionaldetails');
});

// [Prof_M3_S10A_TC08] Negative Parameterized: Unsupported resume file format error
When('user uploads unsupported resume file {string}', async function (fileName) {
  await this.pdAction.uploadResumeFile(fileName);
});

Then('resume format error {string} should appear', async function (expectedMessage) {
  const errLocator = this.pdAction.po.getErrorMessage(expectedMessage);
  await expect(errLocator).toBeVisible({ timeout: 10000 });
});

But('invalid resume file should keep user on Professional Details page', async function () {
  expect(this.page.url().toLowerCase()).toContain('professionaldetails');
});
