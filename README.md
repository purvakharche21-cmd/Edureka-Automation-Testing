# Edureka Automation Testing Framework

Unified team automation repository following the standard **BDD (`@cucumber/cucumber`) + POM (`@playwright/test`)** folder structure.

## Standard Folder Structure

```text
├── .vscode/                        # Cucumber & Playwright IDE settings
├── BDD/
│   ├── features/                   # All team Gherkin feature files
│   ├── Hooks/                      # Single unified Cucumber lifecycle hooks (hooks.js)
│   └── StepDefinitions/            # Step definitions mapped to PageActions
├── tests/
│   ├── BaseClass/                  # Single unified base class (BaseClass.js) for all modules
│   ├── PageAction/                 # Page action classes (MyProfile, Resources, Courses, HomePage, ContactUs)
│   ├── PageObject/                 # Page object locator classes
│   ├── TestData/                   # Module CSV/Excel/JSON data & fixtures
│   └── TestScript/                 # Playwright Test (.spec.js) scripts
├── utils/
│   ├── BrowserUtility.js           # Browser launcher (MyProfile)
│   ├── CrossBrowserRunner.js       # Parallel Chrome/Edge/WebKit runner (MyProfile)
│   ├── EvidenceManager.js          # Screenshots, videos & shared Run ID manager
│   ├── ParallelSuiteRunner.js      # Runs all 5 team suites (MyProfile, Resources, Courses, HomePage, ContactUs) in parallel
│   ├── ReportGenerator.js          # Custom & detailed HTML reports in reports/
│   └── ...                         # Additional team utilities
├── screenshots/                    # Unified date-wise screenshots (<Date>/<Positive|Negative>/<Module>/)
├── recordings/                     # Unified date-wise recordings (<Date>/<Positive|Negative>/<Module>/)
├── reports/                        # Unified HTML/JSON/Markdown reports for all modules
├── cucumber.js                     # Unified Cucumber profiles for all modules
├── playwright.config.js            # Unified Playwright Test configuration
└── package.json                    # Scripts for single-module & parallel team runs
```

## Setup

```powershell
npm install
npx playwright install chromium firefox webkit
```

## Running Tests in Parallel (All Team Modules)

```powershell
# Validate all 5 BDD suites (MyProfile, Resources, Courses, HomePage, ContactUs) in parallel without opening browsers
npm run test:parallel:dry-run

# Run all 5 BDD suites simultaneously in parallel (2 workers per suite)
npm run test:parallel:all

# Run specific suites in parallel with custom worker count
node utils/ParallelSuiteRunner.js --suites=myprofile,resources --parallel=3

# Run all Playwright Test (.spec.js) files across Chromium, Firefox, and WebKit in parallel
npm run test:tdd:all
```

## Module-Specific Commands

- **MyProfile (Purva):**
  - `npm test` / `npm run test:bdd`
  - `npm run test:studyplan:parallel` (Chrome, Edge, WebKit in parallel)
  - `npm run test:pw:crossbrowser`
- **Resources S1–S6 (Aditi):**
  - `npm run test:resources` / `npm run test:resources:parallel`
  - `npx cucumber-js -p ebook` *(or `visible`, `category`, `community`, `s5`, `s6`)*
  - `npm run test:resources:crossbrowser`
- **Courses, Doctorate, Search, Enrollment & E2E (Prajkta):**
  - `npm run test:courses` / `npm run test:courses:parallel`
  - `npm run test:courses:crossbrowser`
- **HomePage Navigation, Banners & Footer (Aniket):**
  - `npm run test:homepage` / `npm run test:homepage:crossbrowser`
- **Contact Us TS_16–TS_20 (Jayesh):**
  - `npm run test:contactus` / `npm run test:contactus:crossbrowser`
