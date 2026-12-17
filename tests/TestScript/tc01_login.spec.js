const { test, expect } = require('@playwright/test');
const LoginActions = require('../PageAction/CourseDetails/LoginActions');
const HomeActions = require('../PageAction/CourseDetails/HomeActions');
const TestDataReader = require('../../utils/testDataReader');

const loginRecords = TestDataReader.loadLoginExcelData('tests/TestData/loginData.xlsx');

test.describe('TC01 - Edureka Application Login & Logout (TDD)', () => {
  test('Verify login and logout across Excel credentials', async ({ page }) => {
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
        const errorText = await loginActions.verifyInvalidLoginError(
          'Sign In Failed. Invalid login credentials.'
        );
        expect(errorText.toLowerCase()).toContain('invalid login credentials');
        await loginActions.closeLoginModalIfOpen();
      }
    }

    expect(await homeActions.isAllCoursesTabVisible()).toBe(true);
  });
});
