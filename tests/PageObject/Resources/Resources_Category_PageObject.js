const { BaseClass } = require('../../BaseClass/BaseClass');

class ResourcesCategoryPageObject extends BaseClass {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        super(page);

        this.resourcesUrl = 'https://www.edureka.co/blog/';
        this.invalidCategoryUrl =
            'https://www.edureka.co/blog/category/invalid-resource-category-404/';

        // Main heading on Resources / Category pages
        this.pageHeading = page.locator('h1.title, h1').first();

        // Resource category cards and headings on /blog/
        this.categoryCards = page.locator('.category-box');
        this.categoryNames = page.locator('.category-box h3.category-name');
        this.categoryLinks = page.locator('a:has(.category-box)');

        // Category landing section modules and summary content
        this.categoryModules = page.locator('.courses-under-categories');
        this.categoryModuleSummaries = page.locator(
            '.courses-under-categories .course-content'
        );
        this.metaDescription = page.locator('meta[name="description"]');

        // 404 / Not Found page elements
        this.notFoundSection = page.locator('section.not-found-section');
        this.notFoundHeading = page.locator('section.not-found-section h2');
        this.notFoundSubtext = page.locator('section.not-found-section span');
        this.goToBlogLink = page.locator(
            'section.not-found-section a[href*="edureka.co/blog"]'
        );
        this.headerNavLinks = page.locator('header a, nav a');
    }

    /**
     * Returns the locator for a specific category card link matching the given name.
     * @param {string} categoryName
     */
    getCategoryLinkByName(categoryName) {
        return this.categoryLinks.filter({ hasText: categoryName }).first();
    }

    /**
     * Returns the heading locator for a specific category card matching the given name.
     * @param {string} categoryName
     */
    getCategoryHeadingByName(categoryName) {
        return this.categoryNames.filter({ hasText: categoryName }).first();
    }

    /**
     * Returns all category name locators on the Resources page.
     */
    getAllCategoryElements() {
        return this.categoryNames;
    }

    /**
     * Returns the module summary/description locators on a category landing page.
     */
    getCategoryDescriptionElements() {
        return this.categoryModuleSummaries;
    }

    /**
     * Returns key locators for the 404 Not Found section and navigation recovery links.
     */
    getNotFoundElements() {
        return {
            section: this.notFoundSection,
            heading: this.notFoundHeading,
            subtext: this.notFoundSubtext,
            goToBlogLink: this.goToBlogLink,
            headerNavLinks: this.headerNavLinks
        };
    }
}

module.exports = { ResourcesCategoryPageObject };
