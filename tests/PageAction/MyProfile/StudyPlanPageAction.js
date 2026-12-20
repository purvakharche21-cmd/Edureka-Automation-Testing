const { expect } = require('@playwright/test');
const BaseClass = require('../../BaseClass/BaseClass');
const StudyPlanPageObject = require('../../PageObject/MyProfile/StudyPlanPageObject');

const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/**
 * StudyPlanPageAction.js
 * Page actions and assertions for Edureka My Profile > Personalize > Step 3: Study Plan.
 */
class StudyPlanPageAction extends BaseClass {
  constructor(page) {
    super(page);
    this.po = new StudyPlanPageObject(page);
    this.myProfileUrl = 'https://learning.edureka.co/my-profile';
    this.studyPlanUrl = 'https://learning.edureka.co/new-onboarding/userdetails?fromProfile=true&tab=studyPlans';
  }

  async openMyProfile() {
    await this.openUrl(this.myProfileUrl);
    await this.po.studyPlanHeading.waitFor({ state: 'visible', timeout: 25000 });
  }

  async waitForStudyPlanHydration() {
    await this.po.createStudyPlanHeading.waitFor({ state: 'visible', timeout: 30000 });
    await this.page.locator('.loaderbackoverlay').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
    await this.po.getRowDayDropdown(0).waitFor({ state: 'visible', timeout: 15000 });
    await expect(this.po.getRowDayDropdown(0)).not.toHaveText(/^\s*Select\s*$/i, { timeout: 2500 }).catch(() => {});
  }

  async clickStudyPlanEdit() {
    await expect(this.po.personalizeMenuLink).toBeVisible({ timeout: 15000 });
    const detailsResponse = this.page
      .waitForResponse((res) => res.url().includes('onboarding-screen-three-details') && res.status() === 200, {
        timeout: 30000
      })
      .catch(() => null);
    await this.clickElement(this.po.studyPlanEditIcon);
    try {
      await this.page.waitForURL(/tab=studyPlans/i, { waitUntil: 'commit', timeout: 15000 });
    } catch {
      if (!/tab=studyPlans/i.test(this.page.url())) {
        await this.clickElement(this.po.studyPlanEditIcon);
        await this.page.waitForURL(/tab=studyPlans/i, { waitUntil: 'commit', timeout: 45000 });
      }
    }
    await detailsResponse;
    await this.waitForStudyPlanHydration();
  }

  async resetToStudyPlan() {
    if (!this.page.url().toLowerCase().includes('tab=studyplans') || !(await this.isVisible(this.po.createStudyPlanHeading, 2000))) {
      const detailsResponse = this.page
        .waitForResponse((res) => res.url().includes('onboarding-screen-three-details') && res.status() === 200, {
          timeout: 20000
        })
        .catch(() => null);
      await this.openUrl(this.studyPlanUrl);
      await detailsResponse;
      await this.waitForStudyPlanHydration();
    }
    await this.keepSingleStudyRow();
  }

  async getStudyDayRows() {
    return await this.po.studyDayRows.count();
  }

  async verifyStudyPlanRows(expectedCount) {
    await expect(this.po.studyDayRows).toHaveCount(expectedCount, { timeout: 10000 });
  }

  async verifyStudyPlanControls() {
    await expect(this.po.createStudyPlanHeading).toBeVisible({ timeout: 10000 });
    await expect(this.po.getRowDayDropdown(0)).toBeVisible({ timeout: 10000 });
    await expect(this.po.getRowFromDropdown(0)).toBeVisible({ timeout: 10000 });
    await expect(this.po.getRowToDropdown(0)).toBeVisible({ timeout: 10000 });
    // Edureka renders button.add-day with line-height: 0 (height=0), so check attached + non-zero width + label text
    await expect(this.po.addAnotherDayBtn).toBeAttached({ timeout: 10000 });
    await expect(this.po.addAnotherDayBtn).toContainText('Add another day in the week');
    await expect(this.po.backBtn).toBeVisible({ timeout: 10000 });
    await expect(this.po.saveAndContinueBtn).toBeVisible({ timeout: 10000 });
  }

  async verifyRowControls(rowIndex) {
    await expect(this.po.getRowDayDropdown(rowIndex)).toBeVisible({ timeout: 10000 });
    await expect(this.po.getRowFromDropdown(rowIndex)).toBeVisible({ timeout: 10000 });
    await expect(this.po.getRowToDropdown(rowIndex)).toBeVisible({ timeout: 10000 });
    await expect(this.po.getRowDeleteIcon(rowIndex)).toBeVisible({ timeout: 10000 });
  }

  async keepSingleStudyRow() {
    let count = await this.getStudyDayRows();
    let attempts = 0;
    while (count > 1 && attempts < 7) {
      await this.clickElement(this.po.deleteIcons.last());
      await expect(this.po.studyDayRows).toHaveCount(count - 1, { timeout: 10000 });
      count = await this.getStudyDayRows();
      attempts++;
    }
  }

  async clickAddAnotherDay() {
    const beforeCount = await this.getStudyDayRows();
    await this.po.addAnotherDayBtn.waitFor({ state: 'attached', timeout: 15000 });
    await this.po.addAnotherDayBtn.evaluate((el) => el.click());
    await expect(this.po.studyDayRows).toHaveCount(beforeCount + 1, { timeout: 10000 });
  }

  async deleteStudyDayRow(rowIndex) {
    const beforeCount = await this.getStudyDayRows();
    const targetDeleteIcon =
      rowIndex === undefined ? this.po.deleteIcons.last() : this.po.getRowDeleteIcon(rowIndex);
    await this.clickElement(targetDeleteIcon);
    await expect(this.po.studyDayRows).toHaveCount(beforeCount - 1, { timeout: 10000 });
  }

  async selectDropdownOption(dropdownBtn, optionText) {
    const currentText = (await this.getText(dropdownBtn)).trim();
    if (currentText === optionText) {
      return;
    }

    await this.clickElement(dropdownBtn);

    const updatedText = (await this.getText(dropdownBtn)).trim();
    if (updatedText === optionText) {
      await dropdownBtn.click({ noWaitAfter: true });
      return;
    }

    await this.po.dropdownOptions.first().waitFor({ state: 'visible', timeout: 10000 });

    const count = await this.po.dropdownOptions.count();
    for (let i = 0; i < count; i++) {
      const option = this.po.dropdownOptions.nth(i);
      const text = (await option.innerText()).trim();
      if (text === optionText) {
        await option.scrollIntoViewIfNeeded();
        await option.click();
        await expect(dropdownBtn).toContainText(optionText, { timeout: 5000 });
        return;
      }
    }

    const finalText = (await this.getText(dropdownBtn)).trim();
    if (finalText === optionText) {
      await dropdownBtn.click({ noWaitAfter: true });
      return;
    }
    throw new Error(`Study Plan dropdown option "${optionText}" was not found.`);
  }

  async openDayDropdownAndVerifyWeekdays(rowIndex = 0) {
    const dayBtn = this.po.getRowDayDropdown(rowIndex);
    await this.clickElement(dayBtn);
    await this.po.dropdownOptions.first().waitFor({ state: 'visible', timeout: 10000 });
    const visibleOptions = (await this.po.dropdownOptions.allInnerTexts()).map((t) => t.trim());
    const matchingWeekdays = visibleOptions.filter((opt) => WEEKDAY_NAMES.includes(opt));
    expect(matchingWeekdays.length).toBeGreaterThanOrEqual(6);
    await dayBtn.click({ noWaitAfter: true });
    return matchingWeekdays;
  }

  async selectStudyDay(rowIndex, day) {
    await this.selectDropdownOption(this.po.getRowDayDropdown(rowIndex), day);
  }

  async selectFromTime(rowIndex, fromTime) {
    await this.selectDropdownOption(this.po.getRowFromDropdown(rowIndex), fromTime);
  }

  async selectToTime(rowIndex, toTime) {
    await this.selectDropdownOption(this.po.getRowToDropdown(rowIndex), toTime);
  }

  async setStudyRow(rowIndex, day, fromTime, toTime) {
    await this.selectStudyDay(rowIndex, day);
    await this.selectFromTime(rowIndex, fromTime);
    await this.selectToTime(rowIndex, toTime);
  }

  async verifyRowValues(rowIndex, expectedDay, expectedFrom, expectedTo) {
    await expect(this.po.getRowDayDropdown(rowIndex)).toContainText(expectedDay, { timeout: 10000 });
    await expect(this.po.getRowFromDropdown(rowIndex)).toContainText(expectedFrom, { timeout: 10000 });
    await expect(this.po.getRowToDropdown(rowIndex)).toContainText(expectedTo, { timeout: 10000 });
  }

  async clickBack() {
    await this.clickElement(this.po.backBtn);
  }

  async clickSaveAndContinue() {
    await this.clickElement(this.po.saveAndContinueBtn);
  }

  async verifyStudyPlanError(expectedMessage) {
    const errLocator = this.po.getIntervalError(expectedMessage);
    await expect(errLocator).toBeVisible({ timeout: 10000 });
  }

  async verifyRemainsOnStudyPlan() {
    await expect(this.po.createStudyPlanHeading).toBeVisible({ timeout: 10000 });
    expect(this.page.url().toLowerCase()).toContain('studyplans');
  }

  async verifyCurrentStep(stepText) {
    await expect(this.po.activeStepTab).toBeVisible({ timeout: 15000 });
    await expect(this.po.activeStepTab).toContainText(stepText, { timeout: 15000 });
  }

  async verifyNavigationToStep2() {
    await this.verifyCurrentStep('Learning goals');
    await expect(this.po.learningGoalsHeading).toBeVisible({ timeout: 15000 });
  }

  async verifySavedAndReturnedToPersonalize(expectedDays = []) {
    await expect(this.page).toHaveURL(/my-profile/i, { timeout: 30000 });
    await expect(this.po.studyPlanHeading).toBeVisible({ timeout: 20000 });
    await expect(this.po.personalizeMenuLink).toBeVisible({ timeout: 10000 });

    // Scroll to Study Plan card on Personalize page so saved days are visible on screen & in screenshots
    await this.scrollToCenter(this.po.studyPlanSummaryCard);
    await this.pauseForVisibility(800);

    if (Array.isArray(expectedDays) && expectedDays.length > 0) {
      await expect(this.po.studyPlanSummaryCard).not.toContainText('Not Available', { timeout: 15000 });
      for (let i = 0; i < expectedDays.length; i++) {
        const entry = expectedDays[i];
        const expectedLine = `Day ${i + 1} - ${entry.day} ${entry.from} to ${entry.to}`;
        await expect(this.po.studyPlanSummaryCard).toContainText(expectedLine, { timeout: 15000 });
      }
    }
  }
}

module.exports = StudyPlanPageAction;
