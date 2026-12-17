const { test, expect } = require('@playwright/test');

const {
    ResourcesS6PageAction
} = require('../PageAction/Resources/Resources_S6_PageAction');

const s6TestData = require('../TestData/Resources_S6_Data.json');
const { loadS6ResourcesData } = require('../TestData/S6DataLoader');

const excelDestinations = loadS6ResourcesData('excel');

test.describe('TS_15: Verify resource links redirect users to the correct pages (S6)', () => {

    let s6Action;

    test.beforeEach(async ({ page }) => {
        test.setTimeout(90000);
        s6Action = new ResourcesS6PageAction(page);
    });

    test('Res_M3_S5_TC01 (Static): Verify visible resource links on Resources page are active and clickable',
        async () => {
            await s6Action.openResourcesPage();

            const links = await s6Action.inspectPrimaryResourceLinks();

            expect(links.length).toBeGreaterThanOrEqual(3);

            for (const link of links) {
                expect(link.isVisible).toBe(true);
                expect(link.isEnabled).toBe(true);
                expect(link.label.length).toBeGreaterThan(0);
                expect(link.href).toMatch(/^https:\/\/(www\.)?edureka\.co\//i);
            }
        }
    );

    test('Res_M3_S5_TC02 (Positive): Verify clicking an e-book link opens the correct resource page',
        async () => {
            await s6Action.openResourcesPage();

            const navResult = await s6Action.openResourceLinkByLabel('Ebook');

            expect(navResult.status).toBe(200);
            expect(navResult.loadedUrl).toContain('/blog/ebook');
            expect(navResult.title).toContain('Ebook');
            await expect(s6Action.destinationHeading).toBeVisible();
        }
    );

    for (const item of s6TestData.parameterizedResourceLinks) {

        test(`Res_M3_S5_TC04 (Parameterized): Verify resource link redirects to destination - ${item.linkLabel}`,
            async () => {
                await s6Action.openResourcesPage();

                const navResult = await s6Action.openResourceLinkByLabel(item.linkLabel);

                expect(navResult.status).toBe(200);
                expect(navResult.loadedUrl).toContain(item.expectedUrlPart);
                expect(navResult.title.toLowerCase()).toContain(
                    item.expectedTitleKeyword.toLowerCase()
                );
                await expect(s6Action.destinationHeading).toBeVisible();
            }
        );
    }

    for (const dest of excelDestinations) {

        test(`Res_M3_S5_TC09 (Data Driven - Excel): Verify resource link stays on authorized Edureka domain - ${dest.resourceName}`,
            async () => {
                const destResult = await s6Action.verifyResourceDestination(
                    dest.resourceUrl
                );

                expect(destResult.status).toBe(200);
                expect(destResult.ok).toBe(true);
                expect(destResult.hostname).toContain(dest.allowedDomain);
                expect(destResult.title.toLowerCase()).toContain(
                    dest.expectedTitleKeyword.toLowerCase()
                );
                expect(destResult.headingVisible).toBe(true);
            }
        );
    }

    test('Res_M3_S5_TC10 (Negative): Verify invalid resource URL displays standard 404 without unexpected content',
        async () => {
            const notFoundResult = await s6Action.openInvalidResourceUrl(
                s6TestData.invalidResourceUrl
            );

            expect(notFoundResult.status).toBe(404);
            expect(notFoundResult.title).toMatch(/Page Not Found/i);
            expect(notFoundResult.notFoundVisible).toBe(true);
            expect(notFoundResult.notFoundText).toMatch(/could not be found/i);
            expect(notFoundResult.goToHomepageVisible).toBe(true);
            expect(notFoundResult.browseCoursesVisible).toBe(true);
        }
    );
});
