const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

/**
 * DataReader.js
 * Reads dynamic test data from JSON, Excel (.xlsx), or test asset paths passed directly from .feature files.
 */
class DataReader {
  // Resolve a file path passed from a .feature file (supports absolute paths and project-relative paths)
  static resolveFilePath(filePathInput) {
    if (!filePathInput) {
      throw new Error('Test data file path cannot be empty.');
    }

    if (path.isAbsolute(filePathInput) && fs.existsSync(filePathInput)) {
      return filePathInput;
    }

    const fromCwd = path.resolve(process.cwd(), filePathInput);
    if (fs.existsSync(fromCwd)) {
      return fromCwd;
    }

    const fromProjectRoot = path.resolve(__dirname, '..', filePathInput);
    if (fs.existsSync(fromProjectRoot)) {
      return fromProjectRoot;
    }

    const fromTestData = path.resolve(__dirname, '../tests/TestData', filePathInput);
    if (fs.existsSync(fromTestData)) {
      return fromTestData;
    }

    throw new Error(`Test data file not found at path: ${filePathInput}`);
  }

  // Read test data array from a JSON file path provided by the feature file
  static readJsonData(filePathInput) {
    const resolvedPath = DataReader.resolveFilePath(filePathInput);
    const rawData = fs.readFileSync(resolvedPath, 'utf-8');
    return JSON.parse(rawData);
  }

  // Read test data rows from an Excel (.xlsx) file path and sheet name provided by the feature file
  static readExcelData(filePathInput, sheetName) {
    const resolvedPath = DataReader.resolveFilePath(filePathInput);
    const workbook = XLSX.readFile(resolvedPath);
    const targetSheet = sheetName || workbook.SheetNames[0];
    const worksheet = workbook.Sheets[targetSheet];

    if (!worksheet) {
      throw new Error(
        `Sheet "${targetSheet}" not found in "${resolvedPath}". Available sheets: ${workbook.SheetNames.join(', ')}`
      );
    }

    return XLSX.utils.sheet_to_json(worksheet);
  }
}

module.exports = DataReader;
