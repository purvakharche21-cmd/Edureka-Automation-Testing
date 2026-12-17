const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

const {
    ResourcesS6PageAction
} = require('../../../tests/PageAction/Resources/Resources_S6_PageAction.js');

const {
    loadS6ResourcesData
} = require('../../../tests/TestData/S6DataLoader.js');


// ==========================================
// COMMON STEP: Open Edureka Resources Page
// ==========================================

Given('user is on the Edureka Resources links page', { timeout: 60000 }, async function () {
    if (!this.s6Action) {
        this.s6Action = new ResourcesS6PageAction(this.page);
    }

    await this.s6Action.openResourcesPage();
});


// ==========================================
// Res_M3_S5_TC01: Static Test Case
// ==========================================

Then('all visible resource links should be active and clickable', async function () {
    this.s6LinksReport = await this.s6Action.inspectPrimaryResourceLinks();

    expect(this.s6LinksReport.length).toBeGreaterThanOrEqual(3);

    for (const link of this.s6LinksReport) {
        expect(link.isVisible).toBe(true);
        expect(link.isEnabled).toBe(true);
        expect(link.label.length).toBeGreaterThan(0);
        expect(link.href).toMatch(/^https:\/\/(www\.)?edureka\.co\//i);
    }
});


// ==========================================
// Res_M3_S5_TC02: Positive Test Case
// ==========================================

When('user clicks the E-book resource link', { timeout: 60000 }, async function () {
    this.s6NavResult = await this.s6Action.openResourceLinkByLabel('Ebook');
});

Then('the corresponding E-book resource page should open', async function () {
    expect(this.s6NavResult.status).toBe(200);
    expect(this.s6NavResult.loadedUrl).toContain('/blog/ebook');
    expect(this.s6NavResult.title).toContain('Ebook');
    await expect(this.s6Action.destinationHeading).toBeVisible();
});


// ==========================================
// Res_M3_S5_TC04: Parameterized Test Case
// ==========================================

When('user clicks on the {string} resource link', { timeout: 60000 }, async function (linkLabel) {
    this.s6NavResult = await this.s6Action.openResourceLinkByLabel(linkLabel);
});

Then(
    'the resource destination page should contain {string} in URL and {string} in title',
    async function (expectedUrlPart, expectedTitle) {
        expect(this.s6NavResult.status).toBe(200);
        expect(this.s6NavResult.loadedUrl).toContain(expectedUrlPart);
        expect(this.s6NavResult.title.toLowerCase()).toContain(
            expectedTitle.toLowerCase()
        );
        await expect(this.s6Action.destinationHeading).toBeVisible();
    }
);


// ==========================================
// Res_M3_S5_TC09: Data-Driven (JSON, CSV, Excel)
// ==========================================

When(
    'user verifies all resource destination links from {string} test data',
    { timeout: 120000 },
    async function (source) {
        const rows = loadS6ResourcesData(source);
        expect(rows.length).toBeGreaterThan(0);

        this.s6DataDrivenResults = [];
        for (const row of rows) {
            const destResult = await this.s6Action.verifyResourceDestination(row.resourceUrl);
            this.s6DataDrivenResults.push({ row, destResult });
        }
    }
);

Then('every resource link from {string} should remain on Edureka and load cleanly', async function (source) {
    const expectedRows = loadS6ResourcesData(source);
    expect(this.s6DataDrivenResults.length).toBe(expectedRows.length);

    for (const item of this.s6DataDrivenResults) {
        expect(item.destResult.status).toBe(200);
        expect(item.destResult.ok).toBe(true);
        expect(item.destResult.hostname).toContain(item.row.allowedDomain);
        expect(item.destResult.title.toLowerCase()).toContain(
            item.row.expectedTitleKeyword.toLowerCase()
        );
        expect(item.destResult.headingVisible).toBe(true);
    }
});


// ==========================================
// Res_M3_S5_TC10: Negative Test Case
// ==========================================

When('user navigates to the invalid resource URL', { timeout: 60000 }, async function () {
    this.s6InvalidResult = await this.s6Action.openInvalidResourceUrl(
        this.s6Action.invalidResourceUrl
    );
});

Then('the application should display a standard 404 page without unexpected content', async function () {
    expect(this.s6InvalidResult.status).toBe(404);
    expect(this.s6InvalidResult.title).toMatch(/Page Not Found/i);
    expect(this.s6InvalidResult.notFoundVisible).toBe(true);
    expect(this.s6InvalidResult.notFoundText).toMatch(/could not be found/i);
    expect(this.s6InvalidResult.goToHomepageVisible).toBe(true);
    expect(this.s6InvalidResult.browseCoursesVisible).toBe(true);
});
