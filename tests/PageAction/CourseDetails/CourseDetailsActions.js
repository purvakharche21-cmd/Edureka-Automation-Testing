const assert = require('assert');
const BasePage = require('../../BaseClass/BaseClass');
const CourseDetailsPage = require('../../PageObject/CourseDetails/CourseDetailsPage');
const config = require('../../../utils/config');
const Logger = require('../../../utils/logger');

/**
 * CourseDetailsActions implements course title checks, URL verification,
 * and triggering the "Download Curriculum" modal.
 */
class CourseDetailsActions extends BasePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.courseDetailsPage = new CourseDetailsPage(page);
  }

  async isCourseTitleVisible() {
    return this.isAnyVisible(this.courseDetailsPage.courseTitleCandidates, 6000);
  }

  async getCourseTitleText() {
    const titleLocator = await this.findFirstVisible(
      this.courseDetailsPage.courseTitleCandidates,
      'Course Title'
    );
    return (await titleLocator.innerText()).trim();
  }

  async isDownloadCurriculumVisible() {
    return this.isAnyVisible(this.courseDetailsPage.downloadCurriculumBtnCandidates, 6000);
  }

  async verifyCourseDetailsUrl() {
    const currentUrl = this.getCurrentUrl();
    const parsed = new URL(currentUrl);
    const expectedBase = new URL(config.expectedUrls.courseDetailsBase);

    assert.strictEqual(
      parsed.origin,
      expectedBase.origin,
      `Course details origin mismatch. Expected ${expectedBase.origin}, got ${parsed.origin}`
    );

    assert.ok(
      parsed.pathname.startsWith(expectedBase.pathname),
      `Course details path mismatch. Expected "${expectedBase.pathname}", got "${parsed.pathname}"`
    );

    if (parsed.searchParams.has('objId')) {
      assert.strictEqual(
        parsed.searchParams.get('objId'),
        '3376',
        `Expected query param objId=3376, got ${parsed.searchParams.get('objId')}`
      );
    }

    Logger.info(`Validated Course Details URL: ${currentUrl}`);
  }

  async clickDownloadCurriculum() {
    await this.clickFirstVisible(
      this.courseDetailsPage.downloadCurriculumBtnCandidates,
      'Download Curriculum Button'
    );
  }
}

module.exports = CourseDetailsActions;
