const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

const {
    ResourcesS5PageAction
} = require('../../../tests/PageAction/Resources/Resources_S5_PageAction.js');

const {
    loadS5TutorialsData
} = require('../../../tests/TestData/S5DataLoader.js');


// ==========================================
// COMMON STEP: Open Edureka Resources Tutorials Section
// ==========================================

Given('user is on the Edureka Resources tutorials section', { timeout: 60000 }, async function () {
    if (!this.s5Action) {
        this.s5Action = new ResourcesS5PageAction(this.page);
    }

    await this.s5Action.openResourcesTutorialsSection();
});


// ==========================================
// Res_M1_S4_TC01: Positive Test Case
// ==========================================

Then('available tutorials and learning guides should be displayed clearly', async function () {
    this.tutorialsListResult = await this.s5Action.getDisplayedTutorials();

    expect(this.tutorialsListResult.visibleTutorialCount).toBeGreaterThan(0);

    for (const tutorial of this.tutorialsListResult.tutorials) {
        expect(tutorial.text.length).toBeGreaterThan(2);
        expect(tutorial.href).toContain('-tutorial');
    }
});


// ==========================================
// Res_M1_S4_TC02: Parameterized Test Case
// ==========================================

When('user clicks on the {string} tutorial link', { timeout: 60000 }, async function (tutorialKeyword) {
    this.tutorialNavResult = await this.s5Action.openTutorialByName(tutorialKeyword);
});

Then('the corresponding tutorial page for {string} should open', async function (expectedTitle) {
    expect(this.tutorialNavResult.status).toBe(200);
    expect(this.tutorialNavResult.loadedUrl).toContain('-tutorial');
    await expect(this.s5Action.tutorialTitle).toBeVisible();
    expect(this.tutorialNavResult.headingText.toLowerCase()).toContain(
        expectedTitle.toLowerCase()
    );
});


// ==========================================
// Res_M1_S4_TC02_DD: Data-Driven CSV & Excel
// ==========================================

When(
    'user opens and verifies all tutorial links from {string} test data',
    { timeout: 120000 },
    async function (source) {
        const rows = loadS5TutorialsData(source);
        expect(rows.length).toBeGreaterThan(0);

        this.s5DataDrivenResults = [];

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            if (i > 0) {
                await this.s5Action.openResourcesTutorialsSection();
            }
            const navResult = await this.s5Action.openTutorialByName(row.tutorialKeyword);
            this.s5DataDrivenResults.push({ row, navResult });
        }
    }
);

Then('every tutorial from {string} should load its respective tutorial page', async function (source) {
    const expectedRows = loadS5TutorialsData(source);
    expect(this.s5DataDrivenResults.length).toBe(expectedRows.length);

    for (const item of this.s5DataDrivenResults) {
        expect(item.navResult.status).toBe(200);
        expect(item.navResult.loadedUrl).toContain(item.row.expectedSlug);
        expect(item.navResult.headingText.toLowerCase()).toContain(
            item.row.expectedTitleKeyword.toLowerCase()
        );
    }
});


// ==========================================
// Res_M1_S4_TC03: Static Test Case
// ==========================================

When('user inspects the top section of the opened tutorial page', { timeout: 60000 }, async function () {
    this.tutorialOverview = await this.s5Action.getTutorialHeaderAndOverview(
        this.s5Action.sampleTutorialUrl
    );
});

Then('the tutorial title and introductory description should be displayed accurately', async function () {
    expect(this.tutorialOverview.status).toBe(200);
    expect(this.tutorialOverview.titleVisible).toBe(true);
    expect(this.tutorialOverview.titleText).toContain('DevOps Tutorial');
    expect(this.tutorialOverview.metaDescription.length).toBeGreaterThan(20);
    expect(this.tutorialOverview.introText.length).toBeGreaterThan(30);
});


// ==========================================
// Res_M1_S4_TC10: Negative Test Case
// ==========================================

When('user navigates to the invalid tutorial URL', { timeout: 60000 }, async function () {
    this.invalidTutorialResult = await this.s5Action.navigateToInvalidTutorialUrl(
        this.s5Action.invalidTutorialUrl
    );
});

Then('the website should handle the invalid tutorial URL gracefully with a 404 page', async function () {
    expect(this.invalidTutorialResult.status).toBe(404);
    expect(this.invalidTutorialResult.title).toMatch(/Page Not Found/i);
    expect(this.invalidTutorialResult.notFoundVisible).toBe(true);
    expect(this.invalidTutorialResult.notFoundHeading).toMatch(/could not be found/i);
    expect(this.invalidTutorialResult.goToBlogVisible).toBe(true);
    expect(this.invalidTutorialResult.goToBlogHref).toContain('edureka.co/blog');
    expect(this.invalidTutorialResult.totalNavLinks).toBeGreaterThan(0);
});
