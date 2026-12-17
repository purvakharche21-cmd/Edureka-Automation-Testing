const { BaseClass } = require('../../BaseClass/BaseClass');

class ResourcesCommunityPageObject extends BaseClass {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        super(page);

        this.communityUrl = 'https://www.edureka.co/community/';

        // Main heading on Community landing, category, and search pages
        this.pageHeading = page.locator('h1').first();

        // Community search controls
        this.searchInput = page.locator('input[name="q"].qa-search-field').first();
        this.searchButton = page.locator('button.qa-search-button').first();

        // Header / action and sidebar navigation elements
        this.askQuestionLink = page.locator('a.ga-ask-question').first();
        this.categoryNavLinks = page.locator('.qa-nav-cat-list a.qa-nav-cat-link');

        // Question list cards and titles
        this.questionItems = page.locator('.qa-q-list-item');
        this.questionTitles = page.locator('.qa-q-item-title a');
    }

    /**
     * Returns the category navigation link locator matching the given category name.
     * @param {string} categoryName
     */
    getCategoryLinkByName(categoryName) {
        return this.categoryNavLinks.filter({ hasText: categoryName }).first();
    }

    /**
     * Returns all question title locators on the current Community page.
     */
    getAllQuestionTitleElements() {
        return this.questionTitles;
    }

    /**
     * Returns search input and search button locators.
     */
    getSearchElements() {
        return {
            searchInput: this.searchInput,
            searchButton: this.searchButton
        };
    }

    /**
     * Returns key static UI locators on the Community landing page.
     */
    getStaticUiElements() {
        return {
            pageHeading: this.pageHeading,
            searchInput: this.searchInput,
            searchButton: this.searchButton,
            askQuestionLink: this.askQuestionLink,
            categoryNavLinks: this.categoryNavLinks,
            questionItems: this.questionItems
        };
    }
}

module.exports = { ResourcesCommunityPageObject };
