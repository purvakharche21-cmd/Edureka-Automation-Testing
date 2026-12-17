const fs = require('fs');
const path = require('path');

const { parseCsv, parseXlsx } = require('./CategoryDataLoader');

/**
 * Loads S4 Community category navigation test data from json, csv, or excel (.xlsx).
 * @param {'json' | 'csv' | 'excel'} source
 */
function loadCommunityCategoriesData(source) {
    const normalized = source.trim().toLowerCase();
    const dataDir = __dirname;

    if (normalized === 'json') {
        const jsonData = JSON.parse(
            fs.readFileSync(path.join(dataDir, 'Resources_Community_Data.json'), 'utf8')
        );
        return jsonData.communityCategories;
    }

    if (normalized === 'csv') {
        const csvContent = fs.readFileSync(
            path.join(dataDir, 'Resources_Community_Data.csv'),
            'utf8'
        );
        return parseCsv(csvContent);
    }

    if (normalized === 'excel' || normalized === 'xlsx') {
        return parseXlsx(path.join(dataDir, 'Resources_Community_Data.xlsx'));
    }

    throw new Error(`Unsupported test data source: ${source}`);
}

module.exports = { loadCommunityCategoriesData };
