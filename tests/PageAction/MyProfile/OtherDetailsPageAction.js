const { expect } = require('@playwright/test');
const BaseClass = require('../../BaseClass/BaseClass');
const OtherDetailsPageObject = require('../../PageObject/MyProfile/OtherDetailsPageObject');

/**
 * OtherDetailsPageAction.js
 * Contains simple, readable actions for Edureka Career Services > Other Details flow.
 * Note: Prof_M3_S10C_TC08 (whitespace/special-char/1970-2026 defect) is excluded per user instruction.
 */
class OtherDetailsPageAction extends BaseClass {
  constructor(page) {
    super(page);
    this.po = new OtherDetailsPageObject(page);
    this.careerServiceUrl = 'https://learning.edureka.co/my-profile/career-service';
  }

  // Open Career Services page and navigate to Other Details tab inside Onboarding wizard
  async openOtherDetailsEdit() {
    await this.openUrl(this.careerServiceUrl);
    await this.po.onboardingEntryIcon.waitFor({ state: 'visible', timeout: 25000 });
    await this.pauseForVisibility(500);
    await this.clickElement(this.po.onboardingEntryIcon, 25000);

    // Wait briefly for onboarding route; fall back directly if Career Services card click did not redirect
    try {
      await expect(this.page).toHaveURL(/onboarding/i, { timeout: 8000 });
    } catch {
      await this.openUrl('https://learning.edureka.co/onboarding/otherdetails');
    }

    if (!this.page.url().toLowerCase().includes('otherdetails')) {
      await this.clickElement(this.po.otherDetailsTab, 20000);
      await expect(this.page).toHaveURL(/otherdetails/i, { timeout: 25000 });
    }

    await this.po.addDegreeBtn.waitFor({ state: 'visible', timeout: 25000 });
    await this.pauseForVisibility(500);
  }

  // Remove existing degree/certification cards so each test starts cleanly
  async clearExistingCards() {
    let attempts = 0;
    while ((await this.po.closeCardButtons.count()) > 0 && attempts < 10) {
      await this.clickElement(this.po.closeCardButtons.last());
      await this.pauseForVisibility(300);
      attempts++;
    }
  }

  // Click "+ Add Another Degree" button
  async clickAddAnotherDegree() {
    const beforeCount = await this.po.degreeInputs.count();
    await this.clickElement(this.po.addDegreeBtn);
    await expect(this.po.degreeInputs).toHaveCount(beforeCount + 1, { timeout: 15000 });
  }

  // Click "+ Add Another Certification" button
  async clickAddAnotherCertification() {
    const certInputs = this.po.certificationSection.locator('input:visible');
    const beforeCount = await certInputs.count();
    await this.clickElement(this.po.addCertificationBtn);
    await expect(async () => {
      expect(await certInputs.count()).toBeGreaterThan(beforeCount);
    }).toPass({ timeout: 15000 });
    await this.pauseForVisibility(400);
  }

  // Click the X close button on the last added card
  async closeLastCard() {
    await this.clickElement(this.po.closeCardButtons.last());
    await this.pauseForVisibility(400);
  }

  // Fill a specific degree card by index (0-based)
  async fillDegreeCardAt(index, degree, institute, fromMonth, fromYear, toMonth, toYear, markHighest = false) {
    await this.fillText(this.po.getDegreeInput(index), degree);
    await this.fillText(this.po.getInstituteInput(index), institute);

    const eduSelects = this.po.educationSection.locator('select:visible');
    const base = index * 4;
    await eduSelects.nth(base).selectOption(String(fromMonth));
    await this.pauseForVisibility(200);
    await eduSelects.nth(base + 1).selectOption(String(fromYear));
    await this.pauseForVisibility(200);
    await eduSelects.nth(base + 2).selectOption(String(toMonth));
    await this.pauseForVisibility(200);
    await eduSelects.nth(base + 3).selectOption(String(toYear));
    await this.pauseForVisibility(200);

    if (markHighest) {
      await this.clickElement(this.po.getHighestQualRadioLabel(index));
    }
  }

  // Fill single Degree, Institute, Time Period, and optionally mark highest qualification
  async fillDegreeDetails(degree, institute, fromMonth, fromYear, toMonth, toYear, markHighest = true) {
    await this.clearExistingCards();
    await this.clickAddAnotherDegree();
    await this.fillDegreeCardAt(0, degree, institute, fromMonth, fromYear, toMonth, toYear, markHighest);
  }

  // Add multiple degree cards in a single submission without clearing between them
  async fillMultipleDegrees(degreeRows) {
    await this.clearExistingCards();
    for (let i = 0; i < degreeRows.length; i++) {
      const row = degreeRows[i];
      await this.clickAddAnotherDegree();
      const isHighest = row.markHighest === true || String(row.markHighest).toLowerCase() === 'true' || i === 0;
      await this.fillDegreeCardAt(
        i,
        row.degree,
        row.institute,
        row.fromMonth,
        row.fromYear,
        row.toMonth,
        row.toYear,
        isHighest
      );
    }
  }

  // Remove only existing certification cards so Certification test starts cleanly
  async clearExistingCertifications() {
    const certCloseBtns = this.po.certificationSection.locator('button.close-button');
    let attempts = 0;
    while ((await certCloseBtns.count()) > 0 && attempts < 10) {
      await this.clickElement(certCloseBtns.last());
      await this.pauseForVisibility(300);
      attempts++;
    }
  }

  // Add multiple certification cards together in one submission
  async fillMultipleCertifications(certRows) {
    await this.clearExistingCertifications();
    const existingCertInputs = await this.po.certificationSection.locator('input:visible').count();
    const existingCertSelects = await this.po.certificationSection.locator('select:visible').count();

    for (let i = 0; i < certRows.length; i++) {
      const row = certRows[i];
      await this.clickAddAnotherCertification();

      const inputs = this.po.certificationSection.locator('input:visible');
      const totalInputs = await inputs.count();
      const inputsPerCard = Math.max(1, Math.floor((totalInputs - existingCertInputs) / (i + 1)));
      const startInputIdx = existingCertInputs + i * inputsPerCard;

      await this.fillText(inputs.nth(startInputIdx), row.certName);
      if (inputsPerCard >= 2 && row.issuedBy) {
        await this.fillText(inputs.nth(startInputIdx + 1), row.issuedBy);
      }

      const selects = this.po.certificationSection.locator('select:visible');
      const totalSelects = await selects.count();
      const selectsPerCard = Math.floor((totalSelects - existingCertSelects) / (i + 1));
      if (selectsPerCard >= 4) {
        const startSelIdx = existingCertSelects + i * selectsPerCard;
        await this.scrollToCenter(selects.nth(startSelIdx));
        await selects.nth(startSelIdx).selectOption(String(row.fromMonth));
        await this.pauseForVisibility(200);
        await selects.nth(startSelIdx + 1).selectOption(String(row.fromYear));
        await this.pauseForVisibility(200);
        await selects.nth(startSelIdx + 2).selectOption(String(row.toMonth));
        await this.pauseForVisibility(200);
        await selects.nth(startSelIdx + 3).selectOption(String(row.toYear));
        await this.pauseForVisibility(200);
      }
    }
  }

  // Reopen Other Details (with page reload) and verify all degrees & highest radio persisted
  async verifyMultipleDegreesPersisted(degreeRows) {
    await this.openOtherDetailsEdit();
    await this.page.reload({ waitUntil: 'domcontentloaded' });
    await this.po.addDegreeBtn.waitFor({ state: 'visible', timeout: 25000 });
    await this.pauseForVisibility(600);

    await expect(this.po.degreeInputs).toHaveCount(degreeRows.length, { timeout: 15000 });
    for (let i = 0; i < degreeRows.length; i++) {
      await expect(this.po.getDegreeInput(i)).toHaveValue(degreeRows[i].degree);
      await expect(this.po.getInstituteInput(i)).toHaveValue(degreeRows[i].institute);
      if (degreeRows[i].markHighest === true || String(degreeRows[i].markHighest).toLowerCase() === 'true') {
        const radioInput = this.po.getHighestQualRadioLabel(i).locator('input[type="radio"]');
        if ((await radioInput.count()) > 0) {
          await expect(radioInput).toBeChecked();
        }
      }
    }
  }

  // Reopen Other Details (with page reload) and verify certifications persisted without overwrite
  async verifyCertificationsPersisted(certRows) {
    await this.openOtherDetailsEdit();
    await this.page.reload({ waitUntil: 'domcontentloaded' });
    await this.po.addCertificationBtn.waitFor({ state: 'visible', timeout: 25000 });
    await this.pauseForVisibility(600);

    const certValues = await this.po.certificationSection.locator('input:visible').evaluateAll((els) =>
      els.map((el) => el.value)
    );
    for (const row of certRows) {
      expect(certValues).toContain(row.certName);
    }
  }

  // Reload Career Services summary page and assert saved texts across all 3 modules persisted
  async verifyCareerServicesSummaryPersisted(expectedTexts) {
    await this.openUrl(this.careerServiceUrl);
    await this.page.reload({ waitUntil: 'domcontentloaded' });
    await this.pauseForVisibility(800);
    const bodyText = await this.page.locator('body').innerText();
    for (const expected of expectedTexts) {
      expect(bodyText).toContain(expected);
    }
  }

  // Click PREVIOUS button
  async clickPrevious() {
    await this.clickElement(this.po.previousBtn);
    await this.pauseForVisibility(800);
  }

  // Click SAVE / FINISH button
  async clickSaveOrFinish() {
    await this.pauseForVisibility(400);
    await this.clickElement(this.po.saveOrFinishBtn);
    await this.pauseForVisibility(1500);
  }
}

module.exports = OtherDetailsPageAction;
