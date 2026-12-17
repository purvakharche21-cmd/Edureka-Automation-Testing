const fs = require('fs');
const path = require('path');

const { parseCsv, parseXlsx } = require('./CategoryDataLoader');

/**
 * Loads S6 resource link redirection test data from json, csv, or excel (.xlsx).
 * @param {'json' | 'csv' | 'excel'} source
 */
function loadS6ResourcesData(source) {
    const normalized = source.trim().toLowerCase();
    const dataDir = __dirname;

    if (normalized === 'json') {
        const jsonData = JSON.parse(
            fs.readFileSync(path.join(dataDir, 'Resources_S6_Data.json'), 'utf8')
        );
        return jsonData.resourceDestinations;
    }

    if (normalized === 'csv') {
        const csvContent = fs.readFileSync(
            path.join(dataDir, 'Resources_S6_Data.csv'),
            'utf8'
        );
        return parseCsv(csvContent);
    }

    if (normalized === 'excel' || normalized === 'xlsx') {
        return parseXlsx(path.join(dataDir, 'Resources_S6_Data.xlsx'));
    }

    throw new Error(`Unsupported S6 test data source: ${source}`);
}

module.exports = { loadS6ResourcesData };
