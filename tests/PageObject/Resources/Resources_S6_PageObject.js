const { BaseClass } = require('../../BaseClass/BaseClass');

class ResourcesS6PageObject extends BaseClass {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        super(page);

        this.resourcesUrl = 'https://www.edureka.co/blog/';
        this.invalidResourceUrl = 'https://www.edureka.co/resources/invalid-test-000';

        // Visible resource section links on /blog/
        this.webinarsNavLink = page.locator(
            'a.ga-webinar-link[href*="webinars"]'
        ).first();
        this.ebookNavLink = page.locator(
            'a.ga-webinar-link[href*="/blog/ebook"]'
        ).first();
        this.communityResourceLink = page.locator(
            'a[href="https://www.edureka.co/community/"]'
        ).first();
        this.resourceSectionLinks = page.locator(
            'a.ga-webinar-link, a[href*="/blog/"], a[href*="edureka.co/community"], a[href*="edureka.co/webinars"]'
        );

        // Destination page heading
        this.destinationHeading = page.locator('h1').first();

        // Invalid resource URL (/resources/invalid-test-000) 404 elements
        this.notFoundHeading = page.locator('h1').filter({
            hasText: /could not be found/i
        }).first();
        this.goToHomepageLink = page.locator(
            'a[href="https://www.edureka.co/"]'
        ).filter({ hasText: /Go to Homepage/i }).first();
        this.browseCoursesLink = page.locator(
            'a[href="https://www.edureka.co/all-courses"]'
        ).first();
    }

    /**
     * Returns the visible resource link locator matching a known label (`Webinars`, `Ebook`, `Community`).
     * @param {string} linkLabel
     */
    getResourceLinkByLabel(linkLabel) {
        const normalized = linkLabel.trim().toLowerCase();
        if (normalized.includes('webinar')) return this.webinarsNavLink;
        if (normalized.includes('ebook')) return this.ebookNavLink;
        if (normalized.includes('community')) return this.communityResourceLink;
        return this.resourceSectionLinks.filter({ hasText: linkLabel }).first();
    }

    /**
     * Returns the primary visible resource links inspected in TC_01.
     */
    getPrimaryResourceLinks() {
        return [
            { name: 'Webinars', locator: this.webinarsNavLink },
            { name: 'Ebook', locator: this.ebookNavLink },
            { name: 'Community', locator: this.communityResourceLink }
        ];
    }

    /**
     * Returns 404 Not Found locators for invalid /resources/... URL checks.
     */
    getInvalidResourceElements() {
        return {
            notFoundHeading: this.notFoundHeading,
            goToHomepageLink: this.goToHomepageLink,
            browseCoursesLink: this.browseCoursesLink
        };
    }
}

module.exports = { ResourcesS6PageObject };
