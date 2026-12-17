const { BaseClass } = require('../../BaseClass/BaseClass');

class VisibleAccessiblePageObject extends BaseClass {

    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        super(page);

        this.homeUrl = 'https://www.edureka.co/';

        // Desktop header Resources dropdown trigger & Blog item
        this.resourcesDropdownButton = page.getByRole('button', {
            name: /^Resources$/i
        }).first();

        this.resourcesDropdownMenu = page.locator(
            'div[class*="offering_drop"] .dropdown-menu.show'
        );

        this.desktopBlogLink = this.resourcesDropdownMenu
            .locator('a[href*="/blog"]')
            .first();

        // Mobile header hamburger menu & sidebar Blog item
        this.mobileMenuButton = page.locator(
            '.navbar_responsive_ham__1jm7L, ' +
            'button[aria-label*="menu" i]'
        ).first();

        this.mobileBlogLink = page.locator(
            '.sidebar-main-content a[href*="/blog"]'
        ).first();

        // Resources (Blog) destination page heading
        this.resourcesHeading = page.locator('h1.title, h1').first();

        // Page body
        this.pageBody = page.locator('body');
    }
}

module.exports = { VisibleAccessiblePageObject };
