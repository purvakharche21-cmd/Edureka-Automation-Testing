Feature: Study Plan in My Profile Personalize

  Background:
    Given user opens Study Plan page from My Profile

  @Prof_M3_S8_TC01 @functional-testing @ui-testing @positive @static
  Scenario: Prof_M3_S8_TC01 - Check Study Plan controls and buttons are visible
    Then Study Plan heading, Day, From, To dropdowns, Add another day, Back, and Save and Continue controls should be visible

  @Prof_M3_S8_TC03 @Prof_M3_S8_TC05 @functional-testing @ui-testing @positive @static
  Scenario: Prof_M3_S8_TC03_TC05 - Add a new study day row and remove the extra row
    When user notes the current number of study-day rows
    And user clicks Add another day in the week
    Then a new study-day row should be added dynamically with Day, From, To, and delete controls
    When user deletes the newly added study-day row
    Then the extra study-day row should be removed without affecting the original row

  @Prof_M3_S8_TC02 @functional-testing @positive @parameterized
  Scenario: Prof_M3_S8_TC02 - Save valid 2-day study schedule and display on Personalize My Profile page
    When user clicks Add another day in the week
    And user sets study-day row 1 to "Monday" from "07:00 AM" to "09:00 AM"
    And user sets study-day row 2 to "Wednesday" from "08:00 PM" to "10:00 PM"
    And user clicks Save and Continue on Study Plan
    Then Study Plan should save and return to Personalize My Profile page

  @Prof_M3_S8_TC04 @functional-testing @positive @data-driven @json
  Scenario: Prof_M3_S8_TC04_JSON - Save multiple 1-day and 2-day study plans using JSON test data
    When user saves study schedules from JSON file "tests/TestData/studyPlanData.json"
    Then all Study Plan JSON schedules should save and return to Personalize My Profile page

  @Prof_M3_S8_TC04_DT @functional-testing @positive @data-driven @datatable
  Scenario: Prof_M3_S8_TC04_DataTable - Save multiple 2-day and 3-day study plans using Cucumber DataTable
    When user saves multi-day study schedules using table data
      | day1     | from1    | to1      | day2      | from2    | to2      | day3   | from3    | to3      |
      | Monday   | 07:00 AM | 09:00 AM | Wednesday | 08:00 PM | 10:00 PM |        |          |          |
      | Tuesday  | 09:00 AM | 11:00 AM | Thursday  | 06:00 PM | 08:00 PM | Friday | 09:00 AM | 11:00 AM |
    Then all DataTable Study Plan schedules should save and display on Personalize My Profile page

  @Prof_M3_S8_TC08 @studyplan-crossbrowser @functional-testing @validation-testing @negative @parameterized
  Scenario: Prof_M3_S8_TC08 - Check error when end time is earlier than start time
    When user sets study schedule for "Tuesday" from "10:00 AM" to "08:00 AM"
    And user clicks Save and Continue on Study Plan
    Then study plan error "Invalid Start and End Intervals. check for Tuesday" should appear
    But user should remain on Step 3 Study Plan

  @Prof_M3_S8_TC07 @monday_same_time @functional-testing @validation-testing @negative @static
  Scenario: Prof_M3_S8_TC07 - Check error when start and end time are same on Monday
    When user sets study schedule for "Monday" from "07:00 AM" to "07:00 AM"
    And user clicks Save and Continue on Study Plan
    Then study plan error "Invalid Start and End Intervals. check for Monday" should appear
    But user should remain on Step 3 Study Plan

  @Prof_M3_S8_TC09 @functional-testing @validation-testing @negative @data-driven @excel
  Scenario: Prof_M3_S8_TC09_Excel - Check invalid study intervals using Excel test data
    When user tests invalid study schedules from Excel file "tests/TestData/studyPlanData.xlsx" and sheet "StudyPlan"
    Then day-wise interval error should appear for every Study Plan Excel row
    But user should remain on Step 3 Study Plan
