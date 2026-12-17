const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

const {
    ResourcesCategoryPageAction
} = require('../../../tests/PageAction/Resources/Resources_Category_PageAction.js');

const {
    loadCategoryLinksData
} = require('../../../tests/TestData/CategoryDataLoader.js');

const categoryConfig = require('../../../tests/TestData/Resources_Category_Data.json');


// ==========================================
// COMMON STEP: Open Edureka Resources Page
// ==========================================

Given('user opens the Edureka Resources page', async function () {
    if (!this.categoryAction) {
        this.categoryAction = new ResourcesCategoryPageAction(this.page);
    }

    await this.categoryAction.openResourcesPage();
});


// ==========================================
// TC_01: Positive Test Case
// ==========================================

Then('all available resource categories should be displayed', async function () {
    this.categoriesSummary = await this.categoryAction.getAllVisibleCategories();

    expect(this.categoriesSummary.totalCount).toBeGreaterThan(0);
    expect(this.categoriesSummary.visibleCount).toBe(this.categoriesSummary.totalCount);
});

Then('all resource category names should be visible', async function () {
    const summary =
        this.categoriesSummary || (await this.categoryAction.getAllVisibleCategories());

    expect(summary.names.length).toBe(summary.totalCount);
    for (const name of summary.names) {
        expect(name.trim().length).toBeGreaterThan(0);
    }
});


// ==========================================
// TC_02: Parameterized Test Case
// ==========================================

Then('the resource category {string} should be displayed with a valid name', async function (categoryName) {
    const details = await this.categoryAction.getCategoryDetailsByName(categoryName);

    expect(details.isVisible).toBe(true);
    expect(details.matchedName.length).toBeGreaterThan(0);
    expect(details.matchedName).toMatch(/^[A-Za-z0-9 &/-]+$/);
    expect(details.href).toContain('/blog/category/');
});


// ==========================================
// TC_05: Static Test Case
// ==========================================

When('user opens resource category landing sections', { timeout: 90000 }, async function () {
    this.staticDescriptions = [];

    for (const categoryName of categoryConfig.staticDescriptionCategories) {
        await this.categoryAction.openResourcesPage();
        const navResult = await this.categoryAction.openCategoryLandingSection(categoryName);
        const descriptionData = await this.categoryAction.getCategoryDescriptions();

        this.staticDescriptions.push({
            categoryName,
            navResult,
            descriptionData
        });
    }
});

Then('the resource category descriptions and summary text should be displayed clearly', async function () {
    expect(this.staticDescriptions.length).toBe(
        categoryConfig.staticDescriptionCategories.length
    );

    for (const entry of this.staticDescriptions) {
        expect(entry.navResult.status).toBe(200);
        expect(entry.descriptionData.headingText).toContain(entry.categoryName);
        expect(entry.descriptionData.metaDescription.length).toBeGreaterThan(10);
        expect(entry.descriptionData.moduleCount).toBeGreaterThan(0);
        expect(entry.descriptionData.summaries.length).toBeGreaterThan(0);

        for (const summary of entry.descriptionData.summaries) {
            expect(summary.length).toBeGreaterThan(10);
        }
    }
});


// ==========================================
// TC_07: Data-Driven Test Case (JSON, CSV, Excel)
// ==========================================

When(
    'user verifies and navigates category links from {string} test data',
    { timeout: 90000 },
    async function (source) {
        const rows = loadCategoryLinksData(source);
        expect(rows.length).toBeGreaterThan(0);

        const cardDetailsList = [];
        for (const row of rows) {
            const details = await this.categoryAction.getCategoryDetailsByName(row.categoryName);
            cardDetailsList.push({ row, details });
        }

        this.dataDrivenResults = [];
        for (const { row, details } of cardDetailsList) {
            const navResult = await this.categoryAction.navigateToCategoryUrl(row.categoryUrl);
            this.dataDrivenResults.push({
                row,
                details,
                navResult
            });
        }
    }
);

Then('every category link from {string} should load its respective page', async function (source) {
    const expectedRows = loadCategoryLinksData(source);
    expect(this.dataDrivenResults.length).toBe(expectedRows.length);

    for (const item of this.dataDrivenResults) {
        const expectedPath = new URL(item.row.categoryUrl).pathname;

        expect(item.details.isVisible).toBe(true);
        expect(item.details.href).toBe(expectedPath);
        expect(item.navResult.status).toBe(200);
        expect(item.navResult.ok).toBe(true);
        expect(item.navResult.finalUrl).toBe(item.row.categoryUrl);
        expect(item.navResult.headingVisible).toBe(true);
        expect(item.navResult.headingText).toContain(item.row.expectedHeadingKeyword);
    }
});


// ==========================================
// TC_10: Negative Test Case
// ==========================================

When('user navigates to an invalid resource category URL', async function () {
    this.notFoundResult = await this.categoryAction.navigateToInvalidCategory(
        categoryConfig.invalidCategoryUrl
    );
});

Then('a 404 Not Found page should be displayed with navigation links intact', async function () {
    expect(this.notFoundResult.status).toBe(404);
    expect(this.notFoundResult.title).toMatch(/Not Found/i);
    expect(this.notFoundResult.notFoundVisible).toBe(true);
    expect(this.notFoundResult.notFoundHeading).toMatch(/could not be found/i);
    expect(this.notFoundResult.goToBlogVisible).toBe(true);
    expect(this.notFoundResult.goToBlogHref).toContain('edureka.co/blog');
    expect(this.notFoundResult.totalNavLinks).toBeGreaterThan(0);
});
