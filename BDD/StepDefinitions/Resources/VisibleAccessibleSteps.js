const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

// Import Page Action
const {
    VisibleAccessiblePageAction
} = require('../../../tests/PageAction/Resources/VisibleAccessible_PageAction.js');


// ==========================================
// COMMON STEP: Open Edureka Homepage
// ==========================================

Given('user opens the Edureka homepage', async function () {
    if (!this.resourcesAction) {
        this.resourcesAction = new VisibleAccessiblePageAction(this.page);
    }

    await this.resourcesAction.openEdurekaHomePage();
});


// ==========================================
// TC_01: Positive Test Case
// ==========================================

When('user clicks on Resources from the header menu', async function () {
    this.isResourcesOptionAccessible =
        await this.resourcesAction.clickResources('desktop');
});

Then('the Resources page should open', async function () {
    await expect(this.page).toHaveURL(/edureka\.co\/blog/i);
});

Then('the Resources page URL should be correct', async function () {
    const currentURL = await this.resourcesAction.getCurrentPageURL();

    expect(currentURL).toMatch(
        /^https:\/\/(www\.)?edureka\.co\/blog/i
    );
});


// ==========================================
// TC_02: Parameterized Test Case
// Desktop and Mobile Layout
// ==========================================

When('user clicks Resources using {string} layout', async function (layout) {
    const normalizedLayout = layout.toLowerCase();

    if (normalizedLayout === 'mobile') {
        await this.page.setViewportSize({
            width: 390,
            height: 844
        });
    } else if (normalizedLayout === 'desktop') {
        await this.page.setViewportSize({
            width: 1366,
            height: 768
        });
    } else {
        throw new Error(`Unsupported layout: ${layout}`);
    }

    this.isResourcesOptionAccessible =
        await this.resourcesAction.clickResources(layout);
});

Then('the Resources option should be accessible', async function () {
    expect(this.isResourcesOptionAccessible).toBe(true);
    await expect(this.page).toHaveURL(/edureka\.co\/blog/i);
});


// ==========================================
// TC_03: Negative Test Case
// ==========================================

Then('the user should remain on the official Edureka domain', async function () {
    const isOfficialURL =
        await this.resourcesAction.isOfficialEdurekaURL();

    expect(isOfficialURL).toBe(true);
});


// ==========================================
// TC_04: Static Test Case
// ==========================================

Then('the Resources page heading should be visible', async function () {
    await expect(
        this.resourcesAction.resourcesHeading
    ).toBeVisible();
});

Then('the Resources page heading should contain {string} or {string}', async function (text1, text2) {
    const heading = await this.resourcesAction.getResourcesHeading();

    expect(heading).toBeTruthy();

    expect(
        heading.toLowerCase().includes(text1.toLowerCase()) ||
        heading.toLowerCase().includes(text2.toLowerCase())
    ).toBe(true);
});


// ==========================================
// TC_05: Data-Driven Test Case
// ==========================================

When('user navigates to Resources with {string} network condition', async function (condition) {
    this.failureResult =
        await this.resourcesAction.simulateResourcesFailure(condition);
});

Then('the Resources navigation request should fail with {string}', async function (condition) {
    const normalizedCondition = condition.toLowerCase();

    expect(this.failureResult).toBeTruthy();

    if (normalizedCondition === 'offline') {
        expect(this.failureResult.failed).toBe(true);
    } else if (normalizedCondition === 'server 503') {
        expect(this.failureResult.status).toBe(503);
        expect(this.failureResult.failed).toBe(true);
    } else {
        throw new Error(`Unsupported condition: ${condition}`);
    }
});
