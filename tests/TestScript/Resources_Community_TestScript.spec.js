const { test, expect } = require('@playwright/test');

const {
    ResourcesCommunityPageAction
} = require('../PageAction/Resources/Resources_Community_PageAction');

const communityTestData = require('../TestData/Resources_Community_Data.json');

test.describe('EPIC-03: Resources - Edureka Community Module (S4)', () => {

    let communityAction;

    test.beforeEach(async ({ page }) => {
        test.setTimeout(90000);
        communityAction = new ResourcesCommunityPageAction(page);
        await communityAction.openCommunityPage();
    });

    test('TC_01 (Positive): Verify searching a valid keyword returns Community results',
        async ({ page }) => {
            const keyword = communityTestData.positiveSearchKeyword;
            const searchResult = await communityAction.searchCommunity(keyword);

            await expect(page).toHaveURL(
                new RegExp(`/community/search\\?q=${keyword}`, 'i')
            );
            await expect(communityAction.pageHeading).toBeVisible();
            expect(searchResult.headingText).toContain(`Search results for ${keyword}`);
            expect(searchResult.resultCount).toBeGreaterThan(0);
            expect(searchResult.firstResultTitle.length).toBeGreaterThan(0);
        }
    );

    test('TC_02 (Negative): Verify searching a non-existent keyword displays No results found',
        async ({ page }) => {
            const invalidKeyword = communityTestData.negativeSearchKeyword;
            const searchResult = await communityAction.searchCommunity(invalidKeyword);

            await expect(page).toHaveURL(
                new RegExp(`/community/search\\?q=${invalidKeyword}`, 'i')
            );
            await expect(communityAction.pageHeading).toBeVisible();
            expect(searchResult.headingText).toContain(`No results found for ${invalidKeyword}`);
            expect(searchResult.resultCount).toBe(0);
        }
    );

    for (const keyword of communityTestData.parameterizedSearchKeywords) {

        test(`TC_03 (Parameterized): Verify Community search works for keyword - ${keyword}`,
            async ({ page }) => {
                const searchResult = await communityAction.searchCommunity(keyword);

                await expect(page).toHaveURL(/\/community\/search\?q=/i);
                await expect(communityAction.pageHeading).toBeVisible();
                expect(searchResult.headingText).toContain(`Search results for ${keyword}`);
                expect(searchResult.resultCount).toBeGreaterThan(0);
            }
        );
    }

    test('TC_04 (Static): Verify Community page heading, search bar, and navigation elements are visible',
        async () => {
            const staticDetails = await communityAction.getStaticCommunityDetails();

            expect(staticDetails.headingVisible).toBe(true);
            expect(staticDetails.headingText).toContain('Edureka Community');
            expect(staticDetails.searchInputVisible).toBe(true);
            expect(staticDetails.searchPlaceholder).toContain('Enter Technology, Category or Keyword');
            expect(staticDetails.searchButtonVisible).toBe(true);
            expect(staticDetails.askQuestionVisible).toBe(true);
            expect(staticDetails.categoryLinkCount).toBeGreaterThan(0);
            expect(staticDetails.questionCount).toBeGreaterThan(0);
        }
    );

    for (const category of communityTestData.communityCategories) {

        test(`TC_05 (Data Driven): Verify Community category navigation - ${category.categoryName}`,
            async ({ page }) => {
                const navResult =
                    await communityAction.navigateToCommunityCategory(category.categoryName);

                expect(navResult.status).toBe(200);
                await expect(page).toHaveURL(category.expectedUrl);
                await expect(communityAction.pageHeading).toBeVisible();
                expect(navResult.headingText).toContain(category.expectedHeadingKeyword);
                expect(navResult.questionCount).toBeGreaterThan(0);
            }
        );
    }
});
