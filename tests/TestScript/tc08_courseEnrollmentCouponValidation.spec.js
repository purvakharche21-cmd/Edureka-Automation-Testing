const { test, expect } = require('@playwright/test');
const LoginActions = require('../PageAction/CourseDetails/LoginActions');
const HomeActions = require('../PageAction/CourseDetails/HomeActions');
const AllCoursesActions = require('../PageAction/HomePage/AllCoursesActions');
const CourseEnrollmentActions = require('../PageAction/CourseDetails/CourseEnrollmentActions');
const TestDataReader = require('../../utils/testDataReader');
const config = require('../../utils/config');

const enrollmentRecords = TestDataReader.loadEnrollmentExcelData();
const couponRecords = TestDataReader.loadCouponJsonData();

async function openCourseModalAsGuest(browser) {
  const context = await browser.newContext({ viewport: config.browser.viewport });
  const page = await context.newPage();
  const enrollmentActions = new CourseEnrollmentActions(page);
  await enrollmentActions.navigateTo(config.expectedUrls.agenticAiCourseBase);
  await enrollmentActions.verifyCoursePageDisplayed();
  await enrollmentActions.clickEnrollNow();
  await enrollmentActions.verifyConfirmDetailsFormDisplayed();
  return { context, page, enrollmentActions };
}

test.describe('TC08 - Course Enrollment & Invalid Coupon Validation (TDD)', () => {
  for (const record of enrollmentRecords) {
    test(`${record.testCaseId} - ${record.scenario}`, async ({ browser }) => {
      test.setTimeout(120000);
      const { context, enrollmentActions } = await openCourseModalAsGuest(browser);
      try {
        const result = await enrollmentActions.submitEnrollmentDetails(record);
        if (record.testType.toLowerCase() === 'positive') {
          await enrollmentActions.verifyEnrollmentAccepted(result);
        } else {
          await enrollmentActions.verifyEnrollmentValidationMessage(record.expectedMessage);
          await enrollmentActions.verifyRemainsOnEnrollmentDetailsForm();
          await enrollmentActions.verifyNotOnPaymentPage();
        }
      } finally {
        await context.close();
      }
    });
  }

  test('TC_COUPON_001 - Reject invalid coupon code on payment page (JSON)', async ({ browser }) => {
    test.setTimeout(150000);
    const context = await browser.newContext({ viewport: config.browser.viewport });
    const page = await context.newPage();
    try {
      const loginActions = new LoginActions(page);
      const homeActions = new HomeActions(page);
      const allCoursesActions = new AllCoursesActions(page);
      await loginActions.openLoginPage();
      await loginActions.login(config.credentials.email, config.credentials.password);
      await homeActions.verifyHomePage();

      await homeActions.clickAllCoursesTab();
      await allCoursesActions.selectArtificialIntelligence();
      const activePage = await allCoursesActions.openAgenticAiCourse();

      const enrollmentActions = new CourseEnrollmentActions(activePage);
      await enrollmentActions.verifyCoursePageDisplayed();
      await enrollmentActions.clickEnrollNow();
      await enrollmentActions.verifyPaymentPageLoaded();
      await enrollmentActions.verifyBatchSelectionSectionDisplayed();

      const coupon = couponRecords[0];
      await enrollmentActions.applyCouponCode(coupon.couponCode);
      const actual = await enrollmentActions.verifyCouponValidationMessage(coupon.expectedMessage);
      expect(actual).toBe(coupon.expectedMessage);
      await enrollmentActions.verifyNoCouponDiscountApplied();
      await enrollmentActions.captureCouponScreenshot('Scenario3_Invalid_Coupon_Validation.png');
    } finally {
      await context.close();
    }
  });
});
