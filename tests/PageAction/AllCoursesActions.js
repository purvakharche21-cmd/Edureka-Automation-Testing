// Page Actions for All Courses page and Drop us your query form
const AllCoursesPage = require('../pageobject/AllCoursesPage');

class AllCoursesActions {
  constructor(page) {
    this.page = page;
    this.allCoursesPage = new AllCoursesPage(page);
  }

  // Open the query form from All Courses search popup when no course matches
  async openQueryWidget() {
    await this.page.waitForLoadState('domcontentloaded');
    await this.allCoursesPage.openSearchModalBox.waitFor({ state: 'visible', timeout: 20000 });
    await this.allCoursesPage.openSearchModalBox.click();
    await this.allCoursesPage.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.allCoursesPage.searchInput.click();
    await this.allCoursesPage.searchInput.pressSequentially('zzzznotfound999', { delay: 40 });
    await this.allCoursesPage.queryForm.waitFor({ state: 'visible', timeout: 20000 });
  }

  // Fill query form inputs and click submit
  async submitQueryDetails(queryText, phoneNumber, email) {
    await this.allCoursesPage.queryTextarea.fill(queryText);
    await this.allCoursesPage.phoneInput.fill(phoneNumber);
    await this.allCoursesPage.emailInput.fill(email);
    await this.allCoursesPage.submitQueryButton.click();
  }

  // Read visible validation error messages from query form
  async getPhoneValidationError() {
    await this.allCoursesPage.visibleErrorMessage.first().waitFor({ state: 'visible', timeout: 10000 });
    const errors = await this.allCoursesPage.visibleErrorMessage.allInnerTexts();
    return errors.map((msg) => msg.trim());
  }

  async isQuerySubmissionBlocked() {
    const successVisible = await this.page
      .getByText(/thank you|submitted successfully|we will get back|query (has been )?(submitted|received)/i)
      .first()
      .isVisible()
      .catch(() => false);

    return !successVisible;
  }
}

module.exports = AllCoursesActions;
