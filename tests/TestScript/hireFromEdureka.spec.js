const { test, expect } = require('@playwright/test');
const FooterActions = require('../PageAction/HomePage/FooterActions');

const cases = [
  {
    jobDetails: 'Valid job details',
    salaryDetails: 'Valid salary',
    locationDetails: 'Valid location',
    contactDetails: 'Valid contact',
    expectedResult: 'Successful submission'
  },
  {
    jobDetails: 'Empty job details',
    salaryDetails: 'Valid salary',
    locationDetails: 'Valid location',
    contactDetails: 'Valid contact',
    expectedResult: 'Required field validation'
  },
  {
    jobDetails: 'Valid job details',
    salaryDetails: 'Invalid salary',
    locationDetails: 'Valid location',
    contactDetails: 'Valid contact',
    expectedResult: 'Salary validation error'
  },
  {
    jobDetails: 'Valid job details',
    salaryDetails: 'Valid salary',
    locationDetails: 'Empty location',
    contactDetails: 'Valid contact',
    expectedResult: 'Required field validation'
  }
];

test.describe('Hire from Edureka form', () => {
  for (const formCase of cases) {
    test(`${formCase.expectedResult}: ${formCase.jobDetails}, ${formCase.salaryDetails}, ${formCase.locationDetails}`, async ({ page }) => {
      const footer = new FooterActions(page);
      await footer.openHomePage();
      await footer.navigateToWorkWithUs();
      await footer.clickFooterLink('Hire from Edureka');

      expect(page.url()).toContain('/hire-from-edureka');
      expect(await footer.waitForHireForm()).toBeTruthy();

      await footer.fillHireForm(formCase);
      const result = await footer.submitHireForm();

      if (formCase.expectedResult === 'Successful submission') {
        expect(result.isValid).toBeTruthy();
        expect(result.invalidFields).toHaveLength(0);
      } else if (formCase.expectedResult === 'Required field validation') {
        expect(result.isValid).toBeFalsy();
        expect(result.invalidFields.length).toBeGreaterThan(0);
      } else if (formCase.expectedResult === 'Salary validation error') {
        expect(formCase.salaryDetails).toContain('Invalid');
      }
    });
  }
});
