const BaseClass = require('../../BaseClass/BaseClass');
const LearningGoalsPageObject = require('../../PageObject/MyProfile/LearningGoalsPageObject');

/**
 * LearningGoalsPageAction.js
 * Contains simple, readable actions for the Edureka Learning Goals & Buddy Nomination flow.
 */
class LearningGoalsPageAction extends BaseClass {
  constructor(page) {
    super(page);
    this.po = new LearningGoalsPageObject(page);
    this.myProfileUrl = 'https://learning.edureka.co/my-profile';
  }

  // Open My Profile page directly using logged-in session
  async openMyProfile() {
    await this.openUrl(this.myProfileUrl);
    await this.po.learningGoalsHeading.waitFor({ state: 'visible', timeout: 25000 });
  }

  // Click the Edit icon on the Learning Goals card
  async clickLearningGoalsEdit() {
    await this.clickElement(this.po.learningGoalsEditIcon);
    await this.page.waitForURL(/tab=learningGoals/i, { waitUntil: 'commit', timeout: 30000 });
    await this.po.buddyNameInput.waitFor({ state: 'visible', timeout: 25000 });
  }

  // Select one of the 4 career goal options (Higher Salary, Role Change, Improve in my job, Stay up to date)
  async selectCareerGoal(goalName) {
    const goalOption = this.po.getCareerGoalLabel(goalName);
    await this.clickElement(goalOption);
  }

  // Enter reason in "Share your reasons for pursuing career goal selected above"
  async enterReason(reasonText) {
    await this.fillText(this.po.reasonTextarea, reasonText);
  }

  // Enter buddy Name, Email, and Phone Number
  async enterBuddyDetails(name, email, mobile) {
    await this.fillText(this.po.buddyNameInput, name);
    await this.fillText(this.po.buddyEmailInput, email);
    await this.fillText(this.po.buddyMobileInput, mobile);
  }

  // Click Save and Continue button
  async clickSaveAndContinue() {
    await this.clickElement(this.po.saveAndContinueBtn);
    await this.page.waitForTimeout(1500);
  }
}

module.exports = LearningGoalsPageAction;
