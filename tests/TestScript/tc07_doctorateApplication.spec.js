const { test, expect } = require('@playwright/test');
const LoginActions = require('../PageAction/CourseDetails/LoginActions');
const HomeActions = require('../PageAction/CourseDetails/HomeActions');
const AllCoursesActions = require('../PageAction/HomePage/AllCoursesActions');
const DoctorateApplicationActions = require('../PageAction/CourseDetails/DoctorateApplicationActions');
const TestDataReader = require('../../utils/testDataReader');
const config = require('../../utils/config');
const Logger = require('../../utils/logger');

const jsonRecords = TestDataReader.loadDoctorateTestData('JSON');
const excelRecords = TestDataReader.loadDoctorateTestData('Excel');

let sharedStorageState;

async function openDoctorateApplicationForm(page, context) {
  const loginActions = new LoginActions(page);
  const homeActions = new HomeActions(page);
  const allCoursesActions = new AllCoursesActions(page);

  await loginActions.openLoginPage();
  if (!sharedStorageState) {
    await loginActions.login(config.credentials.email, config.credentials.password);
    sharedStorageState = await context.storageState();
  }
  await homeActions.verifyHomePage();

  await homeActions.clickAllCoursesTab();
  await allCoursesActions.selectOnlineDoctorateProgram();
  const activePage = await allCoursesActions.openEuropeanGlobalMsProgram();

  const doctorateActions = new DoctorateApplicationActions(activePage);
  await doctorateActions.verifyDoctorateCoursePage();
  await doctorateActions.clickApplyNow();
  await doctorateActions.verifyApplicationFormDisplayed();
  return { activePage, doctorateActions };
}

async function runDataDrivenBatch(browser, sourceLabel, records) {
  const context = await browser.newContext({
    viewport: config.browser.viewport,
    storageState: sharedStorageState
  });
  const page = await context.newPage();
  const results = [];

  try {
    const { doctorateActions } = await openDoctorateApplicationForm(page, context);

    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      if (i > 0) {
        await doctorateActions.reopenApplicationFormIfNeeded();
      }
      try {
        const res = await doctorateActions.executeApplicationWorkflow(record);
        results.push({ ...record, status: 'PASSED', actualResult: res.actualResult });
        Logger.info(`[TDD ${sourceLabel} PASS] ${record.testCaseId}: ${res.actualResult}`);
      } catch (err) {
        results.push({ ...record, status: 'FAILED', actualResult: err.message });
        Logger.error(`[TDD ${sourceLabel} FAIL] ${record.testCaseId}: ${err.message}`);
      }
    }
  } finally {
    await context.close();
  }

  return results;
}

test.describe('TC07 - Edureka Online Doctorate Application Form (TDD Data-Driven)', () => {
  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext({ viewport: config.browser.viewport });
    const page = await context.newPage();
    try {
      const loginActions = new LoginActions(page);
      const homeActions = new HomeActions(page);
      await loginActions.openLoginPage();
      await loginActions.login(config.credentials.email, config.credentials.password);
      await homeActions.verifyHomePage();
      sharedStorageState = await context.storageState();
    } finally {
      await context.close();
    }
  });

  test('Execute all 5 Doctorate application records from JSON file', async ({ browser }) => {
    test.setTimeout(180000);
    const results = await runDataDrivenBatch(browser, 'JSON', jsonRecords);
    const failures = results.filter((r) => r.status !== 'PASSED');
    expect(
      failures,
      `JSON failures: ${failures.map((f) => `${f.testCaseId}: ${f.actualResult}`).join(' | ')}`
    ).toEqual([]);
  });

  test('Execute all 5 Doctorate application records from Excel workbook', async ({ browser }) => {
    test.setTimeout(180000);
    const results = await runDataDrivenBatch(browser, 'EXCEL', excelRecords);
    const failures = results.filter((r) => r.status !== 'PASSED');
    expect(
      failures,
      `Excel failures: ${failures.map((f) => `${f.testCaseId}: ${f.actualResult}`).join(' | ')}`
    ).toEqual([]);
  });

  test('Additional Negative - Invalid name "TestUser@1234" and close application form with X button', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: config.browser.viewport,
      storageState: sharedStorageState
    });
    const page = await context.newPage();
    try {
      const { doctorateActions } = await openDoctorateApplicationForm(page, context);
      await doctorateActions.fillApplicationForm({
        name: 'TestUser@1234',
        email: 'qa.user@example.com',
        mobile: '2025550100',
        qualification: "Bachelor's",
        experience: '0-1 Years'
      });
      await doctorateActions.clickSubmit();
      await doctorateActions.verifyValidationMessage('Please enter a valid name');
      await doctorateActions.closeApplicationForm();
      await doctorateActions.verifyApplicationFormClosed();
    } finally {
      await context.close();
    }
  });

  test.afterAll(async () => {
    sharedStorageState = undefined;
  });
});
