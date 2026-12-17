Feature: Learning Goals in My Profile

  Background:
    Given user opens Learning Goals page from My Profile

  @Prof_M3_S7_TC01 @functional-testing @ui-testing @positive @static
  Scenario: Prof_M3_S7_TC01 - Check all career goal options are visible and clickable
    Then all four career goal options should be visible
    When user clicks on "Role Change" goal
    Then "Role Change" goal should be selected

  @Prof_M3_S7_TC02 @Prof_M3_S7_TC03 @functional-testing @positive @parameterized
  Scenario: Prof_M3_S7_TC02_TC03 - Save learning goal with valid buddy details
    When user clicks on "Role Change" goal
    And user enters reason "Want to move into QA automation"
    And user enters buddy details "purva", "purvawork123@gmail.com", and "1234567890"
    And user clicks Save and Continue on Learning Goals
    Then user should be redirected to My Profile page

  @Prof_M3_S7_TC10 @functional-testing @validation-testing @negative @static
  Scenario: Prof_M3_S7_TC10 - Check error when alphabetic phone number is entered
    When user clicks on "Higher Salary" goal
    And user enters buddy details "purva", "purvawork123@gmail.com", and "abc"
    And user clicks Save and Continue on Learning Goals
    Then error message "Please Enter only numbers." should appear
    But user should stay on Learning Goals page

  @Prof_M3_S7_TC07 @functional-testing @validation-testing @negative @parameterized
  Scenario: Prof_M3_S7_TC07 - Check error for invalid buddy email
    When user clicks on "Role Change" goal
    And user enters buddy details "purva", "purvakharc", and "1234567890"
    And user clicks Save and Continue on Learning Goals
    Then error message "Please Enter a valid Email Address." should appear
    But invalid email should block saving on Learning Goals page

  @Prof_M3_S7_TC04 @functional-testing @positive @data-driven @json
  Scenario: Prof_M3_S7_TC04_JSON - Save multiple learning goals using JSON test data
    When user fills and saves learning goals from JSON file "tests/TestData/learningGoalsData.json"
    Then all JSON records should save and redirect properly

  @Prof_M3_S7_TC08 @functional-testing @validation-testing @negative @data-driven @excel
  Scenario: Prof_M3_S7_TC08_Excel - Check invalid buddy emails using Excel test data
    When user tests invalid buddy emails from Excel file "tests/TestData/learningGoalsData.xlsx" and sheet "LearningGoals"
    Then error message "Please Enter a valid Email Address." should appear for every Excel row
    But invalid Excel emails should not navigate away from Learning Goals

  @Prof_M3_S7_TC09 @DEF_Prof_M3_02 @known-defect @functional-testing @validation-testing @negative @parameterized
  Scenario: Prof_M3_S7_TC09 - Verify numeric-only reason is rejected in Learning Goals
    When user clicks on "Higher Salary" goal
    And user enters reason "1234567"
    And user enters buddy details "purva", "purvawork123@gmail.com", and "1234567890"
    And user clicks Save and Continue on Learning Goals
    Then numeric-only reason should be rejected with a validation message
    But user should stay on Learning Goals page
