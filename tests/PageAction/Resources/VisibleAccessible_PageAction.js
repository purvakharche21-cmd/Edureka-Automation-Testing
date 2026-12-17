const {
    VisibleAccessiblePageObject
} = require('../../PageObject/Resources/VisibleAccessible_PageObject');

class VisibleAccessiblePageAction extends VisibleAccessiblePageObject {

    constructor(page) {
        super(page);
    }

    // ==========================================
    // Open Edureka Homepage
    // ==========================================

    async openEdurekaHomePage() {
        let response = await this.navigateTo(this.homeUrl);
        let status = response?.status();

        // Retry once after a brief pause if CloudFront/server returns a transient 403 or 5xx
        if (!response || status === 403 || status >= 500) {
            await this.page.waitForTimeout(5000);
            response = await this.navigateTo(this.homeUrl);
            status = response?.status();
        }

        if (!response || !response.ok()) {
            throw new Error(
                `Edureka homepage loading failed. HTTP Status: ${status}`
            );
        }

        await this.waitForElementVisible(this.pageBody);
    }

    // ==========================================
    // Open Resources Menu & Return Blog Link
    // ==========================================

    async getResourcesBlogLink(layout = 'desktop') {
        const normalizedLayout = layout.toLowerCase();

        if (normalizedLayout === 'mobile') {
            await this.waitForElementVisible(this.mobileMenuButton);
            await this.mobileMenuButton.click();
            await this.waitForElementVisible(this.mobileBlogLink);
            return this.mobileBlogLink;
        }

        if (normalizedLayout === 'desktop') {
            await this.waitForElementVisible(this.resourcesDropdownButton);
            const isExpanded = await this.resourcesDropdownButton.getAttribute('aria-expanded');
            if (isExpanded !== 'true') {
                await this.resourcesDropdownButton.click();
            }
            await this.waitForElementVisible(this.desktopBlogLink);
            return this.desktopBlogLink;
        }

        throw new Error(`Unsupported layout: ${layout}`);
    }

    // ==========================================
    // Click Resources -> Blog Navigation
    // ==========================================

    async clickResources(layout = 'desktop') {
        const blogLink = await this.getResourcesBlogLink(layout);
        const isVisible = await blogLink.isVisible();
        const isEnabled = await blogLink.isEnabled();

        await Promise.all([
            this.page.waitForURL(/edureka\.co\/blog/i, { timeout: 30000 }),
            blogLink.click()
        ]);

        await this.page.waitForLoadState('domcontentloaded')
            .catch(() => {});

        return isVisible && isEnabled;
    }

    // ==========================================
    // Get Current Page URL
    // ==========================================

    async getCurrentPageURL() {
        return this.page.url();
    }

    // ==========================================
    // Verify Official Edureka URL
    // ==========================================

    async isOfficialEdurekaURL() {
        const currentURL = new URL(this.page.url());

        return (
            currentURL.protocol === 'https:' &&
            (
                currentURL.hostname === 'www.edureka.co' ||
                currentURL.hostname === 'edureka.co'
            )
        );
    }

    // ==========================================
    // Get Resources Page Heading
    // ==========================================

    async getResourcesHeading() {
        await this.waitForElementVisible(this.resourcesHeading);
        return (await this.resourcesHeading.textContent())?.trim() || '';
    }

    // ==========================================
    // TC_05: Simulate Network Failure
    // ==========================================

    async simulateResourcesFailure(mode) {
        const normalizedMode = mode.toLowerCase();
        const blogLink = await this.getResourcesBlogLink('desktop');
        const href = await blogLink.getAttribute('href');

        if (!href) {
            throw new Error('Resources Blog link href was not found');
        }

        const resourceURL = new URL(href, this.page.url()).href;
        const matchesResource = url => url.href.startsWith(resourceURL);

        try {
            if (normalizedMode === 'offline') {
                await this.page.route(matchesResource, async route => {
                    await route.abort('internetdisconnected');
                });

                const failurePromise = this.page.waitForEvent(
                    'requestfailed',
                    request => request.url().startsWith(resourceURL)
                );

                await blogLink.click().catch(() => {});

                const failedRequest = await failurePromise;

                return {
                    mode: 'offline',
                    failed: true,
                    error: failedRequest.failure()?.errorText || 'net::ERR_INTERNET_DISCONNECTED'
                };
            }

            if (normalizedMode === 'server 503') {
                await this.page.route(matchesResource, async route => {
                    await route.fulfill({
                        status: 503,
                        contentType: 'text/html',
                        body: '<h1>Service Temporarily Unavailable</h1>'
                    });
                });

                const responsePromise = this.page.waitForResponse(
                    response => response.url().startsWith(resourceURL)
                );

                await blogLink.click().catch(() => {});

                const response = await responsePromise;

                return {
                    mode: 'server 503',
                    status: response.status(),
                    failed: response.status() === 503
                };
            }

            throw new Error(`Unsupported failure mode: ${mode}`);
        } finally {
            await this.page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
        }
    }
}

// Export Page Action
module.exports = { VisibleAccessiblePageAction };
