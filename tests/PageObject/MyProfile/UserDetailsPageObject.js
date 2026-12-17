/**
 * UserDetailsPageObject.js
 * Stores all Playwright locators for Edureka Login, My Profile, and User Details Edit pages.
 */
class UserDetailsPageObject {
  constructor(page) {
    this.page = page;

    // --- Home & Login Modal Locators ---
    this.pageLoader = page.locator('[class*="loader_loader_div"]').first();
    this.loginHeaderBtn = page.getByRole('button', { name: /log in/i }).first();
    this.emailInput = page.locator('#loginFormEmail');
    this.passwordInput = page.locator('#loginPassword');
    this.loginSubmitBtn = page.locator('button[type="submit"]:has-text("LOG IN")').first();

    // --- Logged-in Header & User Menu Locators ---
    this.loggedInAvatarBtn = page.locator('button[class*="user_name_img"]').first();
    this.userMenuBtn = page.locator('button[class*="user_name_img"], button.dropdown-toggle').last();
    this.myProfileLink = page.locator('a:has-text("My Profile"):visible').first();

    // --- My Profile Page Locators ---
    this.userDetailsHeading = page.locator('h4:has-text("User Details")').first();
    this.userDetailsEditIcon = page
      .locator('h4:has-text("User Details")')
      .locator('..')
      .locator('a.profile-edit-icon')
      .first();

    // --- User Details Edit Form Locators ---
    this.fullNameInput = page.locator('#fullName');
    this.designationInput = page.locator('#designation');

    // ngx-dropdown buttons on User Details page (4: Weekdays From, 5: Weekdays To, 6: Weekends From, 7: Weekends To)
    this.dropdownButtons = page.locator('button.ngx-dropdown-button');
    this.weekdaysFromBtn = this.dropdownButtons.nth(4);
    this.weekdaysToBtn = this.dropdownButtons.nth(5);
    this.weekendsFromBtn = this.dropdownButtons.nth(6);
    this.weekendsToBtn = this.dropdownButtons.nth(7);
    this.dropdownOptions = page.locator('.ngx-dropdown-list-container li:visible');

    this.saveAndContinueBtn = page.locator('button.btn_save, button:has-text("Save and Continue")').first();

    // --- Validation Locators ---
    this.invalidTimingError = page.locator('text=Please Select valid timings').first();
  }
}

module.exports = UserDetailsPageObject;
