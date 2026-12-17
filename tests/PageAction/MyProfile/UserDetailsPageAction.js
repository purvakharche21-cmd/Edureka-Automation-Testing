const BaseClass = require('../../BaseClass/BaseClass');
const UserDetailsPageObject = require('../../PageObject/MyProfile/UserDetailsPageObject');

/**
 * UserDetailsPageAction.js
 * Contains simple, readable actions for Edureka Login, My Profile, and User Details Edit.
 */
class UserDetailsPageAction extends BaseClass {
  constructor(page) {
    super(page);
    this.po = new UserDetailsPageObject(page);
    this.baseUrl = 'https://www.edureka.co/';
    this.myProfileUrl = 'https://learning.edureka.co/my-profile';
    this.userDetailsUrl = 'https://learning.edureka.co/new-onboarding/userdetails?fromProfile=true&tab=userDetails';
  }

  // Open Edureka home page
  async openApp() {
    await this.openUrl(this.baseUrl);
  }

  // Login using email and password if not already logged in
  async login(email, password) {
    // Wait for Edureka home page loader overlay to finish before checking auth state
    await this.po.pageLoader.waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});

    const alreadyLoggedIn = await this.isVisible(this.po.loggedInAvatarBtn, 4000);
    if (alreadyLoggedIn) return;

    const loginVisible = await this.isVisible(this.po.loginHeaderBtn, 10000);
    if (!loginVisible) return;

    await this.clickElement(this.po.loginHeaderBtn);
    await this.fillText(this.po.emailInput, email);
    await this.fillText(this.po.passwordInput, password);
    await this.clickElement(this.po.loginSubmitBtn);
    await this.po.loginHeaderBtn.waitFor({ state: 'hidden', timeout: 25000 });
  }

  // Navigate to My Profile via top-right user menu
  async openMyProfileFromMenu() {
    await this.clickElement(this.po.userMenuBtn);
    await this.clickElement(this.po.myProfileLink);
    await this.page.waitForURL(/my-profile/i, { timeout: 25000 });
    await this.po.userDetailsHeading.waitFor({ state: 'visible', timeout: 20000 });
  }

  // Open My Profile directly (fast navigation when already logged in)
  async openMyProfileDirect() {
    await this.openUrl(this.myProfileUrl);
    await this.po.userDetailsHeading.waitFor({ state: 'visible', timeout: 25000 });
  }

  // Click the Edit icon inside the User Details card
  async clickUserDetailsEdit() {
    await this.clickElement(this.po.userDetailsEditIcon);
    await this.page.waitForURL(/userdetails/i, { waitUntil: 'commit', timeout: 30000 });
    await this.po.fullNameInput.waitFor({ state: 'visible', timeout: 25000 });
    await this.po.pageLoader.waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
    // Wait briefly for Angular profile API to finish populating #fullName before editing
    await this.page.waitForFunction(
      () => {
        const el = document.querySelector('#fullName');
        return el && el.value && el.value.trim().length > 0;
      },
      { timeout: 15000 }
    ).catch(() => {});
    await this.pauseForVisibility(500);
  }

  // Fill Full Name and Designation fields
  async enterPersonalDetails(fullName, designation) {
    await this.fillText(this.po.fullNameInput, fullName);
    await this.fillText(this.po.designationInput, designation);
  }

  // Clear Full Name field (used for empty mandatory field negative test)
  async clearFullName() {
    await this.po.pageLoader.waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
    await this.fillText(this.po.fullNameInput, '');
    await this.po.fullNameInput.press('Space').catch(() => {});
    await this.po.fullNameInput.press('Backspace').catch(() => {});
    await this.po.fullNameInput.blur();
    await this.pauseForVisibility(300);
  }

  // Helper to pick an option from an ngx-dropdown button
  async selectDropdownValue(dropdownBtn, optionText) {
    const currentText = (await this.getText(dropdownBtn)).trim();
    if (currentText === optionText) {
      return;
    }

    await this.clickElement(dropdownBtn);
    await this.po.dropdownOptions.first().waitFor({ state: 'visible', timeout: 10000 });

    const count = await this.po.dropdownOptions.count();
    for (let i = 0; i < count; i++) {
      const option = this.po.dropdownOptions.nth(i);
      const text = (await option.innerText()).trim();
      if (text === optionText) {
        await option.scrollIntoViewIfNeeded();
        await option.click();
        await this.page.waitForTimeout(300);
        return;
      }
    }
    throw new Error(`Dropdown option "${optionText}" was not found.`);
  }

  // Select Weekdays From and To availability timings
  async selectWeekdaysTiming(fromTime, toTime) {
    await this.selectDropdownValue(this.po.weekdaysFromBtn, fromTime);
    await this.selectDropdownValue(this.po.weekdaysToBtn, toTime);
  }

  // Select Weekends From and To availability timings
  async selectWeekendsTiming(fromTime, toTime) {
    await this.selectDropdownValue(this.po.weekendsFromBtn, fromTime);
    await this.selectDropdownValue(this.po.weekendsToBtn, toTime);
  }

  // Click Save and Continue button
  async clickSaveAndContinue() {
    await this.clickElement(this.po.saveAndContinueBtn);
    await this.page.waitForTimeout(1500);
  }
}

module.exports = UserDetailsPageAction;
