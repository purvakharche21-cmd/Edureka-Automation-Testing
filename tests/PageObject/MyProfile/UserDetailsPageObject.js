/**
 * UserDetailsPageObject.js
 * Stores Chrome-DevTools-compatible CSS, ID, and XPath locators for Edureka Login, My Profile, and User Details Edit pages.
 */
class UserDetailsPageObject {
  constructor(page) {
    this.page = page;

    // --- Home & Login Modal Locators (CSS / ID / XPath) ---
    this.pageLoader = page.locator('[class*="loader_loader_div"]').first();
    this.loginHeaderBtn = page
      .locator('//button[contains(translate(normalize-space(),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"log in")]')
      .first();
    this.emailInput = page.locator('#loginFormEmail');
    this.passwordInput = page.locator('#loginPassword');
    this.loginSubmitBtn = page.locator('//button[@type="submit" and contains(normalize-space(),"LOG IN")]').first();

    // --- Logged-in Header & User Menu Locators (CSS / XPath) ---
    this.loggedInAvatarBtn = page.locator('button[class*="user_name_img"]').first();
    this.userMenuBtn = page.locator('button[class*="user_name_img"], button.dropdown-toggle').last();
    this.myProfileLink = page.locator('//a[contains(normalize-space(),"My Profile") and not(ancestor::*[contains(@style,"display: none")])]').first();

    // --- My Profile Page Locators (XPath) ---
    this.userDetailsHeading = page.locator('//h4[contains(normalize-space(),"User Details")]').first();
    this.userDetailsEditIcon = page
      .locator('//h4[contains(normalize-space(),"User Details")]/..//a[contains(@class,"profile-edit-icon")]')
      .first();

    // --- User Details Edit Form Locators (ID / CSS) ---
    this.fullNameInput = page.locator('#fullName');
    this.designationInput = page.locator('#designation');

    // ngx-dropdown buttons on User Details page (4: Weekdays From, 5: Weekdays To, 6: Weekends From, 7: Weekends To)
    this.dropdownButtons = page.locator('button.ngx-dropdown-button');
    this.weekdaysFromBtn = this.dropdownButtons.nth(4);
    this.weekdaysToBtn = this.dropdownButtons.nth(5);
    this.weekendsFromBtn = this.dropdownButtons.nth(6);
    this.weekendsToBtn = this.dropdownButtons.nth(7);
    this.dropdownOptions = page.locator('.ngx-dropdown-list-container li:visible');

    this.saveAndContinueBtn = page.locator('button.btn_save').first();

    // --- Validation Locators (XPath) ---
    this.invalidTimingError = page
      .locator('//*[contains(normalize-space(),"Please Select valid timings") and not(*[contains(normalize-space(),"Please Select valid timings")])]').first();
  }
}

module.exports = UserDetailsPageObject;
