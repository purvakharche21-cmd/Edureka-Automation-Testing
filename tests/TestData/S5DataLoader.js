const fs = require('fs');
const path = require('path');

const { parseCsv, parseXlsx } = require('./CategoryDataLoader');

/**
 * Loads S5 tutorial test data from csv or excel (.xlsx).
 * @param {'csv' | 'excel'} source
 */
function loadS5TutorialsData(source) {
    const normalized = source.trim().toLowerCase();
    const dataDir = __dirname;

    if (normalized === 'csv') {
        const csvContent = fs.readFileSync(
            path.join(dataDir, 'Resources_S5_Data.csv'),
            'utf8'
        );
        return parseCsv(csvContent);
    }

    if (normalized === 'excel' || normalized === 'xlsx') {
        return parseXlsx(path.join(dataDir, 'Resources_S5_Data.xlsx'));
    }

    throw new Error(`Unsupported S5 test data source: ${source}`);
}

module.exports = { loadS5TutorialsData };
