const {
    ResourcesS5PageObject
} = require('../../PageObject/Resources/Resources_S5_PageObject');

class ResourcesS5PageAction extends ResourcesS5PageObject {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        super(page);
    }

    /**
     * Navigates to a URL and retries once after a brief pause on transient 403/5xx responses.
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
     * TC_01 Precondition / Step 1: Open the Edureka Resources / Tutorials section.
     */
    async openResourcesTutorialsSection() {
        const { response, status } = await this.navigateWithRetry(this.resourcesUrl);

        if (!response || !response.ok()) {
            throw new Error(
                `Edureka Resources page loading failed. HTTP Status: ${status}`
            );
        }

        await this.waitForElementVisible(this.popularTutorialTitleLinks.first());
    }

    /**
     * TC_01: Collects all visible technology tutorial titles and hrefs from the Resources section.
     */
    async getDisplayedTutorials() {
        const allLinks = this.getAllTutorialLinks();
        const count = await allLinks.count();
        const tutorials = [];

        for (let i = 0; i < count; i++) {
            const link = allLinks.nth(i);
            const isVisible = await link.isVisible();
            const text = (await link.textContent())?.replace(/\s+/g, ' ').trim() || '';
            const href = await link.getAttribute('href');

            if (isVisible && text.length > 2 && !/^\d+$/.test(text) && href) {
                tutorials.push({ text, href });
            }
        }

        return {
            totalMatchedLinks: count,
            visibleTutorialCount: tutorials.length,
            tutorials
        };
    }

    /**
     * TC_02: Clicks a specific tutorial link on the Resources page and verifies the loaded page.
     * @param {string} tutorialKeyword
     */
    async openTutorialByName(tutorialKeyword) {
        const tutorialLink = this.getTutorialLinkByKeyword(tutorialKeyword);
        await this.waitForElementVisible(tutorialLink);

        const expectedHref = await tutorialLink.getAttribute('href');
        const expectedSlug = expectedHref
            ? new URL(expectedHref, this.resourcesUrl).pathname.replace(/\/+$/, '')
            : '';

        const [response] = await Promise.all([
            this.page.waitForResponse(
                res =>
                    res.url().includes(expectedSlug) &&
                    res.request().isNavigationRequest()
            ).catch(() => null),
            tutorialLink.click()
        ]);

        await this.waitForElementVisible(this.tutorialTitle);

        return {
            requestedTutorial: tutorialKeyword,
            expectedHref,
            status: response?.status() ?? 200,
            loadedUrl: this.page.url(),
            headingText: (await this.tutorialTitle.textContent())?.trim() || ''
        };
    }

    /**
     * TC_03: Opens a tutorial page and inspects its header title and introductory overview description.
     * @param {string} [tutorialUrl]
     */
    async getTutorialHeaderAndOverview(tutorialUrl = this.sampleTutorialUrl) {
        const { response, status } = await this.navigateWithRetry(tutorialUrl);

        if (!response || !response.ok()) {
            throw new Error(
                `Tutorial page loading failed. HTTP Status: ${status}`
            );
        }

        const { title, introParagraphs, metaDescription } =
            this.getTutorialHeaderElements();

        await this.waitForElementVisible(title);

        const titleVisible = await title.isVisible();
        const titleText = (await title.textContent())?.trim() || '';
        const metaDescText = (await metaDescription.getAttribute('content'))?.trim() || '';

        const pCount = await introParagraphs.count();
        let introText = '';
        for (let i = 0; i < pCount; i++) {
            const candidate = introParagraphs.nth(i);
            if (await candidate.isVisible()) {
                const txt = (await candidate.textContent())?.replace(/\s+/g, ' ').trim() || '';
                if (txt.length > 30) {
                    introText = txt;
                    break;
                }
            }
        }

        return {
            status: status ?? 200,
            url: this.page.url(),
            titleVisible,
            titleText,
            metaDescription: metaDescText,
            introText
        };
    }

    /**
     * TC_10: Navigates to an invalid tutorial URL and checks graceful 404 handling.
     * @param {string} [invalidUrl]
     */
    async navigateToInvalidTutorialUrl(invalidUrl = this.invalidTutorialUrl) {
        const response = await this.navigateTo(invalidUrl);
        const status = response?.status() ?? 0;

        const { section, heading, goToBlogLink, headerNavLinks } =
            this.getNotFoundElements();

        await this.waitForElementVisible(section);

        return {
            status,
            finalUrl: this.page.url(),
            title: await this.page.title(),
            notFoundVisible: await section.isVisible(),
            notFoundHeading: (await heading.textContent())?.trim() || '',
            goToBlogVisible: await goToBlogLink.isVisible(),
            goToBlogHref: await goToBlogLink.getAttribute('href'),
            totalNavLinks: await headerNavLinks.count()
        };
    }
}

module.exports = { ResourcesS5PageAction };
