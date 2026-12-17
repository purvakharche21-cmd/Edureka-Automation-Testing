const {
    ResourcesCommunityPageObject
} = require('../../PageObject/Resources/Resources_Community_PageObject');

class ResourcesCommunityPageAction extends ResourcesCommunityPageObject {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        super(page);
    }

    /**
     * Navigates to a URL and retries once on transient 403/5xx responses.
     * @param {string} url
     */
    async navigateWithRetry(url) {
        let response = await this.navigateTo(url);
        let status = response?.status();

        if (!response || status === 403 || status >= 500) {
            await this.page.waitForTimeout(4000);
            response = await this.navigateTo(url);
            status = response?.status();
        }

        return { response, status };
    }

    /**
     * Opens the Edureka Community page and waits for the main heading and search bar.
     */
    async openCommunityPage() {
        const { response, status } = await this.navigateWithRetry(this.communityUrl);

        if (!response || !response.ok()) {
            throw new Error(
                `Edureka Community page loading failed. HTTP Status: ${status}`
            );
        }

        await this.waitForElementVisible(this.pageHeading);
        await this.waitForElementVisible(this.searchInput);
    }

    /**
     * Collects visibility and content metadata for static UI elements on the Community page.
     */
    async getStaticCommunityDetails() {
        const {
            pageHeading,
            searchInput,
            searchButton,
            askQuestionLink,
            categoryNavLinks,
            questionItems
        } = this.getStaticUiElements();

        await this.waitForElementVisible(pageHeading);

        return {
            headingVisible: await pageHeading.isVisible(),
            headingText: (await pageHeading.textContent())?.trim() || '',
            searchInputVisible: await searchInput.isVisible(),
            searchPlaceholder: (await searchInput.getAttribute('placeholder'))?.trim() || '',
            searchButtonVisible: await searchButton.isVisible(),
            askQuestionVisible: await askQuestionLink.isVisible(),
            categoryLinkCount: await categoryNavLinks.count(),
            questionCount: await questionItems.count()
        };
    }

    /**
     * Searches the Community forum using the search bar and returns the search results state.
     * @param {string} keyword
     */
    async searchCommunity(keyword) {
        const { searchInput } = this.getSearchElements();

        await this.waitForElementVisible(searchInput);
        await searchInput.fill(keyword);

        await Promise.all([
            this.page.waitForURL(/\/community\/search\?q=/i, {
                waitUntil: 'domcontentloaded',
                timeout: 45000
            }),
            searchInput.press('Enter')
        ]);

        try {
            await this.waitForElementVisible(this.pageHeading, 20000);
        } catch {
            await this.page.reload({ waitUntil: 'domcontentloaded', timeout: 45000 });
            await this.waitForElementVisible(this.pageHeading, 30000);
        }

        const resultCount = await this.questionItems.count();
        const firstResultTitle = resultCount > 0
            ? (await this.questionTitles.first().textContent())?.trim() || ''
            : '';

        return {
            url: this.page.url(),
            headingText: (await this.pageHeading.textContent())?.trim() || '',
            resultCount,
            firstResultTitle
        };
    }

    /**
     * Clicks a Community sidebar category link and returns the loaded category page details.
     * @param {string} categoryName
     */
    async navigateToCommunityCategory(categoryName) {
        const categoryLink = this.getCategoryLinkByName(categoryName);
        await this.waitForElementVisible(categoryLink);

        const [response] = await Promise.all([
            this.page.waitForResponse(
                res => res.url().includes('/community/') && res.request().isNavigationRequest()
            ).catch(() => null),
            categoryLink.click()
        ]);

        try {
            await this.waitForElementVisible(this.pageHeading, 20000);
        } catch {
            await this.page.reload({ waitUntil: 'domcontentloaded', timeout: 45000 });
            await this.waitForElementVisible(this.pageHeading, 30000);
        }

        return {
            status: response?.status() ?? 200,
            url: this.page.url(),
            headingText: (await this.pageHeading.textContent())?.trim() || '',
            questionCount: await this.questionItems.count()
        };
    }
}

module.exports = { ResourcesCommunityPageAction };
