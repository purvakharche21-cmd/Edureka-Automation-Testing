const path = require('path');
const EvidenceManager = require('./EvidenceManager');

const sharedRun = EvidenceManager.ensureSharedRunContext(path.resolve(process.cwd(), '.evidence-temp'));

const rawBrowser = String(process.env.BROWSER || 'chromium').toLowerCase().trim();
const browserAliases = { chrome: 'chromium', edge: 'chromium', msedge: 'chromium', safari: 'webkit' };
const browserName = browserAliases[rawBrowser] || rawBrowser;
const supportedBrowsers = ['chromium', 'firefox', 'webkit'];

if (!supportedBrowsers.includes(browserName)) {
  throw new Error(
    `Unsupported BROWSER "${rawBrowser}". Choose one of: ${supportedBrowsers.join(', ')}`
  );
}

const config = {
  baseUrl: 'https://www.edureka.co/',
  credentials: {
    email: process.env.EDUREKA_EMAIL || '',
    password: process.env.EDUREKA_PASSWORD || ''
  },
  browser: {
    name: browserName,
    headless: false,
    slowMo: 0,
    viewport: null
  },
  timeouts: {
    defaultTimeout: 30000,
    navigationTimeout: 45000,
    cucumberStepTimeout: 60000
  },
  paths: {
    downloadsDir: path.resolve(process.cwd(), '.evidence-temp', 'downloads'),
    reportsDir: path.resolve(process.cwd(), 'reports'),
    testDataFile: path.resolve(process.cwd(), 'tests', 'TestData', 'testdata.json'),
    doctorateJsonDataFile: path.resolve(
      process.cwd(),
      'tests', 'TestData',
      'doctorateApplicationTestData.json'
    ),
    doctorateExcelDataFile: path.resolve(
      process.cwd(),
      'tests', 'TestData',
      'DoctorateApplicationTestData.xlsx'
    ),
    enrollmentExcelDataFile: path.resolve(
      process.cwd(),
      'tests', 'TestData',
      'courseEnrollmentDetails.xlsx'
    ),
    couponJsonDataFile: path.resolve(
      process.cwd(),
      'tests', 'TestData',
      'couponCodeTestData.json'
    ),
    screenshotsDir: path.resolve(process.cwd(), 'screenshots', sharedRun.runDate, 'Negative', 'CourseEnrollment')
  },
  expectedUrls: {
    courseDetailsBase: 'https://www.edureka.co/masters-program/generative-ai-prompt-engineering-training',
    courseDetailsFull:
      'https://www.edureka.co/masters-program/generative-ai-prompt-engineering-training?qId=6b19ab63-ed90-4825-ac3c-538c926d8968&index_name=prod_search_result_courses&objId=3376&objPos=1',
    curriculumDownload: 'https://www.edureka.co/lms_courses/download_curriculum/3376',
    onlineDoctorateCategory: 'https://www.edureka.co/all-courses?cat=22',
    doctorateProgramBase:
      'https://www.edureka.co/online-doctorate-programs/ms-data-science-ai-european-global',
    doctorateProgramSlug: 'ms-data-science-ai-european-global',
    agenticAiCourseBase: 'https://www.edureka.co/agentic-ai-training-course',
    agenticAiCourseSlug: 'agentic-ai-training-course',
    paymentUrl: 'https://www.edureka.co/payment'
  }
};

module.exports = config;
