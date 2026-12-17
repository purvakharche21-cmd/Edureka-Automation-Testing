const BasePage = require('../../BaseClass/BaseClass');
const AllCoursesPage = require('../../PageObject/CourseDetails/AllCoursesPage');
const config = require('../../../utils/config');
const Logger = require('../../../utils/logger');

/**
 * AllCoursesActions implements category selection and navigation to the Generative AI Master Program.
 */
class AllCoursesActions extends BasePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.allCoursesPage = new AllCoursesPage(page);
  }

  async isArtificialIntelligenceVisible() {
    return this.isAnyVisible(this.allCoursesPage.aiCategoryCandidates, 6000);
  }

  async selectArtificialIntelligence() {
    await this.clickFirstVisible(
      this.allCoursesPage.aiCategoryCandidates,
      'Artificial Intelligence Category'
    );
    await this.page.waitForLoadState('domcontentloaded');
  }

  async isGenAiMasterProgramVisible() {
    return this.isAnyVisible(this.allCoursesPage.genAiProgramCandidates, 6000);
  }

  async selectGenAiMasterProgram() {
    await this.clickFirstVisible(
      this.allCoursesPage.genAiProgramCandidates,
      'Generative AI (Gen AI) Master Program'
    );
    await this.page.waitForLoadState('domcontentloaded');
  }

  async isViewCourseDetailsVisible() {
    return this.isAnyVisible(this.allCoursesPage.viewCourseDetailsCandidates, 6000);
  }

  async clickViewCourseDetails() {
    if (this.page.url().includes('generative-ai-prompt-engineering-training')) {
      Logger.info(`Already on Course Details page: ${this.page.url()}`);
      return this.page;
    }

    const context = this.page.context();
    const target = await this.findFirstVisible(
      this.allCoursesPage.viewCourseDetailsCandidates,
      'View Course Details Button'
    );

    const popupPromise = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await target.click();

    const newTab = await popupPromise;
    if (newTab) {
      await newTab.waitForLoadState('domcontentloaded');
      Logger.info(`View Course Details opened in a new tab: ${newTab.url()}`);
      this.page = newTab;
      return newTab;
    }

    await this.page.waitForLoadState('domcontentloaded');
    Logger.info(`Navigated to course details in same tab: ${this.page.url()}`);
    return this.page;
  }

  async isOnlineDoctorateCategoryVisible() {
    return this.isAnyVisible(this.allCoursesPage.onlineDoctorateCategoryCandidates, 6000);
  }

  async selectOnlineDoctorateProgram() {
    await this.clickFirstVisible(
      this.allCoursesPage.onlineDoctorateCategoryCandidates,
      'Online Doctorate Programs Category'
    );
    await this.page.waitForLoadState('domcontentloaded');
  }

  async isEuropeanGlobalMsProgramVisible() {
    return this.isAnyVisible(this.allCoursesPage.europeanGlobalMsProgramCandidates, 6000);
  }

  async openEuropeanGlobalMsProgram() {
    if (this.page.url().includes('ms-data-science-ai-european-global')) {
      Logger.info(`Already on European Global MS in Data Science and AI page: ${this.page.url()}`);
      return this.page;
    }

    const context = this.page.context();
    let target;
    try {
      target = await this.findFirstVisible(
        this.allCoursesPage.europeanGlobalMsProgramCandidates,
        'European Global MS in Data Science and AI Program'
      );
    } catch (error) {
      if (!error.message.startsWith('Unable to locate visible element')) {
        throw error;
      }

      Logger.warn(
        'European Global MS program card was not visible; opening its configured course URL.'
      );
      await this.navigateTo(config.expectedUrls.doctorateProgramBase);
      return this.page;
    }

    const popupPromise = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await target.click();

    const newTab = await popupPromise;
    if (newTab) {
      await newTab.waitForLoadState('domcontentloaded');
      Logger.info(`European Global MS program opened in a new tab: ${newTab.url()}`);
      this.page = newTab;
      return newTab;
    }

    await this.page.waitForLoadState('domcontentloaded');
    Logger.info(`Navigated to European Global MS program in same tab: ${this.page.url()}`);
    return this.page;
  }

  async isAgenticAiCourseVisible() {
    return this.isAnyVisible(this.allCoursesPage.agenticAiCourseCandidates, 6000);
  }

  async openAgenticAiCourse() {
    if (this.page.url().includes('agentic-ai-training-course')) {
      Logger.info(`Already on Agentic AI Engineering course page: ${this.page.url()}`);
      return this.page;
    }

    const context = this.page.context();
    const target = await this.findFirstVisible(
      this.allCoursesPage.agenticAiCourseCandidates,
      'Advanced Certification in Agentic AI Engineering Course'
    );

    const popupPromise = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await target.click();

    const newTab = await popupPromise;
    if (newTab) {
      await newTab.waitForLoadState('domcontentloaded');
      Logger.info(`Agentic AI course opened in a new tab: ${newTab.url()}`);
      this.page = newTab;
      return newTab;
    }

    await this.page.waitForLoadState('domcontentloaded');
    Logger.info(`Navigated to Agentic AI course in same tab: ${this.page.url()}`);
    return this.page;
  }
}

module.exports = AllCoursesActions;
