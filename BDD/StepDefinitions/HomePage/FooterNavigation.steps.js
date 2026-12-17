const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const FooterActions = require('../../../tests/PageAction/HomePage/FooterActions');
const NavigationTargetActions = require('../../../tests/PageAction/HomePage/NavigationTargetActions');

Given('user is on Edureka homepage for footer checks', async function () {
  this.footerActions = new FooterActions(this.page);
  this.targetActions = new NavigationTargetActions(this.page);
  await this.footerActions.openHomePage();
});

Given('user is on the Edureka homepage', async function () {
  this.footerActions = new FooterActions(this.page);
  this.targetActions = new NavigationTargetActions(this.page);
  await this.footerActions.openHomePage();
});

When('user goes to the footer', async function () {
  await this.footerActions.scrollToFooter();
});

When('user navigates to the Work With Us section', async function () {
  await this.footerActions.navigateToWorkWithUs();
});

When('user clicks on {string}', async function (linkName) {
  await this.footerActions.clickFooterLink(linkName);
});

Then('the footer should be visible', async function () {
  expect(await this.footerActions.isFooterVisible()).toBeTruthy();
});

Then('company details should be visible', async function () {
  expect(await this.footerActions.hasCompanyDetails()).toBeTruthy();
});

Then('footer links should have a destination', async function () {
  const links = await this.footerActions.getCompanyLinks();
  expect(links.length).toBeGreaterThan(0);
  expect(links.every((link) => link.href)).toBeTruthy();
});

When('user clicks the footer link {string}', async function (linkName) {
  await this.footerActions.clickFooterLink(linkName);
});

Then('social icons should be visible', async function () {
  expect(await this.footerActions.getSocialIconCount()).toBeGreaterThan(0);
});

Then('each social icon should have a link', async function () {
  const links = await this.footerActions.getSocialIconLinks();
  expect(links.length).toBeGreaterThan(0);
  expect(links.every(Boolean)).toBeTruthy();
});

Then('copyright details should be visible', async function () {
  expect(await this.footerActions.isCopyrightVisible()).toBeTruthy();
});

Then('social icons should not point to the wrong sites', async function () {
  expect(await this.footerActions.haveCorrectSocialDestinations()).toBeTruthy();
});

