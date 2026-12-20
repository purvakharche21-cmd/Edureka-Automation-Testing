const fs = require('node:fs');
const path = require('node:path');
const { resolveBrowserName } = require('./utils/browserUtils');
const EvidenceManager = require('./utils/EvidenceManager');

// Generate shared Run Date and Run ID once in coordinator process before any parallel workers spawn
EvidenceManager.ensureSharedRunContext(path.resolve(__dirname, '.evidence-temp'));

const myProfileCommon = {
  require: [
    'BDD/StepDefinitions/MyProfile/UserDetails.steps.js',
    'BDD/StepDefinitions/MyProfile/LearningGoals.steps.js',
    'BDD/StepDefinitions/MyProfile/StudyPlan.steps.js',
    'BDD/StepDefinitions/MyProfile/CareerInterests.steps.js',
    'BDD/StepDefinitions/MyProfile/ProfessionalDetails.steps.js',
    'BDD/StepDefinitions/MyProfile/OtherDetails.steps.js',
    'BDD/Hooks/hooks.js',
  ],
  formatOptions: {
    snippetInterface: 'async-await',
  },
};

const myProfileFeatureFiles = [
  'BDD/features/MyProfile/UserDetails.feature',
  'BDD/features/MyProfile/LearningGoals.feature',
  'BDD/features/MyProfile/StudyPlan.feature',
  'BDD/features/MyProfile/CareerInterests.feature',
  'BDD/features/MyProfile/ProfessionalDetails.feature',
  'BDD/features/MyProfile/OtherDetails.feature',
];

const resourcesFeatureFiles = [
  'BDD/features/Resources/Ebook.feature',
  'BDD/features/Resources/VisibleAccessible.feature',
  'BDD/features/Resources/ResourcesCategory.feature',
  'BDD/features/Resources/ResourcesCommunity.feature',
  'BDD/features/Resources/Resources_S5.feature',
  'BDD/features/Resources/Resources_S6.feature',
];

const resourcesCommon = {
  require: [
    'BDD/Hooks/hooks.js',
    'BDD/StepDefinitions/Resources/EbookSteps.js',
    'BDD/StepDefinitions/Resources/VisibleAccessibleSteps.js',
    'BDD/StepDefinitions/Resources/ResourcesCategorySteps.js',
    'BDD/StepDefinitions/Resources/ResourcesCommunitySteps.js',
    'BDD/StepDefinitions/Resources/Resources_S5_Steps.js',
    'BDD/StepDefinitions/Resources/Resources_S6_Steps.js',
  ],
  formatOptions: {
    snippetInterface: 'async-await',
  },
  retry: 1,
};

const coursesFeatureFiles = [
  'BDD/features/CourseDetails/courseEnrollmentCouponValidation.feature',
  'BDD/features/CourseDetails/doctorate_application.feature',
  'BDD/features/CourseDetails/edureka_e2e.feature',
  'BDD/features/CourseDetails/edureka_tc4_curriculum_validation.feature',
  'BDD/features/CourseDetails/integratedMSDataScienceApplication.feature',
  'BDD/features/CourseDetails/searchCourseAndQuery.feature',
];

const coursesCommon = {
  require: [
    'utils/world.js',
    'BDD/Hooks/hooks.js',
    'BDD/StepDefinitions/CourseDetails/courseEnrollmentCouponValidation.steps.js',
    'BDD/StepDefinitions/CourseDetails/doctorateApplicationSteps.js',
    'BDD/StepDefinitions/CourseDetails/e2eSteps.js',
    'BDD/StepDefinitions/CourseDetails/integratedMSApplicationSteps.js',
    'BDD/StepDefinitions/CourseDetails/searchCourseAndQuerySteps.js',
  ],
  formatOptions: {
    snippetInterface: 'async-await',
  },
  parallel: 0,
  retry: 0,
  strict: true,
};

const homePageFeatureMap = {
  footerNavigation: ['BDD/features/HomePage/FooterNavigation.feature'],
  becomeInstructor: ['BDD/features/HomePage/BecomeInstructor.feature'],
  hireFromEdureka: ['BDD/features/HomePage/HireFromEdureka.feature'],
  homepageBanners: ['BDD/features/HomePage/HomePageBanners.feature'],
  homepageNavigation: ['BDD/features/HomePage/HomePageNavigation.feature'],
};
const homePageFeatureFiles = Object.values(homePageFeatureMap).flat();

const homePageCommon = {
  require: [
    'utils/homePageWorld.js',
    'BDD/Hooks/hooks.js',
    'BDD/StepDefinitions/HomePage/FooterNavigation.steps.js',
    'BDD/StepDefinitions/HomePage/HomePageBanners.steps.js',
    'BDD/StepDefinitions/HomePage/HomePageNavigation.steps.js',
  ],
  formatOptions: {
    snippetInterface: 'async-await',
  },
};

const contactUsFeatureFiles = [
  'BDD/features/ContactUs/ts16_contactUsAccess.feature',
  'BDD/features/ContactUs/ts17_contactInfoDisplay.feature',
  'BDD/features/ContactUs/ts18_contactUsForm.feature',
  'BDD/features/ContactUs/ts19_mandatoryValidations.feature',
  'BDD/features/ContactUs/ts20_enquirySubmission.feature',
];

const contactUsCommon = {
  require: [
    'BDD/Hooks/hooks.js',
    'BDD/StepDefinitions/ContactUs/ts16_contactUsAccessSteps.js',
    'BDD/StepDefinitions/ContactUs/ts17_contactInfoDisplaySteps.js',
    'BDD/StepDefinitions/ContactUs/ts18_contactUsFormSteps.js',
    'BDD/StepDefinitions/ContactUs/ts19_mandatoryValidationsSteps.js',
    'BDD/StepDefinitions/ContactUs/ts20_enquirySubmissionSteps.js',
  ],
  formatOptions: {
    snippetInterface: 'async-await',
  },
};

const reportDirectory = path.resolve(__dirname, 'reports');
fs.mkdirSync(reportDirectory, { recursive: true });

function createProfile({ paths, tags, includeKnownDefects = false, browser = 'chrome' }) {
  const reportSuffix = process.env.BROWSER_REPORT_SUFFIX || '';
  const profile = {
    ...myProfileCommon,
    paths,
    worldParameters: { browser },
    format: [
      'progress-bar',
      'summary',
      `html:reports/cucumber-report${reportSuffix}.html`,
      `json:reports/cucumber-report${reportSuffix}.json`,
      `rerun:reports/rerun${reportSuffix}.txt`,
    ],
  };

  if (includeKnownDefects) {
    if (tags) profile.tags = tags;
  } else {
    profile.tags = tags ? `(${tags}) and not @known-defect` : 'not @known-defect';
  }
  return profile;
}

function createResourcesProfile({ paths, requireFiles, reportName }) {
  const htmlReport = process.env.CUCUMBER_REPORT || `reports/cucumber-report/${reportName}.html`;
  return {
    ...resourcesCommon,
    paths,
    ...(requireFiles ? { require: requireFiles } : {}),
    format: ['progress', `html:${htmlReport}`],
  };
}

function createHomePageProfile({ paths, tags, reportName }) {
  const browserName = resolveBrowserName(process.env.BROWSER || 'chromium');
  const reportPrefix = `reports/cucumber-report/${browserName}`;
  fs.mkdirSync(path.resolve(__dirname, reportPrefix), { recursive: true });
  const profile = {
    ...homePageCommon,
    paths,
    format: [
      'progress-bar',
      'summary',
      `html:${reportPrefix}/${reportName}.html`,
      `json:${reportPrefix}/${reportName}.json`,
    ],
  };
  if (tags) profile.tags = tags;
  return profile;
}

function createContactUsProfile({ paths, tags, reportName }) {
  const browserName = (process.env.BROWSER || 'chrome').toLowerCase().trim();
  const suffix = browserName ? `-${browserName}` : '';
  const profile = {
    ...contactUsCommon,
    paths,
    format: [
      'progress-bar',
      'summary',
      `html:reports/cucumber-report/${reportName}${suffix}.html`,
    ],
  };
  if (tags) profile.tags = tags;
  return profile;
}

module.exports = {
  // Default runs single StudyPlan scenario from config file (no terminal flags needed)
  default: createProfile({
    paths: ['BDD/features/MyProfile/StudyPlan.feature'],
    tags: '@Prof_M3_S8_TC08',
    browser: 'chrome',
    reportName: 'studyplan-default',
  }),

  // MyProfile full suite profiles (Purva)
  all: createProfile({
    paths: myProfileFeatureFiles,
    reportName: 'index',
  }),
  myprofile: createProfile({
    paths: myProfileFeatureFiles,
    reportName: 'index',
  }),
  all_with_defects: createProfile({
    paths: myProfileFeatureFiles,
    includeKnownDefects: true,
    reportName: 'index-all',
  }),

  // MyProfile individual feature file profiles
  userdetails: createProfile({
    paths: ['BDD/features/MyProfile/UserDetails.feature'],
    reportName: 'userdetails',
  }),
  learninggoals: createProfile({
    paths: ['BDD/features/MyProfile/LearningGoals.feature'],
    reportName: 'learninggoals',
  }),
  studyplan: createProfile({
    paths: ['BDD/features/MyProfile/StudyPlan.feature'],
    reportName: 'studyplan',
  }),
  careerinterests: createProfile({
    paths: ['BDD/features/MyProfile/CareerInterests.feature'],
    reportName: 'careerinterests',
  }),
  professionaldetails: createProfile({
    paths: ['BDD/features/MyProfile/ProfessionalDetails.feature'],
    reportName: 'professionaldetails',
  }),
  otherdetails: createProfile({
    paths: ['BDD/features/MyProfile/OtherDetails.feature'],
    reportName: 'otherdetails',
  }),
  careerservices: createProfile({
    paths: [
      'BDD/features/MyProfile/ProfessionalDetails.feature',
      'BDD/features/MyProfile/CareerInterests.feature',
      'BDD/features/MyProfile/OtherDetails.feature',
    ],
    reportName: 'careerservices',
  }),

  // Testing-type tag profiles (MyProfile)
  positive: createProfile({
    paths: myProfileFeatureFiles,
    tags: '@positive',
    reportName: 'positive',
  }),
  negative: createProfile({
    paths: myProfileFeatureFiles,
    tags: '@negative',
    reportName: 'negative',
  }),
  static: createProfile({
    paths: myProfileFeatureFiles,
    tags: '@static',
    reportName: 'static',
  }),
  datadriven: createProfile({
    paths: myProfileFeatureFiles,
    tags: '@data-driven or @datadriven',
    reportName: 'data-driven',
  }),
  parameterized: createProfile({
    paths: myProfileFeatureFiles,
    tags: '@parameterized',
    reportName: 'parameterized',
  }),
  json: createProfile({
    paths: myProfileFeatureFiles,
    tags: '@json',
    reportName: 'json',
  }),
  excel: createProfile({
    paths: myProfileFeatureFiles,
    tags: '@excel',
    reportName: 'excel',
  }),
  datatable: createProfile({
    paths: myProfileFeatureFiles,
    tags: '@datatable',
    reportName: 'datatable',
  }),
  knowndefects: createProfile({
    paths: myProfileFeatureFiles,
    tags: '@known-defect',
    includeKnownDefects: true,
    reportName: 'known-defects',
  }),

  // Cross-browser profiles for StudyPlan scenario (by single TC ID from config)
  studyplan_chrome: createProfile({
    paths: ['BDD/features/MyProfile/StudyPlan.feature'],
    tags: '@Prof_M3_S8_TC08',
    browser: 'chrome',
    reportName: 'studyplan-chrome',
  }),
  studyplan_edge: createProfile({
    paths: ['BDD/features/MyProfile/StudyPlan.feature'],
    tags: '@Prof_M3_S8_TC08',
    browser: 'edge',
    reportName: 'studyplan-edge',
  }),
  studyplan_webkit: createProfile({
    paths: ['BDD/features/MyProfile/StudyPlan.feature'],
    tags: '@Prof_M3_S8_TC08',
    browser: 'webkit',
    reportName: 'studyplan-webkit',
  }),

  // Resources suite profiles (Aditi S1-S6)
  resources: createResourcesProfile({
    paths: resourcesFeatureFiles,
    reportName: 'resources',
  }),
  ebook: createResourcesProfile({
    paths: ['BDD/features/Resources/Ebook.feature'],
    requireFiles: ['BDD/Hooks/hooks.js', 'BDD/StepDefinitions/Resources/EbookSteps.js'],
    reportName: 'resources-ebook',
  }),
  visible: createResourcesProfile({
    paths: ['BDD/features/Resources/VisibleAccessible.feature'],
    requireFiles: ['BDD/Hooks/hooks.js', 'BDD/StepDefinitions/Resources/VisibleAccessibleSteps.js'],
    reportName: 'resources-visible',
  }),
  category: createResourcesProfile({
    paths: ['BDD/features/Resources/ResourcesCategory.feature'],
    requireFiles: ['BDD/Hooks/hooks.js', 'BDD/StepDefinitions/Resources/ResourcesCategorySteps.js'],
    reportName: 'resources-category',
  }),
  community: createResourcesProfile({
    paths: ['BDD/features/Resources/ResourcesCommunity.feature'],
    requireFiles: ['BDD/Hooks/hooks.js', 'BDD/StepDefinitions/Resources/ResourcesCommunitySteps.js'],
    reportName: 'resources-community',
  }),
  s5: createResourcesProfile({
    paths: ['BDD/features/Resources/Resources_S5.feature'],
    requireFiles: ['BDD/Hooks/hooks.js', 'BDD/StepDefinitions/Resources/Resources_S5_Steps.js'],
    reportName: 'resources-s5',
  }),
  s6: createResourcesProfile({
    paths: ['BDD/features/Resources/Resources_S6.feature'],
    requireFiles: ['BDD/Hooks/hooks.js', 'BDD/StepDefinitions/Resources/Resources_S6_Steps.js'],
    reportName: 'resources-s6',
  }),

  // Courses, Doctorate, Search, Enrollment & E2E suite profiles (Team Main)
  courses: {
    ...coursesCommon,
    paths: coursesFeatureFiles,
    format: [
      'progress-bar',
      'summary',
      `json:reports/courses-cucumber-${(process.env.BROWSER || 'chromium').toLowerCase()}.json`,
      `html:reports/cucumber-report/courses-${(process.env.BROWSER || 'chromium').toLowerCase()}.html`,
    ],
  },
  e2e: {
    ...coursesCommon,
    paths: ['BDD/features/CourseDetails/edureka_e2e.feature'],
    format: [
      'progress-bar',
      'summary',
      `html:reports/cucumber-report/edureka-e2e-${(process.env.BROWSER || 'chromium').toLowerCase()}.html`,
    ],
  },

  // HomePage suite profiles (Aniket)
  homepage: createHomePageProfile({
    paths: homePageFeatureFiles,
    reportName: 'homepage-index',
  }),
  footerNavigation: createHomePageProfile({
    paths: homePageFeatureMap.footerNavigation,
    reportName: 'footer-navigation',
  }),
  becomeInstructor: createHomePageProfile({
    paths: homePageFeatureMap.becomeInstructor,
    reportName: 'become-instructor',
  }),
  hireFromEdureka: createHomePageProfile({
    paths: homePageFeatureMap.hireFromEdureka,
    reportName: 'hire-from-edureka',
  }),
  homepageBanners: createHomePageProfile({
    paths: homePageFeatureMap.homepageBanners,
    reportName: 'homepage-banners',
  }),
  homepageNavigation: createHomePageProfile({
    paths: homePageFeatureMap.homepageNavigation,
    reportName: 'homepage-navigation',
  }),

  // Contact Us suite profiles (Jayesh TS_16 - TS_20)
  contactus: createContactUsProfile({
    paths: contactUsFeatureFiles,
    reportName: 'contactus',
  }),
  ts16: createContactUsProfile({
    paths: ['BDD/features/ContactUs/ts16_contactUsAccess.feature'],
    reportName: 'contactus-ts16',
  }),
  ts17: createContactUsProfile({
    paths: ['BDD/features/ContactUs/ts17_contactInfoDisplay.feature'],
    reportName: 'contactus-ts17',
  }),
  ts18: createContactUsProfile({
    paths: ['BDD/features/ContactUs/ts18_contactUsForm.feature'],
    reportName: 'contactus-ts18',
  }),
  ts19: createContactUsProfile({
    paths: ['BDD/features/ContactUs/ts19_mandatoryValidations.feature'],
    reportName: 'contactus-ts19',
  }),
  ts20: createContactUsProfile({
    paths: ['BDD/features/ContactUs/ts20_enquirySubmission.feature'],
    reportName: 'contactus-ts20',
  }),
};
