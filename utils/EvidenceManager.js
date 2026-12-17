const fs = require('fs');
const path = require('path');
const DateTimeUtils = require('./DateTimeUtils');

const BROWSER_MAP = {
  chrome: 'Chrome',
  chromium: 'Chromium',
  edge: 'Edge',
  msedge: 'Edge',
  firefox: 'Firefox',
  webkit: 'WebKit',
  safari: 'WebKit',
};

/**
 * EvidenceManager.js
 * Centralized, parallel-safe screenshot and video recording evidence manager.
 * Enforces standardized hierarchy:
 * <screenshots|recordings>/<DD MMM YYYY>/<Positive|Negative>/<ModuleName>/<File>
 * with scenario name, browser name, IST timestamp, and status directly in each filename.
 */
class EvidenceManager {
  constructor(projectRoot) {
    this.projectRoot = projectRoot || path.resolve(__dirname, '..');
    this.screenshotsRoot = path.join(this.projectRoot, 'screenshots');
    this.recordingsRoot = path.join(this.projectRoot, 'recordings');
    this.tempRoot = path.join(this.projectRoot, '.evidence-temp');
    this.runContext = EvidenceManager.ensureSharedRunContext(this.tempRoot);
    this.scenarioRowAssignments = new Map();
    this.scenarioRowCounters = new Map();
    this.scenarioAttemptCounters = new Map();
    this.writtenFiles = new Set();
    this.ensureDateModuleFolders();
  }

  /**
   * Ensures today's <screenshots|recordings>/<Date>/<Positive|Negative>/<Module> folders exist
   * for all feature files in BDD/features/.
   */
  ensureDateModuleFolders() {
    const featuresDir = path.join(this.projectRoot, 'BDD', 'features');
    if (!fs.existsSync(featuresDir)) return;

    const modules = fs
      .readdirSync(featuresDir)
      .filter((file) => file.endsWith('.feature'))
      .map((file) => EvidenceManager.sanitizeToken(path.basename(file, '.feature'), 40));

    for (const evidenceType of ['Screenshots', 'Recordings']) {
      for (const category of ['Positive', 'Negative']) {
        for (const mod of modules) {
          this.ensureEvidenceFolder(evidenceType, mod, category);
        }
      }
    }
  }

  /**
   * Initializes shared Run Date and Run ID once in the parent/coordinator process
   * so all workers and cross-browser child processes share one date/run context.
   */
  static ensureSharedRunContext(tempRootDir) {
    const rootDir = tempRootDir || path.resolve(__dirname, '../.evidence-temp');
    let runDate = process.env.EVIDENCE_RUN_DATE;
    let runId = process.env.EVIDENCE_RUN_ID;

    if (!runDate || !runId) {
      const now = new Date();
      runDate = runDate || DateTimeUtils.formatIstDateFolder(now);
      runId = runId || DateTimeUtils.formatIstRunId(now);

      const candidatePath = path.join(rootDir, runId);
      if (fs.existsSync(candidatePath)) {
        runId = `${runId}_P${process.pid}`;
      }

      process.env.EVIDENCE_RUN_DATE = runDate;
      process.env.EVIDENCE_RUN_ID = runId;
    }

    return { runDate, runId };
  }

  /**
   * Sanitizes arbitrary text into safe, concise Windows filename tokens.
   */
  static sanitizeToken(text, maxLength = 34) {
    const cleaned = String(text || '')
      .replace(/[<>:"/\\|?*]+/g, ' ')
      .replace(/[^a-zA-Z0-9\s_-]+/g, ' ')
      .trim();

    if (!cleaned) return 'Scenario';

    // Convert words to concise PascalCase token so full Windows paths stay short and readable
    const words = cleaned.split(/[\s_-]+/).filter(Boolean);
    const pascal = words
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join('');

    return pascal.slice(0, maxLength) || 'Scenario';
  }

  /**
   * Converts raw browser key to standardized display token (Chrome, Edge, Firefox, WebKit).
   */
  static normalizeBrowserName(browserName) {
    const key = String(browserName || 'chrome').toLowerCase().trim();
    return BROWSER_MAP[key] || EvidenceManager.sanitizeToken(key, 20);
  }

  /**
   * Dynamically identifies module/scenario-group name from @module:<Name> tag or feature file URI.
   */
  static identifyModule(scenario) {
    const tags = (scenario.pickle?.tags || []).map((t) => t.name || '');
    const moduleTag = tags.find((t) => /^@module:/i.test(t));
    if (moduleTag) {
      return EvidenceManager.sanitizeToken(moduleTag.replace(/^@module:/i, ''), 40);
    }

    const uri = scenario.gherkinDocument?.uri || '';
    if (!uri) {
      throw new Error('EvidenceManager configuration error: Cannot identify module because feature URI is missing.');
    }

    const baseName = path.basename(uri, path.extname(uri));
    const moduleName = EvidenceManager.sanitizeToken(baseName, 40);
    if (!moduleName || moduleName === 'Scenario') {
      throw new Error(`EvidenceManager configuration error: Could not derive valid module name from "${uri}".`);
    }

    return moduleName;
  }

  /**
   * Classifies scenario as Positive or Negative from Cucumber tags, falling back to scenario name/tags
   * when explicit @positive/@negative tags are omitted in other team feature files.
   */
  static identifyCategory(scenario) {
    const tags = (scenario.pickle?.tags || []).map((t) => String(t.name || '').toLowerCase());
    const hasPositive = tags.includes('@positive');
    const hasNegative = tags.includes('@negative');

    if (hasPositive && hasNegative) {
      throw new Error(
        `Conflicting category tags (@positive and @negative) on scenario "${scenario.pickle?.name}".`
      );
    }
    if (hasNegative) return 'Negative';
    if (hasPositive) return 'Positive';

    const scenarioText = `${scenario.pickle?.name || ''} ${tags.join(' ')}`;
    if (/\b(invalid|negative|error|offline|reject|rejection|prevent|blank|fail|404|not found|cannot load|expired)\b/i.test(scenarioText)) {
      return 'Negative';
    }
    return 'Positive';
  }

  /**
   * Maps Cucumber scenario result status to label (Passed, Failed, or explicit status).
   */
  static identifyExecutionStatus(scenarioResult) {
    const raw = String(scenarioResult?.status || 'FAILED').toUpperCase();
    if (raw === 'PASSED') return 'Passed';
    if (raw === 'FAILED') return 'Failed';
    if (raw === 'SKIPPED') return 'Skipped';
    if (raw === 'PENDING') return 'Pending';
    if (raw === 'UNDEFINED') return 'Undefined';
    if (raw === 'AMBIGUOUS') return 'Ambiguous';
    return 'Failed';
  }

  /**
   * Extracts existing TestCaseID tag (e.g. Prof_M3_S8_TC07) or derives a stable fallback ID.
   */
  static extractTestCaseId(scenario, moduleName) {
    const tags = (scenario.pickle?.tags || []).map((t) => String(t.name || '').replace(/^@/, ''));
    const tcTags = tags.filter((t) => /^(Prof_|TC_?|TS_|Res_|E2E)/i.test(t));

    if (tcTags.length > 0) {
      return tcTags[0].replace(/[^a-zA-Z0-9_-]/g, '');
    }

    const astIds = (scenario.pickle?.astNodeIds || []).join('_');
    const suffix = astIds ? astIds.replace(/[^a-zA-Z0-9]/g, '').slice(-4) : '01';
    return `${moduleName}_SC${suffix}`;
  }

  /**
   * Builds concise ScenarioName token with leading TestCaseID prefix stripped to avoid duplication.
   */
  static extractScenarioShortName(scenarioName, testCaseId) {
    let text = String(scenarioName || 'Scenario');
    text = text.replace(/^[A-Za-z0-9_]+(?:_TC\d+)*\s*[-–:]\s*/i, '');
    if (testCaseId && text.toLowerCase().startsWith(testCaseId.toLowerCase())) {
      text = text.slice(testCaseId.length).replace(/^[\s_-]+/, '');
    }
    return EvidenceManager.sanitizeToken(text, 28);
  }

  /**
   * Formats parallel worker token (W00 for sequential, W01+ for parallel workers).
   */
  static formatWorkerId(explicitWorkerId) {
    const raw =
      explicitWorkerId !== undefined
        ? explicitWorkerId
        : process.env.CUCUMBER_WORKER_ID ?? process.env.PARALLEL_WORKER_ID ?? 0;
    const num = Number(raw);
    if (!Number.isNaN(num) && num >= 0) {
      return `W${String(num).padStart(2, '0')}`;
    }
    return `W${EvidenceManager.sanitizeToken(String(raw), 6)}`;
  }

  /**
   * Computes stable 1-based RowID (R01, R02, ...) for Scenario Outline examples.
   * Retries of the same pickle keep the same RowID so AttemptID increments (A01 -> A02).
   */
  nextRowId(scenario, browserName) {
    const astIds = scenario.pickle?.astNodeIds || [];
    if (astIds.length <= 1) {
      return 'R01';
    }

    const outlineKey = `${scenario.gherkinDocument?.uri}::${astIds[0]}::${browserName}`;
    const exampleKey = `${outlineKey}::${astIds[astIds.length - 1]}`;
    if (this.scenarioRowAssignments.has(exampleKey)) {
      return this.scenarioRowAssignments.get(exampleKey);
    }

    const next = (this.scenarioRowCounters.get(outlineKey) || 0) + 1;
    this.scenarioRowCounters.set(outlineKey, next);
    const rowId = `R${String(next).padStart(2, '0')}`;
    this.scenarioRowAssignments.set(exampleKey, rowId);
    return rowId;
  }

  /**
   * Computes 1-based AttemptID (A01, A02, ...) for a scenario execution,
   * persisted under .evidence-temp/<RunID>/.attempts so retries across parallel workers increment accurately.
   */
  nextAttemptId(scenario, rowId, browserName) {
    const astKey = (scenario.pickle?.astNodeIds || []).join(',') || scenario.pickle?.name;
    const rawKey = `${scenario.gherkinDocument?.uri}::${astKey}::${rowId}::${browserName}`;
    const safeKey = rawKey.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(-100);
    const attemptDir = path.join(this.tempRoot, this.runContext.runId, '.attempts');
    fs.mkdirSync(attemptDir, { recursive: true });
    const attemptFile = path.join(attemptDir, `${safeKey}.count`);

    let next = (this.scenarioAttemptCounters.get(rawKey) || 0) + 1;
    try {
      if (fs.existsSync(attemptFile)) {
        const prev = Number(fs.readFileSync(attemptFile, 'utf-8').trim());
        if (!Number.isNaN(prev) && prev >= next) {
          next = prev + 1;
        }
      }
      fs.writeFileSync(attemptFile, String(next));
    } catch {
      // Fallback to in-memory counter
    }
    this.scenarioAttemptCounters.set(rawKey, next);
    return `A${String(next).padStart(2, '0')}`;
  }

  /**
   * Builds per-scenario metadata and unique temporary recording directory before scenario execution.
   */
  beginScenario(scenario, browserName) {
    const moduleName = EvidenceManager.identifyModule(scenario);
    const normalizedBrowser = EvidenceManager.normalizeBrowserName(browserName);
    const testCategory = EvidenceManager.identifyCategory(scenario);
    const testCaseId = EvidenceManager.extractTestCaseId(scenario, moduleName);
    const scenarioShortName = EvidenceManager.extractScenarioShortName(scenario.pickle?.name, testCaseId);
    const rowId = this.nextRowId(scenario, normalizedBrowser);
    const workerId = EvidenceManager.formatWorkerId();
    const attemptId = this.nextAttemptId(scenario, rowId, normalizedBrowser);

    const uniqueExecId = `${testCaseId}_${rowId}_${workerId}_${attemptId}_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    const tempVideoDir = path.join(this.tempRoot, this.runContext.runId, uniqueExecId);
    fs.mkdirSync(tempVideoDir, { recursive: true });

    return {
      runDate: this.runContext.runDate,
      runId: this.runContext.runId,
      moduleName,
      browserName: normalizedBrowser,
      testCategory,
      testCaseId,
      scenarioName: scenario.pickle?.name || 'Scenario',
      scenarioShortName,
      rowId,
      workerId,
      attemptId,
      tempVideoDir,
      stepScreenshots: [],
    };
  }

  /**
   * Resolves destination directory:
   * <screenshots|recordings>/<DD MMM YYYY>/<Positive|Negative>/<ModuleName>/
   */
  ensureEvidenceFolder(evidenceType, moduleName, testCategory) {
    const baseRoot = String(evidenceType).toLowerCase() === 'recordings'
      ? this.recordingsRoot
      : this.screenshotsRoot;
    const safeCategory = String(testCategory).toLowerCase() === 'negative' ? 'Negative' : 'Positive';
    const folder = path.join(baseRoot, this.runContext.runDate, safeCategory, moduleName);
    fs.mkdirSync(folder, { recursive: true });
    return folder;
  }

  /**
   * Ensures unique file path if multiple captures share the same CaptureID and second.
   */
  makeUniqueFilePath(targetDir, baseNameWithoutExt, ext) {
    let candidate = path.join(targetDir, `${baseNameWithoutExt}.${ext}`);
    let seq = 2;
    while (this.writtenFiles.has(candidate) || fs.existsSync(candidate)) {
      candidate = path.join(targetDir, `${baseNameWithoutExt}_${String(seq).padStart(2, '0')}.${ext}`);
      seq++;
    }
    this.writtenFiles.add(candidate);
    return candidate;
  }

  /**
   * Builds standardized filename prefix with scenario, browser, IST timestamp, status, row, worker, and attempt:
   * <TestCaseID>_<ScenarioName>_<Browser>_<DD-MMM-YYYY_HH-mm-ss>_<Passed|Failed>_<RowID>_<WorkerID>_<AttemptID>
   */
  static buildFilePrefix(meta, { overrideRowId = null, executionStatus = 'Passed', timestampDate = new Date() } = {}) {
    const rowToken = overrideRowId || meta.rowId;
    const timestampToken = DateTimeUtils.formatIstFileTimestamp(timestampDate);
    return `${meta.testCaseId}_${meta.scenarioShortName}_${meta.browserName}_${timestampToken}_${executionStatus}_${rowToken}_${meta.workerId}_${meta.attemptId}`;
  }

  /**
   * Captures a Playwright screenshot buffer (with CDP fallback if webfonts delay rendering).
   */
  static async capturePagePngBuffer(page) {
    if (!page || page.isClosed()) {
      throw new Error('Page is already closed; cannot capture screenshot.');
    }

    try {
      return await page.screenshot({ timeout: 15000, animations: 'disabled', fullPage: false });
    } catch {
      const cdp = await page.context().newCDPSession(page);
      try {
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
        return Buffer.from(data, 'base64');
      } finally {
        await cdp.detach().catch(() => {});
      }
    }
  }

  /**
   * Captures an intermediate row/step screenshot into temp during execution with its capture timestamp,
   * then routes it to <screenshots>/<Date>/<Positive|Negative>/<Module>/ once scenario status is known.
   */
  async captureIntermediateScreenshot(page, meta, captureId = 'Step01', rowIndex = null) {
    try {
      const capturedAt = new Date();
      const buffer = await EvidenceManager.capturePagePngBuffer(page);
      const overrideRowId = rowIndex ? `R${String(rowIndex).padStart(2, '0')}` : null;
      const tempShotPath = path.join(
        meta.tempVideoDir,
        `step_${meta.stepScreenshots.length + 1}_${captureId}.png`
      );
      fs.writeFileSync(tempShotPath, buffer);
      meta.stepScreenshots.push({ tempShotPath, captureId, overrideRowId, capturedAt });
      return tempShotPath;
    } catch (err) {
      console.warn(`[Evidence] Step screenshot (${captureId}) skipped: ${err.message}`);
      return null;
    }
  }

  /**
   * Finalizes all scenario evidence after execution:
   * 1. Capture final screenshot before closing page/context
   * 2. Move any intermediate step screenshots into screenshots/<Date>/<Positive|Negative>/<Module>/
   * 3. Close context to finalize Playwright video(s)
   * 4. Save finalized recording(s) to recordings/<Date>/<Positive|Negative>/<Module>/
   * 5. Clean up scenario's isolated temp folder safely
   */
  async finalizeScenarioEvidence({ page, context, meta, scenarioResult, attachFn }) {
    const executionStatus = EvidenceManager.identifyExecutionStatus(scenarioResult);
    const savedScreenshots = [];
    const savedRecordings = [];

    const screenshotDir = this.ensureEvidenceFolder('Screenshots', meta.moduleName, meta.testCategory);
    const recordingDir = this.ensureEvidenceFolder('Recordings', meta.moduleName, meta.testCategory);

    // 1. Move any intermediate row/step screenshots into the final folder with their capture timestamps
    for (const stepShot of meta.stepScreenshots) {
      try {
        if (fs.existsSync(stepShot.tempShotPath)) {
          const prefix = EvidenceManager.buildFilePrefix(meta, {
            overrideRowId: stepShot.overrideRowId,
            executionStatus,
            timestampDate: stepShot.capturedAt,
          });
          const dest = this.makeUniqueFilePath(screenshotDir, `${prefix}_${stepShot.captureId}`, 'png');
          fs.copyFileSync(stepShot.tempShotPath, dest);
          savedScreenshots.push(dest);
        }
      } catch (err) {
        console.warn(`[Evidence] Failed to route step screenshot: ${err.message}`);
      }
    }

    // 2. Capture final screenshot before closing browser context
    const finalizedAt = new Date();
    try {
      if (page && !page.isClosed()) {
        const buffer = await EvidenceManager.capturePagePngBuffer(page);
        const prefix = EvidenceManager.buildFilePrefix(meta, {
          executionStatus,
          timestampDate: finalizedAt,
        });
        const finalShotPath = this.makeUniqueFilePath(screenshotDir, `${prefix}_Final`, 'png');
        fs.writeFileSync(finalShotPath, buffer);
        savedScreenshots.push(finalShotPath);

        if (typeof attachFn === 'function') {
          await attachFn(buffer, 'image/png');
        }
      }
    } catch (err) {
      console.warn(`[Evidence] Final screenshot capture skipped (${meta.testCaseId}): ${err.message}`);
    }

    // 3. Collect all pages that have Playwright video references before closing context
    const pagesToRecord = [];
    if (context) {
      for (const ctxPage of context.pages()) {
        const video = ctxPage.video();
        if (video) pagesToRecord.push(video);
      }
    } else if (page) {
      const video = page.video();
      if (video) pagesToRecord.push(video);
    }

    // 4. Close context to finalize WebM recordings, then save to recordings/<Date>/<Positive|Negative>/<Module>/
    try {
      if (context) {
        await context.close().catch((err) => {
          console.warn(`[Evidence] Context close warning (${meta.testCaseId}): ${err.message}`);
        });
      } else if (page && !page.isClosed()) {
        await page.close().catch(() => {});
      }

      for (let i = 0; i < pagesToRecord.length; i++) {
        const video = pagesToRecord[i];
        const prefix = EvidenceManager.buildFilePrefix(meta, {
          executionStatus,
          timestampDate: new Date(),
        });
        const baseName = i === 0 ? prefix : `${prefix}_Page${i + 1}`;
        const destVideoPath = this.makeUniqueFilePath(recordingDir, baseName, 'webm');
        try {
          await video.saveAs(destVideoPath);
          savedRecordings.push(destVideoPath);
        } catch (err) {
          console.warn(`[Evidence] Video save skipped (${meta.testCaseId}): ${err.message}`);
        }
      }
    } finally {
      // 5. Clean up only this scenario's isolated temp directory
      try {
        fs.rmSync(meta.tempVideoDir, { recursive: true, force: true });
      } catch {
        // Ignore non-fatal temp cleanup error
      }
    }

    // 6. Attach structured evidence summary metadata to Cucumber HTML/JSON report
    if (typeof attachFn === 'function') {
      const summaryLines = [
        `TestCaseID: ${meta.testCaseId}`,
        `Scenario: ${meta.scenarioName}`,
        `Module: ${meta.moduleName}`,
        `Browser: ${meta.browserName}`,
        `Category: ${meta.testCategory}`,
        `Status: ${executionStatus}`,
        `RunID: ${meta.runId}`,
        `Timestamp: ${DateTimeUtils.formatIstDisplayTimestamp(finalizedAt)}`,
        `Screenshots: ${savedScreenshots.map((p) => path.relative(this.projectRoot, p)).join(' | ') || 'None'}`,
        `Recordings: ${savedRecordings.map((p) => path.relative(this.projectRoot, p)).join(' | ') || 'None'}`,
      ];
      await attachFn(summaryLines.join('\n'), 'text/plain');
    }

    return { executionStatus, savedScreenshots, savedRecordings };
  }

  /**
   * Safely cleans up empty run temp directories without touching other parallel workers' files.
   */
  cleanupRunTempIfEmpty() {
    const runTempDir = path.join(this.tempRoot, this.runContext.runId);
    try {
      if (fs.existsSync(runTempDir) && fs.readdirSync(runTempDir).length === 0) {
        fs.rmdirSync(runTempDir);
      }
      if (fs.existsSync(this.tempRoot) && fs.readdirSync(this.tempRoot).length === 0) {
        fs.rmdirSync(this.tempRoot);
      }
    } catch {
      // Another parallel worker may still be using .evidence-temp
    }
  }
}

module.exports = EvidenceManager;
