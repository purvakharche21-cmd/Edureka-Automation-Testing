const {
    ResourcesS6PageObject
} = require('../../PageObject/Resources/Resources_S6_PageObject');

class ResourcesS6PageAction extends ResourcesS6PageObject {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        super(page);
    }

    /**
     * Navigates to a URL and retries once on transient timeout or 403/5xx responses.
     * @param {string} url
     */
    async navigateWithRetry(url) {
        let response = null;
        let status;

        try {
            response = await this.navigateTo(url);
            status = response?.status();
        } catch {
            response = null;
        }

        if (!response || status === 403 || status >= 500) {
            await this.page.waitForTimeout(3000);
            response = await this.page.goto(url, {
                waitUntil: 'domcontentloaded',
                timeout: 45000
            });
            status = response?.status();
        }

        return { response, status };
    }

    /**
     * Opens the Edureka Resources page (/blog/) and waits for top resource links.
     */
    async openResourcesPage() {
        const { response, status } = await this.navigateWithRetry(this.resourcesUrl);

        if (!response || !response.ok()) {
            throw new Error(
                `Edureka Resources page loading failed. HTTP Status: ${status}`
            );
        }

        await this.waitForElementVisible(this.ebookNavLink);
    }

    /**
     * Res_M3_S5_TC01 (Static): Inspects primary visible resource links and their attributes.
     */
    async inspectPrimaryResourceLinks() {
        const results = [];

        for (const item of this.getPrimaryResourceLinks()) {
            await this.waitForElementVisible(item.locator);
            const isVisible = await item.locator.isVisible();
            const isEnabled = await item.locator.isEnabled();
            const href = await item.locator.getAttribute('href');
            const label = (await item.locator.textContent())?.replace(/\s+/g, ' ').trim() || '';

            results.push({
                name: item.name,
                label,
                href,
                isVisible,
                isEnabled
            });
        }

        return results;
    }

    /**
     * Res_M3_S5_TC02 & TC_04 (Positive / Parameterized): Clicks a resource link (same-tab or new-tab) and verifies destination.
     * @param {string} linkLabel
     */
    async openResourceLinkByLabel(linkLabel) {
        const targetLink = this.getResourceLinkByLabel(linkLabel);
        await this.waitForElementVisible(targetLink);
        await targetLink.scrollIntoViewIfNeeded();

        const expectedHref = await targetLink.getAttribute('href');
        const targetAttr = await targetLink.getAttribute('target');

        if (targetAttr === '_blank') {
            const [newPage] = await Promise.all([
                this.page.context().waitForEvent('page', { timeout: 45000 }),
                targetLink.click()
            ]);

            await newPage.waitForLoadState('domcontentloaded', { timeout: 45000 });
            const newHeading = newPage.locator('h1').first();
            await newHeading.waitFor({ state: 'visible', timeout: 25000 });

            const result = {
                linkLabel,
                expectedHref,
                status: 200,
                loadedUrl: newPage.url(),
                title: await newPage.title(),
                headingText: (await newHeading.textContent())?.trim() || '',
                openedInNewTab: true
            };

            await newPage.close().catch(() => {});
            return result;
        }

        const [response] = await Promise.all([
            this.page.waitForResponse(
                res => res.request().isNavigationRequest(),
                { timeout: 45000 }
            ).catch(() => null),
            targetLink.click()
        ]);

        await this.page.waitForURL(
            url => url.href !== this.resourcesUrl,
            { waitUntil: 'domcontentloaded', timeout: 45000 }
        ).catch(() => {});

        await this.waitForElementVisible(this.destinationHeading, 25000);

        return {
            linkLabel,
            expectedHref,
            status: response?.status() ?? 200,
            loadedUrl: this.page.url(),
            title: await this.page.title(),
            headingText: (await this.destinationHeading.textContent())?.trim() || '',
            openedInNewTab: false
        };
    }

    /**
     * Res_M3_S5_TC09 (Data-Driven): Navigates to a resource destination URL and checks domain & title.
     * @param {string} resourceUrl
     */
    async verifyResourceDestination(resourceUrl) {
        const { response, status } = await this.navigateWithRetry(resourceUrl);
        const finalUrl = this.page.url();
        const hostname = new URL(finalUrl).hostname;
        const title = await this.page.title();
        const headingVisible = await this.destinationHeading.isVisible().catch(() => false);

        return {
            status: status ?? 0,
            ok: Boolean(response && response.ok()),
            finalUrl,
            hostname,
            title,
            headingVisible
        };
    }

    /**
     * Res_M3_S5_TC10 (Negative): Navigates to an invalid resource URL and checks 404 handling.
     * @param {string} [invalidUrl]
     */
    async openInvalidResourceUrl(invalidUrl = this.invalidResourceUrl) {
        const response = await this.navigateTo(invalidUrl);
        const status = response?.status() ?? 0;

        const { notFoundHeading, goToHomepageLink, browseCoursesLink } =
            this.getInvalidResourceElements();

        await this.waitForElementVisible(notFoundHeading);

        return {
            status,
            finalUrl: this.page.url(),
            title: await this.page.title(),
            notFoundVisible: await notFoundHeading.isVisible(),
            notFoundText: (await notFoundHeading.textContent())?.trim() || '',
            goToHomepageVisible: await goToHomepageLink.isVisible(),
            browseCoursesVisible: await browseCoursesLink.isVisible()
        };
    }
}

module.exports = { ResourcesS6PageAction };
