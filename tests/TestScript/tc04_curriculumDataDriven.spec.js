const { test, expect } = require('@playwright/test');
const LoginActions = require('../PageAction/CourseDetails/LoginActions');
const HomeActions = require('../PageAction/CourseDetails/HomeActions');
const CourseDetailsActions = require('../PageAction/CourseDetails/CourseDetailsActions');
const CurriculumActions = require('../PageAction/CourseDetails/CurriculumActions');
const config = require('../../utils/config');
const TestDataReader = require('../../utils/testDataReader');
const Logger = require('../../utils/logger');

const records = TestDataReader.loadTestData();
const COURSE_DETAILS_URL = config.expectedUrls.courseDetailsFull;

let sharedStorageState;

test.describe('TC04 - Curriculum Download Data-Driven Tests (TDD)', () => {
  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext({ acceptDownloads: true, viewport: config.browser.viewport });
    const page = await context.newPage();
    try {
      const loginActions = new LoginActions(page);
      const homeActions = new HomeActions(page);
      await loginActions.openLoginPage();
      await loginActions.login();
      await homeActions.verifyHomePage();
      sharedStorageState = await context.storageState();
    } finally {
      await context.close();
    }
  });

  for (const record of records) {
    const mobileNo = record.mobileNo || record.phone;
    test(`${record.recordId}: Validate curriculum download with "${record.email}" and "${mobileNo}"`, async ({ browser }) => {
      const context = await browser.newContext({
        acceptDownloads: true,
        viewport: config.browser.viewport,
        storageState: sharedStorageState
      });
      const page = await context.newPage();

      try {
        const courseDetailsActions = new CourseDetailsActions(page);
        const curriculumActions = new CurriculumActions(page);

        await courseDetailsActions.navigateTo(COURSE_DETAILS_URL);
        await courseDetailsActions.verifyCourseDetailsUrl();

        await courseDetailsActions.clickDownloadCurriculum();
        await curriculumActions.fillDownloadForm(record.email, mobileNo);
        await curriculumActions.clickStartDownload();

        const downloadResult = await curriculumActions.verifyCurriculumDownloadBehavior(
          record.email,
          mobileNo,
          record.recordId
        );

        if (record.expectedOutcome === 'valid') {
          expect(downloadResult).not.toBeNull();
          expect(downloadResult.fileExists).toBe(true);
          expect(downloadResult.fileSize).toBeGreaterThan(0);
          expect(downloadResult.isPdf).toBe(true);
        } else {
          expect(downloadResult).toBeNull();
        }

      await curriculumActions.returnToCourseDetailsPage(COURSE_DETAILS_URL);
      await courseDetailsActions.verifyCourseDetailsUrl();
      Logger.info(`[TDD DATA-DRIVEN PASS] ${record.recordId} completed and returned to course page.`);
      } finally {
        await context.close();
      }
    });
  }

  test.afterAll(async () => {
    sharedStorageState = undefined;
    Logger.info('[TDD DATA-DRIVEN] All curriculum download validations completed and session closed.');
  });
});
