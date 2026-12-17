const assert = require('assert');
const { Given, When, Then } = require('@cucumber/cucumber');
const TestDataReader = require('../../../utils/testDataReader');
const Logger = require('../../../utils/logger');

async function ensureLoggedIn(world) {
  if (world.isAuthenticatedSession) {
    await world.homeActions.ensureOnHomePage();
    Logger.info('Reusing authenticated session for Doctorate scenario.');
    return;
  }

  let email = world.config.credentials.email;
  let password = world.config.credentials.password;

  if (!email || !password) {
    const loginRecords = TestDataReader.loadLoginExcelData();
    const validRecord = loginRecords.find((r) => r.expected === 'valid') || loginRecords[0];
    if (validRecord) {
      email = validRecord.email;
      password = validRecord.password;
    }
  }

  await world.loginActions.openLoginPage();
  await world.loginActions.login(email, password);
  if (typeof world.saveAuthState === 'function') {
    await world.saveAuthState();
  }
  await world.homeActions.verifyHomePage();
}

async function navigateToDoctorateForm(world) {
  await world.doctorateApplicationActions.navigateTo(
    world.config.expectedUrls.doctorateProgramBase
  );
  await world.doctorateApplicationActions.verifyDoctorateCoursePage();
  await world.doctorateApplicationActions.clickApplyNow();
  await world.doctorateApplicationActions.verifyApplicationFormDisplayed();
}

Given('the user is logged into Edureka using configured credentials', async function () {
  await ensureLoggedIn(this);
});

When('the user selects "Online Doctorate Program"', async function () {
  await this.allCoursesActions.selectOnlineDoctorateProgram();
});

When('the user opens "European Global MS in Data Science and AI"', async function () {
  const activePage = await this.allCoursesActions.openEuropeanGlobalMsProgram();
  this.switchToPage(activePage);
  await this.doctorateApplicationActions.verifyDoctorateCoursePage();
});

When('the user clicks on "Apply Now"', async function () {
  if (this.page && this.page.url().includes('ms-data-science-pgp-gen-ai-ml-birchwood')) {
    await this.integratedMSApplicationActions.clickApplyNowSubmit();
    return;
  }
  await this.doctorateApplicationActions.clickApplyNow();
});

Then('the Doctorate application form should be displayed', async function () {
  await this.doctorateApplicationActions.verifyApplicationFormDisplayed();
});

Given(
  'the user navigates to the European Global MS in Data Science and AI application form',
  async function () {
    await navigateToDoctorateForm(this);
  }
);

When('the user enters Doctorate application details:', async function (dataTable) {
  const rows = dataTable.hashes();
  assert.ok(rows.length > 0, 'Expected at least one row in Doctorate details DataTable.');
  await this.doctorateApplicationActions.fillApplicationForm(rows[0]);
});

When(
  'the user fills the Doctorate application form with {string}, {string}, {string}, {string}, and {string}',
  async function (name, email, mobile, qualification, experience) {
    await this.doctorateApplicationActions.fillApplicationForm({
      name,
      email,
      mobile,
      qualification,
      experience
    });
  }
);

When('the user enters {string} as the applicant name', async function (name) {
  await this.doctorateApplicationActions.enterName(name);
});

When('the user enters the remaining Doctorate application details:', async function (dataTable) {
  const rows = dataTable.hashes();
  assert.ok(rows.length > 0, 'Expected remaining details row in DataTable.');
  const row = rows[0];
  await this.doctorateApplicationActions.enterEmail(row.Email ?? row.email ?? '');
  await this.doctorateApplicationActions.enterMobile(row.Mobile ?? row.mobile ?? '');
  await this.doctorateApplicationActions.selectQualification(
    row.Qualification ?? row.qualification ?? ''
  );
  await this.doctorateApplicationActions.selectExperience(
    row.Experience ?? row.experience ?? ''
  );
});

When('the user submits the Doctorate application form', async function () {
  await this.doctorateApplicationActions.clickSubmit();
});

Then(
  'the application success message {string} should be displayed',
  async function (expectedMessage) {
    await this.doctorateApplicationActions.verifySuccessMessage(expectedMessage);
  }
);

Then('the application success message should not be displayed', async function () {
  await this.doctorateApplicationActions.verifySuccessMessageNotDisplayed();
});

Then(
  'the application validation message {string} should be displayed',
  async function (expectedMessage) {
    await this.doctorateApplicationActions.verifyValidationMessage(expectedMessage);
  }
);

Then(
  'the Doctorate application outcome for {string} with email {string} should match {string}',
  async function (testCaseId, email, expectedResult) {
    const outcome = await this.doctorateApplicationActions.verifyExpectedOutcome({
      testCaseId,
      email,
      expectedResult
    });
    await this.attach(JSON.stringify(outcome, null, 2), 'application/json');
  }
);

When(
  'the user executes all Doctorate application records from {string} data source',
  { timeout: 180000 },
  async function (source) {
    const records = TestDataReader.loadDoctorateTestData(source);
    this.doctorateResults = [];

    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      if (i > 0) {
        await this.doctorateApplicationActions.reopenApplicationFormIfNeeded();
      }
      try {
        const outcome = await this.doctorateApplicationActions.executeApplicationWorkflow(record);
        this.doctorateResults.push({
          source,
          testCaseId: record.testCaseId,
          scenario: record.scenario,
          expectedResult: record.expectedResult,
          actualResult: outcome.actualResult,
          status: 'PASSED'
        });
      } catch (err) {
        this.doctorateResults.push({
          source,
          testCaseId: record.testCaseId,
          scenario: record.scenario,
          expectedResult: record.expectedResult,
          actualResult: err.message,
          status: 'FAILED'
        });
      }
    }

    await this.attach(JSON.stringify(this.doctorateResults, null, 2), 'application/json');
  }
);

When(
  'the user executes the following Doctorate applications using DataTable:',
  { timeout: 180000 },
  async function (dataTable) {
    const rows = dataTable.hashes();
    this.doctorateResults = [];

    for (let i = 0; i < rows.length; i++) {
      const normalized = TestDataReader.normalizeDoctorateRecord(rows[i], i);
      if (i > 0) {
        await this.doctorateApplicationActions.reopenApplicationFormIfNeeded();
      }
      try {
        const outcome =
          await this.doctorateApplicationActions.executeApplicationWorkflow(normalized);
        this.doctorateResults.push({
          source: 'DataTable',
          testCaseId: normalized.testCaseId,
          scenario: normalized.scenario,
          expectedResult: normalized.expectedResult,
          actualResult: outcome.actualResult,
          status: 'PASSED'
        });
      } catch (err) {
        this.doctorateResults.push({
          source: 'DataTable',
          testCaseId: normalized.testCaseId,
          scenario: normalized.scenario,
          expectedResult: normalized.expectedResult,
          actualResult: err.message,
          status: 'FAILED'
        });
      }
    }

    await this.attach(JSON.stringify(this.doctorateResults, null, 2), 'application/json');
  }
);

When(
  'the user executes Doctorate applications from Excel using DataTable:',
  { timeout: 180000 },
  async function (dataTable) {
    const references = dataTable.hashes();
    const records = TestDataReader.loadDoctorateExcelByCellReferences(references);
    this.doctorateResults = [];

    for (let i = 0; i < records.length; i++) {
      const normalized = records[i];
      if (i > 0) {
        await this.doctorateApplicationActions.reopenApplicationFormIfNeeded();
      }
      try {
        const outcome =
          await this.doctorateApplicationActions.executeApplicationWorkflow(normalized);
        this.doctorateResults.push({
          source: 'ExcelCellReference',
          testCaseId: normalized.testCaseId,
          scenario: normalized.scenario,
          expectedResult: normalized.expectedResult,
          actualResult: outcome.actualResult,
          status: 'PASSED'
        });
      } catch (err) {
        this.doctorateResults.push({
          source: 'ExcelCellReference',
          testCaseId: normalized.testCaseId,
          scenario: normalized.scenario,
          expectedResult: normalized.expectedResult,
          actualResult: err.message,
          status: 'FAILED'
        });
      }
    }

    await this.attach(JSON.stringify(this.doctorateResults, null, 2), 'application/json');
  }
);

Then('all Doctorate data-driven records should match their expected outcomes', async function () {
  assert.ok(
    Array.isArray(this.doctorateResults) && this.doctorateResults.length > 0,
    'No Doctorate data-driven results were recorded.'
  );
  const failures = this.doctorateResults.filter((r) => r.status !== 'PASSED');
  if (failures.length > 0) {
    const summary = failures
      .map((f) => `${f.testCaseId} (${f.scenario}): ${f.actualResult}`)
      .join(' | ');
    assert.fail(`${failures.length} record(s) failed expected outcome check: ${summary}`);
  }
});

When('the user clicks the close X button on the Doctorate application form', async function () {
  await this.doctorateApplicationActions.closeApplicationForm();
});

Then('the Doctorate application form should be closed', async function () {
  await this.doctorateApplicationActions.verifyApplicationFormClosed();
});

Then(
  'the user remains on the European Global MS in Data Science and AI course page',
  async function () {
    await this.doctorateApplicationActions.verifyDoctorateCoursePage();
  }
);
