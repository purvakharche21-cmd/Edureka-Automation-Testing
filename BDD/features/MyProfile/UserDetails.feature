Feature: Personal and User Details in My Profile

  Background:
    Given user opens User Details Edit page from My Profile

  @Prof_M3_S6_TC01 @Prof_M3_S6_TC02 @functional-testing @ui-testing @positive @static
  Scenario: Prof_M3_S6_TC01_TC02 - Check User Details Edit form elements are visible
    Then User Details edit form should open with Full Name and Save button
    And Weekdays and Weekends availability dropdowns should be visible

  @Prof_M3_S6_TC03 @Prof_M3_S6_TC04 @functional-testing @positive @parameterized
  Scenario: Prof_M3_S6_TC03_TC04 - Update personal details and valid availability timings
    When user enters Full Name "Purva Kharche" and Designation "QA Engineer"
    And user selects Weekdays timing from "09:00 AM" to "06:00 PM"
    And user selects Weekends timing from "10:00 AM" to "04:00 PM"
    And user clicks Save and Continue
    Then user details should save without any timing error

  @Prof_M3_S6_TC11 @functional-testing @validation-testing @negative @static
  Scenario: Prof_M3_S6_TC11 - Check form blocks saving when Full Name is blank
    When user clears the Full Name field
    And user clicks Save and Continue
    Then Full Name field should show invalid state
    But form should not navigate away from User Details page

  @Prof_M3_S6_TC08 @functional-testing @validation-testing @negative @parameterized
  Scenario: Prof_M3_S6_TC08 - Check error when reverse Weekdays timing is selected
    When user selects Weekdays timing from "08:00 AM" to "07:00 AM"
    And user clicks Save and Continue
    Then validation message "Please Select valid timings" should be shown
    But user should remain on User Details Edit page

  @Prof_M3_S6_TC05 @functional-testing @positive @datadriven
  Scenario Outline: Prof_M3_S6_TC05 - Save multiple valid personal details and schedule combinations
    When user enters Full Name "<fullName>" and Designation "<designation>"
    And user selects Weekdays timing from "<wdFrom>" to "<wdTo>"
    And user selects Weekends timing from "<weFrom>" to "<weTo>"
    And user clicks Save and Continue
    Then user details should save without any timing error

    Examples:
      | fullName      | designation   | wdFrom   | wdTo     | weFrom   | weTo     |
      | Purva Kharche | QA Intern     | 08:00 AM | 11:00 AM | 09:00 AM | 12:00 PM |
      | Purva Kharche | Test Engineer | 06:00 PM | 09:00 PM | 02:00 PM | 05:00 PM |

  @Prof_M3_S6_TC10 @functional-testing @validation-testing @negative @datadriven
  Scenario Outline: Prof_M3_S6_TC10 - Check invalid and equal timings block submission
    When user selects Weekdays timing from "<fromTime>" to "<toTime>"
    And user clicks Save and Continue
    Then validation message "Please Select valid timings" should be shown
    But invalid timing schedule should block submission on User Details page

    Examples:
      | fromTime | toTime   |
      | 08:00 AM | 08:00 AM |
      | 09:00 PM | 06:00 PM |
