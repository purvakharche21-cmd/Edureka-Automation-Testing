# Requirement ID: REQ_Prof_M3_08
# Test Scenario ID: Prof_M3_S8
# Test Scenario Name: Verify Personalize > Study Plan

Feature: Study Plan in My Profile Personalize (Step 3)

  Background:
    Given user opens Study Plan page from My Profile

  @study-plan-core @Prof_M3_S8_TC01 @functional-testing @ui-testing @positive @static
  Scenario: Prof_M3_S8_TC01 - Verify Study Plan page controls are visible
    Then Study Plan heading, Day, From, To dropdowns, Add another day, Back, and Save and Continue controls should be visible

  @study-plan-core @Prof_M3_S8_TC02 @functional-testing @positive @parameterized
  Scenario Outline: Prof_M3_S8_TC02 - Verify valid single-day study schedule can be saved
    When user sets study schedule for "<day>" from "<fromTime>" to "<toTime>"
    And user clicks Save and Continue on Study Plan
    Then Study Plan should save and return to Personalize My Profile page

    Examples:
      | day    | fromTime | toTime   |
      | Sunday | 08:00 AM | 10:00 AM |

  @study-plan-core @Prof_M3_S8_TC03 @functional-testing @ui-testing @positive @static
  Scenario: Prof_M3_S8_TC03 - Verify Add another day in the week functionality
    When user notes the current number of study-day rows
    And user clicks Add another day in the week
    Then a new study-day row should be added dynamically with Day, From, To, and delete controls

  @study-plan-core @Prof_M3_S8_TC04 @functional-testing @positive @data-driven
  Scenario: Prof_M3_S8_TC04 - Verify multiple valid multi-day schedules using JavaScript data provider
    When user saves multi-day study schedules from JavaScript provider "studyPlanProvider.js"
    Then all multi-day datasets should save and return to Personalize My Profile page

  @Prof_M3_S8_TC04_DT @functional-testing @positive @data-driven @datatable
  Scenario: Prof_M3_S8_TC04_DataTable - Save multiple 2-day and 3-day study plans using Cucumber DataTable
    When user saves multi-day study schedules using table data
      | day1    | from1    | to1      | day2      | from2    | to2      | day3   | from3    | to3      |
      | Monday  | 07:00 AM | 09:00 AM | Wednesday | 08:00 PM | 10:00 PM |        |          |          |
      | Tuesday | 09:00 AM | 11:00 AM | Thursday  | 06:00 PM | 08:00 PM | Friday | 09:00 AM | 11:00 AM |
    Then all DataTable Study Plan schedules should save and display on Personalize My Profile page

  @study-plan-core @Prof_M3_S8_TC05 @functional-testing @ui-testing @positive @static
  Scenario: Prof_M3_S8_TC05 - Verify user can delete an added study-day row
    When user notes the current number of study-day rows
    And user clicks Add another day in the week
    And user deletes the newly added study-day row
    Then the extra study-day row should be removed without affecting the original row

  @study-plan-core @Prof_M3_S8_TC06 @functional-testing @positive @static
  Scenario: Prof_M3_S8_TC06 - Verify Back navigation from Study Plan
    When user clicks Back on Study Plan
    Then user should navigate back to Step 2 Learning Goals

  @study-plan-core @Prof_M3_S8_TC07 @monday_same_time @functional-testing @negative @parameterized
  Scenario Outline: Prof_M3_S8_TC07 - Verify equal start and end times are rejected
    When user sets study schedule for "<day>" from "<fromTime>" to "<toTime>"
    And user clicks Save and Continue on Study Plan
    Then study plan error "Invalid Start and End Intervals. check for <day>" should appear
    But user should remain on Step 3 Study Plan

    Examples:
      | day    | fromTime | toTime   |
      | Monday | 07:00 AM | 07:00 AM |

  @study-plan-core @Prof_M3_S8_TC08 @functional-testing @negative @parameterized @studyplan-crossbrowser
  Scenario Outline: Prof_M3_S8_TC08 - Verify end time earlier than start time is rejected
    When user sets study schedule for "<day>" from "<fromTime>" to "<toTime>"
    And user clicks Save and Continue on Study Plan
    Then study plan error "Invalid Start and End Intervals. check for <day>" should appear
    But user should remain on Step 3 Study Plan

    Examples:
      | day     | fromTime | toTime   |
      | Tuesday | 10:00 AM | 08:00 AM |

  @study-plan-core @Prof_M3_S8_TC09 @functional-testing @negative @data-driven @excel
  Scenario: Prof_M3_S8_TC09 - Verify invalid study intervals using Excel test data
    When user tests invalid study schedules from Excel file "tests/TestData/studyPlanData.xlsx" and sheet "StudyPlan"
    Then day-wise interval error should appear for every Study Plan Excel row
    But user should remain on Step 3 Study Plan

  @study-plan-core @Prof_M3_S8_TC12 @functional-testing @positive @data-driven @json
  Scenario: Prof_M3_S8_TC12 - Verify multiple valid Study Plan schedules using JSON test data
    When user saves study schedules from JSON file "studyPlanData.json"
    Then all Study Plan JSON schedules should save and return to Personalize My Profile page

  @study-plan-core @Prof_M3_S8_TC13 @functional-testing @positive @parameterized
  Scenario Outline: Prof_M3_S8_TC13 - Verify different valid days and time combinations
    When user sets study schedule for "<day>" from "<fromTime>" to "<toTime>"
    And user clicks Save and Continue on Study Plan
    Then Study Plan should save and return to Personalize My Profile page

    Examples:
      | day      | fromTime | toTime   |
      | Monday   | 07:00 AM | 09:00 AM |
      | Tuesday  | 06:00 PM | 08:00 PM |
      | Thursday | 09:00 AM | 11:00 AM |
      | Saturday | 04:00 PM | 06:00 PM |

  @study-plan-core @Prof_M3_S8_TC14 @functional-testing @ui-testing @positive @static
  Scenario: Prof_M3_S8_TC14 - Verify Day, From and To dropdowns are selectable
    When user opens the Day dropdown on study-day row 1
    Then available weekday options should be displayed
    When user sets study-day row 1 to "Thursday" from "09:00 AM" to "11:00 AM"
    Then study-day row 1 should display day "Thursday", From "09:00 AM", and To "11:00 AM"

  @study-plan-core @Prof_M3_S8_TC15 @functional-testing @ui-testing @positive @static
  Scenario: Prof_M3_S8_TC15 - Verify multiple study-day rows can be added independently
    When user clicks Add another day in the week 2 times
    Then 3 study-day rows should be displayed with independent Day, From, To, and delete controls
    When user sets study-day row 1 to "Monday" from "07:00 AM" to "09:00 AM"
    And user sets study-day row 2 to "Wednesday" from "08:00 PM" to "10:00 PM"
    And user sets study-day row 3 to "Friday" from "09:00 AM" to "11:00 AM"
    Then study-day row 1 should display day "Monday", From "07:00 AM", and To "09:00 AM"
    And study-day row 2 should display day "Wednesday", From "08:00 PM", and To "10:00 PM"
    And study-day row 3 should display day "Friday", From "09:00 AM", and To "11:00 AM"

  @study-plan-core @Prof_M3_S8_TC16 @functional-testing @ui-testing @positive @static
  Scenario: Prof_M3_S8_TC16 - Verify deleting one study-day row does not affect other rows
    When user clicks Add another day in the week 2 times
    And user sets study-day row 1 to "Monday" from "07:00 AM" to "09:00 AM"
    And user sets study-day row 2 to "Wednesday" from "08:00 PM" to "10:00 PM"
    And user sets study-day row 3 to "Friday" from "09:00 AM" to "11:00 AM"
    And user deletes study-day row 2
    Then 2 study-day rows should be displayed
    And study-day row 1 should display day "Monday", From "07:00 AM", and To "09:00 AM"
    And study-day row 2 should display day "Friday", From "09:00 AM", and To "11:00 AM"

  @study-plan-core @Prof_M3_S8_TC17 @functional-testing @ui-testing @positive @static
  Scenario: Prof_M3_S8_TC17 - Verify Study Plan progress indicator and active step
    Then step "3 Study plan" should be highlighted as the active step
    When user sets study schedule for "Sunday" from "08:00 AM" to "10:00 AM"
    And user clicks Save and Continue on Study Plan
    Then Study Plan should save and return to Personalize My Profile page
