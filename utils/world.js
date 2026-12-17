const { setWorldConstructor, World, setDefaultTimeout } = require('@cucumber/cucumber');
const config = require('./config');

setDefaultTimeout(config.timeouts.cucumberStepTimeout);

class CustomWorld extends World {
  constructor(options) {
    super(options);

    this.browser = null;
    this.context = null;
    this.page = null;

    // PageAction instances (wrapping tests/PageObject locators)
    this.loginActions = null;
    this.homeActions = null;
    this.allCoursesActions = null;
    this.courseDetailsActions = null;
    this.curriculumActions = null;
    this.doctorateApplicationActions = null;
    this.courseEnrollmentActions = null;
    this.searchCourseActions = null;
    this.integratedMSApplicationActions = null;

    this.config = config;
    this.currentRecord = null;
    this.downloadResult = null;
    this.validationMessage = '';
    this.doctorateResults = [];
    this.enrollmentResults = [];
    this.couponResult = null;
  }

  initPages() {
    const LoginActions = require('../tests/PageAction/CourseDetails/LoginActions');
    const HomeActions = require('../tests/PageAction/CourseDetails/HomeActions');
    const AllCoursesActions = require('../tests/PageAction/HomePage/AllCoursesActions');
    const CourseDetailsActions = require('../tests/PageAction/CourseDetails/CourseDetailsActions');
    const CurriculumActions = require('../tests/PageAction/CourseDetails/CurriculumActions');
    const DoctorateApplicationActions = require('../tests/PageAction/CourseDetails/DoctorateApplicationActions');
    const CourseEnrollmentActions = require('../tests/PageAction/CourseDetails/CourseEnrollmentActions');
    const SearchCourseActions = require('../tests/PageAction/CourseDetails/SearchCourseActions');
    const IntegratedMSApplicationActions = require('../tests/PageAction/CourseDetails/IntegratedMSApplicationActions');

    this.loginActions = new LoginActions(this.page);
    this.homeActions = new HomeActions(this.page);
    this.allCoursesActions = new AllCoursesActions(this.page);
    this.courseDetailsActions = new CourseDetailsActions(this.page);
    this.curriculumActions = new CurriculumActions(this.page);
    this.doctorateApplicationActions = new DoctorateApplicationActions(this.page);
    this.courseEnrollmentActions = new CourseEnrollmentActions(this.page);
    this.searchCourseActions = new SearchCourseActions(this.page);
    this.integratedMSApplicationActions = new IntegratedMSApplicationActions(this.page);
  }

  switchToPage(targetPage) {
    if (targetPage && targetPage !== this.page) {
      this.page = targetPage;
      this.initPages();
    }
  }
}

setWorldConstructor(CustomWorld);

module.exports = CustomWorld;
