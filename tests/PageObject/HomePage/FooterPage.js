class FooterPage {
  constructor(page) {
    this.page = page;
    this.footerSection = page.locator('div[class*="footerpartner_about_section"]');
    this.companyLinks = this.footerSection.locator('a');
    this.socialLinks = page.locator([
      'a[href*="facebook.com/edurekaIN"]',
      'a[href*="twitter.com/edurekaIN"]',
      'a[href*="linkedin.com/company/edureka"]',
      'a[href*="youtube.com/user/edurekaIN"]'
    ].join(','));
    this.copyrightNotice = page.getByText(/©\s*20\d{2}/);
    this.companyAddress = page.getByText('Address:', { exact: false });
    this.companyHeading = this.footerSection.getByText('COMPANY', { exact: true });
    this.workWithUsHeading = this.footerSection.getByText('WORK WITH US', { exact: true });

    // Become an Instructor form locators (/instructors/add)
    this.instructorForm = page.locator('form#addinstructor');
    this.instructorFirstName = this.instructorForm.locator('#instructor_first_name');
    this.instructorLastName = this.instructorForm.locator('#instructor_last_name');
    this.instructorMobile = this.instructorForm.locator('#instructor_mobile');
    this.instructorEmail = this.instructorForm.locator('#email');
    this.instructorCourseName = this.instructorForm.locator('#instructor_coursename');
    this.instructorAboutCourse = this.instructorForm.locator('#instructor_about');
    this.instructorAboutYou = this.instructorForm.locator('#instructor_details');
    this.instructorSubmitBtn = this.instructorForm.locator('input[type="submit"]');

    // Hire from Edureka form locators (/hire-from-edureka)
    this.hireForm = page.locator('form#post_job_form');
    this.hireJobTitle = this.hireForm.locator('#job_title');
    this.hireJobDescription = this.hireForm.locator('#job_description');
    this.hireCandidateProfile = this.hireForm.locator('#candidate_profile');
    this.hireWorkExpSelect = this.hireForm.locator('select[name="data[Employer][work_exp_range]"]');
    this.hireCurrencySelect = this.hireForm.locator('select#currency');
    this.hireMinSalary = this.hireForm.locator('#min_salary');
    this.hireMaxSalary = this.hireForm.locator('#max_salary');
    this.hireCountrySelect = this.hireForm.locator('select#country');
    this.hireCity = this.hireForm.locator('#city');
    this.hireCompanyName = this.hireForm.locator('#company_name');
    this.hireContactFirstName = this.hireForm.locator('#c_p_first_name');
    this.hireContactLastName = this.hireForm.locator('#c_p_last_name');
    this.hireContactMobile = this.hireForm.locator('#c_p_mobile');
    this.hireContactEmail = this.hireForm.locator('#email');
    this.hireSubmitBtn = this.hireForm.locator('input[type="submit"]');
  }

  getCompanyLink(linkName) {
    return this.footerSection.getByRole('link', { name: linkName, exact: true });
  }
}

module.exports = FooterPage;
