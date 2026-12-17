const { test, expect } = require('@playwright/test');
const LoginActions = require('../PageAction/CourseDetails/LoginActions');
const HomeActions = require('../PageAction/CourseDetails/HomeActions');
const AllCoursesActions = require('../PageAction/HomePage/AllCoursesActions');
const CourseDetailsActions = require('../PageAction/CourseDetails/CourseDetailsActions');
const CurriculumActions = require('../PageAction/CourseDetails/CurriculumActions');

test.describe('TC03 - Curriculum Download Negative Validation (TDD)', () => {
  test('Verify phone number validation with alphabetic characters', async ({ page }) => {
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

    await curriculumActions.fillDownloadForm('qa.negative.test@example.com', 'ABCDFGHJKO');
    await curriculumActions.clickStartDownload();

    await curriculumActions.verifyValidationMessage('Only numeric values are allowed.');
    await curriculumActions.verifyCannotProceedWithInvalidInput();
    expect(activePage.url()).not.toContain('download_curriculum/3376');

    await activePage.close();
    expect(activePage.isClosed()).toBe(true);
  });
});
