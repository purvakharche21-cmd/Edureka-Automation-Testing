// Page Object for Edureka Home Page (Page 1)
class HomePage {
  constructor(page) {
    this.page = page;

    // Using getByRole locator
    this.resourcesDropdownBtn = page.getByRole('button', { name: 'Resources' });

    // Using getByText locator
    this.categoriesMenu = page.getByText('Categories', { exact: true }).first();

    // Using CSS selectors
    this.allCoursesLink = page.locator('a[class*="loginsignoutnav_right_links_a"]', { hasText: 'All Courses' }).first();
    this.corporateTrainingLink = page.locator('a[class*="loginsignoutnav_right_links_a"]', { hasText: 'Corporate Training' }).first();
    this.resourcesMenuItems = page.locator('.dropdown-menu a');
    this.searchTriggerBox = page.locator('div[class*="navbar_search_bx"]').first();

    // Using XPath locator
    this.categoryNavBarLinks = page.locator('//a[contains(@class,"navbar_navlist")]');

    // Using ID locator
    this.homeSearchInput = page.locator('#search-input');
  }

  // Returns locator for top header or category bar link by text
  getHeaderLinkByName(linkName) {
    return this.page
      .locator('a[class*="loginsignoutnav_right_links_a"], a[class*="navbar_navlist"]')
      .filter({ hasText: new RegExp(`^${linkName}$`, 'i') })
      .first();
  }
}

module.exports = HomePage;
