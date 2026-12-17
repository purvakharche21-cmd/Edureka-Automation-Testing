/**
 * AllCoursesPage holds only the Playwright locators for category and program selection.
 */
class AllCoursesPage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;

    this.aiCategoryCandidates = [
      this.page.getByRole('link', { name: /artificial intelligence/i }),
      this.page.getByRole('button', { name: /artificial intelligence/i }),
      this.page.getByText(/^artificial intelligence$/i),
      this.page.locator('a[href*="artificial-intelligence"]')
    ];

    this.genAiProgramCandidates = [
      this.page.getByRole('link', { name: /generative ai.*master/i }),
      this.page.getByRole('heading', { name: /generative ai/i }),
      this.page.getByText(/generative ai.*master program|generative ai & prompt engineering/i),
      this.page.locator('a[href*="generative-ai-prompt-engineering-training"]')
    ];

    this.viewCourseDetailsCandidates = [
      this.page.getByRole('link', { name: /view course details/i }),
      this.page.getByRole('button', { name: /view course details/i }),
      this.page.getByText(/view course details/i)
    ];

    this.onlineDoctorateCategoryCandidates = [
      this.page.getByRole('link', { name: /online doctorate programs?/i }),
      this.page.locator('a[href*="cat=22"]'),
      this.page.getByText(/online doctorate programs?/i)
    ];

    this.europeanGlobalMsProgramCandidates = [
      this.page.locator('a[href*="ms-data-science-ai-european-global"]'),
      this.page.getByRole('link', { name: /european global ms in data science and ai/i }),
      this.page.getByRole('heading', { name: /european global ms in data science and ai/i })
    ];

    this.agenticAiCourseCandidates = [
      this.page.locator('a[href*="agentic-ai-training-course"]'),
      this.page.getByRole('link', { name: /advanced certification in agentic ai engineering/i }),
      this.page.getByRole('heading', { name: /advanced certification in agentic ai engineering/i })
    ];
  }
}

module.exports = AllCoursesPage;
