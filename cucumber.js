const fs = require('node:fs');
const path = require('node:path');
const { resolveBrowserName } = require('./BDD/utils/browserUtils');

const browserName = resolveBrowserName(process.env.BROWSER || 'chromium');
const reportDirectory = path.resolve(__dirname, 'reports', browserName);

fs.mkdirSync(reportDirectory, { recursive: true });

const common = {
  require: [
    'BDD/support/world.js',
    'BDD/support/hooks.js',
    'BDD/step_definitions/**/*.js'
  ],
  formatOptions: {
    snippetInterface: 'async-await'
  },
  publishQuiet: true
};

const featureFiles = {
  footerNavigation: ['BDD/features/FooterNavigation.feature'],
  becomeInstructor: ['BDD/features/BecomeInstructor.feature'],
  hireFromEdureka: ['BDD/features/HireFromEdureka.feature'],
  homepageBanners: ['BDD/features/HomePageBanners.feature'],
  homepageNavigation: ['BDD/features/HomePageNavigation.feature']
};
const allFeatureFiles = Object.values(featureFiles).flat();

function createProfile({ paths, tags, reportName }) {
  const reportPrefix = `reports/${browserName}`;
  const profile = {
    ...common,
    paths,
    format: [
      'progress-bar',
      'summary',
      `html:${reportPrefix}/${reportName}.html`,
      `json:${reportPrefix}/${reportName}.json`
    ]
  };

  if (tags) profile.tags = tags;
  return profile;
}

module.exports = {
  default: createProfile({
    paths: allFeatureFiles,
    reportName: 'index'
  }),
  footerNavigation: createProfile({
    paths: featureFiles.footerNavigation,
    reportName: 'footer-navigation'
  }),
  becomeInstructor: createProfile({
    paths: featureFiles.becomeInstructor,
    reportName: 'become-instructor'
  }),
  hireFromEdureka: createProfile({
    paths: featureFiles.hireFromEdureka,
    reportName: 'hire-from-edureka'
  }),
  homepageBanners: createProfile({
    paths: featureFiles.homepageBanners,
    reportName: 'homepage-banners'
  }),
  homepageNavigation: createProfile({
    paths: featureFiles.homepageNavigation,
    reportName: 'homepage-navigation'
  }),
  static: createProfile({
    paths: allFeatureFiles,
    tags: '@static',
    reportName: 'static'
  }),
  dynamic: createProfile({
    paths: allFeatureFiles,
    tags: '@dynamic',
    reportName: 'dynamic'
  }),
  datadriven: createProfile({
    paths: allFeatureFiles,
    tags: '@datadriven',
    reportName: 'data-driven'
  }),
  parameterized: createProfile({
    paths: allFeatureFiles,
    tags: '@parameterized',
    reportName: 'parameterized'
  }),
  negative: createProfile({
    paths: allFeatureFiles,
    tags: '@negative',
    reportName: 'negative'
  })
};
