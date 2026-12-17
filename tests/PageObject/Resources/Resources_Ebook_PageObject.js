
const { BaseClass } = require('../../BaseClass/BaseClass');

class ResourcesEbookPageObject extends BaseClass {
    constructor(page) {
        super(page);

        this.ebookUrl =
            'https://www.edureka.co/blog/ebook/aws-ebook';

        this.pageTitle = page.locator('h1');

        this.authorName = page.getByText('Swatee Chand', {
            exact: false
        }).first();

        this.ebookForm = page.locator('form.ebook_lead_form');

        this.nameInput = this.ebookForm.locator(
            'input[name="name"]'
        );

        this.emailInput = this.ebookForm.locator(
            'input[name="email"]'
        );

        this.phoneInput = this.ebookForm.locator(
            'input[name="phone_no"]'
        );

        this.downloadButton = this.ebookForm.locator(
            'a.ebook_download'
        );

        this.errorMessage = this.ebookForm.locator(
            '.errormsg'
        );
    }
}

module.exports = { ResourcesEbookPageObject };
