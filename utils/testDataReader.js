
const fs = require('fs');
const path = require('path');
const config = require('./config');
const Logger = require('./logger');

/**
 * Utility module for reading JSON and Excel test data records.
 */
class TestDataReader {

  /**
   * Normalizes a raw JSON record containing email and mobileNo (or phone).
   */
  static normalizeRecord(item, idx) {
    const email = String(item.email ?? '').trim();
    const mobileNo = String(item.mobileNo ?? item.phone ?? '').trim();

    const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    // Indian mobile number: exactly 10 digits, starting with 6, 7, 8, or 9.
    const isMobileValid = /^[6-9]\d{9}$/.test(mobileNo);

    const expectedOutcome =
      item.expectedOutcome ||
      (isEmailValid && isMobileValid ? 'valid' : 'invalid');

    return {
      index: item.index ?? idx + 1,
      recordId: item.recordId || `REC-${String(idx + 1).padStart(2, '0')}`,
      email,
      mobileNo,
      phone: mobileNo,
      expectedOutcome
    };
  }

  /**
   * Load curriculum test data from JSON.
   */
  static loadTestData(filePath = config.paths.testDataFile) {
    const resolvedPath = path.isAbsolute(filePath)
      ? filePath
      : path.resolve(process.cwd(), filePath);

    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`Test data file not found at: ${resolvedPath}`);
    }

    const rawContent = fs.readFileSync(resolvedPath, 'utf-8');
    const parsed = JSON.parse(rawContent);
    const rawRecords = Array.isArray(parsed) ? parsed : parsed.records;

    if (!Array.isArray(rawRecords)) {
      throw new Error(
        'Invalid testdata.json format: expected an array of { email, mobileNo } records.'
      );
    }

    const normalized = rawRecords.map((item, idx) =>
      this.normalizeRecord(item, idx)
    );

    Logger.info(
      `Loaded ${normalized.length} test data record(s) from ${resolvedPath}`
    );

    return normalized;
  }

  /**
   * Load login credentials from Excel.
   */
  static loadLoginExcelData(
    excelPath = path.resolve(process.cwd(), 'tests', 'TestData', 'loginData.xlsx')
  ) {
    const resolvedPath = path.isAbsolute(excelPath)
      ? excelPath
      : path.resolve(process.cwd(), excelPath);

    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`Login Excel file not found at: ${resolvedPath}`);
    }

    const XLSX = require('xlsx');
    const workbook = XLSX.readFile(resolvedPath);
    const firstSheetName = workbook.SheetNames[0];

    if (!firstSheetName) {
      throw new Error(`No worksheet found in: ${resolvedPath}`);
    }

    const worksheet = workbook.Sheets[firstSheetName];

    const rawRows = XLSX.utils.sheet_to_json(worksheet, {
      raw: false,
      defval: ''
    });

    if (!rawRows.length) {
      throw new Error(`No login records found in Excel file: ${resolvedPath}`);
    }

    const records = rawRows.map((row, idx) => ({
      index: idx + 1,
      email: String(row.email ?? '').trim(),
      password: String(row.password ?? '').trim(),
      expected: String(row.expected ?? 'valid').trim().toLowerCase()
    }));

    Logger.info(
      `Loaded ${records.length} login record(s) from ${resolvedPath}`
    );

    return records;
  }

  /**
   * Fetch a single record by recordId or 1-based index.
   */
  static getRecord(identifier) {
    const records = this.loadTestData();

    const record = records.find(
      item =>
        item.recordId === identifier ||
        String(item.index) === String(identifier)
    );

    if (!record) {
      throw new Error(
        `Test data record "${identifier}" was not found in testdata.json`
      );
    }

    return record;
  }

  /**
   * Fetch the first valid curriculum test record.
   */
  static getFirstValidRecord() {
    const records = this.loadTestData();

    const validRecord = records.find(
      item => item.expectedOutcome === 'valid'
    );

    if (!validRecord) {
      throw new Error('No valid test record found in testdata.json');
    }

    return validRecord;
  }

  /**
   * Normalize Doctorate Application data from JSON or Excel.
   */
  static normalizeDoctorateRecord(row, idx) {
    return {
      index: idx + 1,
      testCaseId: String(
        row.TestCaseID ??
        row.testCaseId ??
        `TC${String(idx + 1).padStart(2, '0')}`
      ).trim(),

      scenario: String(row.Scenario ?? row.scenario ?? '').trim(),
      name: String(row.Name ?? row.name ?? '').trim(),
      email: String(row.Email ?? row.email ?? '').trim(),
      mobile: String(row.Mobile ?? row.mobile ?? '').trim(),
      qualification: String(
        row.Qualification ?? row.qualification ?? ''
      ).trim(),
      experience: String(
        row.Experience ?? row.experience ?? ''
      ).trim(),
      expectedResult: String(
        row.ExpectedResult ?? row.expectedResult ?? ''
      ).trim(),
      testType: String(row.TestType ?? row.testType ?? '').trim()
    };
  }

  /**
   * Load Doctorate Application test data from JSON.
   */
  static loadDoctorateJsonData(
    jsonPath = config.paths.doctorateJsonDataFile
  ) {
    const resolvedPath = path.isAbsolute(jsonPath)
      ? jsonPath
      : path.resolve(process.cwd(), jsonPath);

    if (!fs.existsSync(resolvedPath)) {
      throw new Error(
        `Doctorate JSON test data file not found at: ${resolvedPath}`
      );
    }

    const parsed = JSON.parse(
      fs.readFileSync(resolvedPath, 'utf-8')
    );

    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error(
        `Invalid Doctorate JSON data format in: ${resolvedPath}`
      );
    }

    const records = parsed.map((row, idx) =>
      this.normalizeDoctorateRecord(row, idx)
    );

    Logger.info(
      `Loaded ${records.length} doctorate JSON record(s) from ${resolvedPath}`
    );

    return records;
  }

  /**
   * Load Doctorate Application test data from Excel.
   */
  static loadDoctorateExcelData(
    excelPath = config.paths.doctorateExcelDataFile,
    sheetName = 'ApplicationTestData'
  ) {
    const resolvedPath = path.isAbsolute(excelPath)
      ? excelPath
      : path.resolve(process.cwd(), excelPath);

    if (!fs.existsSync(resolvedPath)) {
      throw new Error(
        `Doctorate Excel test data file not found at: ${resolvedPath}`
      );
    }

    const XLSX = require('xlsx');
    const workbook = XLSX.readFile(resolvedPath);

    const targetSheet = workbook.SheetNames.includes(sheetName)
      ? sheetName
      : workbook.SheetNames[0];

    if (!targetSheet) {
      throw new Error(`No worksheet found in: ${resolvedPath}`);
    }

    const worksheet = workbook.Sheets[targetSheet];

    const rawRows = XLSX.utils.sheet_to_json(worksheet, {
      raw: false,
      defval: ''
    });

    if (!rawRows.length) {
      throw new Error(
        `No doctorate test records found in Excel file: ${resolvedPath}`
      );
    }

    const records = rawRows.map((row, idx) =>
      this.normalizeDoctorateRecord(row, idx)
    );

    Logger.info(
      `Loaded ${records.length} doctorate Excel record(s) from ${resolvedPath} [${targetSheet}]`
    );

    return records;
  }

  /**
   * Unified Doctorate data loader: JSON or Excel.
   */
  static loadDoctorateTestData(source = 'JSON', customPath) {
    const normalizedSource = String(source || 'JSON')
      .trim()
      .toLowerCase();

    if (normalizedSource === 'excel' || normalizedSource === 'xlsx') {
      return this.loadDoctorateExcelData(
        customPath || config.paths.doctorateExcelDataFile
      );
    }

    if (normalizedSource === 'json') {
      return this.loadDoctorateJsonData(
        customPath || config.paths.doctorateJsonDataFile
      );
    }

    throw new Error(
      `Unsupported doctorate data source "${source}". Expected "JSON" or "Excel".`
    );
  }

  /**
   * Fetch a Doctorate record by TestCaseID.
   */
  static getDoctorateRecordById(testCaseId, source = 'JSON') {
    const records = this.loadDoctorateTestData(source);

    const match = records.find(
      record =>
        record.testCaseId.toLowerCase() ===
        String(testCaseId).trim().toLowerCase()
    );

    if (!match) {
      throw new Error(
        `Doctorate record "${testCaseId}" not found in ${source} data source.`
      );
    }

    return match;
  }

  /**
   * Load course enrollment details from Excel.
   */
  static loadEnrollmentExcelData(
    excelPath = config.paths.enrollmentExcelDataFile,
    sheetName = 'EnrollmentDetails'
  ) {
    const resolvedPath = path.isAbsolute(excelPath)
      ? excelPath
      : path.resolve(process.cwd(), excelPath);

    if (!fs.existsSync(resolvedPath)) {
      throw new Error(
        `Enrollment Excel file not found at: ${resolvedPath}`
      );
    }

    const XLSX = require('xlsx');
    const workbook = XLSX.readFile(resolvedPath);

    const targetSheet = workbook.SheetNames.includes(sheetName)
      ? sheetName
      : workbook.SheetNames[0];

    if (!targetSheet) {
      throw new Error(`No worksheet found in: ${resolvedPath}`);
    }

    const worksheet = workbook.Sheets[targetSheet];

    const rawRows = XLSX.utils.sheet_to_json(worksheet, {
      raw: false,
      defval: ''
    });

    if (!rawRows.length) {
      throw new Error(
        `No enrollment records found in Excel file: ${resolvedPath}`
      );
    }

    const records = rawRows.map((row, idx) => ({
      index: idx + 1,
      testCaseId: String(
        row.TestCaseID ??
        row.testCaseId ??
        `TC_ENROLL_00${idx + 1}`
      ).trim(),

      scenario: String(row.Scenario ?? row.scenario ?? '').trim(),
      email: String(row.Email ?? row.email ?? '').trim(),
      mobile: String(row.Mobile ?? row.mobile ?? '').trim(),
      expectedMessage: String(
        row.ExpectedMessage ?? row.expectedMessage ?? ''
      ).trim(),
      testType: String(
        row.TestType ?? row.testType ?? 'Positive'
      ).trim()
    }));

    Logger.info(
      `Loaded ${records.length} enrollment Excel record(s) from ${resolvedPath} [${targetSheet}]`
    );

    return records;
  }

  /**
   * Fetch an enrollment record by TestCaseID.
   */
  static getEnrollmentRecordById(testCaseId, excelPath) {
    const records = this.loadEnrollmentExcelData(excelPath);

    const match = records.find(
      record =>
        record.testCaseId.toLowerCase() ===
        String(testCaseId).trim().toLowerCase()
    );

    if (!match) {
      throw new Error(
        `Enrollment record "${testCaseId}" not found in Excel workbook.`
      );
    }

    return match;
  }

  /**
   * Load coupon validation records from JSON.
   */
  static loadCouponJsonData(
    jsonPath = config.paths.couponJsonDataFile
  ) {
    const resolvedPath = path.isAbsolute(jsonPath)
      ? jsonPath
      : path.resolve(process.cwd(), jsonPath);

    if (!fs.existsSync(resolvedPath)) {
      throw new Error(
        `Coupon JSON file not found at: ${resolvedPath}`
      );
    }

    const parsed = JSON.parse(
      fs.readFileSync(resolvedPath, 'utf-8')
    );

    const rawItems = Array.isArray(parsed)
      ? parsed
      : parsed.couponTests;

    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      throw new Error(
        `Invalid coupon JSON structure in: ${resolvedPath}`
      );
    }

    const records = rawItems.map((item, idx) => ({
      index: idx + 1,
      testCaseId: String(
        item.testCaseID ??
        item.TestCaseID ??
        `TC_COUPON_00${idx + 1}`
      ).trim(),

      scenario: String(
        item.scenario ?? item.Scenario ?? ''
      ).trim(),

      couponCode: String(
        item.couponCode ?? item.CouponCode ?? ''
      ).trim(),

      expectedMessage: String(
        item.expectedMessage ?? item.ExpectedMessage ?? ''
      ).trim(),

      testType: String(
        item.testType ?? item.TestType ?? 'Negative'
      ).trim()
    }));

    Logger.info(
      `Loaded ${records.length} coupon JSON record(s) from ${resolvedPath}`
    );

    return records;
  }

  /**
   * Fetch a coupon test record by TestCaseID.
   */
  static getCouponRecordById(testCaseId, jsonPath) {
    const records = this.loadCouponJsonData(jsonPath);

    const match = records.find(
      record =>
        record.testCaseId.toLowerCase() ===
        String(testCaseId).trim().toLowerCase()
    );

    if (!match) {
      throw new Error(
        `Coupon record "${testCaseId}" not found in coupon JSON file.`
      );
    }

    return match;
  }

  /**
   * Load Doctorate application records from Excel files using sheet names and cell references (e.g. A2, A4).
   * Each entry in `references` has { fileName, sheetName, cellRef }.
   */
  static loadDoctorateExcelByCellReferences(references = []) {
    const XLSX = require('xlsx');
    const records = [];

    for (const ref of references) {
      const rawFileName = String(ref.fileName || ref.file || '').trim();
      const sheetName = String(ref.sheetName || ref.sheet || '').trim();
      const rawCellRef = String(ref.cellRef || ref.cell || '').trim();

      if (!rawFileName || !sheetName || !rawCellRef) {
        throw new Error(
          `Invalid Excel reference row: expected fileName, sheetName, and cellRef. Received: ${JSON.stringify(ref)}`
        );
      }

      const resolvedPath = path.isAbsolute(rawFileName)
        ? rawFileName
        : fs.existsSync(path.resolve(process.cwd(), rawFileName))
          ? path.resolve(process.cwd(), rawFileName)
          : path.resolve(process.cwd(), 'tests', 'TestData', rawFileName);

      if (!fs.existsSync(resolvedPath)) {
        throw new Error(`Doctorate Excel file not found at: ${resolvedPath}`);
      }

      const workbook = XLSX.readFile(resolvedPath);
      const sheet = workbook.Sheets[sheetName];
      if (!sheet) {
        throw new Error(
          `Sheet "${sheetName}" not found in "${resolvedPath}". Available sheets: ${workbook.SheetNames.join(', ')}`
        );
      }

      const sheetRows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      const cellRefs = rawCellRef
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      for (const cell of cellRefs) {
        const match = /^[A-Za-z]+(\d+)$/.exec(cell);
        if (!match) {
          throw new Error(`Invalid cell reference "${cell}". Expected format like A2 or A4.`);
        }
        const excelRowNumber = parseInt(match[1], 10);
        const dataIndex = excelRowNumber - 2; // Row 1 is header
        if (dataIndex < 0 || dataIndex >= sheetRows.length) {
          throw new Error(
            `Cell reference "${cell}" (row ${excelRowNumber}) is out of range for sheet "${sheetName}" (${sheetRows.length} data row(s)).`
          );
        }
        records.push(this.normalizeDoctorateRecord(sheetRows[dataIndex], records.length));
      }
    }

    Logger.info(`Loaded ${records.length} Doctorate record(s) from Excel cell references.`);
    return records;
  }
}

module.exports = TestDataReader;
