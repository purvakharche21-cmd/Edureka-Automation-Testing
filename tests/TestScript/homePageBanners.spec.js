const { test, expect } = require('@playwright/test');
const HomePageBannerActions = require('../PageAction/HomePage/HomePageBannerActions');

test.describe('Homepage banners', () => {
  test('promotional banner, image, and text are visible', async ({ page }) => {
    const banners = new HomePageBannerActions(page);
    await banners.openHomePage();

    expect(await banners.isBannerVisible()).toBeTruthy();
    const images = await banners.getActiveBannerImages();
    expect(images.length).toBeGreaterThan(0);
    expect(images.every((image) => image.loaded)).toBeTruthy();
    expect((await banners.getBannerText()).length).toBeGreaterThan(0);
  });

  test('promotional sections and banner buttons are present', async ({ page }) => {
    const banners = new HomePageBannerActions(page);
    await banners.openHomePage();

    expect((await banners.getVisiblePromotionSections()).length).toBeGreaterThan(0);
    const buttons = await banners.getBannerButtons();
    expect(buttons.length).toBeGreaterThan(0);
    expect(buttons.every((button) => (
      button.text && button.href.startsWith('https://www.edureka.co/')
    ))).toBeTruthy();
  });

  test('promotion buttons open their expected pages', async ({ page }) => {
    const banners = new HomePageBannerActions(page);
    const promotions = [
      '/artificial-intelligence-certification-courses',
      '/online-doctorate-programs',
      '/executive-programs/pgp-generative-ai-machine-learning-certification-training'
    ];

    for (const slug of promotions) {
      await banners.openHomePage();
      const result = await banners.clickPromotion(slug);
      expect(result.url).toContain(slug);
    }
  });

  test('banner content fits and its active image is not broken', async ({ page }) => {
    const banners = new HomePageBannerActions(page);
    await banners.openHomePage();

    const layout = await banners.getBannerContentLayout();
    expect(layout.length).toBeGreaterThan(0);
    for (const item of layout) {
      expect(item.width).toBeGreaterThan(0);
      expect(item.height).toBeGreaterThan(0);
      expect(item.left).toBeGreaterThanOrEqual(-1);
      expect(item.right).toBeLessThanOrEqual(item.bannerWidth + 1);
      expect(item.top).toBeGreaterThanOrEqual(-1);
      expect(item.bottom).toBeLessThanOrEqual(item.bannerHeight + 1);
    }

    const images = await banners.getActiveBannerImages();
    expect(images.length).toBeGreaterThan(0);
    expect(images.every((image) => image.loaded)).toBeTruthy();
  });
});
