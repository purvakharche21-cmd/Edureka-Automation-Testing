const { test, expect } = require('@playwright/test');
const LoginActions = require('../PageAction/CourseDetails/LoginActions');
const HomeActions = require('../PageAction/CourseDetails/HomeActions');
const AllCoursesActions = require('../PageAction/HomePage/AllCoursesActions');
const CourseDetailsActions = require('../PageAction/CourseDetails/CourseDetailsActions');
const CurriculumActions = require('../PageAction/CourseDetails/CurriculumActions');
const TestDataReader = require('../../utils/testDataReader');
const config = require('../../utils/config');
const Logger = require('../../utils/logger');

let sharedStorageState;

async function navigateToGenAiDetails(page) {
  const homeActions = new HomeActions(page);
  const allCoursesActions = new AllCoursesActions(page);

  await homeActions.clickAllCoursesTab();
  await allCoursesActions.selectArtificialIntelligence();

  if (await allCoursesActions.isViewCourseDetailsVisible()) {
    return allCoursesActions.clickViewCourseDetails();
  }
  await allCoursesActions.selectGenAiMasterProgram();
  return allCoursesActions.clickViewCourseDetails();
}

const loginRecords = TestDataReader.loadLoginExcelData('tests/TestData/loginData.xlsx');

test.describe('Edureka End-to-End Curriculum Download and Validation (TDD E2E)', () => {
  test('TC1 - Log in and log out using Excel credentials', async ({ browser }) => {
    const context = await browser.newContext({
      acceptDownloads: true,
      viewport: config.browser.viewport
    });
    const page = await context.newPage();

    try {
      const loginActions = new LoginActions(page);
      const homeActions = new HomeActions(page);

      await loginActions.openLoginPage();

      for (const record of loginRecords) {
        await loginActions.login(record.email, record.password);

        if (record.expected === 'valid') {
          await loginActions.verifyLoggedInUserVisible();
          await homeActions.verifyHomePage();
          await loginActions.logout();
        } else {
          await loginActions.verifyInvalidLoginError('Sign In Failed. Invalid login credentials.');
          await loginActions.closeLoginModalIfOpen();
        }
      }

      expect(await homeActions.isAllCoursesTabVisible()).toBe(true);
    } finally {
      await context.close();
    }
  });

  test('TC2 - Check visibility of all course elements, form fields, and URLs', async ({ browser }) => {
    const context = await browser.newContext({
      acceptDownloads: true,
      viewport: config.browser.viewport,
      storageState: sharedStorageState
    });
    const page = await context.newPage();

    try {
      const loginActions = new LoginActions(page);
      const homeActions = new HomeActions(page);
      const allCoursesActions = new AllCoursesActions(page);

      await loginActions.openLoginPage();
      if (!(await homeActions.isUserLoggedIn())) {
        await loginActions.login(config.credentials.email, config.credentials.password);
        sharedStorageState = await context.storageState();
      }
      await homeActions.verifyHomePage();
      expect(await homeActions.isAllCoursesTabVisible()).toBe(true);

      await homeActions.clickAllCoursesTab();
      expect(await allCoursesActions.isArtificialIntelligenceVisible()).toBe(true);

      await allCoursesActions.selectArtificialIntelligence();
      expect(await allCoursesActions.isGenAiMasterProgramVisible()).toBe(true);
      expect(await allCoursesActions.isViewCourseDetailsVisible()).toBe(true);

      const activePage = await allCoursesActions.clickViewCourseDetails();
      const courseDetailsActions = new CourseDetailsActions(activePage);
      const curriculumActions = new CurriculumActions(activePage);

      await courseDetailsActions.verifyCourseDetailsUrl();
      expect(await courseDetailsActions.isDownloadCurriculumVisible()).toBe(true);

      const href = await curriculumActions.getCurriculumLinkHrefIfPresent();
      if (href) {
        expect(href.includes('download_curriculum') || href.includes('3376')).toBe(true);
      }

      await courseDetailsActions.clickDownloadCurriculum();
      expect(await curriculumActions.isEmailFieldVisible()).toBe(true);
      expect(await curriculumActions.isPhoneFieldVisible()).toBe(true);
      expect(await curriculumActions.isStartDownloadVisible()).toBe(true);

      const validRecord = TestDataReader.getFirstValidRecord();
      await curriculumActions.fillDownloadForm(
        validRecord.email,
        validRecord.mobileNo || validRecord.phone
      );
      await curriculumActions.clickStartDownload();

      expect(await curriculumActions.isPricingAndDiscountsVisible()).toBe(true);
      expect(await curriculumActions.isSubmitButtonVisible()).toBe(true);
    } finally {
      await context.close();
    }
  });

  test('TC3 - Download the Generative AI curriculum with valid details', async ({ browser }) => {
    const context = await browser.newContext({
      acceptDownloads: true,
      viewport: config.browser.viewport,
      storageState: sharedStorageState
    });
    const page = await context.newPage();

    try {
      const homeActions = new HomeActions(page);
      await homeActions.navigateTo(config.baseUrl);
      await homeActions.verifyHomePage();

      const activePage = await navigateToGenAiDetails(page);
      const courseDetailsActions = new CourseDetailsActions(activePage);
      const curriculumActions = new CurriculumActions(activePage);

      await courseDetailsActions.verifyCourseDetailsUrl();
      await courseDetailsActions.clickDownloadCurriculum();

      const validRecord = TestDataReader.getFirstValidRecord();
      await curriculumActions.fillDownloadForm(
        validRecord.email,
        validRecord.mobileNo || validRecord.phone
      );
      await curriculumActions.clickStartDownload();
      await curriculumActions.selectPricingAndDiscounts();

      const downloadResult = await curriculumActions.submitAndVerifyDownload('TC3_e2e');
      curriculumActions.verifyCurriculumUrlValue(downloadResult.url);
      await courseDetailsActions.verifyCourseDetailsUrl();

      expect(downloadResult.fileExists).toBe(true);
      expect(downloadResult.fileSize).toBeGreaterThan(0);
      expect(downloadResult.isPdf).toBe(true);
    } finally {
      await context.close();
    }
  });

  test('TC4 - Prevent curriculum download when mobile number has letters', async ({ browser }) => {
    const context = await browser.newContext({
      acceptDownloads: true,
      viewport: config.browser.viewport,
      storageState: sharedStorageState
    });
    const page = await context.newPage();

    try {
      const homeActions = new HomeActions(page);
      await homeActions.navigateTo(config.baseUrl);
      await homeActions.verifyHomePage();

      const activePage = await navigateToGenAiDetails(page);
      const courseDetailsActions = new CourseDetailsActions(activePage);
      const curriculumActions = new CurriculumActions(activePage);

      await courseDetailsActions.verifyCourseDetailsUrl();
      await courseDetailsActions.clickDownloadCurriculum();

      await curriculumActions.fillDownloadForm('qa.negative.test@example.com', 'ABCDFGHJKO');
      await curriculumActions.clickStartDownload();

      await curriculumActions.verifyValidationMessage('Only numeric values are allowed.');
      await curriculumActions.verifyCannotProceedWithInvalidInput();

      await activePage.close();
      expect(activePage.isClosed()).toBe(true);
    } finally {
      await context.close();
    }
  });

  test.afterAll(async () => {
    sharedStorageState = undefined;
    Logger.info('[TDD E2E] All curriculum validations completed and session closed.');
  });
});
