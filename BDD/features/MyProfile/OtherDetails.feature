Feature: Other Details (Education and Certifications) in Career Services

  Background:
    Given user opens Other Details form from Career Services page

  @Prof_M3_S10C_TC01 @positive @static
  Scenario: Prof_M3_S10C_TC01 - Check Other Details action buttons are visible
    Then Other Details buttons should be visible

  @Prof_M3_S10C_TC10 @positive @static
  Scenario: Prof_M3_S10C_TC10 - Verify adding and removing a degree card using close button
    When user adds a degree card and removes it using close button
    Then degree card should be removed cleanly

  @Prof_M3_S10C_TC07 @positive @static
  Scenario: Prof_M3_S10C_TC07 - Check PREVIOUS button navigates back to Career Interests
    When user clicks PREVIOUS button on Other Details page
    Then user should go back to Career Interests from Other Details

  @Prof_M3_S10C_TC03 @positive @parameterized
  Scenario: Prof_M3_S10C_TC03 - Save valid Degree and Institute details and verify persistence after refresh
    When user enters degree "B.E. Electronics & Telecommunication", institute "BVCOEW Pune", from "August" "2022" to "June" "2026"
    And user clicks SAVE or FINISH button on Other Details page
    Then Other Details should save and redirect to courses page
    And saved Other Details degree "B.E. Electronics & Telecommunication" should persist after page reload

  @Prof_M3_S10C_TC05 @positive @data-driven @excel
  Scenario: Prof_M3_S10C_TC05 - Add and save multiple degrees simultaneously using Excel file and verify persistence
    When user adds multiple degrees simultaneously from Excel file "tests/TestData/otherDetailsData.xlsx" and sheet "OtherDetails"
    And user clicks SAVE or FINISH button on Other Details page
    Then all Excel degrees from "tests/TestData/otherDetailsData.xlsx" and sheet "OtherDetails" should persist without overwrite after reload

  @Prof_M3_S10C_TC06 @positive @data-driven @json
  Scenario: Prof_M3_S10C_TC06 - Add and save multiple certifications using JSON file without overwrite
    When user adds multiple certifications from JSON file "tests/TestData/otherDetailsData.json"
    And user clicks SAVE or FINISH button on Other Details page
    Then all JSON certifications from "tests/TestData/otherDetailsData.json" should persist without overwrite after reload

  @Prof_M3_S10C_TC04 @positive @data-driven @datatable
  Scenario: Prof_M3_S10C_TC04 - Toggle Highest Educational Qualification radio across multiple degrees using DataTable
    When user saves multiple degrees and marks highest qualification using table data
      | degree                   | institute                      | fromMonth | fromYear | toMonth | toYear | markHighest |
      | B.Sc. Computer Science   | Modern College Pune            | July      | 2020     | May     | 2023   | false       |
      | M.Sc. Software Systems   | Savitribai Phule University    | August    | 2023     | June    | 2025   | true        |
    And user clicks SAVE or FINISH button on Other Details page
    Then all DataTable degrees and the selected highest qualification should persist after reload

  @Prof_M3_S10C_TC09 @negative @parameterized
  Scenario: Prof_M3_S10C_TC09 - Check error when Education End Date is earlier than Start Date
    When user enters degree "B.E. Electronics & Telecommunication", institute "BVCOEW Pune", from "June" "2026" to "August" "2022"
    And user clicks SAVE or FINISH button on Other Details page
    Then date validation error "The start date should be equal to or less than the end date" should appear
    But user should stay on Other Details page

  @Prof_M3_E2E @positive @e2e
  Scenario: Prof_M3_E2E - Complete Career Services End-to-End workflow and verify persistence after refresh
    When user completes full Career Services E2E flow from Professional Details through Career Interests to Other Details
    Then Career Services summary page should retain all saved Professional Details, Career Interests, and Other Details after refresh

  @Prof_M3_S10C_TC08 @negative @parameterized @known-defect
  Scenario: Prof_M3_S10C_TC08 - Verify blank Degree, special-char Institute, and 56-year duration are rejected
    When user enters degree "   ", institute "&$%^*#^(^(%^(%(^(%(%(", from "January" "1970" to "September" "2026"
    And user clicks SAVE or FINISH button on Other Details page
    Then Other Details should reject invalid whitespace, special characters, and 56-year duration with validation error
    But user should stay on Other Details page
