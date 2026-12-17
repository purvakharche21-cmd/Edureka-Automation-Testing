const assert = require('assert');
const { When, Then } = require('@cucumber/cucumber');
const TestDataReader = require('../../../utils/testDataReader');
const Logger = require('../../../utils/logger');

When('the user opens "Advanced Certification in Agentic AI Engineering"', async function () {
  const activePage = await this.allCoursesActions.openAgenticAiCourse();
  this.switchToPage(activePage);
});

Then(
  'the Advanced Certification in Agentic AI Engineering course page should be displayed',
  async function () {
    await this.courseEnrollmentActions.verifyCoursePageDisplayed();
  }
);

When('the user clicks on "Enroll Now"', async function () {
  await this.courseEnrollmentActions.openCourseInGuestSessionAndClickEnrollNow(this);
});

Then('the "Please confirm your details" form should be displayed', async function () {
  await this.courseEnrollmentActions.verifyConfirmDetailsFormDisplayed();
});

When(
  'the user submits enrollment details from Excel for test case {string}',
  async function (testCaseId) {
    const record = TestDataReader.getEnrollmentRecordById(testCaseId);
    this.currentEnrollmentRecord = record;
    this.lastEnrollmentSubmitResult =
      await this.courseEnrollmentActions.submitEnrollmentDetails(record);
  }
);

Then('the enrollment details should be accepted successfully', async function () {
  await this.courseEnrollmentActions.verifyEnrollmentAccepted(this.lastEnrollmentSubmitResult);
  await this.attach(
    JSON.stringify(
      {
        enrollmentRecord: this.currentEnrollmentRecord || {},
        paymentUrl: this.courseEnrollmentActions.getCurrentUrl(),
        status: 'Pass'
      },
      null,
      2
    ),
    'application/json'
  );
});

Then(
  'the enrollment validation message from Excel should be displayed for test case {string}',
  async function (testCaseId) {
    const record = TestDataReader.getEnrollmentRecordById(testCaseId);
    const actualMessage = await this.courseEnrollmentActions.verifyEnrollmentValidationMessage(
      record.expectedMessage
    );
    await this.attach(
      JSON.stringify(
        {
          testCaseId: record.testCaseId,
          email: record.email,
          mobile: record.mobile,
          expectedMessage: record.expectedMessage,
          actualMessage,
          status: 'Pass'
        },
        null,
        2
      ),
      'application/json'
    );
  }
);

Then('the user should remain on the enrollment details form', async function () {
  await this.courseEnrollmentActions.verifyRemainsOnEnrollmentDetailsForm();
});

Then('the user should not proceed to the payment page', async function () {
  await this.courseEnrollmentActions.verifyNotOnPaymentPage();
});

When('the user proceeds through the course enrollment workflow', async function () {
  await this.courseEnrollmentActions.verifyPaymentPageLoaded();
  this.paymentUrl = this.courseEnrollmentActions.getCurrentUrl();
});

Then('the "2. Batch Selection & Offers" section should be displayed', async function () {
  await this.courseEnrollmentActions.verifyBatchSelectionSectionDisplayed();
});

Then('the Edureka payment page should be loaded and visible', async function () {
  await this.courseEnrollmentActions.verifyPaymentPageLoaded();
  this.paymentUrl = this.courseEnrollmentActions.getCurrentUrl();
});

When('the user expands the coupon section', async function () {
  await this.courseEnrollmentActions.expandCouponSection();
});

When(
  'the user applies the coupon code from JSON for test case {string}',
  async function (testCaseId) {
    const couponRecord = TestDataReader.getCouponRecordById(testCaseId);
    this.currentCouponRecord = couponRecord;
    await this.courseEnrollmentActions.applyCouponCode(couponRecord.couponCode);
  }
);

Then(
  'the coupon validation message from JSON should be displayed for test case {string}',
  async function (testCaseId) {
    const couponRecord = TestDataReader.getCouponRecordById(testCaseId);
    const actualMessage = await this.courseEnrollmentActions.verifyCouponValidationMessage(
      couponRecord.expectedMessage
    );
    this.couponResult = {
      testCaseId: couponRecord.testCaseId,
      scenario: couponRecord.scenario,
      couponCode: couponRecord.couponCode,
      paymentUrl: this.paymentUrl || this.courseEnrollmentActions.getCurrentUrl(),
      expectedMessage: couponRecord.expectedMessage,
      actualMessage,
      status: 'Pass'
    };
  }
);

Then('the user should not receive a coupon discount', async function () {
  await this.courseEnrollmentActions.verifyNoCouponDiscountApplied();
});

Then(
  'the user captures the coupon validation screenshot {string}',
  async function (fileName) {
    const { screenshotPath, buffer } =
      await this.courseEnrollmentActions.captureCouponScreenshot(fileName);

    await this.attach(buffer, 'image/png');
    await this.attach(
      JSON.stringify(
        {
          enrollmentRecord: this.currentEnrollmentRecord || {},
          couponValidationResult: this.couponResult || {},
          screenshotPath
        },
        null,
        2
      ),
      'application/json'
    );
    Logger.info('Attached Scenario 3 coupon screenshot and execution summary to report.');
  }
);
