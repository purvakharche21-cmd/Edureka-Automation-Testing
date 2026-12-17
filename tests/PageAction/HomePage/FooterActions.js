const FooterPage = require('../../PageObject/HomePage/FooterPage');
const { navigateAndVerifyHomepage } = require('../../BaseClass/BaseClass');

class FooterActions {
  constructor(page) {
    this.page = page;
    this.footerPage = new FooterPage(page);
  }

  async openHomePage() {
    await navigateAndVerifyHomepage(this.page, 'https://www.edureka.co/');
  }

  async scrollToFooter() {
    await this.footerPage.footerSection.waitFor({ state: 'attached', timeout: 15000 });
    await this.footerPage.footerSection.scrollIntoViewIfNeeded();
    await this.footerPage.getCompanyLink('Contact Us').waitFor({ state: 'visible', timeout: 15000 });
  }

  async navigateToWorkWithUs() {
    await this.scrollToFooter();
    await this.footerPage.workWithUsHeading.waitFor({ state: 'visible', timeout: 15000 });
  }

  async isFooterVisible() {
    return this.footerPage.footerSection.isVisible();
  }

  async hasCompanyDetails() {
    const aboutLink = this.footerPage.getCompanyLink('About');
    const contactLink = this.footerPage.getCompanyLink('Contact Us');
    return (await this.footerPage.companyHeading.isVisible())
      && (await aboutLink.isVisible())
      && (await contactLink.isVisible())
      && (await this.footerPage.companyAddress.isVisible());
  }

  async getCompanyLinks() {
    return this.footerPage.companyLinks.evaluateAll((links) => links.map((link) => ({
      name: link.innerText.trim(),
      href: link.href
    })).filter((link) => link.name));
  }

  async clickFooterLink(linkName) {
    const link = this.footerPage.getCompanyLink(linkName);
    await link.waitFor({ state: 'visible', timeout: 15000 });
    const navigation = this.page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 45000 });
    await link.click();
    const response = await navigation;
    const status = response ? response.status() : null;
    const title = await this.page.title().catch(() => '');

    if (status === 403 || /request could not be satisfied|403 error/i.test(title)) {
      throw new Error(
        `Destination page for "${linkName}" is unavailable: blocked by CloudFront (HTTP ${status ?? 'unknown'}, title: "${title}").`
      );
    }

    if (status && status >= 400) {
      throw new Error(`Destination page for "${linkName}" failed to load (HTTP ${status}, title: "${title}").`);
    }

    return {
      url: this.page.url(),
      title,
      status
    };
  }

  async getSocialIconCount() {
    return this.footerPage.socialLinks.count();
  }

  async getSocialIconLinks() {
    return this.footerPage.socialLinks.evaluateAll((links) => links.map((link) => link.href));
  }

  async isCopyrightVisible() {
    return this.footerPage.copyrightNotice.first().isVisible();
  }

  async haveCorrectSocialDestinations() {
    const links = await this.getSocialIconLinks();
    const expected = [
      'https://www.facebook.com/edurekaIN',
      'https://twitter.com/edurekaIN',
      'https://www.linkedin.com/company/edureka',
      'https://www.youtube.com/user/edurekaIN'
    ];
    return expected.every((url) => links.some((link) => link.startsWith(url)));
  }

  // Scenario 4: Become an Instructor form actions
  async waitForInstructorForm() {
    await this.footerPage.instructorForm.waitFor({ state: 'visible', timeout: 15000 });
    return this.footerPage.instructorForm.isVisible();
  }

  async resetInstructorForm() {
    await this.footerPage.instructorForm.evaluate((form) => form.reset());
  }

  async fillInstructorForm(record) {
    await this.resetInstructorForm();
    await this.footerPage.instructorFirstName.fill(record.firstName || '');
    await this.footerPage.instructorLastName.fill(record.lastName || '');
    await this.footerPage.instructorMobile.fill(record.phone || '');
    await this.footerPage.instructorEmail.fill(record.email || '');
    await this.footerPage.instructorCourseName.fill(record.courseName || '');
    await this.footerPage.instructorAboutCourse.fill(record.aboutCourse || '');
    await this.footerPage.instructorAboutYou.fill(record.aboutYou || '');
  }

  async inspectFormValidation(formLocator) {
    return formLocator.evaluate((form) => {
      const isValid = form.checkValidity();
      const invalidFields = [...form.querySelectorAll(':invalid')].map((el) => ({
        id: el.id || el.name,
        type: el.type || el.tagName.toLowerCase(),
        message: el.validationMessage
      }));
      const errorLabels = [...form.querySelectorAll('.error, label.error, .errormsg, .help-block')]
        .filter((el) => el.offsetParent !== null && el.innerText.trim())
        .map((el) => el.innerText.trim());
      return { isValid, invalidFields, errorLabels };
    });
  }

  async submitInstructorRecord(record) {
    await this.fillInstructorForm(record);
    const validationBeforeSubmit = await this.inspectFormValidation(this.footerPage.instructorForm);
    await this.footerPage.instructorSubmitBtn.click();

    // Re-inspect validation after submit click (HTML5 or JS errors)
    const validationAfterSubmit = await this.inspectFormValidation(this.footerPage.instructorForm);
    return {
      testCase: record.testCase,
      type: record.type,
      expectedResult: record.expectedResult,
      phoneValue: record.phone || '',
      isValid: validationAfterSubmit.isValid && validationBeforeSubmit.isValid,
      invalidFields: validationAfterSubmit.invalidFields,
      errorLabels: validationAfterSubmit.errorLabels
    };
  }

  // Scenario 5: Hire from Edureka form actions
  async waitForHireForm() {
    await this.footerPage.hireForm.waitFor({ state: 'visible', timeout: 15000 });
    return this.footerPage.hireForm.isVisible();
  }

  async selectDropdownOption(selectLocator, value) {
    await selectLocator.evaluate((select, val) => {
      select.value = val;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }, value);
  }

  async fillHireForm({ jobDetails, salaryDetails, locationDetails, contactDetails }) {
    await this.footerPage.hireForm.evaluate((form) => form.reset());

    if (jobDetails.toLowerCase().includes('valid')) {
      await this.footerPage.hireJobTitle.fill('QA Automation Engineer');
      await this.footerPage.hireJobDescription.fill('Playwright and JavaScript test automation role.');
      await this.footerPage.hireCandidateProfile.fill('2+ years experience in Playwright and BDD.');
      await this.selectDropdownOption(this.footerPage.hireWorkExpSelect, '1-3 years');
    }

    if (salaryDetails.toLowerCase().includes('valid')) {
      await this.selectDropdownOption(this.footerPage.hireCurrencySelect, 'INR');
      await this.footerPage.hireMinSalary.fill('500000');
      await this.footerPage.hireMaxSalary.fill('1000000');
    } else if (salaryDetails.toLowerCase().includes('invalid')) {
      await this.selectDropdownOption(this.footerPage.hireCurrencySelect, 'INR');
      await this.footerPage.hireMinSalary.fill('invalid-salary');
      await this.footerPage.hireMaxSalary.fill('-500');
    }

    if (locationDetails.toLowerCase().includes('valid')) {
      await this.selectDropdownOption(this.footerPage.hireCountrySelect, 'IN');
      await this.footerPage.hireCity.fill('Bengaluru');
    }

    if (contactDetails.toLowerCase().includes('valid')) {
      await this.footerPage.hireCompanyName.fill('Edureka QA Demo Corp');
      await this.footerPage.hireContactFirstName.fill('Rahul');
      await this.footerPage.hireContactLastName.fill('Sharma');
      await this.footerPage.hireContactMobile.fill('9876543210');
      await this.footerPage.hireContactEmail.fill('rahul.sharma@gmail.com');
    }
  }

  async submitHireForm() {
    await this.footerPage.hireSubmitBtn.click();
    return this.inspectFormValidation(this.footerPage.hireForm);
  }
}

module.exports = FooterActions;
