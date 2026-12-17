const { test, expect } = require('@playwright/test');
const FooterActions = require('../PageAction/HomePage/FooterActions');
const NavigationTargetActions = require('../PageAction/HomePage/NavigationTargetActions');

test.describe('Footer navigation', () => {
  test('footer and company details are visible', async ({ page }) => {
    const footer = new FooterActions(page);
    await footer.openHomePage();
    await footer.scrollToFooter();

    expect(await footer.isFooterVisible()).toBeTruthy();
    expect(await footer.hasCompanyDetails()).toBeTruthy();
  });

  test('footer links have destinations', async ({ page }) => {
    const footer = new FooterActions(page);
    await footer.openHomePage();
    await footer.scrollToFooter();

    const links = await footer.getCompanyLinks();
    expect(links.length).toBeGreaterThan(0);
    expect(links.every((link) => link.href)).toBeTruthy();
  });

  for (const { name, slug } of [
    { name: 'Contact Us', slug: '/contact-us' },
    { name: 'Privacy Policy', slug: '/privacy-policy' }
  ]) {
    test(`${name} footer link opens its page`, async ({ page }) => {
      const footer = new FooterActions(page);
      const target = new NavigationTargetActions(page);
      await footer.openHomePage();
      await footer.scrollToFooter();
      await footer.clickFooterLink(name);

      expect(await target.verifyUrlContains(slug)).toContain(slug);
    });
  }

  test('social links and copyright details are visible and valid', async ({ page }) => {
    const footer = new FooterActions(page);
    await footer.openHomePage();
    await footer.scrollToFooter();

    expect(await footer.getSocialIconCount()).toBeGreaterThan(0);
    const socialLinks = await footer.getSocialIconLinks();
    expect(socialLinks.length).toBeGreaterThan(0);
    expect(socialLinks.every(Boolean)).toBeTruthy();
    expect(await footer.haveCorrectSocialDestinations()).toBeTruthy();
    expect(await footer.isCopyrightVisible()).toBeTruthy();
  });
});
