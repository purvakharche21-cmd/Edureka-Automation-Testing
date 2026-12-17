/**
 * HomePage holds only the Playwright locators for the Edureka Home Page navigation and auth checks.
 */
class HomePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;

    this.allCoursesTabCandidates = [
      this.page.getByRole('link', { name: /all courses/i }),
      this.page.getByRole('button', { name: /all courses/i }),
      this.page.locator('a:has-text("All Courses"), button:has-text("All Courses")')
    ];

    this.loginButtonCandidates = [
      this.page.getByRole('button', { name: /log\s*in/i }),
      this.page.getByRole('link', { name: /log\s*in/i }),
      this.page.locator('[data-button-name="Login"], .login_click, span:text-is("Log In")')
    ];

    this.loggedInIndicatorCandidates = [
      this.page.getByRole('link', { name: /my courses|my classroom/i }),
      this.page.getByRole('button', { name: /profile|account|my classroom/i }),
      this.page.getByText(/^profile$/i),
      this.page.locator('.user_image, .profile_name, a[href*="my-courses"]')
    ];
  }
}

module.exports = HomePage;
