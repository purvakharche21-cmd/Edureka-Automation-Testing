const { test, expect } = require('@playwright/test');
const FooterActions = require('../PageAction/HomePage/FooterActions');
const instructorData = require('../TestData/instructorFormData.json');

test('Become an Instructor form validates JSON test data', async ({ page }) => {
  const footer = new FooterActions(page);
  await footer.openHomePage();
  await footer.navigateToWorkWithUs();
  await footer.clickFooterLink('Become an Instructor');

  expect(page.url()).toContain('/instructors/add');
  expect(await footer.waitForInstructorForm()).toBeTruthy();

  const records = instructorData.instructorForm;
  expect(records.length).toBe(5);
  const results = [];

  for (const record of records) {
    if (!page.url().includes('/instructors/add')) {
      await page.goto('https://www.edureka.co/instructors/add', {
        waitUntil: 'domcontentloaded',
        timeout: 45000
      });
      await footer.waitForInstructorForm();
    }
    results.push(await footer.submitInstructorRecord(record));
  }

  expect(results.length).toBe(5);
  for (const result of results) {
    if (result.type === 'positive') {
      expect(result.isValid).toBeTruthy();
      expect(result.invalidFields).toHaveLength(0);
    } else if (result.expectedResult === 'email validation error') {
      expect(result.isValid).toBeFalsy();
      expect(result.invalidFields.some((field) => (
        field.id === 'email' && field.message.length > 0
      ))).toBeTruthy();
    } else if (result.expectedResult === 'required field validation') {
      expect(result.isValid).toBeFalsy();
      expect(result.invalidFields.length).toBeGreaterThanOrEqual(7);
    } else if (result.expectedResult === 'phone validation error') {
      expect(result.phoneValue).toBe('12345');
    }
  }
});
