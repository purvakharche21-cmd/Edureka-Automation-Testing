const { test, expect } = require('@playwright/test');

const {
    ResourcesS5PageAction
} = require('../PageAction/Resources/Resources_S5_PageAction');

const { loadS5TutorialsData } = require('../TestData/S5DataLoader');

const excelTutorials = loadS5TutorialsData('excel');

test.describe('TS_14: Verify tutorials and learning resources open successfully (S5)', () => {

    let s5Action;

    test.beforeEach(async ({ page }) => {
        test.setTimeout(90000);
        s5Action = new ResourcesS5PageAction(page);
    });

    test('Res_M1_S4_TC01 (Positive): Verify available tutorials are displayed in the Resources section',
        async () => {
            await s5Action.openResourcesTutorialsSection();

            const result = await s5Action.getDisplayedTutorials();

            expect(result.visibleTutorialCount).toBeGreaterThan(0);

            for (const tutorial of result.tutorials) {
                expect(tutorial.text.length).toBeGreaterThan(2);
                expect(tutorial.href).toContain('-tutorial');
            }
        }
    );

    const parameterizedTutorials = [
        { keyword: 'DevOps Tutorial', expectedTitle: 'DevOps' },
        { keyword: 'Angular Tutorial', expectedTitle: 'Angular' },
        { keyword: 'Hadoop Tutorial', expectedTitle: 'Hadoop' }
    ];

    for (const tutorial of parameterizedTutorials) {

        test(`Res_M1_S4_TC02 (Parameterized): Verify clicking a tutorial opens the correct tutorial page - ${tutorial.keyword}`,
            async () => {
                await s5Action.openResourcesTutorialsSection();

                const navResult = await s5Action.openTutorialByName(tutorial.keyword);

                expect(navResult.status).toBe(200);
                expect(navResult.loadedUrl).toContain('-tutorial');
                await expect(s5Action.tutorialTitle).toBeVisible();
                expect(navResult.headingText.toLowerCase()).toContain(
                    tutorial.expectedTitle.toLowerCase()
                );
            }
        );
    }

    for (const row of excelTutorials) {

        test(`Res_M1_S4_TC02 (Data Driven - Excel): Verify tutorial link opens respective page - ${row.tutorialKeyword}`,
            async () => {
                await s5Action.openResourcesTutorialsSection();

                const navResult = await s5Action.openTutorialByName(row.tutorialKeyword);

                expect(navResult.status).toBe(200);
                expect(navResult.loadedUrl).toContain(row.expectedSlug);
                await expect(s5Action.tutorialTitle).toBeVisible();
                expect(navResult.headingText.toLowerCase()).toContain(
                    row.expectedTitleKeyword.toLowerCase()
                );
            }
        );
    }

    test('Res_M1_S4_TC03 (Static): Verify tutorial title and description are displayed correctly',
        async () => {
            const overview = await s5Action.getTutorialHeaderAndOverview(
                s5Action.sampleTutorialUrl
            );

            expect(overview.status).toBe(200);
            expect(overview.titleVisible).toBe(true);
            expect(overview.titleText).toContain('DevOps Tutorial');
            expect(overview.metaDescription.length).toBeGreaterThan(20);
            expect(overview.introText.length).toBeGreaterThan(30);
        }
    );

    test('Res_M1_S4_TC10 (Negative): Verify accessing an invalid tutorial URL does not crash the website',
        async () => {
            const notFoundResult = await s5Action.navigateToInvalidTutorialUrl(
                s5Action.invalidTutorialUrl
            );

            expect(notFoundResult.status).toBe(404);
            expect(notFoundResult.title).toMatch(/Page Not Found/i);
            expect(notFoundResult.notFoundVisible).toBe(true);
            expect(notFoundResult.notFoundHeading).toMatch(/could not be found/i);
            expect(notFoundResult.goToBlogVisible).toBe(true);
            expect(notFoundResult.goToBlogHref).toContain('edureka.co/blog');
            expect(notFoundResult.totalNavLinks).toBeGreaterThan(0);
        }
    );
});
