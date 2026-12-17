const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');
const DateTimeUtils = require('../../utils/DateTimeUtils');
const EvidenceManager = require('../../utils/EvidenceManager');
const StudyPlanPageAction = require('../PageAction/MyProfile/StudyPlanPageAction');
const UserDetailsPageAction = require('../PageAction/MyProfile/UserDetailsPageAction');

const projectRoot = path.resolve(__dirname, '../..');
const evidenceManager = new EvidenceManager(projectRoot);

test.describe('Study Plan Cross-Browser Validation', () => {
  test('Check error when end time is earlier than start time', async ({ page }, testInfo) => {
    const spAction = new StudyPlanPageAction(page);

    try {
      await spAction.openMyProfile();
    } catch {
      const userAction = new UserDetailsPageAction(page);
      const email = process.env.EDUREKA_EMAIL || 'purvawork123@gmail.com';
      const password = process.env.EDUREKA_PASSWORD || 'Work@123';
      await userAction.openApp();
      await userAction.login(email, password);
      await spAction.openMyProfile();
    }

    await spAction.clickStudyPlanEdit();
    await spAction.keepSingleStudyRow();
    await spAction.setStudyRow(0, 'Tuesday', '10:00 AM', '08:00 AM');
    await spAction.clickSaveAndContinue();

    const errorLocator = spAction.po.getIntervalError('Invalid Start and End Intervals. check for Tuesday');
    await expect(errorLocator).toBeVisible({ timeout: 10000 });
    expect(page.url().toLowerCase()).toContain('studyplans');
  });

  // Route Playwright Test screenshots and videos into standardized screenshots/ and recordings/ hierarchy
  test.afterEach(async ({ page, context }, testInfo) => {
    const normalizedBrowser = EvidenceManager.normalizeBrowserName(testInfo.project.name);
    const executionStatus = testInfo.status === 'passed' ? 'Passed' : 'Failed';
    const workerId = EvidenceManager.formatWorkerId(testInfo.workerIndex);
    const attemptId = `A${String((testInfo.retry || 0) + 1).padStart(2, '0')}`;
    const timestampToken = DateTimeUtils.formatIstFileTimestamp();
    const filePrefix = `Prof_M3_S8_TC08_CheckEndTimeEarlierStart_${normalizedBrowser}_${timestampToken}_${executionStatus}_R01_${workerId}_${attemptId}`;

    const screenshotDir = evidenceManager.ensureEvidenceFolder('Screenshots', 'StudyPlan', 'Negative');
    const recordingDir = evidenceManager.ensureEvidenceFolder('Recordings', 'StudyPlan', 'Negative');

    try {
      if (page && !page.isClosed()) {
        const buffer = await EvidenceManager.capturePagePngBuffer(page);
        const shotPath = evidenceManager.makeUniqueFilePath(screenshotDir, `${filePrefix}_Final`, 'png');
        fs.writeFileSync(shotPath, buffer);
      }
    } catch (err) {
      console.warn(`[Evidence] Playwright screenshot skipped (${normalizedBrowser}): ${err.message}`);
    }

    const video = page.video();
    await context.close().catch(() => {});
    if (video) {
      const videoPath = evidenceManager.makeUniqueFilePath(recordingDir, filePrefix, 'webm');
      await video.saveAs(videoPath).catch((err) => {
        console.warn(`[Evidence] Playwright video skipped (${normalizedBrowser}): ${err.message}`);
      });
    }
  });
});
