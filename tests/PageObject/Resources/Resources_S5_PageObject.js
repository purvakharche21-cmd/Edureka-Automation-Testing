const { BaseClass } = require('../../BaseClass/BaseClass');

class ResourcesS5PageObject extends BaseClass {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        super(page);

        this.resourcesUrl = 'https://www.edureka.co/blog/';
        this.sampleTutorialUrl = 'https://www.edureka.co/blog/devops-tutorial';
        this.invalidTutorialUrl = 'https://www.edureka.co/blog/invalid-tutorial-xyz';

        // Tutorials / learning guide links displayed on the Resources page
        this.tutorialLinks = page.locator(
            'a.ga-popular-blogs[href*="-tutorial"], a.ga-recent-blogs[href*="-tutorial"], a[href*="-tutorial"]'
        );
        this.popularTutorialTitleLinks = page.locator(
            'a.ga-popular-blogs[href*="-tutorial"]'
        );

        // Opened tutorial page header & introductory overview content
        this.tutorialTitle = page.locator('h1').first();
        this.tutorialIntroParagraphs = page.locator('.blog-content p');
        this.metaDescription = page.locator('meta[name="description"]');

        // 404 / Not Found page elements
        this.notFoundSection = page.locator('section.not-found-section');
        this.notFoundHeading = page.locator('section.not-found-section h2');
        this.goToBlogLink = page.locator(
            'section.not-found-section a[href*="edureka.co/blog"]'
        );
        this.headerNavLinks = page.locator('header a, nav a');
    }

    /**
     * Returns a visible tutorial link locator matching the given tutorial title/slug keyword.
     * @param {string} tutorialKeyword
     */
    getTutorialLinkByKeyword(tutorialKeyword) {
        return this.popularTutorialTitleLinks
            .filter({ hasText: tutorialKeyword })
            .first();
    }

    /**
     * Returns all tutorial link locators on the Resources page.
     */
    getAllTutorialLinks() {
        return this.tutorialLinks;
    }

    /**
     * Returns tutorial title and overview locators for the opened tutorial page.
     */
    getTutorialHeaderElements() {
        return {
            title: this.tutorialTitle,
            introParagraphs: this.tutorialIntroParagraphs,
            metaDescription: this.metaDescription
        };
    }

    /**
     * Returns locators for the 404 page section and intact navigation links.
     */
    getNotFoundElements() {
        return {
            section: this.notFoundSection,
            heading: this.notFoundHeading,
            goToBlogLink: this.goToBlogLink,
            headerNavLinks: this.headerNavLinks
        };
    }
}

module.exports = { ResourcesS5PageObject };
