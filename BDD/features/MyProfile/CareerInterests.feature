Feature: Career Interests in Career Services

  Background:
    Given user opens Career Interests form from Career Services page

  @Prof_M3_S10B_TC01 @positive @static
  Scenario: Prof_M3_S10B_TC01 - Check Career Interests fields and navigation buttons are visible
    Then all Career Interests fields and navigation buttons should be visible

  @Prof_M3_S10B_TC07 @positive @static
  Scenario: Prof_M3_S10B_TC07 - Check Previous button navigates back to Professional Details
    When user clicks Previous button on Career Interests page
    Then user should go back to Professional Details page

  @Prof_M3_S10B_TC03 @positive @parameterized
  Scenario: Prof_M3_S10B_TC03 - Save valid Job Types and Employment Types preferences
    When user fills Career Interests with job "Software Testing", employment "Permanent", city "Pune", CTC "3-5 LPA", and relocate "No"
    And user clicks NEXT button on Career Interests page
    Then user should move to Other Details page

  @Prof_M3_S10B_TC04 @positive @parameterized
  Scenario: Prof_M3_S10B_TC04 - Save valid Current City and CTC and verify retention
    When user fills Career Interests with job "Software Testing", employment "Permanent", city "Pune", CTC "3-5 LPA", and relocate "No"
    And user clicks NEXT button on Career Interests page
    Then saved Career Interests city "Pune" and CTC "3-5 LPA" should persist after returning and reloading

  @Prof_M3_S10B_TC06 @positive @data-driven @excel
  Scenario Outline: Prof_M3_S10B_TC06 - Save multiple Job Type, Employment, and Location combinations using Excel sheets
    When user fills and saves Career Interests from Excel file "<excelPath>" and sheet "<sheetName>"
    Then all Excel Career Interests rows should save and move to Other Details page

    Examples:
      | excelPath                               | sheetName            |
      | tests/TestData/careerInterestsData.xlsx | CareerInterests      |
      | tests/TestData/careerInterestsData.xlsx | CareerInterests_Set2 |

  @Prof_M3_S10B_TC05 @positive @data-driven @json
  Scenario: Prof_M3_S10B_TC05 - Verify CTC ranges and Relocation Yes/No Preferred City dependency using JSON file
    When user tests CTC and Relocation Yes/No dependency from JSON file "tests/TestData/careerInterestsData.json"
    Then Preferred City should show on Yes, hide on No, and block saving if Yes is submitted without Preferred City

  @Prof_M3_S10B_TC04_DT @positive @data-driven @datatable
  Scenario: Prof_M3_S10B_TC04_DT - Save multiple Current Cities and Employment Types using Cucumber DataTable
    When user fills and saves Career Interests cities using table data
      | jobType                         | employmentType | city      | ctc       | relocate |
      | Programming and Web Development | Permanent      | Chennai   | 3-5 LPA   | No       |
      | Project Management              | Contract       | New Delhi | 15-25 LPA | No       |
    Then all DataTable Career Interests cities should persist on Career Interests tab

  @Prof_M3_S10B_TC08 @negative @static
  Scenario: Prof_M3_S10B_TC08 - Check error when current city is left blank
    When user leaves the current city field blank
    And user clicks NEXT button on Career Interests page
    Then city error message "Please enter city name" should appear
    But user should stay on Career Interests page

  @Prof_M3_S10B_TC05_Neg @negative @parameterized
  Scenario: Prof_M3_S10B_TC05_Neg - Check Preferred City is mandatory when Relocate is Yes
    When user fills Career Interests with job "Software Testing", employment "Permanent", city "Pune", CTC "3-5 LPA", relocate "Yes", and preferred city ""
    Then NEXT button should be disabled or block navigation on Career Interests page
    But user should stay on Career Interests page

  @Prof_M3_S10B_TC09 @negative @parameterized @known-defect
  Scenario: Prof_M3_S10B_TC09 - Check invalid numeric and special-character Current City is rejected
    When user enters invalid current city "@#$%123"
    And user clicks NEXT button on Career Interests page
    Then invalid current city should not advance to Other Details page
    But user should stay on Career Interests page

  @Prof_M3_S10B_TC10 @negative @parameterized @known-defect
  Scenario: Prof_M3_S10B_TC10 - Check whitespace-only Current City is trimmed and rejected
    When user enters whitespace-only current city "   "
    And user clicks NEXT button on Career Interests page
    Then whitespace current city should show required validation and block progression
    But user should stay on Career Interests page
