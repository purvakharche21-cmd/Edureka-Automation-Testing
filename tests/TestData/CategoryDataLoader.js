const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

/**
 * Decodes common XML entities found in OOXML worksheet cells.
 * @param {string} value
 */
function decodeXmlEntities(value) {
    return value
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'");
}

/**
 * Parses a CSV string into an array of row objects using the header row.
 * @param {string} content
 */
function parseCsv(content) {
    const lines = content.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return [];

    const parseLine = line => {
        const fields = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"' && inQuotes && line[i + 1] === '"') {
                current += '"';
                i++;
            } else if (ch === '"') {
                inQuotes = !inQuotes;
            } else if (ch === ',' && !inQuotes) {
                fields.push(current.trim());
                current = '';
            } else {
                current += ch;
            }
        }
        fields.push(current.trim());
        return fields;
    };

    const headers = parseLine(lines[0]);
    return lines.slice(1).map(line => {
        const values = parseLine(line);
        const record = {};
        headers.forEach((header, index) => {
            record[header] = values[index] ?? '';
        });
        return record;
    });
}

/**
 * Extracts entries from a ZIP buffer (.xlsx) using Node's built-in zlib.
 * @param {Buffer} buffer
 * @returns {Record<string, Buffer>}
 */
function unzipEntries(buffer) {
    const entries = {};
    let offset = 0;

    // Locate End of Central Directory (0x06054b50)
    let eocdOffset = -1;
    for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--) {
        if (buffer.readUInt32LE(i) === 0x06054b50) {
            eocdOffset = i;
            break;
        }
    }

    if (eocdOffset === -1) {
        throw new Error('Invalid .xlsx archive: EOCD signature not found');
    }

    const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
    const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
    offset = cdOffset;

    for (let i = 0; i < totalEntries; i++) {
        if (buffer.readUInt32LE(offset) !== 0x02014b50) {
            throw new Error('Invalid .xlsx central directory entry');
        }

        const compressionMethod = buffer.readUInt16LE(offset + 10);
        const compressedSize = buffer.readUInt32LE(offset + 20);
        const fileNameLen = buffer.readUInt16LE(offset + 28);
        const extraLen = buffer.readUInt16LE(offset + 30);
        const commentLen = buffer.readUInt16LE(offset + 32);
        const localHeaderOffset = buffer.readUInt32LE(offset + 42);
        const fileName = buffer.toString('utf8', offset + 46, offset + 46 + fileNameLen);

        offset += 46 + fileNameLen + extraLen + commentLen;

        const localNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
        const localExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
        const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
        const compressedData = buffer.subarray(dataStart, dataStart + compressedSize);

        if (compressionMethod === 0) {
            entries[fileName] = compressedData;
        } else if (compressionMethod === 8) {
            entries[fileName] = zlib.inflateRawSync(compressedData);
        } else {
            throw new Error(`Unsupported .xlsx compression method: ${compressionMethod}`);
        }
    }

    return entries;
}

/**
 * Reads the first worksheet of an .xlsx file into row objects using the first row as headers.
 * @param {string} filePath
 */
function parseXlsx(filePath) {
    const archive = unzipEntries(fs.readFileSync(filePath));
    const sharedStringsXml = archive['xl/sharedStrings.xml']?.toString('utf8') || '';
    const sharedStrings = [];

    if (sharedStringsXml) {
        const siMatches = sharedStringsXml.match(/<si>[\s\S]*?<\/si>/g) || [];
        for (const si of siMatches) {
            const textParts = Array.from(si.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)).map(m =>
                decodeXmlEntities(m[1])
            );
            sharedStrings.push(textParts.join(''));
        }
    }

    const sheetXml = archive['xl/worksheets/sheet1.xml']?.toString('utf8');
    if (!sheetXml) {
        throw new Error('Worksheet xl/worksheets/sheet1.xml not found in .xlsx file');
    }

    const colLetterToIndex = ref => {
        const letters = ref.replace(/\d+/g, '');
        let index = 0;
        for (let i = 0; i < letters.length; i++) {
            index = index * 26 + (letters.charCodeAt(i) - 64);
        }
        return index - 1;
    };

    const rows = [];
    const rowMatches = sheetXml.match(/<row\b[^>]*>[\s\S]*?<\/row>/g) || [];

    for (const rowXml of rowMatches) {
        const rowValues = [];
        const cellMatches = rowXml.match(/<c\b[\s\S]*?<\/c>/g) || [];

        for (const cellXml of cellMatches) {
            const refMatch = cellXml.match(/\br="([A-Z]+\d+)"/);
            const typeMatch = cellXml.match(/\bt="([^"]+)"/);
            const colIndex = refMatch ? colLetterToIndex(refMatch[1]) : rowValues.length;
            const cellType = typeMatch ? typeMatch[1] : '';

            let value = '';
            if (cellType === 's') {
                const vMatch = cellXml.match(/<v>(\d+)<\/v>/);
                value = vMatch ? sharedStrings[Number(vMatch[1])] ?? '' : '';
            } else if (cellType === 'inlineStr') {
                const tMatches = Array.from(cellXml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g));
                value = tMatches.map(m => decodeXmlEntities(m[1])).join('');
            } else {
                const vMatch = cellXml.match(/<v>([\s\S]*?)<\/v>/);
                value = vMatch ? decodeXmlEntities(vMatch[1]) : '';
            }

            rowValues[colIndex] = value.trim();
        }

        if (rowValues.some(Boolean)) {
            rows.push(rowValues);
        }
    }

    if (rows.length < 2) return [];
    const headers = rows[0];
    return rows.slice(1).map(values => {
        const record = {};
        headers.forEach((header, idx) => {
            record[header] = values[idx] ?? '';
        });
        return record;
    });
}

/**
 * Loads S3 category navigation test data from json, csv, or excel (.xlsx).
 * @param {'json' | 'csv' | 'excel'} source
 */
function loadCategoryLinksData(source) {
    const normalized = source.trim().toLowerCase();
    const dataDir = __dirname;

    if (normalized === 'json') {
        const jsonData = JSON.parse(
            fs.readFileSync(path.join(dataDir, 'Resources_Category_Data.json'), 'utf8')
        );
        return jsonData.categoryLinks;
    }

    if (normalized === 'csv') {
        const csvContent = fs.readFileSync(
            path.join(dataDir, 'Resources_Category_Data.csv'),
            'utf8'
        );
        return parseCsv(csvContent);
    }

    if (normalized === 'excel' || normalized === 'xlsx') {
        return parseXlsx(path.join(dataDir, 'Resources_Category_Data.xlsx'));
    }

    throw new Error(`Unsupported test data source: ${source}`);
}

module.exports = {
    loadCategoryLinksData,
    parseCsv,
    parseXlsx
};
