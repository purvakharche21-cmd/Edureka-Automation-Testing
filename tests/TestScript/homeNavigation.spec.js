// Standalone Playwright POM script covering the same 5 test cases from TS_23
const { test, expect } = require('@playwright/test');
const HomeActions = require('../PageAction/HomePage/HomeActions');
const AllCoursesActions = require('../PageAction/HomePage/AllCoursesActions');
const NavigationTargetActions = require('../PageAction/HomePage/NavigationTargetActions');
const testData = require('../TestData/homeNavigationTestData');

test.describe('TS_23: Verify header navigation menus work correctly', () => {
  test('TC_221 Static - All Courses option is visible in header', async ({ page }) => {
    const home = new HomeActions(page);
    await home.openHomePage();
    expect(await home.isHeaderOptionVisible(testData.staticMenuOption)).toBeTruthy();
  });

  test('TC_225 Parameterized - Clicking All Courses redirects to /all-courses', async ({ page }) => {
    const home = new HomeActions(page);
    const target = new NavigationTargetActions(page);
    await home.openHomePage();
    await home.clickHeaderLink(testData.staticMenuOption);
    const url = await target.verifyUrlContains('/all-courses');
    expect(url).toContain('/all-courses');
  });

  test('TC_227 Dynamic - Resources dropdown opens on click', async ({ page }) => {
    const home = new HomeActions(page);
    await home.openHomePage();
    await home.openDropdownMenu(testData.dropdownMenu);
    const options = await home.getDropdownOptions();
    expect(options.length).toBeGreaterThan(0);
  });

  test('TC_228 Data-Driven - Header links open valid pages', async ({ page }) => {
    const home = new HomeActions(page);
    const target = new NavigationTargetActions(page);
    for (const item of testData.navigationLinks) {
      await home.openHomePage();
      await home.clickHeaderLink(item.name);
      const url = await target.verifyUrlContains(item.slug);
      const status = await target.verifyPageLoadedWithoutError();
      expect(url).toContain(item.slug);
      expect(status.isValid).toBeTruthy();
    }
  });

  test('TC_231 Negative - Invalid 11-digit phone shows error in query form', async ({ page }) => {
    const home = new HomeActions(page);
    const courses = new AllCoursesActions(page);
    await home.openHomePage();
    await home.clickHeaderLink('All Courses');
    await courses.openQueryWidget();
    await courses.submitQueryDetails(
      testData.negativeQueryData.query,
      testData.negativeQueryData.phone,
      testData.negativeQueryData.email
    );
    const errors = await courses.getPhoneValidationError();
    expect(errors).toContain(testData.negativeQueryData.expectedError);
  });
});
