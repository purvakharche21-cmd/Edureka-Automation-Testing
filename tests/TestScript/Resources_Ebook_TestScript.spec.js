
const { test, expect } = require('@playwright/test');

const {
    ResourcesEbookPageAction
} = require('../PageAction/Resources/Resources_Ebook_PageAction');

test.describe('EPIC-03: Resources - Edureka AWS eBook Module', () => {

    let ebookAction;

    test.beforeEach(async ({ page }) => {
        ebookAction = new ResourcesEbookPageAction(page);
        await ebookAction.openAwsEbookPage();
    });

    test('TC_01 (Static): Verify eBook Header, Metadata and Form Visibility',
        async () => {

            await expect(ebookAction.pageTitle).toBeVisible();
            await expect(ebookAction.pageTitle).toContainText('AWS');

            await expect(ebookAction.authorName).toBeVisible();

            await expect(ebookAction.nameInput).toBeVisible();
            await expect(ebookAction.emailInput).toBeVisible();
            await expect(ebookAction.phoneInput).toBeVisible();

            await expect(ebookAction.downloadButton).toBeVisible();
        }
    );

    test('TC_02 (Positive): Verify eBook Form with Valid Details',
        async () => {

            await ebookAction.fillEbookDownloadForm({
                name: 'Sneha Patil',
                email: 'sneha.patil@example.com',
                phone: '9822011223'
            });

            await expect(ebookAction.nameInput)
                .toHaveValue('Sneha Patil');

            await expect(ebookAction.emailInput)
                .toHaveValue('sneha.patil@example.com');

            await expect(ebookAction.phoneInput)
                .toHaveValue('9822011223');
        }
    );

    test('TC_03 (Positive): Verify eBook Form with Multi-Word Name',
        async () => {

            await ebookAction.fillEbookDownloadForm({
                name: 'Vikram Rajendra Joshi',
                email: 'vikram.j@example.com',
                phone: '9765432109'
            });

            await expect(ebookAction.nameInput)
                .toHaveValue('Vikram Rajendra Joshi');

            await expect(ebookAction.emailInput)
                .toHaveValue('vikram.j@example.com');

            await expect(ebookAction.phoneInput)
                .toHaveValue('9765432109');
        }
    );

    const phoneData = [
        '9822011223',
        '9765432109',
        '9876543210'
    ];

    for (const phone of phoneData) {

        test(`TC_04 (Data Driven): Verify Phone Number - ${phone}`,
            async () => {

                await ebookAction.fillEbookDownloadForm({
                    name: 'Test User',
                    email: 'testuser@example.com',
                    phone: phone
                });

                await expect(ebookAction.phoneInput)
                    .toHaveValue(phone);
            }
        );
    }

    test('TC_05 (Negative): Verify Invalid Email Validation',
        async () => {

            await ebookAction.fillEbookDownloadForm({
                name: 'Test User',
                email: 'testusergmail.com',
                phone: '9876543210'
            });

            const isValid =
                await ebookAction.verifyInvalidEmail();

            expect(isValid).toBe(false);
        }
    );
});
