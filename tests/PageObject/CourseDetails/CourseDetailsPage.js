/**
 * CourseDetailsPage holds only the Playwright locators for the Generative AI Master Program details page.
 */
class CourseDetailsPage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;

    this.courseTitleCandidates = [
      this.page.getByRole('heading', { level: 1, name: /generative ai/i }),
      this.page.getByRole('heading', { name: /generative ai.*master|prompt engineering/i }),
      this.page.locator('h1')
    ];

    this.downloadCurriculumBtnCandidates = [
      this.page.getByRole('button', { name: /download curriculum/i }),
      this.page.getByRole('link', { name: /download curriculum/i }),
      this.page.locator('a[href*="download_curriculum"], button:has-text("Download Curriculum")')
    ];
  }
}

module.exports = CourseDetailsPage;
