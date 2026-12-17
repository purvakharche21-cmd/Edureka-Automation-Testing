const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const HomePageBannerActions = require('../../../tests/PageAction/HomePage/HomePageBannerActions');

Given('user opens the Edureka homepage for banner checks', async function () {
  this.bannerActions = new HomePageBannerActions(this.page);
  await this.bannerActions.openHomePage();
});

Then('the promotional banner should be visible', async function () {
  expect(await this.bannerActions.isBannerVisible()).toBeTruthy();
});

Then('the active banner image should be loaded', async function () {
  const images = await this.bannerActions.getActiveBannerImages();
  expect(images.length).toBeGreaterThan(0);
  expect(images.every((image) => image.loaded)).toBeTruthy();
});

Then('banner text should be readable', async function () {
  const text = await this.bannerActions.getBannerText();
  expect(text.trim().length).toBeGreaterThan(0);
});

Then('homepage promotional sections should be visible', async function () {
  const sections = await this.bannerActions.getVisiblePromotionSections();
  expect(sections.length).toBeGreaterThan(0);
});

When('user clicks the banner button for {string} with page {string}', async function (promotion, expectedSlug) {
  this.promotionResult = await this.bannerActions.clickPromotion(expectedSlug);
});

Then('the promotion page URL should contain {string}', async function (expectedSlug) {
  expect(this.page.url()).toContain(expectedSlug);
});

Then('every banner button should have a destination', async function () {
  const buttons = await this.bannerActions.getBannerButtons();
  expect(buttons.length).toBeGreaterThan(0);
  expect(buttons.every((button) => button.text && button.href.startsWith('https://www.edureka.co/'))).toBeTruthy();
});

Then('banner content should fit inside the banner', async function () {
  const layout = await this.bannerActions.getBannerContentLayout();
  const pixelTolerance = 1;
  expect(layout.length).toBeGreaterThan(0);
  for (const item of layout) {
    expect(item.width).toBeGreaterThan(0);
    expect(item.height).toBeGreaterThan(0);
    expect(item.left).toBeGreaterThanOrEqual(-pixelTolerance);
    expect(item.right).toBeLessThanOrEqual(item.bannerWidth + pixelTolerance);
    expect(item.top).toBeGreaterThanOrEqual(-pixelTolerance);
    expect(item.bottom).toBeLessThanOrEqual(item.bannerHeight + pixelTolerance);
  }
});

Then('no broken image should show in the active banner', async function () {
  const images = await this.bannerActions.getActiveBannerImages();
  expect(images.length).toBeGreaterThan(0);
  expect(images.every((image) => image.loaded)).toBeTruthy();
});
