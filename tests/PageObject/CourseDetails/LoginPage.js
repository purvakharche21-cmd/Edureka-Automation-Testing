class LoginPage {
  constructor(page) {
    this.page = page;

    this.loginTriggerCandidates = [
      this.page.locator("//span[normalize-space()='Log In'] | //button[normalize-space()='Log In'] | //button[normalize-space()='Log in']").first(),
      this.page.getByRole('button', { name: /log\s*in/i }),
      this.page.getByRole('link', { name: /log\s*in/i }),
      this.page.locator('[data-button-name="Login"], .login_click, span:text-is("Log In")')
    ];

    this.loginModalScope = this.page
      .locator('[role="dialog"], .loginsignup_modalname__mxGCO, .modal.show')
      .filter({ visible: true })
      .last();

    this.emailInputCandidates = [
      this.loginModalScope.locator('#si_popup_email, input[type="email"], input[name="email"]'),
      this.loginModalScope.getByPlaceholder(/email/i),
      this.loginModalScope.getByLabel(/email/i)
    ];

    this.passwordInputCandidates = [
      this.loginModalScope.locator('#si_popup_passwd, input[type="password"], input[name="password"]'),
      this.loginModalScope.getByPlaceholder(/password/i),
      this.loginModalScope.getByLabel(/password/i)
    ];

    this.loginSubmitCandidates = [
      this.loginModalScope.getByRole('button', { name: /^(login|log\s*in|sign\s*in)$/i }),
      this.loginModalScope.locator('button.clik_btn_log, button[type="submit"]')
    ];

    this.loginErrorCandidates = [
      this.loginModalScope.getByText(/sign in failed|invalid login credentials/i),
      this.loginModalScope
        .locator('[class*="error" i], .alert, div, p, span')
        .filter({ hasText: /sign in failed|invalid login credentials|invalid|incorrect/i })
    ];

    this.loginModalCloseCandidates = [
      this.loginModalScope.locator('button.close, [class*="close" i], [aria-label="Close"]')
    ];

    this.profileDropdownToggle = this.page
      .locator("//header//li[contains(@class,'dropdown')]/a | //img[contains(@class,'user')]/parent::a | //button[@id='dropdown-user_drop']")
      .first();

    this.logoutLink = this.page
      .locator("//ul[contains(@class,'dropdown-menu')]//a[normalize-space()='Log Out'] | //a[normalize-space()='Log Out']")
      .first();

    this.loggedOutLoginButton = this.page
      .locator("//span[normalize-space()='Log In'] | //button[normalize-space()='Log In'] | //button[normalize-space()='Log in']")
      .first();

    this.allCoursesTab = this.page
      .locator("//a[normalize-space()='All Courses'] | //button[normalize-space()='All Courses']")
      .first();

    this.userProfileDropdownCandidates = [
      this.profileDropdownToggle,
      this.page.locator('#dropdown-user_drop'),
      this.page.locator('[class*="user_drop" i] button.dropdown-toggle')
    ];

    this.logoutMenuItemCandidates = [
      this.logoutLink,
      this.page.locator('a.dropdown-item:has-text("Log Out")'),
      this.page.getByRole('link', { name: /log\s*out/i }),
      this.page.getByText(/^log\s*out$/i)
    ];
  }
}

module.exports = LoginPage;
