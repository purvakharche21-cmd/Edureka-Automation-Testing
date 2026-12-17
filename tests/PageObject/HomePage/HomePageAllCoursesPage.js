// Page Object for Edureka All Courses Page & Query Form (Page 2)
class AllCoursesPage {
  constructor(page) {
    this.page = page;

    // CSS locator for opening the search popup on All Courses page
    this.openSearchModalBox = page.locator('[data-target="#search_overlay_new"]').first();

    // ID locators for search box and query form inputs
    this.searchInput = page.locator('#search-input');
    this.phoneInput = page.locator('#examplenum');
    this.emailInput = page.locator('#exampleInputEmail1');

    // getByPlaceholder locator for query textarea
    this.queryTextarea = page.getByPlaceholder('Type your query here*');

    // getByRole locator for submit button
    this.submitQueryButton = page.getByRole('button', { name: 'Send to Course Counsellor' });

    // CSS locators for query form and validation error
    this.queryForm = page.locator('form.search-duq-form');
    this.visibleErrorMessage = page.locator('form.search-duq-form .errormsg:visible');

    // XPath locator for page title/banner text
    this.allCoursesBanner = page.locator('//h1 | //h2').first();
  }
}

module.exports = AllCoursesPage;
