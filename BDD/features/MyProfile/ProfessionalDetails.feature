Feature: Professional Details in Career Services

  Background:
    Given user opens Professional Details form from Career Services page

  @Prof_M3_S10A_TC01 @Prof_M3_S10A_TC02 @functional-testing @ui-testing @positive @static
  Scenario: Prof_M3_S10A_TC01_TC02 - Check all Professional Details fields and Next button are visible
    Then all Professional Details fields and Next button should be visible

  @Prof_M3_S10A_TC04 @functional-testing @positive @parameterized
  Scenario: Prof_M3_S10A_TC04 - Save valid comma-separated Skills and verify retention across tab reload
    When user fills Professional Details with company "Edureka", job level "Entry Level", industry "IT-Software / Software Services", and skills "Playwright, JavaScript, Manual Testing"
    And user clicks NEXT button on Professional Details page
    Then user should move to Career Interests page
    And saved Professional Details skills "Playwright, JavaScript, Manual Testing" should persist after returning and reloading

  @Prof_M3_S10A_TC03 @functional-testing @positive @data-driven @excel
  Scenario: Prof_M3_S10A_TC03_Excel - Save multiple Company, Job Level, and Industry combinations using Excel file
    When user fills and saves Professional Details from Excel file "tests/TestData/professionalDetailsData.xlsx" and sheet "ProfessionalDetails"
    Then all Excel Professional Details rows should save and persist on Professional Details tab

  @Prof_M3_S10A_TC05 @functional-testing @positive @data-driven @json
  Scenario: Prof_M3_S10A_TC05_JSON - Save and verify multiple valid LinkedIn Profile URLs using JSON file
    When user saves valid LinkedIn Profile URLs from JSON file "tests/TestData/professionalDetailsData.json"
    Then all JSON LinkedIn Profile URLs should save and persist on Professional Details tab

  @Prof_M3_S10A_TC06 @functional-testing @positive @data-driven @datatable
  Scenario: Prof_M3_S10A_TC06_DataTable - Upload valid Resume formats (PDF, DOC, DOCX) using Cucumber DataTable
    When user uploads valid Resume formats and saves Professional Details using table data
      | resumeFile                       |
      | tests/TestData/Purva_Resume.pdf  |
      | tests/TestData/Purva_Resume.doc  |
      | tests/TestData/Purva_Resume.docx |
    Then all valid Resume formats should upload without format error and move to Career Interests page

  @Prof_M3_S10A_TC10 @functional-testing @validation-testing @negative @static
  Scenario: Prof_M3_S10A_TC10 - Check error when mandatory Skills field is left empty
    When user leaves the mandatory Skills field blank
    And user clicks NEXT button on Professional Details page
    Then skills error message "Please enter your Skills" should appear
    But user should stay on Professional Details page

  @Prof_M3_S10A_TC08 @functional-testing @validation-testing @negative @parameterized
  Scenario: Prof_M3_S10A_TC08 - Check error when unsupported resume file format is uploaded
    When user uploads unsupported resume file "tests/TestData/test_invalid.png"
    Then resume format error "This file format is not supported. Please upload a .pdf, .doc or .docx file" should appear
    But invalid resume file should keep user on Professional Details page

  @Prof_M3_S10A_TC07 @DEF_Prof_M3_01 @known-defect @functional-testing @validation-testing @negative @parameterized
  Scenario: Prof_M3_S10A_TC07 - Verify blank spaces in mandatory Skills field are rejected
    When user enters whitespace "   " in mandatory Skills field
    And user clicks NEXT button on Professional Details page
    Then skills error message "Please enter your Skills" should appear
    But user should stay on Professional Details page
