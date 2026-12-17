// Page Object for destination pages after header/footer navigation
class NavigationTargetPage {
  constructor(page) {
    this.page = page;
    this.pageBody = page.locator('body');
  }
}

module.exports = NavigationTargetPage;
