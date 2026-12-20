Feature: Personal and User Details in My Profile

  Background:
    Given user opens User Details Edit page from My Profile

  @Prof_M3_S6_TC01 @positive @static
  Scenario: Prof_M3_S6_TC01 - Check User Details Edit form elements are visible
    Then User Details edit form should open with Full Name and Save button

  @Prof_M3_S6_TC02 @positive @static
  Scenario: Prof_M3_S6_TC02 - Check Weekdays and Weekends availability dropdowns are visible
    Then Weekdays and Weekends availability dropdowns should be visible

  @Prof_M3_S6_TC03 @positive @parameterized
  Scenario: Prof_M3_S6_TC03 - Update personal details and save
    When user enters Full Name "Purva Kharche" and Designation "QA Engineer"
    And user clicks Save and Continue
    Then user details should save without any timing error

  @Prof_M3_S6_TC04 @positive @parameterized
  Scenario: Prof_M3_S6_TC04 - Select valid Weekdays and Weekends availability timings and save
    When user selects Weekdays timing from "09:00 AM" to "06:00 PM"
    And user selects Weekends timing from "10:00 AM" to "04:00 PM"
    And user clicks Save and Continue
    Then user details should save without any timing error

  @Prof_M3_S6_TC11 @negative @static
  Scenario: Prof_M3_S6_TC11 - Check form blocks saving when Full Name is blank
    When user clears the Full Name field
    And user clicks Save and Continue
    Then Full Name field should show invalid state
    But form should not navigate away from User Details page

  @Prof_M3_S6_TC08 @negative @parameterized
  Scenario: Prof_M3_S6_TC08 - Check error when reverse Weekdays timing is selected
    When user selects Weekdays timing from "08:00 AM" to "07:00 AM"
    And user clicks Save and Continue
    Then validation message "Please Select valid timings" should be shown
    But user should remain on User Details Edit page

  @Prof_M3_S6_TC05 @positive @data-driven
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

  @Prof_M3_S6_TC10 @negative @data-driven
  Scenario Outline: Prof_M3_S6_TC10 - Check invalid and equal timings block submission
    When user selects Weekdays timing from "<fromTime>" to "<toTime>"
    And user clicks Save and Continue
    Then validation message "Please Select valid timings" should be shown
    But invalid timing schedule should block submission on User Details page

    Examples:
      | fromTime | toTime   |
      | 08:00 AM | 08:00 AM |
      | 09:00 PM | 06:00 PM |
