const {
    ResourcesCategoryPageObject
} = require('../../PageObject/Resources/Resources_Category_PageObject');

const CATEGORY_ALIASES = {
    ai: 'Artificial Intelligence'
};

class ResourcesCategoryPageAction extends ResourcesCategoryPageObject {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        super(page);
    }

    /**
     * Navigates to a URL and retries once if a transient 403/5xx response occurs.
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
     * Opens the Edureka Resources (/blog/) page and waits for categories to render.
     */
    async openResourcesPage() {
        const { response, status } = await this.navigateWithRetry(this.resourcesUrl);

        if (!response || !response.ok()) {
            throw new Error(
                `Edureka Resources page loading failed. HTTP Status: ${status}`
            );
        }

        await this.waitForElementVisible(this.categoryNames.first());
    }

    /**
     * Collects all resource category names and visibility status from /blog/.
     */
    async getAllVisibleCategories() {
        const count = await this.categoryNames.count();
        const names = [];
        let visibleCount = 0;

        for (let i = 0; i < count; i++) {
            const item = this.categoryNames.nth(i);
            const isVisible = await item.isVisible();
            const text = (await item.textContent())?.trim() || '';

            if (isVisible) {
                visibleCount++;
            }
            if (text) {
                names.push(text);
            }
        }

        return {
            totalCount: count,
            visibleCount,
            names
        };
    }

    /**
     * Resolves parameterized category labels (including shorthand aliases like "AI").
     * @param {string} categoryInput
     */
    resolveCategorySearchText(categoryInput) {
        const normalized = categoryInput.trim().toLowerCase();
        return CATEGORY_ALIASES[normalized] || categoryInput.trim();
    }

    /**
     * Finds and inspects a category card by its parameterized name.
     * @param {string} categoryInput
     */
    async getCategoryDetailsByName(categoryInput) {
        const searchText = this.resolveCategorySearchText(categoryInput);
        const headingLocator = this.getCategoryHeadingByName(searchText);
        const linkLocator = this.getCategoryLinkByName(searchText);

        await this.waitForElementVisible(headingLocator);

        const matchedName = (await headingLocator.textContent())?.trim() || '';
        const isVisible = await headingLocator.isVisible();
        const href = await linkLocator.getAttribute('href');

        return {
            requestedName: categoryInput,
            matchedName,
            isVisible,
            href
        };
    }

    /**
     * Opens a category landing page by clicking its card on /blog/ and waits for its content.
     * @param {string} categoryName
     */
    async openCategoryLandingSection(categoryName) {
        const linkLocator = this.getCategoryLinkByName(categoryName);
        await this.waitForElementVisible(linkLocator);

        const [response] = await Promise.all([
            this.page.waitForResponse(
                res => res.url().includes('/blog/category/') && res.request().isNavigationRequest()
            ).catch(() => null),
            linkLocator.click()
        ]);

        await this.waitForElementVisible(this.pageHeading);

        return {
            status: response?.status() ?? 200,
            url: this.page.url()
        };
    }

    /**
     * Collects heading, meta description, and visible module summary texts from a category page.
     */
    async getCategoryDescriptions() {
        await this.waitForElementVisible(this.pageHeading);

        const headingText = (await this.pageHeading.textContent())?.trim() || '';
        const metaDesc = (await this.metaDescription.getAttribute('content'))?.trim() || '';

        const summaryCount = await this.categoryModuleSummaries.count();
        const summaries = [];

        for (let i = 0; i < summaryCount; i++) {
            const summaryEl = this.categoryModuleSummaries.nth(i);
            const isVisible = await summaryEl.isVisible();
            const text = (await summaryEl.textContent())?.replace(/\s+/g, ' ').trim() || '';
            if (isVisible && text) {
                summaries.push(text);
            }
        }

        return {
            headingText,
            metaDescription: metaDesc,
            moduleCount: await this.categoryModules.count(),
            summaries
        };
    }

    /**
     * Navigates to a category URL directly and returns status, final URL, title, and heading.
     * @param {string} categoryUrl
     */
    async navigateToCategoryUrl(categoryUrl) {
        const { response, status } = await this.navigateWithRetry(categoryUrl);
        const title = await this.page.title();
        const headingVisible = await this.pageHeading.isVisible().catch(() => false);
        const headingText = headingVisible
            ? (await this.pageHeading.textContent())?.trim() || ''
            : '';

        return {
            status: status ?? 0,
            ok: Boolean(response && response.ok()),
            finalUrl: this.page.url(),
            title,
            headingVisible,
            headingText
        };
    }

    /**
     * Navigates to an invalid resource category URL and inspects the 404 page and nav links.
     * @param {string} [invalidUrl]
     */
    async navigateToInvalidCategory(invalidUrl = this.invalidCategoryUrl) {
        const response = await this.navigateTo(invalidUrl);
        const status = response?.status() ?? 0;

        const { section, heading, subtext, goToBlogLink, headerNavLinks } =
            this.getNotFoundElements();

        await this.waitForElementVisible(section);

        const notFoundHeading = (await heading.textContent())?.trim() || '';
        const notFoundSubtext = (await subtext.textContent())?.trim() || '';
        const goToBlogVisible = await goToBlogLink.isVisible();
        const goToBlogHref = await goToBlogLink.getAttribute('href');
        const totalNavLinks = await headerNavLinks.count();

        return {
            status,
            finalUrl: this.page.url(),
            title: await this.page.title(),
            notFoundVisible: await section.isVisible(),
            notFoundHeading,
            notFoundSubtext,
            goToBlogVisible,
            goToBlogHref,
            totalNavLinks
        };
    }
}

module.exports = { ResourcesCategoryPageAction };
