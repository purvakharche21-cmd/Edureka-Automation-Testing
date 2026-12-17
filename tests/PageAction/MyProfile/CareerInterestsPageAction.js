const { expect } = require('@playwright/test');
const BaseClass = require('../../BaseClass/BaseClass');
const CareerInterestsPageObject = require('../../PageObject/MyProfile/CareerInterestsPageObject');

/**
 * CareerInterestsPageAction.js
 * Contains simple, readable actions for the Edureka Career Services > Career Interests flow.
 */
class CareerInterestsPageAction extends BaseClass {
  constructor(page) {
    super(page);
    this.po = new CareerInterestsPageObject(page);
    this.careerServiceUrl = 'https://learning.edureka.co/my-profile/career-service';
  }

  // Open Career Services page and navigate to Career Interests Edit form
  async openCareerInterestsEdit() {
    await this.openUrl(this.careerServiceUrl);
    await this.po.careerInterestsEditIcon.waitFor({ state: 'visible', timeout: 25000 });
    await this.pauseForVisibility(600);

    for (let attempt = 1; attempt <= 2; attempt++) {
      await this.clickElement(this.po.careerInterestsEditIcon, 25000);
      try {
        await expect(this.page).toHaveURL(/onboarding/i, { timeout: 10000 });
        break;
      } catch {
        if (attempt === 2) {
          await this.openUrl('https://learning.edureka.co/onboarding/careerinterests');
        } else {
          await this.pauseForVisibility(1000);
        }
      }
    }

    // Switch directly to the Career Interests tab if wizard opened on Professional Details
    if (!this.page.url().toLowerCase().includes('careerinterests')) {
      await this.clickElement(this.po.careerInterestsTab, 20000);
      await expect(this.page).toHaveURL(/careerinterests/i, { timeout: 25000 });
    }

    await this.po.cityInput.waitFor({ state: 'visible', timeout: 25000 });
    await this.pauseForVisibility(500);
  }

  // Navigate back to Career Interests tab from Other Details or Professional Details
  async goToCareerInterestsTab() {
    await this.clickElement(this.po.careerInterestsTab, 20000);
    await expect(this.page).toHaveURL(/careerinterests/i, { timeout: 25000 });
    await this.po.cityInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  // Select Job Type, Employment Type, City, CTC range, and Relocate option (with Preferred City handling)
  async fillCareerInterests(jobType, employmentType, city, ctc, relocate, preferredCity = undefined) {
    await this.po.interestedJobSelect.selectOption(jobType);
    await this.pauseForVisibility(300);

    await this.po.employmentTypeSelect.selectOption(employmentType);
    await this.pauseForVisibility(300);

    await this.fillText(this.po.cityInput, city);

    await this.po.ctcRangeSelect.selectOption(ctc);
    await this.pauseForVisibility(300);

    if (String(relocate).toLowerCase().trim() === 'yes') {
      await this.clickElement(this.po.relocateYesLabel);
      await expect(this.po.preferredCityInput).toBeVisible({ timeout: 5000 });
      const targetPreferred = preferredCity === undefined ? (city || 'Pune') : preferredCity;
      await this.fillText(this.po.preferredCityInput, targetPreferred);
      if (!targetPreferred) {
        await this.po.preferredCityInput.blur();
      }
    } else {
      await this.clickElement(this.po.relocateNoLabel);
      await expect(this.po.preferredCityInput).toBeHidden({ timeout: 5000 });
    }
  }

  // Return to Career Interests tab and verify saved preferences persisted
  async verifyCareerInterestsRetained({ city, ctc, preferredCity }, reloadPage = false) {
    await this.goToCareerInterestsTab();
    if (reloadPage) {
      await this.page.reload({ waitUntil: 'domcontentloaded' });
      await this.po.cityInput.waitFor({ state: 'visible', timeout: 25000 });
      await this.pauseForVisibility(500);
    }
    if (city !== undefined) {
      await expect(this.po.cityInput).toHaveValue(city);
    }
    if (ctc !== undefined) {
      await expect(this.po.ctcRangeSelect).toHaveValue(ctc);
    }
    if (preferredCity) {
      await expect(this.po.preferredCityInput).toBeVisible();
      await expect(this.po.preferredCityInput).toHaveValue(preferredCity);
    }
  }

  // Enter arbitrary Current City value (for negative whitespace / invalid char checks)
  async enterCurrentCity(cityValue) {
    await this.fillText(this.po.cityInput, cityValue);
    await this.po.cityInput.blur();
  }

  // Clear the mandatory City input box
  async clearCityField() {
    await this.enterCurrentCity('');
  }

  // Click Previous button
  async clickPrevious() {
    await this.clickElement(this.po.previousBtn);
    await this.pauseForVisibility(800);
  }

  // Click NEXT button
  async clickNext() {
    await this.clickElement(this.po.nextBtn);
    await this.pauseForVisibility(1000);
  }

  // Click NEXT only when enabled (for negative checks where Angular disables NEXT)
  async clickNextIfEnabled() {
    if (await this.po.nextBtn.isEnabled()) {
      await this.clickNext();
    }
  }
}

module.exports = CareerInterestsPageAction;
