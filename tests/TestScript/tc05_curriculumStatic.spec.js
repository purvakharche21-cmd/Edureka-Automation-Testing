const { test, expect } = require('@playwright/test');
const LoginActions = require('../PageAction/CourseDetails/LoginActions');
const HomeActions = require('../PageAction/CourseDetails/HomeActions');
const AllCoursesActions = require('../PageAction/HomePage/AllCoursesActions');
const CourseDetailsActions = require('../PageAction/CourseDetails/CourseDetailsActions');
const CurriculumActions = require('../PageAction/CourseDetails/CurriculumActions');
const TestDataReader = require('../../utils/testDataReader');

test.describe('TC05 - Static UI Elements & URL Verification (TDD)', () => {
  test('Verify visibility of navigation, course details, modal controls, and URLs', async ({ page }) => {
    const loginActions = new LoginActions(page);
    const homeActions = new HomeActions(page);
    const allCoursesActions = new AllCoursesActions(page);

    await loginActions.openLoginPage();
    if (!(await homeActions.isUserLoggedIn())) {
      await loginActions.login();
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
  });
});
