
const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

// ==========================================
// COMMON STEP: Open Edureka AWS eBook page
// ==========================================

Given('user opens the Edureka AWS eBook page', async function () {
    await this.ebookAction.openAwsEbookPage();
});


// ==========================================
// TC_01: Static Test Case
// Verify Header, Metadata and Form Visibility
// ==========================================

Then('the eBook heading should be visible', async function () {
    await expect(this.ebookAction.pageTitle).toBeVisible();
    await expect(this.ebookAction.pageTitle).toContainText('AWS');
});

Then('the author name should be visible', async function () {
    await expect(this.ebookAction.authorName).toBeVisible();
});

Then('all eBook form fields should be visible', async function () {
    await expect(this.ebookAction.nameInput).toBeVisible();
    await expect(this.ebookAction.emailInput).toBeVisible();
    await expect(this.ebookAction.phoneInput).toBeVisible();
});

Then('the Download Ebook link should be visible', async function () {
    await expect(this.ebookAction.downloadButton).toBeVisible();
});


// ==========================================
// TC_02: Positive Test Case
// Verify eBook Form with Valid Details
// ==========================================

When('user enters name {string}, email {string}, and phone {string}', async function (name, email, phone) {
    await this.ebookAction.fillEbookDownloadForm({
        name: name,
        email: email,
        phone: phone
    });
});

Then('the name field should contain {string}', async function (name) {
    await expect(this.ebookAction.nameInput).toHaveValue(name);
});

Then('the email field should contain {string}', async function (email) {
    await expect(this.ebookAction.emailInput).toHaveValue(email);
});

Then('the phone field should contain {string}', async function (phone) {
    await expect(this.ebookAction.phoneInput).toHaveValue(phone);
});


// ==========================================
// TC_03: Positive Test Case
// Verify eBook Form with Multi-Word Name
// ==========================================

// Uses the same reusable steps as TC_02.
// The different name and email are provided in the Feature file.


// ==========================================
// TC_04: Data-Driven Test Case
// Verify eBook Form with Different Phone Numbers
// ==========================================

// Uses the phone field verification step defined above.
// Scenario Outline executes once for each Examples row.


// ==========================================
// TC_05: Negative Test Case
// Verify Invalid Email Validation
// ==========================================

Then('the email should be considered invalid', async function () {
    const isValid = await this.ebookAction.verifyInvalidEmail();

    expect(isValid).toBe(false);
});
