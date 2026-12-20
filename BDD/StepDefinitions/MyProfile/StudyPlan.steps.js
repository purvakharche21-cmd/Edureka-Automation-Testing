const path = require('path');
const { Given, When, Then } = require('@cucumber/cucumber');
const But = Then;
const { expect } = require('@playwright/test');

const StudyPlanPageAction = require('../../../tests/PageAction/MyProfile/StudyPlanPageAction');
const DataReader = require('../../../utils/DataReader');

// ==================================================
// 1. COMMON BACKGROUND - NAVIGATION
// ==================================================

Given('user opens Study Plan page from My Profile', async function () {
  this.spAction = new StudyPlanPageAction(this.page);
  this.expectedStudyDays = [];
  await this.spAction.openMyProfile();
  await this.spAction.clickStudyPlanEdit();
  await this.spAction.keepSingleStudyRow();
});

// ==================================================
// 2. STATIC UI, ROW MANAGEMENT & DROPDOWN STEPS
// ==================================================

// [Prof_M3_S8_TC01] Static UI: Study Plan controls visibility
Then(
  'Study Plan heading, Day, From, To dropdowns, Add another day, Back, and Save and Continue controls should be visible',
  async function () {
    await this.spAction.verifyStudyPlanControls();
  }
);

// [Prof_M3_S8_TC03] & [Prof_M3_S8_TC05] Static: Add and delete study-day rows
When('user notes the current number of study-day rows', async function () {
  this.initialRowCount = await this.spAction.getStudyDayRows();
});

When('user clicks Add another day in the week', async function () {
  await this.spAction.clickAddAnotherDay();
});

When('user clicks Add another day in the week {int} times', async function (times) {
  for (let i = 0; i < times; i++) {
    await this.spAction.clickAddAnotherDay();
  }
});

Then(
  'a new study-day row should be added dynamically with Day, From, To, and delete controls',
  async function () {
    const newCount = await this.spAction.getStudyDayRows();
    expect(newCount).toBe(this.initialRowCount + 1);
    await this.spAction.verifyRowControls(newCount - 1);
  }
);

When('user deletes the newly added study-day row', async function () {
  await this.spAction.deleteStudyDayRow();
  if (Array.isArray(this.expectedStudyDays) && this.expectedStudyDays.length > 1) {
    this.expectedStudyDays.pop();
  }
});

When('user deletes study-day row {int}', async function (rowNumber) {
  await this.spAction.deleteStudyDayRow(rowNumber - 1);
  if (Array.isArray(this.expectedStudyDays)) {
    this.expectedStudyDays.splice(rowNumber - 1, 1);
  }
});

Then(
  'the extra study-day row should be removed without affecting the original row',
  async function () {
    await this.spAction.verifyStudyPlanRows(this.initialRowCount);
    await this.spAction.verifyStudyPlanControls();
  }
);

Then('{int} study-day rows should be displayed', async function (expectedCount) {
  await this.spAction.verifyStudyPlanRows(expectedCount);
});

Then(
  '{int} study-day rows should be displayed with independent Day, From, To, and delete controls',
  async function (expectedCount) {
    await this.spAction.verifyStudyPlanRows(expectedCount);
    for (let i = 0; i < expectedCount; i++) {
      await this.spAction.verifyRowControls(i);
    }
  }
);

When('user opens the Day dropdown on study-day row {int}', async function (rowNumber) {
  this.displayedWeekdays = await this.spAction.openDayDropdownAndVerifyWeekdays(rowNumber - 1);
});

Then('available weekday options should be displayed', async function () {
  expect(this.displayedWeekdays.length).toBeGreaterThanOrEqual(6);
});

When(
  'user sets study-day row {int} to {string} from {string} to {string}',
  async function (rowNumber, day, fromTime, toTime) {
    await this.spAction.setStudyRow(rowNumber - 1, day, fromTime, toTime);
    this.expectedStudyDays[rowNumber - 1] = { day, from: fromTime, to: toTime };
  }
);

Then(
  'study-day row {int} should display day {string}, From {string}, and To {string}',
  async function (rowNumber, day, fromTime, toTime) {
    await this.spAction.verifyRowValues(rowNumber - 1, day, fromTime, toTime);
  }
);

// ==================================================
// 3. PARAMETERIZED & NAVIGATION STEPS
// ==================================================

// [Prof_M3_S8_TC07] & [Prof_M3_S8_TC08] Parameterized / Static: Set single-row schedule & navigation
When(
  'user sets study schedule for {string} from {string} to {string}',
  async function (day, fromTime, toTime) {
    await this.spAction.keepSingleStudyRow();
    await this.spAction.setStudyRow(0, day, fromTime, toTime);
    this.expectedStudyDays = [{ day, from: fromTime, to: toTime }];
  }
);

// [Prof_M3_S8_TC06] Static: Click Back button to navigate to Step 2 Learning Goals
When('user clicks Back on Study Plan', async function () {
  await this.spAction.clickBack();
});

When('user clicks Save and Continue on Study Plan', async function () {
  await this.spAction.clickSaveAndContinue();
});

Then('user should navigate back to Step 2 Learning Goals', async function () {
  await this.spAction.verifyNavigationToStep2();
});

// [Prof_M3_S8_TC02] Positive Parameterized: Save and verify return to Personalize My Profile
Then('Study Plan should save and return to Personalize My Profile page', async function () {
  await this.spAction.verifySavedAndReturnedToPersonalize(this.expectedStudyDays);
});

Then('step {string} should be highlighted as the active step', async function (stepLabel) {
  await this.spAction.verifyCurrentStep(stepLabel);
});

// ==================================================
// 4. DATA-DRIVEN STEPS (JS PROVIDER, JSON, EXCEL)
// ==================================================

async function executeMultiDayDatasets(spAction, datasets, captureStepFn) {
  const results = [];
  for (let i = 0; i < datasets.length; i++) {
    const dataset = datasets[i];
    await spAction.resetToStudyPlan();

    for (let rowIdx = 1; rowIdx < dataset.days.length; rowIdx++) {
      await spAction.clickAddAnotherDay();
    }

    for (let rowIdx = 0; rowIdx < dataset.days.length; rowIdx++) {
      const entry = dataset.days[rowIdx];
      await spAction.setStudyRow(rowIdx, entry.day, entry.from, entry.to);
    }

    await spAction.clickSaveAndContinue();
    await spAction.verifySavedAndReturnedToPersonalize(dataset.days);
    if (typeof captureStepFn === 'function') {
      await captureStepFn('Row', i + 1);
    }
    results.push({ name: dataset.name, passed: true });
  }
  return results;
}

When(
  'user saves multi-day study schedules from JavaScript provider {string}',
  async function (providerFileName) {
    const providerPath = path.resolve(__dirname, '../../../tests/TestData', providerFileName);
    const { getValidStudyPlanDatasets } = require(providerPath);
    const datasets = getValidStudyPlanDatasets();
    this.jsProviderResults = await executeMultiDayDatasets(this.spAction, datasets, this.captureStepEvidence);
  }
);

Then('all multi-day datasets should save and return to Personalize My Profile page', async function () {
  expect(this.jsProviderResults.length).toBeGreaterThan(0);
  for (const res of this.jsProviderResults) {
    expect(res.passed).toBe(true);
  }
});

// [Prof_M3_S8_TC04] Data-Driven (JSON): Save schedules from JSON
When('user saves study schedules from JSON file {string}', async function (fileName) {
  const jsonData = DataReader.readJsonData(fileName);
  const schedules = Array.isArray(jsonData) ? jsonData : jsonData.validSchedules || [];
  this.spJsonResults = await executeMultiDayDatasets(this.spAction, schedules, this.captureStepEvidence);
});

Then('all Study Plan JSON schedules should save and return to Personalize My Profile page', async function () {
  expect(this.spJsonResults.length).toBeGreaterThan(0);
  for (const res of this.spJsonResults) {
    expect(res.passed).toBe(true);
  }
});

// [Prof_M3_S8_TC04_DT] Data-Driven (DataTable): Save multi-day schedules from Gherkin table
When('user saves multi-day study schedules using table data', async function (dataTable) {
  const rows = dataTable.hashes();
  const datasets = rows.map((row, idx) => {
    const days = [
      { day: row.day1, from: row.from1, to: row.to1 },
      { day: row.day2, from: row.from2, to: row.to2 },
    ];
    if (row.day3 && row.day3.trim()) {
      days.push({ day: row.day3.trim(), from: row.from3.trim(), to: row.to3.trim() });
    }
    return { name: `DataTable Row ${idx + 1}`, days };
  });
  this.spTableResults = await executeMultiDayDatasets(this.spAction, datasets, this.captureStepEvidence);
});

Then('all DataTable Study Plan schedules should save and display on Personalize My Profile page', async function () {
  expect(this.spTableResults.length).toBeGreaterThan(0);
  for (const res of this.spTableResults) {
    expect(res.passed).toBe(true);
  }
});

// [Prof_M3_S8_TC09] Negative Data-Driven (Excel): Invalid intervals from Excel sheet
When(
  'user tests invalid study schedules from Excel file {string} and sheet {string}',
  async function (filePath, sheetName) {
    const excelRows = DataReader.readExcelData(filePath, sheetName);
  this.spExcelTotal = excelRows.length;
  this.spExcelMatched = 0;

  for (let i = 0; i < excelRows.length; i++) {
    const row = excelRows[i];
    const day = row.Day || row.day;
    const fromTime = row.From || row.fromTime;
    const toTime = row.To || row.toTime;

    await this.spAction.resetToStudyPlan();
    await this.spAction.setStudyRow(0, day, fromTime, toTime);
    await this.spAction.clickSaveAndContinue();

    const expectedError = `Invalid Start and End Intervals. check for ${day}`;
    await this.spAction.verifyStudyPlanError(expectedError);
    await this.spAction.verifyRemainsOnStudyPlan();
    await this.captureStepEvidence?.('Validation', i + 1);

    this.spExcelMatched++;
  }
});

Then('day-wise interval error should appear for every Study Plan Excel row', async function () {
  expect(this.spExcelMatched).toBe(this.spExcelTotal);
  expect(this.spExcelTotal).toBeGreaterThan(0);
});

// ==================================================
// 5. NEGATIVE VALIDATION STEPS
// ==================================================

// [Prof_M3_S8_TC07] & [Prof_M3_S8_TC08] Negative Static / Parameterized Assertions
Then('study plan error {string} should appear', async function (expectedMessage) {
  await this.spAction.verifyStudyPlanError(expectedMessage);
});

But('user should remain on Step 3 Study Plan', async function () {
  await this.spAction.verifyRemainsOnStudyPlan();
});
