class HomePageBannerPage {
  constructor(page) {
    this.page = page;
    this.banner = page.locator('div[class*="topbannerswiper_topBanner"]').first();
    this.activeBannerImages = this.banner.locator('.swiper-slide-active img');
    this.bannerButtons = this.banner.locator('a[href]');
    this.promotionHeadings = page.locator('h1, h2, h3');
  }

  getPromotionButton(expectedSlug) {
    return this.banner.locator(`a[href*="${expectedSlug}"]`).first();
  }
}

module.exports = HomePageBannerPage;
