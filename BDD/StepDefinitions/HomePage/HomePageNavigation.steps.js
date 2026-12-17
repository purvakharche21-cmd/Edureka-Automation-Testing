// Step definitions for Edureka Home Page Header Navigation
const { Given, When, Then} = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const ExcelJS = require('exceljs');
const path = require('path');
const HomeActions = require('../../../tests/PageAction/HomePage/HomeActions');
const AllCoursesActions = require('../../../tests/PageAction/HomePage/AllCoursesActions');
const NavigationTargetActions = require('../../../tests/PageAction/HomePage/NavigationTargetActions');
Given('user is on the Edureka home page', async function () {
  this.homeActions = new HomeActions(this.page);
  this.allCoursesActions = new AllCoursesActions(this.page);
  this.targetActions = new NavigationTargetActions(this.page);
  await this.homeActions.openHomePage();
});

Then('the {string} menu option should be visible in header', async function (menuOption) {
  const visible = await this.homeActions.isHeaderOptionVisible(menuOption);
  expect(visible).toBeTruthy();
});

When('user clicks on {string} link in header', async function (linkName) {
  await this.homeActions.clickHeaderLink(linkName);
});

Then('page URL should contain {string}', async function (expectedSlug) {
  const currentUrl = await this.targetActions.verifyUrlContains(expectedSlug);
  expect(currentUrl).toContain(expectedSlug);
});

When('user opens the {string} dropdown menu', async function (menuName) {
  await this.homeActions.openDropdownMenu(menuName);
});

Then('dropdown menu options should be displayed', async function () {
  const options = await this.homeActions.getDropdownOptions();
  expect(options.length).toBeGreaterThan(0);
});

Then('the opened page should load properly with {string}', async function (expectedSlug) {
  const currentUrl = await this.targetActions.verifyUrlContains(expectedSlug);
  const pageStatus = await this.targetActions.verifyPageLoadedWithoutError();
  expect(currentUrl).toContain(expectedSlug);
  expect(pageStatus.isValid).toBeTruthy();
});

When('user checks invalid query details from JSON data', async function () {
  const data = require('../../../tests/TestData/negativeQueryData.json');
  this.negativeQueryResults = await checkNegativeQueryData(this, data.cases);
});

When('user checks invalid query details from Excel data:', async function (dataTable) {
  const selections = dataTable.hashes();
  if (selections.length === 0) {
    throw new Error('At least one Excel file, sheet, and cell reference must be provided.');
  }

  const cases = [];
  for (const { fileName, sheetName, cellRef } of selections) {
    if (!fileName || path.basename(fileName) !== fileName || path.extname(fileName).toLowerCase() !== '.xlsx') {
      throw new Error(`Invalid Excel file name: "${fileName}".`);
    }

    const workbook = new ExcelJS.Workbook();
    const filePath = path.join(__dirname, '../../tests/TestData', fileName);
    await workbook.xlsx.readFile(filePath);
    const worksheet = workbook.getWorksheet(sheetName)
      || (sheetName === 'Sheet1' ? workbook.worksheets[0] : undefined);
    if (!worksheet) {
      throw new Error(`The Excel file "${fileName}" does not have a "${sheetName}" sheet.`);
    }
    if (!/^[A-Z]{1,3}[1-9]\d*$/i.test(cellRef || '')) {
      throw new Error(`Invalid Excel cell reference: "${cellRef}".`);
    }

    const rowNumber = worksheet.getCell(cellRef).row;
    if (rowNumber < 2 || rowNumber > worksheet.rowCount) {
      throw new Error(`Cell reference "${cellRef}" does not select a data row in "${fileName}".`);
    }

    const headers = worksheet.getRow(1).values.slice(1).map((header) => String(header).trim());
    const requiredHeaders = ['query', 'phone', 'email', 'expectedError'];
    if (JSON.stringify(headers) !== JSON.stringify(requiredHeaders)) {
      throw new Error(`The "${fileName}" sheet "${worksheet.name}" must have headers: ${requiredHeaders.join(', ')}.`);
    }

    const row = worksheet.getRow(rowNumber);
    cases.push(Object.fromEntries(
      headers.map((header, index) => [header, row.getCell(index + 1).text.trim()])
    ));
  }

  this.negativeQueryResults = await checkNegativeQueryData(this, cases, { reuseQueryWidget: true });
});

Then('each invalid query should show a phone error', async function () {
  expect(this.negativeQueryResults.length).toBeGreaterThan(0);
  for (const result of this.negativeQueryResults) {
    expect(result.errors).toContain(result.expectedError);
  }
});

Then('the query should not be submitted', async function () {
  expect(this.negativeQueryResults.length).toBeGreaterThan(0);
  for (const result of this.negativeQueryResults) {
    expect(result.isBlocked).toBeTruthy();
  }
});

async function checkNegativeQueryData(world, cases, { reuseQueryWidget = false } = {}) {
  if (!Array.isArray(cases) || cases.length === 0) {
    throw new Error('Negative query test data is empty.');
  }

  const results = [];
  for (const [index, item] of cases.entries()) {
    if (!item.query || !item.phone || !item.email || !item.expectedError) {
      throw new Error('Each negative query case must include query, phone, email, and expectedError.');
    }

    if (!reuseQueryWidget || index === 0) {
      if (index > 0) {
        await world.homeActions.openHomePage();
      }
      await world.homeActions.clickHeaderLink('All Courses');
      await world.allCoursesActions.openQueryWidget();
    }
    await world.allCoursesActions.submitQueryDetails(item.query, item.phone, item.email);

    results.push({
      errors: await world.allCoursesActions.getPhoneValidationError(),
      isBlocked: await world.allCoursesActions.isQuerySubmissionBlocked(),
      expectedError: item.expectedError
    });
  }
  return results;
}
