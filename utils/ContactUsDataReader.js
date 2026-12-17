const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

/**
 * Resolves a relative or absolute data file path against the project working directory.
 * @param {string} filePath
 * @returns {string}
 */
function resolveFilePath(filePath) {
  if (!filePath || !String(filePath).trim()) {
    throw new Error('Data file path must be provided from the feature file.');
  }
  return path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);
}

/**
 * Reads all rows from the given Excel sheet dynamically as an array of objects.
 * @param {string} filePath
 * @param {string} [sheetName]
 * @returns {Array<Record<string, any>>}
 */
function readExcelSheet(filePath, sheetName) {
  const resolvedPath = resolveFilePath(filePath);
  const workbook = XLSX.readFile(resolvedPath);
  const targetSheet = sheetName || workbook.SheetNames[0];
  const worksheet = workbook.Sheets[targetSheet];

  if (!worksheet) {
    throw new Error(`Sheet "${targetSheet}" not found in "${resolvedPath}"`);
  }

  return XLSX.utils.sheet_to_json(worksheet, { defval: '' });
}

/**
 * Fetches a single test data row from an Excel sheet by matching its testCaseId column.
 * @param {string} filePath
 * @param {string} sheetName
 * @param {string} testCaseId
 * @returns {Record<string, string>}
 */
function getTestDataById(filePath, sheetName, testCaseId) {
  const rows = readExcelSheet(filePath, sheetName);
  const matchedRow = rows.find((row) => String(row.testCaseId).trim() === testCaseId);

  if (!matchedRow) {
    throw new Error(`Test data row with testCaseId "${testCaseId}" not found in sheet "${sheetName}" of "${filePath}"`);
  }

  // Convert all cell values to strings so numeric cells (e.g. mobile) fill cleanly
  const normalized = {};
  for (const [key, value] of Object.entries(matchedRow)) {
    normalized[key] = value === null || value === undefined ? '' : String(value);
  }
  return normalized;
}

/**
 * Dynamically reads and parses a JSON file from disk.
 * @param {string} filePath
 * @returns {any}
 */
function readJsonFile(filePath) {
  const resolvedPath = resolveFilePath(filePath);
  const raw = fs.readFileSync(resolvedPath, 'utf-8');
  return JSON.parse(raw);
}

/**
 * Retrieves a nested value from a JSON file using dot notation (e.g. "urls.homeUrl").
 * @param {string} filePath
 * @param {string} keyPath
 * @returns {any}
 */
function getJsonValue(filePath, keyPath) {
  const data = readJsonFile(filePath);
  const parts = String(keyPath).split('.');
  let current = data;

  for (const part of parts) {
    if (current === null || current === undefined || !(part in current)) {
      throw new Error(`Key "${keyPath}" not found in JSON file "${filePath}"`);
    }
    current = current[part];
  }
  return current;
}

module.exports = {
  resolveFilePath,
  readExcelSheet,
  getTestDataById,
  readJsonFile,
  getJsonValue
};
