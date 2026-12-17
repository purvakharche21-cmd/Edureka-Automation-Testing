const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

const {
    ResourcesCommunityPageAction
} = require('../../../tests/PageAction/Resources/Resources_Community_PageAction.js');

const {
    loadCommunityCategoriesData
} = require('../../../tests/TestData/CommunityDataLoader.js');


// ==========================================
// COMMON STEP: Open Edureka Community Page
// ==========================================

Given('user opens the Edureka Community page', { timeout: 60000 }, async function () {
    if (!this.communityAction) {
        this.communityAction = new ResourcesCommunityPageAction(this.page);
    }

    await this.communityAction.openCommunityPage();
});


// ==========================================
// TC_01 & TC_03: Positive & Parameterized Search
// ==========================================

When('user searches Community for valid keyword {string}', { timeout: 60000 }, async function (keyword) {
    this.searchResult = await this.communityAction.searchCommunity(keyword);
});

Then('the Community search results for {string} should be displayed', async function (keyword) {
    await expect(this.page).toHaveURL(
        new RegExp(`/community/search\\?q=${keyword}`, 'i')
    );
    await expect(this.communityAction.pageHeading).toBeVisible();
    expect(this.searchResult.headingText).toContain(`Search results for ${keyword}`);
    expect(this.searchResult.resultCount).toBeGreaterThan(0);
    expect(this.searchResult.firstResultTitle.length).toBeGreaterThan(0);
});


// ==========================================
// TC_02: Negative Search
// ==========================================

When('user searches Community for invalid keyword {string}', { timeout: 60000 }, async function (invalidKeyword) {
    this.searchResult = await this.communityAction.searchCommunity(invalidKeyword);
});

Then('the Community page should display no results found for {string}', async function (invalidKeyword) {
    await expect(this.page).toHaveURL(
        new RegExp(`/community/search\\?q=${invalidKeyword}`, 'i')
    );
    await expect(this.communityAction.pageHeading).toBeVisible();
    expect(this.searchResult.headingText).toContain(`No results found for ${invalidKeyword}`);
    expect(this.searchResult.resultCount).toBe(0);
});


// ==========================================
// TC_04: Static UI Visibility
// ==========================================

Then('the Community page heading, search bar, and navigation elements should be visible', async function () {
    const staticDetails = await this.communityAction.getStaticCommunityDetails();

    expect(staticDetails.headingVisible).toBe(true);
    expect(staticDetails.headingText).toContain('Edureka Community');
    expect(staticDetails.searchInputVisible).toBe(true);
    expect(staticDetails.searchPlaceholder).toContain('Enter Technology, Category or Keyword');
    expect(staticDetails.searchButtonVisible).toBe(true);
    expect(staticDetails.askQuestionVisible).toBe(true);
    expect(staticDetails.categoryLinkCount).toBeGreaterThan(0);
    expect(staticDetails.questionCount).toBeGreaterThan(0);
});


// ==========================================
// TC_05: Data-Driven Category Navigation (JSON, CSV, Excel)
// ==========================================

When(
    'user navigates through Community categories from {string} test data',
    { timeout: 120000 },
    async function (source) {
        const rows = loadCommunityCategoriesData(source);
        expect(rows.length).toBeGreaterThan(0);

        this.communityDataDrivenResults = [];
        for (const row of rows) {
            const navResult = await this.communityAction.navigateToCommunityCategory(
                row.categoryName
            );
            this.communityDataDrivenResults.push({
                row,
                navResult
            });
        }
    }
);

Then('every Community category from {string} should load its respective page', async function (source) {
    const expectedRows = loadCommunityCategoriesData(source);
    expect(this.communityDataDrivenResults.length).toBe(expectedRows.length);

    for (const item of this.communityDataDrivenResults) {
        expect(item.navResult.status).toBe(200);
        expect(item.navResult.url).toBe(item.row.expectedUrl);
        expect(item.navResult.headingText).toContain(item.row.expectedHeadingKeyword);
        expect(item.navResult.questionCount).toBeGreaterThan(0);
    }
});
