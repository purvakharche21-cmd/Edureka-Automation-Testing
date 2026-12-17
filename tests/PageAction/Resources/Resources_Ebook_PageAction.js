
const {
    ResourcesEbookPageObject
} = require('../../PageObject/Resources/Resources_Ebook_PageObject');

class ResourcesEbookPageAction extends ResourcesEbookPageObject {

    constructor(page) {
        super(page);
    }

    async openAwsEbookPage() {
        const response = await this.page.goto(
            this.ebookUrl,
            {
                waitUntil: 'domcontentloaded',
                timeout: 30000
            }
        );

        const status = response?.status();

        console.log('Current URL:', this.page.url());
        console.log('Response Status:', status);

        if (!response || !response.ok()) {
            throw new Error(
                `Page loading failed. HTTP Status: ${status}`
            );
        }

        await this.pageTitle.waitFor({
            state: 'visible',
            timeout: 15000
        });

        console.log(
            'Page Heading:',
            await this.pageTitle.textContent()
        );
    }

    async fillEbookDownloadForm({
        name,
        email,
        phone
    }) {
        if (name !== undefined) {
            await this.nameInput.fill(name);
        }

        if (email !== undefined) {
            await this.emailInput.fill(email);
        }

        if (phone !== undefined) {
            await this.phoneInput.fill(phone);
        }
    }

    async clickDownloadEbook() {
        await this.downloadButton.waitFor({
            state: 'visible',
            timeout: 10000
        });

        await this.downloadButton.click();
    }

    async verifyInvalidEmail() {
        const isValid = await this.emailInput.evaluate(
            el => el.checkValidity()
        );

        return isValid;
    }
}

module.exports = { ResourcesEbookPageAction };
