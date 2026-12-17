const { test, expect } = require('@playwright/test');
const LoginActions = require('../PageAction/CourseDetails/LoginActions');
const HomeActions = require('../PageAction/CourseDetails/HomeActions');
const AllCoursesActions = require('../PageAction/HomePage/AllCoursesActions');
const CourseDetailsActions = require('../PageAction/CourseDetails/CourseDetailsActions');
const CurriculumActions = require('../PageAction/CourseDetails/CurriculumActions');
const TestDataReader = require('../../utils/testDataReader');

test.describe('TC02 - Curriculum Download Positive Flow (TDD)', () => {
  test('Verify successful curriculum download with valid email and phone number', async ({ page }) => {
    const loginActions = new LoginActions(page);
    const homeActions = new HomeActions(page);
    const allCoursesActions = new AllCoursesActions(page);

    await loginActions.openLoginPage();
    if (!(await homeActions.isUserLoggedIn())) {
      await loginActions.login();
    }
    await homeActions.verifyHomePage();

    await homeActions.clickAllCoursesTab();
    await allCoursesActions.selectArtificialIntelligence();

    let activePage = page;
    if (await allCoursesActions.isViewCourseDetailsVisible()) {
      activePage = await allCoursesActions.clickViewCourseDetails();
    } else {
      await allCoursesActions.selectGenAiMasterProgram();
      activePage = await allCoursesActions.clickViewCourseDetails();
    }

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

    const downloadResult = await curriculumActions.submitAndVerifyDownload(validRecord.recordId);
    curriculumActions.verifyCurriculumUrlValue(downloadResult.url);
    await courseDetailsActions.verifyCourseDetailsUrl();

    expect(downloadResult.fileExists).toBe(true);
    expect(downloadResult.fileSize).toBeGreaterThan(0);
    expect(downloadResult.isPdf).toBe(true);
  });
});
