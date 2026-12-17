const { expect } = require('@playwright/test');
const BaseClass = require('../../BaseClass/BaseClass');
const DataReader = require('../../../utils/DataReader');
const ProfessionalDetailsPageObject = require('../../PageObject/MyProfile/ProfessionalDetailsPageObject');

/**
 * ProfessionalDetailsPageAction.js
 * Contains simple, readable actions for the Edureka Career Services > Professional Details flow.
 * Note: Prof_M3_S10A_TC07 (blank spaces in Skills) is intentionally excluded per user instruction.
 */
class ProfessionalDetailsPageAction extends BaseClass {
  constructor(page) {
    super(page);
    this.po = new ProfessionalDetailsPageObject(page);
    this.careerServiceUrl = 'https://learning.edureka.co/my-profile/career-service';
  }

  // Open Career Services page and click Professional Details Edit icon
  async openProfessionalDetailsEdit() {
    await this.openUrl(this.careerServiceUrl);
    await this.pauseForVisibility(800);

    for (let attempt = 1; attempt <= 2; attempt++) {
      await this.clickElement(this.po.professionalDetailsEditIcon, 25000);
      try {
        await expect(this.page).toHaveURL(/professionaldetails/i, { timeout: 15000 });
        break;
      } catch (err) {
        if (attempt === 2) throw err;
        await this.pauseForVisibility(1000);
      }
    }

    await this.po.skillsInput.waitFor({ state: 'visible', timeout: 25000 });
    await this.pauseForVisibility(500);
  }

  // Switch back to Professional Details tab inside Onboarding wizard
  async goToProfessionalDetailsTab() {
    await this.clickElement(this.po.professionalDetailsTab, 20000);
    await expect(this.page).toHaveURL(/professionaldetails/i, { timeout: 25000 });
    await this.po.skillsInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  // Fill Company Name, Job Level, Industry, fake test LinkedIn URL, and Skills
  async fillProfessionalDetails(company, jobLevel, industry, skills, linkedinUrl = 'https://linkedin.com/in/test') {
    await this.fillText(this.po.companyNameInput, company);

    await this.po.jobLevelSelect.selectOption(jobLevel);
    await this.pauseForVisibility(300);

    await this.po.industrySelect.selectOption(industry);
    await this.pauseForVisibility(300);

    await this.fillText(this.po.linkedinInput, linkedinUrl);
    await this.fillText(this.po.skillsInput, skills);
  }

  // Clear mandatory Skills field (for empty Skills negative test)
  async clearSkillsField() {
    await this.fillText(this.po.skillsInput, '');
    await this.po.skillsInput.blur();
  }

  // Upload a test file from feature-provided path into Resume input
  async uploadResumeFile(filePathInput) {
    const filePath = DataReader.resolveFilePath(filePathInput);
    await this.po.resumeFileInput.setInputFiles(filePath);
    await this.pauseForVisibility(800);
  }

  // Return to Professional Details tab and assert saved values persisted (with optional page reload)
  async verifyProfessionalDetailsRetained({ company, skills, linkedinUrl }, reloadPage = false) {
    await this.goToProfessionalDetailsTab();
    if (reloadPage) {
      await this.page.reload({ waitUntil: 'domcontentloaded' });
      await this.po.skillsInput.waitFor({ state: 'visible', timeout: 25000 });
      await this.pauseForVisibility(500);
    }
    if (company !== undefined) {
      await expect(this.po.companyNameInput).toHaveValue(company);
    }
    if (skills !== undefined) {
      await expect(this.po.skillsInput).toHaveValue(skills);
    }
    if (linkedinUrl !== undefined) {
      await expect(this.po.linkedinInput).toHaveValue(linkedinUrl);
    }
  }

  // Click NEXT button
  async clickNext() {
    await this.clickElement(this.po.nextBtn);
    await this.pauseForVisibility(1000);
  }
}

module.exports = ProfessionalDetailsPageAction;
