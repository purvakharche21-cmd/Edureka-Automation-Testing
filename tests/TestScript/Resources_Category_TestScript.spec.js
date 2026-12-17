const { test, expect } = require('@playwright/test');

const {
    ResourcesCategoryPageAction
} = require('../PageAction/Resources/Resources_Category_PageAction');

const categoryTestData = require('../TestData/Resources_Category_Data.json');

test.describe('EPIC-03: Resources - Edureka Resource Categories Module (S3)', () => {

    let categoryAction;

    test.beforeEach(async ({ page }) => {
        categoryAction = new ResourcesCategoryPageAction(page);
    });

    test('TC_01 (Positive): Verify all available resource categories are displayed',
        async () => {
            await categoryAction.openResourcesPage();

            const categories = await categoryAction.getAllVisibleCategories();

            expect(categories.totalCount).toBeGreaterThan(0);
            expect(categories.visibleCount).toBe(categories.totalCount);
            expect(categories.names.length).toBe(categories.totalCount);

            for (const name of categories.names) {
                expect(name.trim().length).toBeGreaterThan(0);
            }
        }
    );

    for (const categoryName of categoryTestData.parameterizedCategories) {

        test(`TC_02 (Parameterized): Verify resource category name is properly displayed - ${categoryName}`,
            async () => {
                await categoryAction.openResourcesPage();

                const details =
                    await categoryAction.getCategoryDetailsByName(categoryName);

                expect(details.isVisible).toBe(true);
                expect(details.matchedName.length).toBeGreaterThan(0);
                expect(details.matchedName).toMatch(/^[A-Za-z0-9 &/-]+$/);
                expect(details.href).toContain('/blog/category/');
            }
        );
    }

    test('TC_05 (Static): Verify resource category descriptions are displayed correctly',
        async () => {
            for (const categoryName of categoryTestData.staticDescriptionCategories) {
                await categoryAction.openResourcesPage();

                const navResult =
                    await categoryAction.openCategoryLandingSection(categoryName);

                expect(navResult.status).toBe(200);
                expect(navResult.url).toContain('/blog/category/');

                const descriptionData =
                    await categoryAction.getCategoryDescriptions();

                await expect(categoryAction.pageHeading).toBeVisible();
                expect(descriptionData.headingText).toContain(categoryName);
                expect(descriptionData.metaDescription.length).toBeGreaterThan(10);
                expect(descriptionData.moduleCount).toBeGreaterThan(0);
                expect(descriptionData.summaries.length).toBeGreaterThan(0);

                for (const summary of descriptionData.summaries) {
                    expect(summary.length).toBeGreaterThan(10);
                }
            }
        }
    );

    for (const categoryData of categoryTestData.categoryLinks) {

        test(`TC_07 (Data Driven): Verify visible resource category link navigates correctly - ${categoryData.categoryName}`,
            async ({ page }) => {
                await categoryAction.openResourcesPage();

                const details = await categoryAction.getCategoryDetailsByName(
                    categoryData.categoryName
                );
                const expectedPath = new URL(categoryData.categoryUrl).pathname;

                expect(details.isVisible).toBe(true);
                expect(details.href).toBe(expectedPath);

                const navResult = await categoryAction.openCategoryLandingSection(
                    categoryData.categoryName
                );

                expect(navResult.status).toBe(200);
                await expect(page).toHaveURL(categoryData.categoryUrl);
                await expect(categoryAction.pageHeading).toBeVisible();
                await expect(categoryAction.pageHeading).toContainText(
                    categoryData.expectedHeadingKeyword
                );
            }
        );
    }

    test('TC_10 (Negative): Verify invalid resource category URL handling',
        async () => {
            const notFoundResult =
                await categoryAction.navigateToInvalidCategory(
                    categoryTestData.invalidCategoryUrl
                );

            expect(notFoundResult.status).toBe(404);
            expect(notFoundResult.title).toMatch(/Not Found/i);
            expect(notFoundResult.notFoundVisible).toBe(true);
            expect(notFoundResult.notFoundHeading).toMatch(
                /could not be found/i
            );
            expect(notFoundResult.goToBlogVisible).toBe(true);
            expect(notFoundResult.goToBlogHref).toContain('edureka.co/blog');
            expect(notFoundResult.totalNavLinks).toBeGreaterThan(0);
        }
    );
});
